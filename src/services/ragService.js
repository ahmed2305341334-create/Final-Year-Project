import { supabase } from '@/lib/supabase'

const LOCAL_DOCS_KEY = 'rag_documents_vault_v1'
const LOCAL_CHUNKS_KEY = 'rag_chunks_vault_v1'

function readLocalStore(key) {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeLocalStore(key, data) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch {
    // Ignore storage quota errors
  }
}

async function getAccessToken() {
  try {
    const { data } = await supabase.auth.getSession()
    return data?.session?.access_token || null
  } catch {
    return null
  }
}

/**
 * Upload, chunk, and embed a document (PDF/TXT/MD or pasted lecture notes).
 * Stores in Supabase `rag_documents` & `rag_chunks` (pgvector) if migration is active,
 * and also syncs metadata so the app works immediately even before SQL migration is executed.
 */
export async function indexRagDocument({
  uploaderId,
  uploaderRole = 'student',
  scope = 'personal', // 'official' (teacher/admin) | 'personal' (student private)
  courseId = null,
  subjectId = null,
  topicId = null,
  classId = null,
  title,
  fileName,
  fileSizeKb = 0,
  pageCount = 1,
  wordCount = 0,
  text,
  isPublished = false,
}) {
  if (!uploaderId) throw new Error('You must be signed in to upload documents.')
  if (scope === 'official' && !['teacher', 'admin'].includes(uploaderRole)) {
    throw new Error('Only teachers and administrators can upload official course documents.')
  }

  // 1. Send extracted text to our server-side /api/rag/embed endpoint
  const embedRes = await fetch('/api/rag/embed', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text,
      title: title || fileName || 'Study Document',
    }),
  })

  const embedData = await embedRes.json()
  if (!embedRes.ok) {
    throw new Error(embedData.error || 'Failed to chunk and embed document.')
  }

  const chunks = embedData.chunks || []
  const safeScope = uploaderRole === 'student' ? 'personal' : scope
  const safePublished = safeScope === 'personal' ? false : Boolean(isPublished)

  // 2. Try inserting into Supabase rag_documents + rag_chunks
  let dbDoc = null
  let storedInSupabase = false

  try {
    const { data: insertedDoc, error: docErr } = await supabase
      .from('rag_documents')
      .insert({
        uploader_id: uploaderId,
        uploader_role: uploaderRole,
        scope: safeScope,
        course_id: courseId || null,
        subject_id: subjectId || null,
        topic_id: topicId || null,
        class_id: classId || null,
        title: (title || fileName || 'Study Document').trim(),
        file_name: fileName || 'notes.txt',
        file_size_kb: Number(fileSizeKb) || Math.round((text?.length || 0) / 1024),
        page_count: Number(pageCount) || 1,
        word_count: Number(wordCount) || (text?.split(/\s+/).length || 0),
        chunk_count: chunks.length,
        is_published: safePublished,
      })
      .select()
      .single()

    if (!docErr && insertedDoc) {
      dbDoc = insertedDoc
      const chunkRows = chunks.map(c => ({
        document_id: insertedDoc.id,
        chunk_index: c.chunk_index,
        page_number: c.page_number,
        content: c.content,
        token_count: c.token_count,
        embedding: c.embedding,
      }))

      const { error: chunkErr } = await supabase.from('rag_chunks').insert(chunkRows)
      if (!chunkErr) {
        storedInSupabase = true
      }
    }
  } catch {
    // Fallback to local vault if pgvector migration hasn't been executed yet
  }

  const docRecord = dbDoc || {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    uploader_id: uploaderId,
    uploader_role: uploaderRole,
    scope: safeScope,
    course_id: courseId || null,
    subject_id: subjectId || null,
    topic_id: topicId || null,
    class_id: classId || null,
    title: (title || fileName || 'Study Document').trim(),
    file_name: fileName || 'notes.txt',
    file_size_kb: Number(fileSizeKb) || Math.round((text?.length || 0) / 1024),
    page_count: Number(pageCount) || 1,
    word_count: Number(wordCount) || (text?.split(/\s+/).length || 0),
    chunk_count: chunks.length,
    is_published: safePublished,
    study_guide: null,
    created_at: new Date().toISOString(),
    stored_in_supabase: storedInSupabase,
  }

  // Always cache chunks locally as well for instant zero-latency hybrid fallback
  const localDocs = readLocalStore(LOCAL_DOCS_KEY).filter(d => d.id !== docRecord.id)
  writeLocalStore(LOCAL_DOCS_KEY, [docRecord, ...localDocs])

  const localChunks = readLocalStore(LOCAL_CHUNKS_KEY).filter(c => c.document_id !== docRecord.id)
  const newLocalChunks = chunks.map(c => ({
    id: `${docRecord.id}-chunk-${c.chunk_index}`,
    document_id: docRecord.id,
    document_title: docRecord.title,
    file_name: docRecord.file_name,
    scope: docRecord.scope,
    uploader_id: uploaderId,
    is_published: docRecord.is_published,
    course_id: docRecord.course_id,
    class_id: docRecord.class_id,
    chunk_index: c.chunk_index,
    page_number: c.page_number,
    content: c.content,
    token_count: c.token_count,
    embedding: c.embedding,
  }))
  writeLocalStore(LOCAL_CHUNKS_KEY, [...newLocalChunks, ...localChunks])

  return {
    document: docRecord,
    chunkCount: chunks.length,
    embedModel: embedData.model,
    storedInSupabase,
  }
}

