/**
 * Server-Side RAG Engine (Chunking, 768-Dim Embeddings, Hybrid Retrieval, and Grounded Generation)
 * All Gemini API calls in this module execute strictly on the server via Next.js API routes.
 */

const GEMINI_API_KEY =
  process.env.GEMINI_API_KEY ||
  process.env.NEXT_PUBLIC_GEMINI_API_KEY ||
  process.env.NEXT_PUBLIC_GEMINI_CHATBOT_KEY

const GENERATE_MODEL_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent'

const EMBED_MODELS = [
  {
    name: 'models/gemini-embedding-001',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:embedContent',
    batchUrl: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-001:batchEmbedContents',
    supportsDimensionality: true,
  },
  {
    name: 'models/text-embedding-004',
    url: 'https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent',
    batchUrl: 'https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:batchEmbedContents',
    supportsDimensionality: false,
  },
]

export const VECTOR_DIMENSION = 768

/**
 * Page-aware overlapping text chunker.
 * Preserves [--- Page X ---] markers produced by documentParser.js so every chunk carries an accurate page number.
 */
export function chunkDocumentText(rawText, { maxChars = 1100, overlapChars = 200 } = {}) {
  if (!rawText || typeof rawText !== 'string') return []

  const clean = rawText.replace(/\r\n/g, '\n').trim()
  if (!clean) return []

  // Split by page markers if present: [--- Page 1 ---]
  const pageRegex = /\[---\s*Page\s+(\d+)\s*---\]/gi
  const segments = []
  let lastIndex = 0
  let currentPage = 1
  let match

  while ((match = pageRegex.exec(clean)) !== null) {
    const before = clean.slice(lastIndex, match.index).trim()
    if (before) {
      segments.push({ pageNumber: currentPage, text: before })
    }
    currentPage = parseInt(match[1], 10) || currentPage
    lastIndex = pageRegex.lastIndex
  }

  const remaining = clean.slice(lastIndex).trim()
  if (remaining) {
    segments.push({ pageNumber: currentPage, text: remaining })
  }

  if (segments.length === 0) {
    segments.push({ pageNumber: 1, text: clean })
  }

  const chunks = []
  let globalIndex = 0

  for (const seg of segments) {
    const paragraphs = seg.text.split(/\n{2,}/).map(p => p.trim()).filter(Boolean)
    let buffer = ''

    for (const para of paragraphs) {
      if ((buffer + '\n\n' + para).trim().length <= maxChars) {
        buffer = buffer ? `${buffer}\n\n${para}` : para
      } else {
        if (buffer) {
          chunks.push({
            chunkIndex: globalIndex++,
            pageNumber: seg.pageNumber,
            content: buffer.trim(),
            tokenCount: Math.ceil(buffer.trim().split(/\s+/).length * 1.3),
          })
          const overlap = buffer.slice(-overlapChars).trim()
          buffer = overlap ? `${overlap}\n\n${para}` : para
        } else {
          buffer = para
        }

        // If a single paragraph is still larger than maxChars, slice it cleanly on sentence boundaries
        while (buffer.length > maxChars) {
          let splitAt = buffer.lastIndexOf('. ', maxChars)
          if (splitAt < maxChars * 0.5) splitAt = maxChars
          else splitAt += 1

          const piece = buffer.slice(0, splitAt).trim()
          if (piece) {
            chunks.push({
              chunkIndex: globalIndex++,
              pageNumber: seg.pageNumber,
              content: piece,
              tokenCount: Math.ceil(piece.split(/\s+/).length * 1.3),
            })
          }
          const tailOverlap = piece.slice(-overlapChars).trim()
          buffer = (tailOverlap ? `${tailOverlap} ` : '') + buffer.slice(splitAt).trim()
        }
      }
    }

    if (buffer.trim()) {
      chunks.push({
        chunkIndex: globalIndex++,
        pageNumber: seg.pageNumber,
        content: buffer.trim(),
        tokenCount: Math.ceil(buffer.trim().split(/\s+/).length * 1.3),
      })
    }
  }

  return chunks.slice(0, 120) // Cap at 120 chunks per document for fast processing
}

/**
 * Deterministic 768-dim normalized semantic hash vector fallback
 * Used only if the external embedding API is unreachable or quota-limited, ensuring 768-dim vector compatibility.
 */
