-- ╔══════════════════════════════════════════════════════════════════════════╗
-- ║  AI-Powered Adaptive Learning Companion                                  ║
-- ║  Migration: Manual Question Management & Course-Based Quiz System        ║
-- ║  Run this in Supabase Dashboard → SQL Editor                             ║
-- ╚══════════════════════════════════════════════════════════════════════════╝
--
-- DESIGN & REUSE SUMMARY:
-- - Reuses `profiles` (auth.users extension) and `public.get_user_role()`
-- - Reuses & extends `topics`, `questions`, and `quiz_attempts` without breaking
--   any existing AI Practice, Notes-to-Quiz, or Classroom Quiz functionality.
-- - Adds `courses`, `subjects`, `question_options`, `question_answers`,
--   and `quiz_attempt_answers`.
-- - Enforces strict RLS so students NEVER access `question_answers` prior to
--   submitting a quiz (verified via `quiz_attempts` + `submit_course_quiz` RPC).
-- ══════════════════════════════════════════════════════════════════════════

-- ══════════════════════════════════════
-- 1. EXTEND ENUMS (NON-DESTRUCTIVE)
-- ══════════════════════════════════════

-- Support 'Normal' alongside existing 'Easy', 'Medium', 'Hard'
ALTER TYPE difficulty_level ADD VALUE IF NOT EXISTS 'Normal';

-- Support 'course' quiz type alongside 'self_practice', 'classroom'
ALTER TYPE quiz_type ADD VALUE IF NOT EXISTS 'course';

-- Question publication status enum ('Draft', 'Published')
DO $$ BEGIN
  CREATE TYPE question_status AS ENUM ('Draft', 'Published');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;


