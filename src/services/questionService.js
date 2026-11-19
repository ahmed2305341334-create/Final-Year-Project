import { supabase } from '../lib/supabase'

export async function getQuizQuestions(quizId) {
  const { data, error } = await supabase
    .from('questions')
    .select('*')
    .eq('quiz_id', quizId)
    .order('question_index', { ascending: true })
  if (error) { console.error('getQuizQuestions:', error.message); return [] }
  return data
}

export async function updateQuestion(questionId, updates) {
  const { data, error } = await supabase
    .from('questions')
    .update({
      question_text: updates.question_text,
      options: updates.options,
      correct_answer: updates.correct_answer,
      explanation: updates.explanation,
      subtopic: updates.subtopic || '',
    })
    .eq('id', questionId)
    .select()
    .single()
  if (error) { console.error('updateQuestion:', error.message); return null }
  return data
}

export async function deleteQuestion(questionId) {
  const { data, error } = await supabase
    .from('questions')
    .delete()
    .eq('id', questionId)
    .select('id')
  if (error) { console.error('deleteQuestion:', error.message); return false }
  return Array.isArray(data) && data.length > 0
}

// ══════════════════════════════════════════════════════════════════
// MANUAL & COURSE QUESTION BANK FUNCTIONS (Admin & Teacher)
// ══════════════════════════════════════════════════════════════════

/**
 * Fetch manual/course questions with options, answers, creator profile, and topic/subject/course taxonomy.
 * Admin sees all questions across all teachers; Teachers see their own + published.
 */
export async function getManualQuestions({ topicId = null, difficulty = null, status = null, creatorId = null } = {}) {
  let query = supabase
    .from('questions')
    .select(`
      *,
      profiles:creator_id (id, name, email, role),
      topics:topic_id (
        id,
        topic_name,
        icon,
        subject_id,
        subjects:subject_id (
          id,
          subject_name,
          course_id,
          courses:course_id (id, course_name, course_code, icon)
        )
      ),
      question_options (*),
      question_answers (*)
    `)
    .not('topic_id', 'is', null)
    .order('created_at', { ascending: false })

  if (topicId) query = query.eq('topic_id', topicId)
  if (difficulty && difficulty !== 'All') query = query.eq('difficulty', difficulty)
  if (status && status !== 'All') query = query.eq('status', status)
  if (creatorId && creatorId !== 'All') query = query.eq('creator_id', creatorId)

  const { data, error } = await query
  if (error) {
    console.error('getManualQuestions:', error.message)
    return []
  }

  // Normalize options and answers for seamless UI consumption
  return (data || []).map(q => {
    const sortedOpts = Array.isArray(q.question_options) && q.question_options.length > 0
      ? [...q.question_options].sort((a, b) => a.option_index - b.option_index)
      : []

    const optionsList = sortedOpts.length === 4
      ? sortedOpts.map(o => o.option_text)
      : (Array.isArray(q.options) ? q.options : ['', '', '', ''])

    const answerObj = Array.isArray(q.question_answers)
      ? q.question_answers[0]
      : q.question_answers

    const correctAnswerText = answerObj?.correct_answer || q.correct_answer || ''
    const explanationText = answerObj?.explanation ?? q.explanation ?? ''
    const correctIndex = Math.max(0, optionsList.findIndex(opt => opt === correctAnswerText))

    return {
      ...q,
      normalized_options: optionsList,
      option_records: sortedOpts,
      resolved_correct_answer: correctAnswerText,
      resolved_explanation: explanationText,
      resolved_correct_index: correctIndex,
    }
  })
}

/**
 * Create or update a manual question atomically via the `upsert_manual_question` RPC.
 */
export async function saveManualQuestion({
  questionId = null,
  topicId,
  questionText,
  difficulty = 'Normal',
  status = 'Draft',
  subtopic = '',
  options = ['', '', '', ''],
  correctIndex = 0,
  explanation = '',
}) {
  const cleanOptions = options.map(o => (o || '').trim())
  if (cleanOptions.length !== 4 || cleanOptions.some(o => !o)) {
    throw new Error('All 4 MCQ options must be non-empty.')
  }
  if (!questionText?.trim()) {
    throw new Error('Question text is required.')
  }
  if (!topicId) {
    throw new Error('Please select a Topic for this question.')
  }

  const { data, error } = await supabase.rpc('upsert_manual_question', {
    p_question_id: questionId || null,
    p_topic_id: topicId,
    p_question_text: questionText.trim(),
    p_difficulty: difficulty,
    p_status: status,
    p_subtopic: (subtopic || '').trim(),
    p_options: cleanOptions,
    p_correct_index: Number(correctIndex),
    p_explanation: (explanation || '').trim(),
  })

  if (error) {
    console.error('saveManualQuestion RPC error:', error.message)
    throw new Error(error.message)
  }

  return data
}

/**
 * Toggle a manual question's status between 'Draft' and 'Published'.
 */
