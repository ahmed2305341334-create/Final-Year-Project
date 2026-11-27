-- ============================================================================
-- INDEPENDENT RAG MODULE MIGRATION (NON-DESTRUCTIVE)
-- AI-Powered Adaptive Learning Companion
--
-- Features supported:
-- 1. Teacher & Admin Official Course / Classroom Knowledge Base (scope = 'official')
-- 2. Student Private Personal Study Vault (scope = 'personal', strictly private)
-- 3. 768-dimension pgvector chunk storage & cosine similarity search RPC
-- 4. Teacher-generated RAG Study Guides / Handouts attached to courses or classes
-- ============================================================================

-- 1. Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Create rag_documents table
CREATE TABLE IF NOT EXISTS public.rag_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  uploader_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  uploader_role TEXT NOT NULL CHECK (uploader_role IN ('student', 'teacher', 'admin')),
  scope TEXT NOT NULL CHECK (scope IN ('official', 'personal')),
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  subject_id UUID REFERENCES public.subjects(id) ON DELETE SET NULL,
  topic_id UUID REFERENCES public.topics(id) ON DELETE SET NULL,
  class_id UUID REFERENCES public.classes(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size_kb INTEGER DEFAULT 0,
  page_count INTEGER DEFAULT 1,
  word_count INTEGER DEFAULT 0,
  chunk_count INTEGER DEFAULT 0,
  storage_path TEXT,
  summary TEXT,
  study_guide JSONB,
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Create rag_chunks table (768-dim vector compatible with gemini-embedding-001 / text-embedding-004)
CREATE TABLE IF NOT EXISTS public.rag_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.rag_documents(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  page_number INTEGER DEFAULT 1,
  content TEXT NOT NULL,
  token_count INTEGER DEFAULT 0,
  embedding vector(768),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast filtering and vector similarity search
CREATE INDEX IF NOT EXISTS idx_rag_documents_uploader ON public.rag_documents(uploader_id);
CREATE INDEX IF NOT EXISTS idx_rag_documents_course ON public.rag_documents(course_id);
CREATE INDEX IF NOT EXISTS idx_rag_documents_class ON public.rag_documents(class_id);
CREATE INDEX IF NOT EXISTS idx_rag_documents_scope_pub ON public.rag_documents(scope, is_published);
CREATE INDEX IF NOT EXISTS idx_rag_chunks_document ON public.rag_chunks(document_id);

-- HNSW vector index for fast cosine similarity search
CREATE INDEX IF NOT EXISTS idx_rag_chunks_embedding_hnsw
  ON public.rag_chunks USING hnsw (embedding vector_cosine_ops);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.rag_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rag_chunks ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies for rag_documents

-- Policy A: Users can always view, insert, update, and delete their own uploaded documents
DROP POLICY IF EXISTS "rag_documents_owner_all" ON public.rag_documents;
CREATE POLICY "rag_documents_owner_all"
  ON public.rag_documents
  FOR ALL
  TO authenticated
  USING (uploader_id = auth.uid())
  WITH CHECK (
    uploader_id = auth.uid()
    AND (
      -- Students can ONLY upload personal private documents
      (scope = 'personal' AND is_published = false)
      OR
      -- Only Teachers and Admins can upload official course/classroom documents
      (scope = 'official' AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid() AND p.role IN ('teacher', 'admin')
      ))
    )
  );

-- Policy B: Admins can view and moderate all official documents (never student personal docs)
DROP POLICY IF EXISTS "rag_documents_admin_official" ON public.rag_documents;
CREATE POLICY "rag_documents_admin_official"
  ON public.rag_documents
  FOR ALL
  TO authenticated
  USING (
    scope = 'official'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );

-- Policy C: Authenticated students & teachers can READ published official documents
-- If a document is tied to a specific class_id, student must be enrolled in that class.
-- Personal documents (scope = 'personal') are NEVER visible to anyone except uploader_id.
DROP POLICY IF EXISTS "rag_documents_read_published_official" ON public.rag_documents;
CREATE POLICY "rag_documents_read_published_official"
  ON public.rag_documents
  FOR SELECT
  TO authenticated
  USING (
    scope = 'official'
    AND is_published = true
    AND (
      class_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.enrollments e
        WHERE e.class_id = rag_documents.class_id
          AND e.student_id = auth.uid()
      )
      OR EXISTS (
        SELECT 1 FROM public.classes c
        WHERE c.id = rag_documents.class_id
          AND c.teacher_id = auth.uid()
      )
      OR EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid() AND p.role = 'admin'
      )
    )
  );

-- 6. RLS Policies for rag_chunks (inherits access strictly from parent rag_documents)
DROP POLICY IF EXISTS "rag_chunks_select_authorized" ON public.rag_chunks;
CREATE POLICY "rag_chunks_select_authorized"
  ON public.rag_chunks
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.rag_documents d
      WHERE d.id = rag_chunks.document_id
    )
  );

DROP POLICY IF EXISTS "rag_chunks_owner_write" ON public.rag_chunks;
CREATE POLICY "rag_chunks_owner_write"
  ON public.rag_chunks
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.rag_documents d
      WHERE d.id = rag_chunks.document_id
        AND d.uploader_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rag_documents d
      WHERE d.id = rag_chunks.document_id
        AND d.uploader_id = auth.uid()
    )
  );

-- 7. Vector Similarity Search RPC (SECURITY INVOKER so RLS is strictly enforced)
CREATE OR REPLACE FUNCTION public.match_rag_chunks(
  query_embedding vector(768),
  match_count INT DEFAULT 6,
  filter_document_ids UUID[] DEFAULT NULL,
  filter_course_id UUID DEFAULT NULL,
  filter_class_id UUID DEFAULT NULL,
  include_personal BOOLEAN DEFAULT true,
  include_official BOOLEAN DEFAULT true
)
RETURNS TABLE (
  chunk_id UUID,
  document_id UUID,
  document_title TEXT,
  file_name TEXT,
  scope TEXT,
  chunk_index INT,
  page_number INT,
  content TEXT,
  similarity FLOAT
)
LANGUAGE plpgsql
SECURITY INVOKER
AS $$
BEGIN
  RETURN QUERY
  SELECT
    c.id AS chunk_id,
    c.document_id,
    d.title AS document_title,
    d.file_name,
    d.scope,
    c.chunk_index,
    c.page_number,
    c.content,
    (1 - (c.embedding <=> query_embedding))::FLOAT AS similarity
  FROM public.rag_chunks c
  JOIN public.rag_documents d ON d.id = c.document_id
  WHERE
    (filter_document_ids IS NULL OR c.document_id = ANY(filter_document_ids))
    AND (filter_course_id IS NULL OR d.course_id = filter_course_id)
    AND (filter_class_id IS NULL OR d.class_id = filter_class_id)
    AND (
      (include_personal AND d.scope = 'personal' AND d.uploader_id = auth.uid())
      OR
      (include_official AND d.scope = 'official' AND (d.is_published = true OR d.uploader_id = auth.uid()))
    )
  ORDER BY c.embedding <=> query_embedding
  LIMIT match_count;
END;
$$;