-- ══════════════════════════════════════
-- 2. COURSES TABLE (Entity 1)
-- ══════════════════════════════════════
-- Top-level academic courses (e.g., "B.Sc. in Computer Science", "Engineering Core")
-- Every course can have multiple subjects.
CREATE TABLE IF NOT EXISTS courses (
  id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_name TEXT NOT NULL UNIQUE,
  course_code TEXT UNIQUE,
  description TEXT DEFAULT '',
  icon        TEXT DEFAULT '🎓',
  is_active   BOOLEAN NOT NULL DEFAULT true,
  created_by  UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_courses_name ON courses(course_name);
CREATE INDEX IF NOT EXISTS idx_courses_created_by ON courses(created_by);

DROP TRIGGER IF EXISTS set_updated_at ON courses;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON courses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();


-- ══════════════════════════════════════
-- 3. SUBJECTS TABLE (Entity 2)
-- ══════════════════════════════════════
-- Every course can have multiple subjects.
CREATE TABLE IF NOT EXISTS subjects (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  course_id    UUID NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  subject_name TEXT NOT NULL,
  subject_code TEXT DEFAULT '',
  description  TEXT DEFAULT '',
  icon         TEXT DEFAULT '📘',
  created_by   UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(course_id, subject_name)
);

CREATE INDEX IF NOT EXISTS idx_subjects_course ON subjects(course_id);

DROP TRIGGER IF EXISTS set_updated_at ON subjects;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON subjects
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();


-- ══════════════════════════════════════
-- 4. TOPICS TABLE — REUSE & EXTEND (Entity 3)
-- ══════════════════════════════════════
-- Every subject can have multiple topics.
-- Existing rows in `topics` remain intact (subject_id is nullable for legacy global topics).
ALTER TABLE topics
  ADD COLUMN IF NOT EXISTS subject_id UUID REFERENCES subjects(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS description TEXT DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_topics_subject ON topics(subject_id);


-- ══════════════════════════════════════
-- 5. QUESTIONS TABLE — REUSE & EXTEND (Entity 4)
-- ══════════════════════════════════════
-- Every topic can have multiple questions.
-- Extended to support standalone Course/Topic manual questions:
--   - `quiz_id` made nullable so manual questions can belong directly to a `topic_id`
--   - `correct_answer` given a default of '' so manual questions can store their
--     protected answer exclusively in `question_answers` (hidden from students before submission)
--   - Added `topic_id`, `creator_id`, `difficulty`, `status`, `updated_at`
ALTER TABLE questions
  ALTER COLUMN quiz_id DROP NOT NULL,
  ALTER COLUMN correct_answer SET DEFAULT '';

ALTER TABLE questions
  ADD COLUMN IF NOT EXISTS topic_id   UUID REFERENCES topics(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS creator_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  ADD COLUMN IF NOT EXISTS difficulty difficulty_level NOT NULL DEFAULT 'Normal',
  ADD COLUMN IF NOT EXISTS status     question_status NOT NULL DEFAULT 'Draft',
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_questions_topic ON questions(topic_id);
CREATE INDEX IF NOT EXISTS idx_questions_creator ON questions(creator_id);
CREATE INDEX IF NOT EXISTS idx_questions_status ON questions(status);
CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions(difficulty);

DROP TRIGGER IF EXISTS set_updated_at ON questions;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON questions
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();


-- ══════════════════════════════════════
-- 6. QUESTION OPTIONS TABLE (Entity 5)
-- ══════════════════════════════════════
-- Every question has four MCQ options (A, B, C, D / indices 0..3).
CREATE TABLE IF NOT EXISTS question_options (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_id  UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  option_index INTEGER NOT NULL CHECK (option_index BETWEEN 0 AND 3),
  option_label CHAR(1) NOT NULL DEFAULT 'A' CHECK (option_label IN ('A', 'B', 'C', 'D')),
  option_text  TEXT NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(question_id, option_index),
  UNIQUE(question_id, option_label)
);

CREATE INDEX IF NOT EXISTS idx_question_options_question ON question_options(question_id);


-- ══════════════════════════════════════
-- 7. QUESTION ANSWERS TABLE (Entity 6)
-- ══════════════════════════════════════
-- Stores the single correct answer and explanation for each question in a
-- separate, strictly RLS-protected table so students CANNOT read answers before submitting.
CREATE TABLE IF NOT EXISTS question_answers (
  id                UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  question_id       UUID NOT NULL UNIQUE REFERENCES questions(id) ON DELETE CASCADE,
  correct_option_id UUID REFERENCES question_options(id) ON DELETE SET NULL,
  correct_answer    TEXT NOT NULL,
  explanation       TEXT DEFAULT '',
  created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_question_answers_question ON question_answers(question_id);

DROP TRIGGER IF EXISTS set_updated_at ON question_answers;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON question_answers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();


-- ══════════════════════════════════════
-- 8. QUIZ ATTEMPTS — REUSE & EXTEND (Entity 7)
-- ══════════════════════════════════════
-- Links attempts optionally to course_id, subject_id, and topic_id for course-based quizzes.
ALTER TABLE quiz_attempts
  ADD COLUMN IF NOT EXISTS course_id  UUID REFERENCES courses(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS subject_id UUID REFERENCES subjects(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS topic_id   UUID REFERENCES topics(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_attempts_course ON quiz_attempts(course_id);
CREATE INDEX IF NOT EXISTS idx_attempts_subject ON quiz_attempts(subject_id);
CREATE INDEX IF NOT EXISTS idx_attempts_topic_id ON quiz_attempts(topic_id);


-- ══════════════════════════════════════
-- 9. QUIZ ATTEMPT ANSWERS TABLE (Entity 8)
-- ══════════════════════════════════════
-- Normalized per-question response record for every quiz attempt.
CREATE TABLE IF NOT EXISTS quiz_attempt_answers (
  id                 UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  attempt_id         UUID NOT NULL REFERENCES quiz_attempts(id) ON DELETE CASCADE,
  question_id        UUID NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  selected_option_id UUID REFERENCES question_options(id) ON DELETE SET NULL,
  selected_answer    TEXT DEFAULT '',
  is_correct         BOOLEAN NOT NULL DEFAULT false,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_attempt_answers_attempt ON quiz_attempt_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_attempt_answers_question ON quiz_attempt_answers(question_id);


-- ══════════════════════════════════════════════════════════════════════════
-- 10. VALIDATION FUNCTION: Enforce 4 Options & 1 Answer on Publish
-- ══════════════════════════════════════════════════════════════════════════
-- Ensures a manual question (where topic_id IS NOT NULL) cannot be set to
-- 'Published' unless it has exactly 4 options in `question_options` and
-- 1 answer record in `question_answers`.
CREATE OR REPLACE FUNCTION public.validate_question_before_publish()
RETURNS TRIGGER AS $$
DECLARE
  v_option_count INTEGER;
  v_answer_exists BOOLEAN;
BEGIN
  -- Only enforce on course/manual questions when transitioning to or saving as 'Published'
  IF NEW.topic_id IS NOT NULL AND NEW.status = 'Published' THEN
    SELECT COUNT(*) INTO v_option_count
    FROM public.question_options
    WHERE question_id = NEW.id;

    IF v_option_count <> 4 THEN
      RAISE EXCEPTION 'A published question must have exactly 4 options (currently has %).', v_option_count;
    END IF;

    SELECT EXISTS (
      SELECT 1 FROM public.question_answers WHERE question_id = NEW.id
    ) INTO v_answer_exists;

    IF NOT v_answer_exists THEN
      RAISE EXCEPTION 'A published question must have a correct answer record in question_answers.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS check_question_publish_ready ON questions;
CREATE TRIGGER check_question_publish_ready
  BEFORE UPDATE OF status ON questions
  FOR EACH ROW EXECUTE FUNCTION public.validate_question_before_publish();


-- ══════════════════════════════════════════════════════════════════════════
-- 11. ROW LEVEL SECURITY (RLS) POLICIES
-- ══════════════════════════════════════════════════════════════════════════
-- Rules:
-- - Admin can manage all records.
-- - Teachers can manage their own questions (and create/update course taxonomy).
-- - Students can only access published questions.
-- - Students must NEVER access `question_answers` before submitting a quiz.

ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;
ALTER TABLE topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE question_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_attempt_answers ENABLE ROW LEVEL SECURITY;

-- ──────────────────────────────────────
-- 11a. COURSES RLS
-- ──────────────────────────────────────
DROP POLICY IF EXISTS "Courses: anyone can read" ON courses;
CREATE POLICY "Courses: anyone can read"
  ON courses FOR SELECT
  USING (is_active = true OR public.get_user_role() IN ('admin', 'teacher'));

DROP POLICY IF EXISTS "Courses: admin and teacher can insert" ON courses;
CREATE POLICY "Courses: admin and teacher can insert"
  ON courses FOR INSERT
  WITH CHECK (public.get_user_role() IN ('admin', 'teacher'));

DROP POLICY IF EXISTS "Courses: admin or creator teacher can update" ON courses;
CREATE POLICY "Courses: admin or creator teacher can update"
  ON courses FOR UPDATE
  USING (
    public.get_user_role() = 'admin'
    OR (public.get_user_role() = 'teacher' AND (created_by = auth.uid() OR created_by IS NULL))
  );

DROP POLICY IF EXISTS "Courses: admin or creator teacher can delete" ON courses;
CREATE POLICY "Courses: admin or creator teacher can delete"
  ON courses FOR DELETE
  USING (
    public.get_user_role() = 'admin'
    OR (public.get_user_role() = 'teacher' AND created_by = auth.uid())
  );

-- ──────────────────────────────────────
-- 11b. SUBJECTS RLS
-- ──────────────────────────────────────
DROP POLICY IF EXISTS "Subjects: anyone can read" ON subjects;
CREATE POLICY "Subjects: anyone can read"
  ON subjects FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Subjects: admin and teacher can insert" ON subjects;
CREATE POLICY "Subjects: admin and teacher can insert"
  ON subjects FOR INSERT
  WITH CHECK (public.get_user_role() IN ('admin', 'teacher'));

DROP POLICY IF EXISTS "Subjects: admin or creator teacher can update" ON subjects;
CREATE POLICY "Subjects: admin or creator teacher can update"
  ON subjects FOR UPDATE
  USING (
    public.get_user_role() = 'admin'
    OR (public.get_user_role() = 'teacher' AND (created_by = auth.uid() OR created_by IS NULL))
  );

DROP POLICY IF EXISTS "Subjects: admin or creator teacher can delete" ON subjects;
CREATE POLICY "Subjects: admin or creator teacher can delete"
  ON subjects FOR DELETE
  USING (
    public.get_user_role() = 'admin'
    OR (public.get_user_role() = 'teacher' AND created_by = auth.uid())
  );

-- ──────────────────────────────────────
-- 11c. TOPICS RLS (Preserves Admin + allows Teachers to manage course topics)
-- ──────────────────────────────────────
DROP POLICY IF EXISTS "Topics: teacher can insert course topics" ON topics;
CREATE POLICY "Topics: teacher can insert course topics"
  ON topics FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'teacher'
    AND created_by = auth.uid()
  );

DROP POLICY IF EXISTS "Topics: teacher can update own course topics" ON topics;
CREATE POLICY "Topics: teacher can update own course topics"
  ON topics FOR UPDATE
  USING (
    public.get_user_role() = 'teacher'
    AND created_by = auth.uid()
  );

DROP POLICY IF EXISTS "Topics: teacher can delete own course topics" ON topics;
CREATE POLICY "Topics: teacher can delete own course topics"
  ON topics FOR DELETE
  USING (
    public.get_user_role() = 'teacher'
    AND created_by = auth.uid()
  );

-- ──────────────────────────────────────
-- 11d. QUESTIONS RLS
-- ──────────────────────────────────────
-- 1) Admin can manage all questions
DROP POLICY IF EXISTS "Questions: admin full access" ON questions;
CREATE POLICY "Questions: admin full access"
  ON questions FOR ALL
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');

-- 2) Teachers can view, insert, update, and delete their own manual questions
DROP POLICY IF EXISTS "Questions: teacher sees own" ON questions;
CREATE POLICY "Questions: teacher sees own"
  ON questions FOR SELECT
  USING (
    public.get_user_role() = 'teacher'
    AND creator_id = auth.uid()
  );

DROP POLICY IF EXISTS "Questions: teacher can insert own" ON questions;
CREATE POLICY "Questions: teacher can insert own"
  ON questions FOR INSERT
  WITH CHECK (
    public.get_user_role() = 'teacher'
    AND creator_id = auth.uid()
  );

DROP POLICY IF EXISTS "Questions: teacher can update own" ON questions;
CREATE POLICY "Questions: teacher can update own"
  ON questions FOR UPDATE
  USING (
    public.get_user_role() = 'teacher'
    AND creator_id = auth.uid()
  )
  WITH CHECK (
    public.get_user_role() = 'teacher'
    AND creator_id = auth.uid()
  );

DROP POLICY IF EXISTS "Questions: teacher can delete own" ON questions;
CREATE POLICY "Questions: teacher can delete own"
  ON questions FOR DELETE
  USING (
    public.get_user_role() = 'teacher'
    AND creator_id = auth.uid()
  );

-- 3) Students can ONLY access Published course questions (plus existing viewable quiz questions)
DROP POLICY IF EXISTS "Questions: student sees published course questions" ON questions;
CREATE POLICY "Questions: student sees published course questions"
  ON questions FOR SELECT
  USING (
    topic_id IS NOT NULL
    AND status = 'Published'
  );

-- ──────────────────────────────────────
-- 11e. QUESTION OPTIONS RLS
-- ──────────────────────────────────────
-- Admin full access
DROP POLICY IF EXISTS "Question Options: admin full access" ON question_options;
CREATE POLICY "Question Options: admin full access"
  ON question_options FOR ALL
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');

-- Teachers can manage options for their own questions
DROP POLICY IF EXISTS "Question Options: teacher manage own" ON question_options;
CREATE POLICY "Question Options: teacher manage own"
  ON question_options FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_options.question_id
        AND q.creator_id = auth.uid()
        AND public.get_user_role() = 'teacher'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_options.question_id
        AND q.creator_id = auth.uid()
        AND public.get_user_role() = 'teacher'
    )
  );

-- Students (and Teachers) can read options ONLY if the parent question is Published
DROP POLICY IF EXISTS "Question Options: read published" ON question_options;
CREATE POLICY "Question Options: read published"
  ON question_options FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_options.question_id
        AND q.status = 'Published'
    )
  );

