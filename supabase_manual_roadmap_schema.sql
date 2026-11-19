-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  AI-Powered Adaptive Learning Companion                                  ║
-- ║  Migration: Teacher-Created Manual Course Roadmap System                 ║
-- ║  Run this in Supabase Dashboard → SQL Editor                             ║
-- ╚══════════════════════════════════════════════════════════════════════════╝
--
-- STRICT SEPARATION GUARANTEE:
-- - Does NOT modify, drop, or touch the existing `roadmaps` table used by
--   System A (AI-Personalized Roadmaps).
-- - Reuses existing `courses`, `profiles`, `public.get_user_role()`, and
--   `public.update_updated_at()`.
-- - Creates 3 dedicated tables for System B (Manual Course Roadmaps):
--     1. `course_roadmaps`
--     2. `roadmap_steps`
--     3. `roadmap_step_progress`
-- ══════════════════════════════════════════════════════════════════════════

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ══════════════════════════════════════════════════════════════════════════
-- 1. TABLE: course_roadmaps
-- ══════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.course_roadmaps (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id    UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  teacher_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title        TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  description  TEXT NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT false,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_course_roadmaps_course_id ON public.course_roadmaps(course_id);
CREATE INDEX IF NOT EXISTS idx_course_roadmaps_teacher_id ON public.course_roadmaps(teacher_id);
CREATE INDEX IF NOT EXISTS idx_course_roadmaps_is_published ON public.course_roadmaps(is_published);

DROP TRIGGER IF EXISTS set_updated_at ON public.course_roadmaps;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.course_roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();


-- ══════════════════════════════════════════════════════════════════════════
-- 2. TABLE: roadmap_steps
-- ══════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.roadmap_steps (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  roadmap_id  UUID NOT NULL REFERENCES public.course_roadmaps(id) ON DELETE CASCADE,
  title       TEXT NOT NULL CHECK (char_length(trim(title)) > 0),
  description TEXT NOT NULL CHECK (char_length(trim(description)) > 0),
  youtube_url TEXT DEFAULT NULL,
  step_order  INTEGER NOT NULL DEFAULT 1 CHECK (step_order >= 1),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_roadmap_steps_roadmap_id ON public.roadmap_steps(roadmap_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_steps_order ON public.roadmap_steps(roadmap_id, step_order);

DROP TRIGGER IF EXISTS set_updated_at ON public.roadmap_steps;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.roadmap_steps
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();


-- ══════════════════════════════════════════════════════════════════════════
-- 3. TABLE: roadmap_step_progress
-- ══════════════════════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS public.roadmap_step_progress (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id   UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  step_id      UUID NOT NULL REFERENCES public.roadmap_steps(id) ON DELETE CASCADE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ DEFAULT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(student_id, step_id)
);

CREATE INDEX IF NOT EXISTS idx_roadmap_step_progress_student_id ON public.roadmap_step_progress(student_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_step_progress_step_id ON public.roadmap_step_progress(step_id);

DROP TRIGGER IF EXISTS set_updated_at ON public.roadmap_step_progress;
CREATE TRIGGER set_updated_at
  BEFORE UPDATE ON public.roadmap_step_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();


-- ══════════════════════════════════════════════════════════════════════════
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- ══════════════════════════════════════════════════════════════════════════
ALTER TABLE public.course_roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_step_progress ENABLE ROW LEVEL SECURITY;

-- ──────────────────────────────────────────────────────────────────────────
-- 4a. course_roadmaps RLS
-- ──────────────────────────────────────────────────────────────────────────

-- Admin full access
DROP POLICY IF EXISTS "Course Roadmaps: admin full access" ON public.course_roadmaps;
CREATE POLICY "Course Roadmaps: admin full access"
  ON public.course_roadmaps FOR ALL
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');

-- Teachers can view their own roadmaps (Draft or Published)
DROP POLICY IF EXISTS "Course Roadmaps: teacher sees own" ON public.course_roadmaps;
CREATE POLICY "Course Roadmaps: teacher sees own"
  ON public.course_roadmaps FOR SELECT
  USING (
    public.get_user_role() = 'teacher'
    AND teacher_id = auth.uid()
  );

-- Teachers can create roadmaps only as themselves for valid active courses
DROP POLICY IF EXISTS "Course Roadmaps: teacher can insert own" ON public.course_roadmaps;
CREATE POLICY "Course Roadmaps: teacher can insert own"
  ON public.course_roadmaps FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'teacher'
    AND teacher_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_roadmaps.course_id
        AND (c.is_active = true OR c.created_by = auth.uid() OR c.created_by IS NULL)
    )
  );

-- Teachers can update only their own roadmaps
DROP POLICY IF EXISTS "Course Roadmaps: teacher can update own" ON public.course_roadmaps;
CREATE POLICY "Course Roadmaps: teacher can update own"
  ON public.course_roadmaps FOR UPDATE
  USING (
    public.get_user_role() = 'teacher'
    AND teacher_id = auth.uid()
  )
  WITH CHECK (
    public.get_user_role() = 'teacher'
    AND teacher_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_roadmaps.course_id
        AND (c.is_active = true OR c.created_by = auth.uid() OR c.created_by IS NULL)
    )
  );

-- Teachers can delete only their own roadmaps
DROP POLICY IF EXISTS "Course Roadmaps: teacher can delete own" ON public.course_roadmaps;
CREATE POLICY "Course Roadmaps: teacher can delete own"
  ON public.course_roadmaps FOR DELETE
  USING (
    public.get_user_role() = 'teacher'
    AND teacher_id = auth.uid()
  );

-- Students (and authenticated users) can view published roadmaps for active courses
DROP POLICY IF EXISTS "Course Roadmaps: students view published" ON public.course_roadmaps;
CREATE POLICY "Course Roadmaps: students view published"
  ON public.course_roadmaps FOR SELECT
  USING (
    is_published = true
    AND EXISTS (
      SELECT 1 FROM public.courses c
      WHERE c.id = course_roadmaps.course_id
        AND c.is_active = true
    )
  );


-- ──────────────────────────────────────────────────────────────────────────
-- 4b. roadmap_steps RLS
-- ──────────────────────────────────────────────────────────────────────────

-- Admin full access
DROP POLICY IF EXISTS "Roadmap Steps: admin full access" ON public.roadmap_steps;
CREATE POLICY "Roadmap Steps: admin full access"
  ON public.roadmap_steps FOR ALL
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');

-- Teachers can view, insert, update, and delete steps belonging to their own roadmaps
DROP POLICY IF EXISTS "Roadmap Steps: teacher manage own" ON public.roadmap_steps;
CREATE POLICY "Roadmap Steps: teacher manage own"
  ON public.roadmap_steps FOR ALL
  USING (
    public.get_user_role() = 'teacher'
    AND EXISTS (
      SELECT 1 FROM public.course_roadmaps cr
      WHERE cr.id = roadmap_steps.roadmap_id
        AND cr.teacher_id = auth.uid()
    )
  )
  WITH CHECK (
    public.get_user_role() = 'teacher'
    AND EXISTS (
      SELECT 1 FROM public.course_roadmaps cr
      WHERE cr.id = roadmap_steps.roadmap_id
        AND cr.teacher_id = auth.uid()
    )
  );

-- Students can view steps ONLY if the parent roadmap is published
DROP POLICY IF EXISTS "Roadmap Steps: students view published" ON public.roadmap_steps;
CREATE POLICY "Roadmap Steps: students view published"
  ON public.roadmap_steps FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.course_roadmaps cr
      JOIN public.courses c ON c.id = cr.course_id
      WHERE cr.id = roadmap_steps.roadmap_id
        AND cr.is_published = true
        AND c.is_active = true
    )
  );