export function computeDeterministicVector768(text) {
  const vec = new Float32Array(VECTOR_DIMENSION)
  const normalized = (text || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff\s]/g, ' ')
  const tokens = normalized.split(/\s+/).filter(w => w.length > 1)

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    const bigram = i < tokens.length - 1 ? `${token}_${tokens[i + 1]}` : token
    for (const item of [token, bigram]) {
      let h1 = 2166136261
      let h2 = 16777619
      for (let c = 0; c < item.length; c++) {
        const code = item.charCodeAt(c)
        h1 ^= code
        h1 = Math.imul(h1, 16777619)
        h2 ^= code
        h2 = Math.imul(h2, 1099511627)
      }
      const idx1 = Math.abs(h1) % VECTOR_DIMENSION
      const idx2 = Math.abs(h2) % VECTOR_DIMENSION
      vec[idx1] += 1.0
      vec[idx2] += item === bigram ? 0.5 : 0.75
    }
  }

  let norm = 0
  for (let i = 0; i < VECTOR_DIMENSION; i++) norm += vec[i] * vec[i]
  norm = Math.sqrt(norm) || 1
  return Array.from(vec, v => Number((v / norm).toFixed(6)))
}

/**
 * Normalize any embedding array to 768 dimensions with unit length
 */
function normalizeVector768(values) {
  if (!Array.isArray(values) || values.length === 0) return null
  const sliced = values.slice(0, VECTOR_DIMENSION)
  while (sliced.length < VECTOR_DIMENSION) sliced.push(0)
  let norm = 0
  for (let i = 0; i < VECTOR_DIMENSION; i++) norm += sliced[i] * sliced[i]
  norm = Math.sqrt(norm) || 1
  return sliced.map(v => Number((v / norm).toFixed(6)))
}

/**
 * Embed a single query or text string into a 768-dim vector using Gemini Embedding API
 */
export async function embedSingleText(text) {
  if (!text || !GEMINI_API_KEY) {
    return { vector: computeDeterministicVector768(text), model: 'local-hybrid-768' }
  }

  for (const model of EMBED_MODELS) {
    try {
      const body = {
        model: model.name,
        content: { parts: [{ text: text.slice(0, 6000) }] },
      }
      if (model.supportsDimensionality) {
        body.outputDimensionality = VECTOR_DIMENSION
      }

      const res = await fetch(`${model.url}?key=${GEMINI_API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      if (res.ok) {
        const data = await res.json()
        const rawValues = data?.embedding?.values
        const vec = normalizeVector768(rawValues)
        if (vec) return { vector: vec, model: model.name }
      }
    } catch {
      // Try next embedding model
    }
  }

  return { vector: computeDeterministicVector768(text), model: 'local-hybrid-768' }
}

/**
 * Batch embed an array of chunk strings into 768-dim vectors
 */
export async function embedTextBatch(texts = []) {
  if (!texts.length) return { vectors: [], model: 'none' }
  if (!GEMINI_API_KEY) {
    return {
      vectors: texts.map(t => computeDeterministicVector768(t)),
      model: 'local-hybrid-768',
    }
  }

  const BATCH_SIZE = 32
  const allVectors = []
  let activeModel = null

  for (let offset = 0; offset < texts.length; offset += BATCH_SIZE) {
    const slice = texts.slice(offset, offset + BATCH_SIZE)
    let batchSuccess = false

    for (const model of EMBED_MODELS) {
      if (activeModel && activeModel !== model.name) continue
      try {
        const requests = slice.map(t => {
          const req = {
            model: model.name,
            content: { parts: [{ text: (t || '').slice(0, 6000) }] },
          }
          if (model.supportsDimensionality) {
            req.outputDimensionality = VECTOR_DIMENSION
          }
          return req
        })

        const res = await fetch(`${model.batchUrl}?key=${GEMINI_API_KEY}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ requests }),
        })

        if (res.ok) {
          const data = await res.json()
          const embeddings = data?.embeddings || []
          if (embeddings.length === slice.length) {
            for (let i = 0; i < embeddings.length; i++) {
              const vec =
                normalizeVector768(embeddings[i]?.values) ||
                computeDeterministicVector768(slice[i])
              allVectors.push(vec)
            }
            activeModel = model.name
            batchSuccess = true
            break
          }
        }
      } catch {
        // Fallback to next model
      }
    }

    if (!batchSuccess) {
      for (const t of slice) {
        allVectors.push(computeDeterministicVector768(t))
      }
      if (!activeModel) activeModel = 'local-hybrid-768'
    }
  }

  return { vectors: allVectors, model: activeModel || 'local-hybrid-768' }
}