-- ──────────────────────────────────────
-- 11f. QUESTION ANSWERS RLS (CRITICAL SECURITY)
-- ──────────────────────────────────────
-- Students must NEVER access correct answers before submitting a quiz!
-- 1) Admin has full access to all answers
DROP POLICY IF EXISTS "Question Answers: admin full access" ON question_answers;
CREATE POLICY "Question Answers: admin full access"
  ON question_answers FOR ALL
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');

-- 2) Teachers can manage answers for their own questions
DROP POLICY IF EXISTS "Question Answers: teacher manage own" ON question_answers;
CREATE POLICY "Question Answers: teacher manage own"
  ON question_answers FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_answers.question_id
        AND q.creator_id = auth.uid()
        AND public.get_user_role() = 'teacher'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = question_answers.question_id
        AND q.creator_id = auth.uid()
        AND public.get_user_role() = 'teacher'
    )
  );

-- 3) Students can ONLY read a question's answer AFTER they have submitted a quiz attempt
--    containing that question in `quiz_attempt_answers`!
DROP POLICY IF EXISTS "Question Answers: student read only after submission" ON question_answers;
CREATE POLICY "Question Answers: student read only after submission"
  ON question_answers FOR SELECT
  USING (
    public.get_user_role() = 'student'
    AND EXISTS (
      SELECT 1
      FROM public.quiz_attempt_answers qaa
      JOIN public.quiz_attempts qa ON qa.id = qaa.attempt_id
      WHERE qaa.question_id = question_answers.question_id
        AND qa.student_id = auth.uid()
    )
  );