/**
 * List authorized RAG documents for the current user
 * - Students see:
 *   1. Their own private documents (scope === 'personal' && uploader_id === userId)
 *   2. Published official course/classroom documents (scope === 'official' && is_published === true)
 * - Teachers see:
 *   1. Their own uploaded official documents (draft & published)
 *   2. Published official documents across courses
 */
export async function getAuthorizedRagDocuments({ userId, role = 'student' }) {
  let dbDocs = []
  let supabaseTableReady = true

  try {
    const { data, error } = await supabase
      .from('rag_documents')
      .select('*, courses(course_name, course_code), subjects(subject_name), topics(topic_name), classes(class_name, class_code)')
      .order('created_at', { ascending: false })

    if (error) {
      if (error.code === '42P01' || error.message?.includes('rag_documents')) {
        supabaseTableReady = false
      }
    } else if (Array.isArray(data)) {
      dbDocs = data
    }
  } catch {
    supabaseTableReady = false
  }

  // Merge with any local documents that belong to this user or are published official docs
  const localDocs = readLocalStore(LOCAL_DOCS_KEY).filter(d => {
    if (d.scope === 'personal') return d.uploader_id === userId
    if (d.scope === 'official') {
      return d.is_published || d.uploader_id === userId || role === 'admin'
    }
    return false
  })

  const byId = new Map()
  for (const d of dbDocs) byId.set(d.id, d)
  for (const d of localDocs) {
    if (!byId.has(d.id)) byId.set(d.id, d)
  }

  return {
    documents: Array.from(byId.values()),
    supabaseTableReady,
  }
}

/**
 * Toggle published status on an official teacher/admin RAG document
 */
export async function updateRagDocumentPublishStatus(documentId, isPublished) {
  try {
    await supabase
      .from('rag_documents')
      .update({ is_published: Boolean(isPublished), updated_at: new Date().toISOString() })
      .eq('id', documentId)
  } catch {
    // Ignore if local-only
  }

  const localDocs = readLocalStore(LOCAL_DOCS_KEY).map(d =>
    d.id === documentId ? { ...d, is_published: Boolean(isPublished) } : d
  )
  writeLocalStore(LOCAL_DOCS_KEY, localDocs)

  const localChunks = readLocalStore(LOCAL_CHUNKS_KEY).map(c =>
    c.document_id === documentId ? { ...c, is_published: Boolean(isPublished) } : c
  )
  writeLocalStore(LOCAL_CHUNKS_KEY, localChunks)
  return true
}

/**
 * Save a generated study guide onto a RAG document so students in that course/class can view it
 */
export async function saveStudyGuideToDocument(documentId, studyGuide) {
  try {
    await supabase
      .from('rag_documents')
      .update({ study_guide: studyGuide, updated_at: new Date().toISOString() })
      .eq('id', documentId)
  } catch {
    // Ignore if local-only
  }

  const localDocs = readLocalStore(LOCAL_DOCS_KEY).map(d =>
    d.id === documentId ? { ...d, study_guide: studyGuide } : d
  )
  writeLocalStore(LOCAL_DOCS_KEY, localDocs)
  return true
}

/**
 * Delete a RAG document and its chunks
 */