/**
 * Cosine similarity between two equal-length vectors
 */
export function cosineSimilarity(vecA, vecB) {
  if (!Array.isArray(vecA) || !Array.isArray(vecB) || vecA.length !== vecB.length) return 0
  let dot = 0
  let normA = 0
  let normB = 0
  for (let i = 0; i < vecA.length; i++) {
    const a = Number(vecA[i]) || 0
    const b = Number(vecB[i]) || 0
    dot += a * b
    normA += a * a
    normB += b * b
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB)
  return denom > 0 ? dot / denom : 0
}

/**
 * Lexical keyword overlap score (BM25-style boost) to pair with vector cosine similarity
 */
export function lexicalSimilarity(query, content) {
  if (!query || !content) return 0
  const stopWords = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'from', 'what', 'how', 'why',
    'are', 'was', 'were', 'can', 'explain', 'about', 'into', 'your', 'which',
  ])
  const qTokens = query
    .toLowerCase()
    .replace(/[^a-z0-9\u0980-\u09ff\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length > 2 && !stopWords.has(w))

  if (qTokens.length === 0) return 0
  const lowerContent = content.toLowerCase()
  let matches = 0
  for (const qt of qTokens) {
    if (lowerContent.includes(qt)) matches++
  }
  return matches / qTokens.length
}

/**
 * Hybrid retrieval ranker over candidate chunks
 */
export function rankChunksHybrid(queryText, queryVector, candidateChunks = [], topK = 6) {
  if (!candidateChunks.length) return []

  const scored = candidateChunks.map(chunk => {
    let vecSim = typeof chunk.similarity === 'number' ? chunk.similarity : 0
    if (!vecSim && chunk.embedding) {
      const emb =
        typeof chunk.embedding === 'string'
          ? JSON.parse(chunk.embedding)
          : chunk.embedding
      vecSim = cosineSimilarity(queryVector, emb)
    }
    const lexSim = lexicalSimilarity(queryText, chunk.content)
    const combinedScore = vecSim > 0 ? vecSim * 0.72 + lexSim * 0.28 : lexSim * 0.85 + 0.15

    return {
      chunkId: chunk.chunk_id || chunk.id,
      documentId: chunk.document_id || chunk.documentId,
      documentTitle: chunk.document_title || chunk.documentTitle || 'Study Document',
      fileName: chunk.file_name || chunk.fileName || '',
      scope: chunk.scope || 'official',
      chunkIndex: chunk.chunk_index ?? chunk.chunkIndex ?? 0,
      pageNumber: chunk.page_number ?? chunk.pageNumber ?? 1,
      content: chunk.content || '',
      similarity: Number(Math.min(0.99, Math.max(0.1, combinedScore)).toFixed(3)),
    }
  })

  return scored
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, topK)
}

/**
 * Call Gemini 2.5 Flash on the server
 */
export async function callGeminiServer(prompt, { temperature = 0.3, maxOutputTokens = 4096 } = {}) {
  if (!GEMINI_API_KEY) {
    throw new Error('Server Gemini API key is not configured.')
  }

  const res = await fetch(`${GENERATE_MODEL_URL}?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature,
        maxOutputTokens,
      },
    }),
  })

  if (!res.ok) {
    const errText = await res.text()
    throw new Error(`Gemini API request failed (${res.status}): ${errText.slice(0, 200)}`)
  }

  const data = await res.json()
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || ''
  if (!text) {
    throw new Error('Gemini returned an empty response.')
  }
  return text.trim()
}

/**
 * Safely parse JSON array or object from Gemini output
 */
export function parseGeminiJson(rawText) {
  const cleaned = (rawText || '')
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim()

  try {
    return JSON.parse(cleaned)
  } catch {
    const objStart = cleaned.indexOf('{')
    const objEnd = cleaned.lastIndexOf('}')
    const arrStart = cleaned.indexOf('[')
    const arrEnd = cleaned.lastIndexOf(']')

    if (arrStart !== -1 && arrEnd !== -1 && (objStart === -1 || arrStart < objStart)) {
      return JSON.parse(cleaned.slice(arrStart, arrEnd + 1))
    }
    if (objStart !== -1 && objEnd !== -1) {
      return JSON.parse(cleaned.slice(objStart, objEnd + 1))
    }
    throw new Error('Could not parse structured JSON from AI response.')
  }
}