-- ──────────────────────────────────────
-- 11g. QUIZ ATTEMPTS & QUIZ ATTEMPT ANSWERS RLS
-- ──────────────────────────────────────
-- Allow students to update strong_areas / weak_areas on their own quiz_attempts
DROP POLICY IF EXISTS "Attempts: student can update own" ON quiz_attempts;
CREATE POLICY "Attempts: student can update own"
  ON quiz_attempts FOR UPDATE
  USING (student_id = auth.uid())
  WITH CHECK (student_id = auth.uid());

-- Students can view their own attempt answers
DROP POLICY IF EXISTS "Attempt Answers: student sees own" ON quiz_attempt_answers;
CREATE POLICY "Attempt Answers: student sees own"
  ON quiz_attempt_answers FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.quiz_attempts qa
      WHERE qa.id = quiz_attempt_answers.attempt_id
        AND qa.student_id = auth.uid()
    )
  );

-- Students can insert their own attempt answers
DROP POLICY IF EXISTS "Attempt Answers: student inserts own" ON quiz_attempt_answers;
CREATE POLICY "Attempt Answers: student inserts own"
  ON quiz_attempt_answers FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.quiz_attempts qa
      WHERE qa.id = quiz_attempt_answers.attempt_id
        AND qa.student_id = auth.uid()
    )
  );