export async function updateManualQuestionStatus(questionId, newStatus) {
  const { data, error } = await supabase
    .from('questions')
    .update({ status: newStatus })
    .eq('id', questionId)
    .select()
    .single()

  if (error) {
    console.error('updateManualQuestionStatus:', error.message)
    throw new Error(error.message)
  }
  return data
}

/**
 * Fetch a single manual question by ID with its options, answer, and Course/Subject/Topic hierarchy.
 */
export async function getManualQuestionById(questionId) {
  const { data, error } = await supabase
    .from('questions')
    .select(`
      *,
      profiles:creator_id (id, name, email, role),
      topics:topic_id (
        id,
        topic_name,
        icon,
        subject_id,
        subjects:subject_id (
          id,
          subject_name,
          course_id,
          courses:course_id (id, course_name, course_code, icon)
        )
      ),
      question_options (*),
      question_answers (*)
    `)
    .eq('id', questionId)
    .single()

  if (error || !data) {
    console.error('getManualQuestionById:', error?.message)
    return null
  }

  const sortedOpts = Array.isArray(data.question_options) && data.question_options.length > 0
    ? [...data.question_options].sort((a, b) => a.option_index - b.option_index)
    : []

  const optionsList = sortedOpts.length === 4
    ? sortedOpts.map(o => o.option_text)
    : (Array.isArray(data.options) ? data.options : ['', '', '', ''])

  const answerObj = Array.isArray(data.question_answers)
    ? data.question_answers[0]
    : data.question_answers

  const correctAnswerText = answerObj?.correct_answer || data.correct_answer || ''
  const explanationText = answerObj?.explanation ?? data.explanation ?? ''
  const correctIndex = Math.max(0, optionsList.findIndex(opt => opt === correctAnswerText))

  return {
    ...data,
    normalized_options: optionsList,
    option_records: sortedOpts,
    resolved_correct_answer: correctAnswerText,
    resolved_explanation: explanationText,
    resolved_correct_index: correctIndex,
  }
}

// ══════════════════════════════════════════════════════════════════
// STUDENT COURSE-BASED QUIZ FUNCTIONS (Zero Answer Exposure)
// ══════════════════════════════════════════════════════════════════

/**
 * Fetch count of published questions per difficulty for a given topicId so
 * students can see how many questions are available before starting.
 */
export async function getPublishedTopicQuestionCounts(topicId) {
  if (!topicId) return { Easy: 0, Normal: 0, Hard: 0, total: 0 }
  const { data, error } = await supabase
    .from('questions')
    .select('id, difficulty')
    .eq('topic_id', topicId)
    .eq('status', 'Published')

  if (error || !data) {
    console.error('getPublishedTopicQuestionCounts:', error?.message)
    return { Easy: 0, Normal: 0, Hard: 0, total: 0 }
  }

  const counts = { Easy: 0, Normal: 0, Hard: 0, total: data.length }
  data.forEach(q => {
    const d = q.difficulty === 'Medium' ? 'Normal' : q.difficulty
    if (counts[d] !== undefined) counts[d]++
  })
  return counts
}

/**
 * Fetch published questions for a student Course-Based Quiz.
 * IMPORTANT SECURITY:
 * - Only selects from `questions` (where status = 'Published') and `question_options`.
 * - NEVER queries `question_answers` or returns `correct_answer` / `explanation`.
 * - Applies Fisher-Yates randomization when more questions exist than requested.
 */
export async function getPublishedQuestionsForStudentQuiz({ topicId, difficulty, limit = 10 }) {
  let query = supabase
    .from('questions')
    .select(`
      id,
      topic_id,
      question_text,
      subtopic,
      difficulty,
      status,
      question_options (
        id,
        option_index,
        option_label,
        option_text
      )
    `)
    .eq('topic_id', topicId)
    .eq('status', 'Published')

  if (difficulty && difficulty !== 'All') {
    if (difficulty === 'Normal') {
      query = query.in('difficulty', ['Normal', 'Medium'])
    } else {
      query = query.eq('difficulty', difficulty)
    }
  }

  const { data, error } = await query
  if (error) {
    console.error('getPublishedQuestionsForStudentQuiz:', error.message)
    throw new Error('Failed to load published questions from database.')
  }

  if (!data || data.length === 0) {
    return []
  }

  // Format each question for the reusable QuizCard component (WITHOUT answer or explanation)
  const sanitized = data.map(q => {
    const sortedOpts = Array.isArray(q.question_options)
      ? [...q.question_options].sort((a, b) => a.option_index - b.option_index)
      : []

    return {
      id: q.id,
      topic_id: q.topic_id,
      question: q.question_text,
      question_text: q.question_text,
      subtopic: q.subtopic || '',
      difficulty: q.difficulty === 'Medium' ? 'Normal' : q.difficulty,
      options: sortedOpts.map(o => o.option_text),
      option_records: sortedOpts, // [{ id, option_index, option_label, option_text }]
    }
  }).filter(q => q.options.length === 4)

  // Fisher-Yates shuffle to randomize question selection
  for (let i = sanitized.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[sanitized[i], sanitized[j]] = [sanitized[j], sanitized[i]]
  }

  return sanitized.slice(0, Number(limit) || sanitized.length)
}