export async function deleteRagDocument(documentId) {
  try {
    await supabase.from('rag_documents').delete().eq('id', documentId)
  } catch {
    // Ignore if local-only
  }

  writeLocalStore(
    LOCAL_DOCS_KEY,
    readLocalStore(LOCAL_DOCS_KEY).filter(d => d.id !== documentId)
  )
  writeLocalStore(
    LOCAL_CHUNKS_KEY,
    readLocalStore(LOCAL_CHUNKS_KEY).filter(c => c.document_id !== documentId)
  )
  return true
}

/**
 * Helper to gather authorized candidate chunks for hybrid retrieval fallback
 */
export async function getCandidateChunksForQuery({
  userId,
  documentIds = null,
  courseId = null,
  classId = null,
  includePersonal = true,
  includeOfficial = true,
}) {
  const allLocalChunks = readLocalStore(LOCAL_CHUNKS_KEY).filter(c => {
    if (Array.isArray(documentIds) && documentIds.length > 0 && !documentIds.includes(c.document_id)) {
      return false
    }
    if (courseId && c.course_id !== courseId) return false
    if (classId && c.class_id !== classId) return false
    if (c.scope === 'personal') return includePersonal && c.uploader_id === userId
    if (c.scope === 'official') return includeOfficial && (c.is_published || c.uploader_id === userId)
    return false
  })

  if (allLocalChunks.length > 0) return allLocalChunks

  // If chunks are in Supabase rag_chunks table but match_rag_chunks RPC wasn't called yet, fetch directly
  try {
    let query = supabase
      .from('rag_chunks')
      .select('id, document_id, chunk_index, page_number, content, embedding, rag_documents!inner(title, file_name, scope, uploader_id, is_published, course_id, class_id)')
      .limit(120)

    if (Array.isArray(documentIds) && documentIds.length > 0) {
      query = query.in('document_id', documentIds)
    }

    const { data } = await query
    if (Array.isArray(data) && data.length > 0) {
      return data.map(row => ({
        chunk_id: row.id,
        document_id: row.document_id,
        document_title: row.rag_documents?.title || 'Course Document',
        file_name: row.rag_documents?.file_name || '',
        scope: row.rag_documents?.scope || 'official',
        chunk_index: row.chunk_index,
        page_number: row.page_number,
        content: row.content,
        embedding: row.embedding,
      }))
    }
  } catch {
    // Ignore
  }

  return []
}

/**
 * Ask the RAG Tutor a question or request a grounded wrong-answer explanation
 */
export async function askRagTutor({
  userId,
  question,
  history = [],
  documentIds = null,
  courseId = null,
  classId = null,
  includePersonal = true,
  includeOfficial = true,
  mode = 'tutor',
  wrongAnswerContext = null,
}) {
  const [accessToken, fallbackChunks] = await Promise.all([
    getAccessToken(),
    getCandidateChunksForQuery({
      userId,
      documentIds,
      courseId,
      classId,
      includePersonal,
      includeOfficial,
    }),
  ])

  const res = await fetch('/api/rag/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      question,
      history,
      documentIds,
      courseId,
      classId,
      includePersonal,
      includeOfficial,
      fallbackChunks,
      mode,
      wrongAnswerContext,
      accessToken,
    }),
  })

  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.error || 'Failed to query RAG Tutor.')
  }
  return data
}

/**
 * Generate RAG-grounded Quizzes, Study Guides, Flashcards, or Course Roadmap Steps
 */
export async function generateFromRag({
  userId,
  mode = 'quiz',
  topicFocus = '',
  difficulty = 'Normal',
  count = 10,
  documentIds = null,
  courseId = null,
  classId = null,
  includePersonal = true,
  includeOfficial = true,
}) {
  const [accessToken, fallbackChunks] = await Promise.all([
    getAccessToken(),
    getCandidateChunksForQuery({
      userId,
      documentIds,
      courseId,
      classId,
      includePersonal,
      includeOfficial,
    }),
  ])

  const res = await fetch('/api/rag/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      mode,
      topicFocus,
      difficulty,
      count,
      documentIds,
      courseId,
      classId,
      includePersonal,
      includeOfficial,
      fallbackChunks,
      accessToken,
    }),
  })

  const data = await res.json()
  if (!res.ok) {
    throw new Error(data.error || 'Failed to generate from RAG documents.')
  }
  return data
}