-- Teachers can view attempt answers for questions they created
DROP POLICY IF EXISTS "Attempt Answers: teacher sees for own questions" ON quiz_attempt_answers;
CREATE POLICY "Attempt Answers: teacher sees for own questions"
  ON quiz_attempt_answers FOR SELECT
  USING (
    public.get_user_role() = 'teacher'
    AND EXISTS (
      SELECT 1 FROM public.questions q
      WHERE q.id = quiz_attempt_answers.question_id
        AND q.creator_id = auth.uid()
    )
  );

-- Admin can view & manage all attempt answers
DROP POLICY IF EXISTS "Attempt Answers: admin full access" ON quiz_attempt_answers;
CREATE POLICY "Attempt Answers: admin full access"
  ON quiz_attempt_answers FOR ALL
  USING (public.get_user_role() = 'admin')
  WITH CHECK (public.get_user_role() = 'admin');


-- ══════════════════════════════════════════════════════════════════════════
-- 12. SECURE RPCs: Atomic Question Saving & Server-Side Quiz Grading
-- ══════════════════════════════════════════════════════════════════════════

-- ──────────────────────────────────────────────────────────────────────────
-- 12a. RPC: `upsert_manual_question`
-- Allows a Teacher or Admin to atomically create or update a question along
-- with its 4 `question_options` and 1 `question_answers` row in a single call.
-- ──────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.upsert_manual_question(
  p_question_id    UUID DEFAULT NULL,
  p_topic_id       UUID DEFAULT NULL,
  p_question_text  TEXT DEFAULT '',
  p_difficulty     difficulty_level DEFAULT 'Normal',
  p_status         question_status DEFAULT 'Draft',
  p_subtopic       TEXT DEFAULT '',
  p_options        JSONB DEFAULT '[]'::JSONB,  -- Array of 4 strings: ["Opt A", "Opt B", "Opt C", "Opt D"]
  p_correct_index  INTEGER DEFAULT 0,          -- 0, 1, 2, or 3
  p_explanation    TEXT DEFAULT ''
)
RETURNS UUID AS $$
DECLARE
  v_user_id       UUID := auth.uid();
  v_role          user_role := public.get_user_role();
  v_question_id   UUID;
  v_opt_text      TEXT;
  v_opt_id        UUID;
  v_correct_opt_id UUID;
  v_correct_text  TEXT;
  v_labels        CHAR(1)[] := ARRAY['A', 'B', 'C', 'D'];
  i               INTEGER;
