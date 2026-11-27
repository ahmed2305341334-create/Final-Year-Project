import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import {
  embedSingleText,
  rankChunksHybrid,
  callGeminiServer,
} from '@/lib/ragServer'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function POST(request) {
  try {
    const body = await request.json()
    const {
      question,
      history = [],
      documentIds = null,
      courseId = null,
      classId = null,
      includePersonal = true,
      includeOfficial = true,
      fallbackChunks = [],
      mode = 'tutor', // 'tutor' | 'explain_wrong_answer'
      wrongAnswerContext = null,
      accessToken = null,
    } = body || {}

    if (!question || typeof question !== 'string' || !question.trim()) {
      return NextResponse.json(
        { error: 'Please enter a question.' },
        { status: 400 }
      )
    }

    // 1. Embed the user query into a 768-dim vector
    const searchQuery =
      mode === 'explain_wrong_answer' && wrongAnswerContext
        ? `${wrongAnswerContext.question} ${wrongAnswerContext.correctAnswer} ${wrongAnswerContext.subtopic || ''}`
        : question.trim()

    const { vector: queryVector, model: embedModel } = await embedSingleText(searchQuery)

    let retrievedChunks = []

    // 2. Try pgvector similarity search RPC in Supabase if authenticated
    if (supabaseUrl && supabaseAnonKey && accessToken) {
      try {
        const sb = createClient(supabaseUrl, supabaseAnonKey, {
          global: { headers: { Authorization: `Bearer ${accessToken}` } },
        })

        const { data: rpcChunks, error: rpcError } = await sb.rpc('match_rag_chunks', {
          query_embedding: queryVector,
          match_count: 8,
          filter_document_ids: Array.isArray(documentIds) && documentIds.length > 0 ? documentIds : null,
          filter_course_id: courseId || null,
          filter_class_id: classId || null,
          include_personal: Boolean(includePersonal),
          include_official: Boolean(includeOfficial),
        })

        if (!rpcError && Array.isArray(rpcChunks) && rpcChunks.length > 0) {
          retrievedChunks = rankChunksHybrid(searchQuery, queryVector, rpcChunks, 6)
        }
      } catch {
        // Fallback to hybrid ranking over provided chunks
      }
    }

    // 3. Merge or fallback to client-supplied authorized chunks if RPC returned empty
    if (retrievedChunks.length === 0 && Array.isArray(fallbackChunks) && fallbackChunks.length > 0) {
      retrievedChunks = rankChunksHybrid(searchQuery, queryVector, fallbackChunks, 6)
    }

    if (retrievedChunks.length === 0) {
      return NextResponse.json({
        answer:
          'No matching study documents or lecture chunks were found for your selection. Please upload or select at least one course PDF or personal study document first.',
        citations: [],
        embedModel,
      })
    }

    // 4. Format retrieved context blocks with explicit source citations
    const contextText = retrievedChunks
      .map(
        (c, i) =>
          `[Source ${i + 1} | Document: "${c.documentTitle}" | Page ${c.pageNumber} | Chunk #${c.chunkIndex + 1}]\n${c.content}`
      )
      .join('\n\n---\n\n')

    const recentHistoryText = Array.isArray(history)
      ? history
          .slice(-6)
          .map(m => `${m.role === 'user' ? 'Student' : 'Tutor'}: ${m.content}`)
          .join('\n')
      : ''

    let prompt = ''
    if (mode === 'explain_wrong_answer' && wrongAnswerContext) {
      prompt = `You are an academic course tutor helping a student understand a quiz question they answered incorrectly, using ONLY the retrieved course lecture chunks below.

RETRIEVED COURSE DOCUMENT CHUNKS:
${contextText}

QUIZ QUESTION DETAILS:
- Question: ${wrongAnswerContext.question}
- Student's Chosen Answer: ${wrongAnswerContext.userAnswer || 'Skipped'}
- Correct Answer: ${wrongAnswerContext.correctAnswer}
- Concept / Subtopic: ${wrongAnswerContext.subtopic || 'Course Concept'}

INSTRUCTIONS:
1. Explain clearly why "${wrongAnswerContext.correctAnswer}" is correct according to the retrieved course documents.
2. Explain why the student's choice ("${wrongAnswerContext.userAnswer || 'Skipped'}") is incorrect or incomplete.
3. Cite the exact source document and page number in brackets like [Source 1: ${retrievedChunks[0]?.documentTitle}, Page ${retrievedChunks[0]?.pageNumber}].
4. Keep the explanation encouraging, structured, and concise (3 to 5 sentences).`
    } else {
      prompt = `You are a Rag-Grounded Academic Course Tutor. Answer the user's question strictly using the retrieved course/study document chunks provided below.

RETRIEVED DOCUMENT CHUNKS:
${contextText}

${recentHistoryText ? `RECENT CONVERSATION:\n${recentHistoryText}\n` : ''}
USER QUESTION:
${question.trim()}

STRICT GROUNDING RULES:
1. Base your answer strictly on the retrieved chunks above. If the retrieved chunks do not contain the answer, state clearly what is covered in the uploaded notes and what is not mentioned.
2. Cite your sources inline using brackets with the document title and page number, for example: [Source 1, Page ${retrievedChunks[0]?.pageNumber}].
3. Structure your answer clearly with short paragraphs or numbered points so it is easy for a student to study from.
4. Do not invent facts outside the provided document chunks.`
    }

    const answer = await callGeminiServer(prompt, {
      temperature: 0.25,
      maxOutputTokens: 1500,
    })

    const citations = retrievedChunks.map((c, idx) => ({
      sourceNumber: idx + 1,
      chunkId: c.chunkId,
      documentId: c.documentId,
      documentTitle: c.documentTitle,
      pageNumber: c.pageNumber,
      chunkIndex: c.chunkIndex,
      similarity: c.similarity,
      excerpt: c.content.slice(0, 260) + (c.content.length > 260 ? '...' : ''),
    }))

    return NextResponse.json({
      answer,
      citations,
      embedModel,
    })
  } catch (err) {
    console.error('RAG Chat API Error:', err)
    return NextResponse.json(
      { error: err.message || 'Failed to generate grounded response.' },
      { status: 500 }
    )
  }
}
