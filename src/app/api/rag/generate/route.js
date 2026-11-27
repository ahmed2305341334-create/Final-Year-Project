import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import {
  embedSingleText,
  rankChunksHybrid,
  callGeminiServer,
  parseGeminiJson,
} from '@/lib/ragServer'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

export async function POST(request) {
  try {
    const body = await request.json()
    const {
      mode = 'quiz', // 'quiz' | 'study_guide' | 'flashcards' | 'roadmap_steps'
      topicFocus = '',
      difficulty = 'Normal',
      count = 10,
      documentIds = null,
      courseId = null,
      classId = null,
      includePersonal = true,
      includeOfficial = true,
      fallbackChunks = [],
      accessToken = null,
    } = body || {}

    const querySeed =
      topicFocus && topicFocus.trim()
        ? topicFocus.trim()
        : 'Core concepts, definitions, principles, architecture, formulas, and key exam topics'

    const { vector: queryVector } = await embedSingleText(querySeed)
    let retrievedChunks = []

    if (supabaseUrl && supabaseAnonKey && accessToken) {
      try {
        const sb = createClient(supabaseUrl, supabaseAnonKey, {
          global: { headers: { Authorization: `Bearer ${accessToken}` } },
        })
        const { data: rpcChunks, error: rpcError } = await sb.rpc('match_rag_chunks', {
          query_embedding: queryVector,
          match_count: 14,
          filter_document_ids: Array.isArray(documentIds) && documentIds.length > 0 ? documentIds : null,
          filter_course_id: courseId || null,
          filter_class_id: classId || null,
          include_personal: Boolean(includePersonal),
          include_official: Boolean(includeOfficial),
        })
        if (!rpcError && Array.isArray(rpcChunks) && rpcChunks.length > 0) {
          retrievedChunks = rankChunksHybrid(querySeed, queryVector, rpcChunks, 12)
        }
      } catch {
        // Fallback to hybrid ranking over provided chunks
      }
    }

    if (retrievedChunks.length === 0 && Array.isArray(fallbackChunks) && fallbackChunks.length > 0) {
      retrievedChunks = rankChunksHybrid(querySeed, queryVector, fallbackChunks, 12)
    }

    if (retrievedChunks.length === 0) {
      return NextResponse.json(
        { error: 'No document chunks found. Please upload or select at least one study document.' },
        { status: 400 }
      )
    }

    const contextText = retrievedChunks
      .map(
        (c, i) =>
          `[Source ${i + 1} | Document: "${c.documentTitle}" | Page ${c.pageNumber} | Chunk #${c.chunkIndex + 1}]\n${c.content}`
      )
      .join('\n\n---\n\n')

    // MODE 1: RAG-Grounded Multiple-Choice Quiz (for Students & Teacher Question Bank)
    if (mode === 'quiz') {
      const targetCount = Math.min(20, Math.max(3, Number(count) || 10))
      const prompt = `You are a university exam author. Generate exactly ${targetCount} multiple-choice questions at "${difficulty}" difficulty strictly grounded in the retrieved document chunks below.
${topicFocus ? `Focus specifically on: "${topicFocus}".` : ''}

RETRIEVED DOCUMENT CHUNKS:
${contextText}

REQUIREMENTS:
1. Every question MUST be directly answerable from the retrieved chunks above.
2. Each question must have exactly 4 distinct options in an array, and "answer" must exactly match one of the 4 options.
3. Include "subtopic" (specific concept tested), "explanation" (grounded explanation referencing the document), and "sourceCitation" (e.g., "${retrievedChunks[0]?.documentTitle}, Page ${retrievedChunks[0]?.pageNumber}").
4. Return ONLY a valid JSON array with no markdown fences:
[
  {
    "question": "Clear question prompt?",
    "options": ["Option A", "Option B", "Option C", "Option D"],
    "answer": "Option A",
    "subtopic": "Specific Concept",
    "explanation": "Why Option A is correct based on the document...",
    "sourceCitation": "Document Title, Page X"
  }
]`

      const raw = await callGeminiServer(prompt, { temperature: 0.3, maxOutputTokens: 6000 })
      const parsed = parseGeminiJson(raw)
      const questions = (Array.isArray(parsed) ? parsed : []).filter(
        q => q.question && Array.isArray(q.options) && q.options.length === 4 && q.answer
      )

      return NextResponse.json({
        success: true,
        mode: 'quiz',
        questions,
        sourcesUsed: retrievedChunks.length,
      })
    }

    // MODE 2: RAG Study Handout & Exam Cheat Sheet (for Teachers to publish or Students to study)
    if (mode === 'study_guide') {
      const prompt = `You are a university professor preparing an exam revision handout and study guide strictly from the retrieved course document chunks below.
${topicFocus ? `Target Topic / Weak Area Focus: "${topicFocus}".` : ''}

RETRIEVED DOCUMENT CHUNKS:
${contextText}

Return ONLY a valid JSON object with this exact structure (no markdown fences):
{
  "title": "Concise Study Guide Title",
  "overview": "2-3 sentence executive summary of the material",
  "keyDefinitions": [
    { "term": "Concept or Formula Name", "definition": "Clear definition from the notes", "citation": "Doc Title, Page X" }
  ],
  "coreSections": [
    {
      "heading": "Section Heading",
      "summary": "Detailed explanation of the concept grounded in the document",
      "examTip": "What students should watch out for on exams",
      "citation": "Doc Title, Page X"
    }
  ],
  "quickChecklist": [
    "Actionable revision takeaway 1",
    "Actionable revision takeaway 2",
    "Actionable revision takeaway 3",
    "Actionable revision takeaway 4"
  ]
}`

      const raw = await callGeminiServer(prompt, { temperature: 0.25, maxOutputTokens: 4096 })
      const studyGuide = parseGeminiJson(raw)

      return NextResponse.json({
        success: true,
        mode: 'study_guide',
        studyGuide,
        sourcesUsed: retrievedChunks.length,
      })
    }

    // MODE 3: Active-Recall Flashcards with Page Citations
    if (mode === 'flashcards') {
      const cardCount = Math.min(16, Math.max(6, Number(count) || 10))
      const prompt = `Generate ${cardCount} active-recall study flashcards strictly from the retrieved document chunks below.
${topicFocus ? `Focus on: "${topicFocus}".` : ''}

RETRIEVED DOCUMENT CHUNKS:
${contextText}

Return ONLY a valid JSON array of objects (no markdown fences):
[
  {
    "front": "Concise question, term, or scenario on the front of the card",
    "back": "Clear, accurate answer from the lecture notes on the back",
    "subtopic": "Concept tag",
    "citation": "Doc Title, Page X"
  }
]`

      const raw = await callGeminiServer(prompt, { temperature: 0.3, maxOutputTokens: 3500 })
      const flashcards = parseGeminiJson(raw)

      return NextResponse.json({
        success: true,
        mode: 'flashcards',
        flashcards: Array.isArray(flashcards) ? flashcards : [],
        sourcesUsed: retrievedChunks.length,
      })
    }

    // MODE 4: Teacher Course Roadmap Step Drafter from Syllabus/Textbook PDF
    if (mode === 'roadmap_steps') {
      const stepCount = Math.min(10, Math.max(3, Number(count) || 5))
      const prompt = `You are a curriculum designer helping an instructor build a structured Course Learning Roadmap strictly from their uploaded course document chunks below.
Generate ${stepCount} ordered learning steps that cover the material in logical pedagogical sequence.

RETRIEVED DOCUMENT CHUNKS:
${contextText}

Return ONLY a valid JSON array (no markdown fences):
[
  {
    "stepOrder": 1,
    "title": "Lesson 1: Clear Lesson Title",
    "description": "Comprehensive lesson reading notes, key takeaways, and study instructions extracted from the document (3-5 sentences).",
    "citation": "Doc Title, Page X"
  }
]`

      const raw = await callGeminiServer(prompt, { temperature: 0.3, maxOutputTokens: 4000 })
      const steps = parseGeminiJson(raw)

      return NextResponse.json({
        success: true,
        mode: 'roadmap_steps',
        steps: Array.isArray(steps) ? steps : [],
        sourcesUsed: retrievedChunks.length,
      })
    }

    return NextResponse.json({ error: `Unsupported generation mode: ${mode}` }, { status: 400 })
  } catch (err) {
    console.error('RAG Generate API Error:', err)
    return NextResponse.json(
      { error: err.message || 'Failed to generate grounded study material.' },
      { status: 500 }
    )
  }
}