BEGIN
  IF v_user_id IS NULL OR v_role NOT IN ('teacher', 'admin') THEN
    RAISE EXCEPTION 'Unauthorized: Only teachers and admins can manage manual questions.';
  END IF;

  IF jsonb_array_length(p_options) <> 4 THEN
    RAISE EXCEPTION 'Exactly 4 options are required.';
  END IF;

  IF p_correct_index < 0 OR p_correct_index > 3 THEN
    RAISE EXCEPTION 'Correct option index must be between 0 and 3.';
  END IF;

  v_correct_text := p_options->>p_correct_index;

  -- Insert or Update Question (start as Draft during option setup so publish trigger passes)
  IF p_question_id IS NULL THEN
    INSERT INTO public.questions (
      topic_id, creator_id, question_text, options, correct_answer,
      explanation, subtopic, difficulty, status
    )
    VALUES (
      p_topic_id, v_user_id, p_question_text, p_options, '',
      '', p_subtopic, p_difficulty, 'Draft'
    )
    RETURNING id INTO v_question_id;
  ELSE
    -- Verify ownership if teacher
    IF v_role = 'teacher' AND NOT EXISTS (
      SELECT 1 FROM public.questions WHERE id = p_question_id AND creator_id = v_user_id
    ) THEN
      RAISE EXCEPTION 'Unauthorized: Teachers can only edit their own questions.';
    END IF;

    UPDATE public.questions
    SET topic_id       = COALESCE(p_topic_id, topic_id),
        question_text  = p_question_text,
        options        = p_options,
        subtopic       = p_subtopic,
        difficulty     = p_difficulty,
        status         = 'Draft',
        updated_at     = now()
    WHERE id = p_question_id
    RETURNING id INTO v_question_id;

    -- Clear old options to replace cleanly
    DELETE FROM public.question_options WHERE question_id = v_question_id;
  END IF;

  -- Insert the 4 MCQ options
  FOR i IN 0..3 LOOP
    v_opt_text := p_options->>i;
    INSERT INTO public.question_options (question_id, option_index, option_label, option_text)
    VALUES (v_question_id, i, v_labels[i + 1], v_opt_text)
    RETURNING id INTO v_opt_id;

    IF i = p_correct_index THEN
      v_correct_opt_id := v_opt_id;
    END IF;
  END LOOP;

  -- Upsert the protected answer & explanation in `question_answers`
  INSERT INTO public.question_answers (question_id, correct_option_id, correct_answer, explanation)
  VALUES (v_question_id, v_correct_opt_id, v_correct_text, p_explanation)
  ON CONFLICT (question_id) DO UPDATE
    SET correct_option_id = EXCLUDED.correct_option_id,
        correct_answer    = EXCLUDED.correct_answer,
        explanation       = EXCLUDED.explanation,
        updated_at        = now();

  -- If final status is 'Published', update status now that 4 options + 1 answer exist
  IF p_status = 'Published' THEN
    UPDATE public.questions
    SET status = 'Published', updated_at = now()
    WHERE id = v_question_id;
  END IF;

  RETURN v_question_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.upsert_manual_question(UUID, UUID, TEXT, difficulty_level, question_status, TEXT, JSONB, INTEGER, TEXT) TO authenticated;


-- ──────────────────────────────────────────────────────────────────────────
-- 12b. RPC: `submit_course_quiz`
-- Grades a student's course-based quiz on the server so the student NEVER
-- accesses `question_answers` before submission.
-- Inserts into `quiz_attempts` AND `quiz_attempt_answers`, then returns the
-- graded attempt summary + unlocked answers & explanations for review.
-- ──────────────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.submit_course_quiz(
  p_course_id    UUID DEFAULT NULL,
  p_subject_id   UUID DEFAULT NULL,
  p_topic_id     UUID DEFAULT NULL,
  p_difficulty   TEXT DEFAULT 'Normal',
  p_time_taken   INTEGER DEFAULT 0,
  p_auto_submit  BOOLEAN DEFAULT false,
  p_responses    JSONB DEFAULT '[]'::JSONB
  -- Format of p_responses:
  -- [{ "question_id": "uuid", "selected_option_id": "uuid", "selected_answer": "Option text" }, ...]
)
RETURNS JSONB AS $$
DECLARE
  v_student_id    UUID := auth.uid();
  v_attempt_id    UUID;
  v_total         INTEGER := jsonb_array_length(p_responses);
  v_score         INTEGER := 0;
  v_percentage    NUMERIC(5,2) := 0;
  v_item          JSONB;
  v_q_id          UUID;
  v_sel_opt_id    UUID;
  v_sel_ans       TEXT;
  v_corr_opt_id   UUID;
  v_corr_ans      TEXT;
  v_explanation   TEXT;
  v_q_text        TEXT;
  v_q_subtopic    TEXT;
  v_q_options     JSONB;
  v_is_correct    BOOLEAN;
  v_topic_name    TEXT := '';
  v_subject_name  TEXT := '';
  v_course_name   TEXT := '';
  v_answers_map   JSONB := '{}'::JSONB;
  v_questions_arr JSONB := '[]'::JSONB;
  v_idx           INTEGER := 0;
