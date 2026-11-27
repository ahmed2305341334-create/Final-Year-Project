import { NextResponse } from 'next/server'
import {
  chunkDocumentText,
  embedTextBatch,
  VECTOR_DIMENSION,
} from '@/lib/ragServer'

export async function POST(request) {
  try {
    const body = await request.json()
    const { text, title = 'Document', maxChars = 1050, overlapChars = 180 } = body || {}

    if (!text || typeof text !== 'string' || text.trim().length < 30) {
      return NextResponse.json(
        { error: 'Document text must be at least 30 characters long.' },
        { status: 400 }
      )
    }

    // 1. Chunk the document while preserving page numbers
    const chunks = chunkDocumentText(text, { maxChars, overlapChars })
    if (chunks.length === 0) {
      return NextResponse.json(
        { error: 'Could not extract readable chunks from document.' },
        { status: 400 }
      )
    }

    // 2. Compute 768-dim embeddings server-side
    const chunkStrings = chunks.map(
      c => `Document: ${title} (Page ${c.pageNumber})\n${c.content}`
    )
    const { vectors, model } = await embedTextBatch(chunkStrings)

    const enrichedChunks = chunks.map((chunk, idx) => ({
      chunk_index: chunk.chunkIndex,
      page_number: chunk.pageNumber,
      content: chunk.content,
      token_count: chunk.tokenCount,
      embedding: vectors[idx],
    }))

    return NextResponse.json({
      success: true,
      model,
      dimension: VECTOR_DIMENSION,
      chunkCount: enrichedChunks.length,
      chunks: enrichedChunks,
    })
  } catch (err) {
    console.error('RAG Embed API Error:', err)
    return NextResponse.json(
      { error: err.message || 'Failed to chunk and embed document.' },
      { status: 500 }
    )
  }
}