-- ──────────────────────────────────────────────────────────────────────────
-- 4c. roadmap_step_progress RLS
-- ──────────────────────────────────────────────────────────────────────────

-- Admin full access
DROP POLICY IF EXISTS "Roadmap Step Progress: admin full access" ON public.roadmap_step_progress;
CREATE POLICY "Roadmap Step Progress: admin full access"
  ON public.roadmap_step_progress FOR ALL
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');

-- Students can view ONLY their own progress
DROP POLICY IF EXISTS "Roadmap Step Progress: student sees own" ON public.roadmap_step_progress;
CREATE POLICY "Roadmap Step Progress: student sees own"
  ON public.roadmap_step_progress FOR SELECT
  USING (
    student_id = auth.uid()
  );

-- Students can insert ONLY their own progress for steps belonging to published roadmaps
DROP POLICY IF EXISTS "Roadmap Step Progress: student inserts own" ON public.roadmap_step_progress;
CREATE POLICY "Roadmap Step Progress: student inserts own"
  ON public.roadmap_step_progress FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'student'
    AND student_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.roadmap_steps rs
      JOIN public.course_roadmaps cr ON cr.id = rs.roadmap_id
      WHERE rs.id = roadmap_step_progress.step_id
        AND cr.is_published = true
    )
  );

-- Students can update ONLY their own progress for steps belonging to published roadmaps
DROP POLICY IF EXISTS "Roadmap Step Progress: student updates own" ON public.roadmap_step_progress;
CREATE POLICY "Roadmap Step Progress: student updates own"
  ON public.roadmap_step_progress FOR UPDATE
  USING (
    public.get_user_role() = 'student'
    AND student_id = auth.uid()
  )
  WITH CHECK (
    public.get_user_role() = 'student'
    AND student_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.roadmap_steps rs
      JOIN public.course_roadmaps cr ON cr.id = rs.roadmap_id
      WHERE rs.id = roadmap_step_progress.step_id
        AND cr.is_published = true
    )
  );

-- Students can delete ONLY their own progress
DROP POLICY IF EXISTS "Roadmap Step Progress: student deletes own" ON public.roadmap_step_progress;
CREATE POLICY "Roadmap Step Progress: student deletes own"
  ON public.roadmap_step_progress FOR DELETE
  USING (
    public.get_user_role() = 'student'
    AND student_id = auth.uid()
  );

-- Teachers can read progress for steps belonging to their own roadmaps
DROP POLICY IF EXISTS "Roadmap Step Progress: teacher reads for own roadmaps" ON public.roadmap_step_progress;
CREATE POLICY "Roadmap Step Progress: teacher reads for own roadmaps"
  ON public.roadmap_step_progress FOR SELECT
  USING (
    public.get_user_role() = 'teacher'
    AND EXISTS (
      SELECT 1 FROM public.roadmap_steps rs
      JOIN public.course_roadmaps cr ON cr.id = rs.roadmap_id
      WHERE rs.id = roadmap_step_progress.step_id
        AND cr.teacher_id = auth.uid()
    )
  );

-- ══════════════════════════════════════════════════════════════════════════
-- MIGRATION COMPLETE!
-- ══════════════════════════════════════════════════════════════════════════