BEGIN
  IF v_student_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to submit a quiz.';
  END IF;

  IF v_total = 0 THEN
    RAISE EXCEPTION 'Cannot submit an empty quiz.';
  END IF;

  -- Lookup names for denormalized history display
  IF p_topic_id IS NOT NULL THEN
    SELECT topic_name INTO v_topic_name FROM public.topics WHERE id = p_topic_id;
  END IF;
  IF p_subject_id IS NOT NULL THEN
    SELECT subject_name INTO v_subject_name FROM public.subjects WHERE id = p_subject_id;
  END IF;
  IF p_course_id IS NOT NULL THEN
    SELECT course_name INTO v_course_name FROM public.courses WHERE id = p_course_id;
  END IF;

  -- 1. Create initial quiz_attempts row
  INSERT INTO public.quiz_attempts (
    student_id, course_id, subject_id, topic_id,
    score, total, percentage, time_taken, auto_submit,
    topic, subtopic, field, difficulty, quiz_type
  )
  VALUES (
    v_student_id, p_course_id, p_subject_id, p_topic_id,
    0, v_total, 0, p_time_taken, p_auto_submit,
    COALESCE(NULLIF(v_topic_name, ''), NULLIF(v_subject_name, ''), 'Course Quiz'),
    COALESCE(NULLIF(v_subject_name, ''), v_course_name),
    COALESCE(NULLIF(v_course_name, ''), 'Course'),
    p_difficulty,
    'course'
  )
  RETURNING id INTO v_attempt_id;

  -- 2. Grade each question against `question_answers` and insert `quiz_attempt_answers`
  FOR v_item IN SELECT * FROM jsonb_array_elements(p_responses) LOOP
    v_q_id       := (v_item->>'question_id')::UUID;
    v_sel_opt_id := NULLIF(v_item->>'selected_option_id', '')::UUID;
    v_sel_ans    := COALESCE(v_item->>'selected_answer', '');

    SELECT qa.correct_option_id, qa.correct_answer, qa.explanation,
           q.question_text, COALESCE(NULLIF(q.subtopic, ''), v_topic_name, 'General'),
           COALESCE(
             (SELECT jsonb_agg(qo.option_text ORDER BY qo.option_index)
              FROM public.question_options qo WHERE qo.question_id = q.id),
             q.options
           )
    INTO v_corr_opt_id, v_corr_ans, v_explanation, v_q_text, v_q_subtopic, v_q_options
    FROM public.questions q
    JOIN public.question_answers qa ON qa.question_id = q.id
    WHERE q.id = v_q_id;

    v_is_correct := (
      (v_sel_opt_id IS NOT NULL AND v_sel_opt_id = v_corr_opt_id)
      OR (v_sel_ans <> '' AND v_sel_ans = v_corr_ans)
    );

    IF v_is_correct THEN
      v_score := v_score + 1;
    END IF;

    INSERT INTO public.quiz_attempt_answers (
      attempt_id, question_id, selected_option_id, selected_answer, is_correct
    )
    VALUES (
      v_attempt_id, v_q_id, v_sel_opt_id, v_sel_ans, COALESCE(v_is_correct, false)
    );

    -- Build archival snapshot for existing ResultCard / QuizReview components
    v_answers_map := v_answers_map || jsonb_build_object(v_idx::TEXT, v_sel_ans);
    v_questions_arr := v_questions_arr || jsonb_build_array(
      jsonb_build_object(
        'id', v_q_id,
        'question', v_q_text,
        'question_text', v_q_text,
        'options', v_q_options,
        'answer', v_corr_ans,
        'correct_answer', v_corr_ans,
        'explanation', v_explanation,
        'subtopic', v_q_subtopic
      )
    );

    v_idx := v_idx + 1;
  END LOOP;

  v_percentage := ROUND((v_score::NUMERIC / v_total::NUMERIC) * 100, 2);

  -- 3. Update quiz_attempts with final score and archival review data
  UPDATE public.quiz_attempts
  SET score      = v_score,
      percentage = v_percentage,
      answers    = v_answers_map,
      questions  = v_questions_arr
  WHERE id = v_attempt_id;

  RETURN jsonb_build_object(
    'attempt_id', v_attempt_id,
    'score', v_score,
    'total', v_total,
    'percentage', v_percentage,
    'questions', v_questions_arr,
    'answers', v_answers_map
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.submit_course_quiz(UUID, UUID, UUID, TEXT, INTEGER, BOOLEAN, JSONB) TO authenticated;


-- ══════════════════════════════════════════════════════════════════════════
-- 13. SEED DATA: Default Courses, Subjects & Linked Topics
-- ══════════════════════════════════════════════════════════════════════════
INSERT INTO courses (course_name, course_code, description, icon) VALUES
  ('Computer Science & Engineering', 'CSE-101', 'Core computing, algorithms, databases, and software engineering', '💻'),
  ('Physical & Natural Sciences',    'SCI-101', 'Physics, Chemistry, and Biological sciences', '🔬'),
  ('Mathematics & Data Analytics',   'MTH-101', 'Pure mathematics, statistics, machine learning, and data science', '📐'),
  ('Humanities & Social Sciences',   'HUM-101', 'History, Geography, Economics, and Psychology', '🌍')
ON CONFLICT (course_name) DO NOTHING;

-- Subjects under Computer Science & Engineering
INSERT INTO subjects (course_id, subject_name, subject_code, icon)
SELECT c.id, s.name, s.code, s.icon
FROM courses c,
  (VALUES
    ('Core Computer Science', 'CS-201', '💻'),
    ('Full-Stack Web Development', 'CS-202', '🌐')
  ) AS s(name, code, icon)
WHERE c.course_name = 'Computer Science & Engineering'
ON CONFLICT (course_id, subject_name) DO NOTHING;

-- Subjects under Physical & Natural Sciences
INSERT INTO subjects (course_id, subject_name, subject_code, icon)
SELECT c.id, s.name, s.code, s.icon
FROM courses c,
  (VALUES
    ('General Physics', 'PHY-101', '🔭'),
    ('General Chemistry', 'CHM-101', '⚗️'),
    ('Biological Sciences', 'BIO-101', '🧬')
  ) AS s(name, code, icon)
WHERE c.course_name = 'Physical & Natural Sciences'
ON CONFLICT (course_id, subject_name) DO NOTHING;

-- Subjects under Mathematics & Data Analytics
INSERT INTO subjects (course_id, subject_name, subject_code, icon)
SELECT c.id, s.name, s.code, s.icon
FROM courses c,
  (VALUES
    ('Pure & Applied Mathematics', 'MTH-201', '📐'),
    ('Artificial Intelligence & ML', 'AI-301', '🤖'),
    ('Data Science & Analytics', 'DS-302', '📊')
  ) AS s(name, code, icon)
WHERE c.course_name = 'Mathematics & Data Analytics'
ON CONFLICT (course_id, subject_name) DO NOTHING;

-- Subjects under Humanities & Social Sciences
INSERT INTO subjects (course_id, subject_name, subject_code, icon)
SELECT c.id, s.name, s.code, s.icon
FROM courses c,
  (VALUES
    ('World History & Civilization', 'HIS-101', '🏛️'),
    ('Geography & Environment', 'GEO-101', '🌍'),
    ('Economics & Finance', 'ECO-101', '💰'),
    ('Human Psychology', 'PSY-101', '🧠')
  ) AS s(name, code, icon)
WHERE c.course_name = 'Humanities & Social Sciences'
ON CONFLICT (course_id, subject_name) DO NOTHING;

-- Link existing Topics to the newly created Subjects automatically
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'Core Computer Science' LIMIT 1) WHERE topic_name = 'Computer Science' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'Full-Stack Web Development' LIMIT 1) WHERE topic_name = 'Web Development' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'General Physics' LIMIT 1) WHERE topic_name = 'Physics' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'General Chemistry' LIMIT 1) WHERE topic_name = 'Chemistry' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'Biological Sciences' LIMIT 1) WHERE topic_name = 'Biology' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'Pure & Applied Mathematics' LIMIT 1) WHERE topic_name = 'Mathematics' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'Artificial Intelligence & ML' LIMIT 1) WHERE topic_name = 'Machine Learning' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'Data Science & Analytics' LIMIT 1) WHERE topic_name = 'Data Science' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'World History & Civilization' LIMIT 1) WHERE topic_name = 'History' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'Geography & Environment' LIMIT 1) WHERE topic_name = 'Geography' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'Economics & Finance' LIMIT 1) WHERE topic_name = 'Economics' AND subject_id IS NULL;
UPDATE topics SET subject_id = (SELECT id FROM subjects WHERE subject_name = 'Human Psychology' LIMIT 1) WHERE topic_name = 'Psychology' AND subject_id IS NULL;

-- ══════════════════════════════════════════════════════════════════════════
-- MIGRATION COMPLETE!
-- ══════════════════════════════════════════════════════════════════════════

