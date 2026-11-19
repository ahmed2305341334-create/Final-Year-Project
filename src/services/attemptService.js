import { supabase } from '../lib/supabase'

export async function saveQuizAttempt(attemptData) {
  const { data, error } = await supabase
    .from('quiz_attempts')
    .insert({
      quiz_id: attemptData.quizId || null,
      student_id: attemptData.studentId,
      score: attemptData.score || 0,
      total: attemptData.total || 0,
      percentage: attemptData.percentage || 0,
      time_taken: attemptData.timeTaken || 0,
      auto_submit: attemptData.autoSubmit || false,
      answers: attemptData.answers || {},
      strong_areas: attemptData.strongAreas || [],
      weak_areas: attemptData.weakAreas || [],
      topic: attemptData.topic || '',
      subtopic: attemptData.subtopic || '',
      field: attemptData.field || '',
      difficulty: attemptData.difficulty || '',
      quiz_type: attemptData.quizType || 'self_practice',
      questions: attemptData.questions || [],
    })
    .select()
    .single()

  if (error) { console.error('saveQuizAttempt:', error.message); return null }
  return data
}

export async function getQuizHistory(studentId) {
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*')
    .eq('student_id', studentId)
    .order('submitted_at', { ascending: false })
  if (error) { console.error('getQuizHistory:', error.message); return [] }
  return data
}

export async function getQuizAttemptById(attemptId) {
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*')
    .eq('id', attemptId)
    .single()
  if (error) { console.error('getQuizAttemptById:', error.message); return null }
  return data
}

export async function getQuizAttemptsByQuiz(quizId) {
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*, profiles!quiz_attempts_student_id_fkey(name, email)')
    .eq('quiz_id', quizId)
    .order('submitted_at', { ascending: false })
  if (error) { console.error('getQuizAttemptsByQuiz:', error.message); return [] }
  return data
}

export async function getClassAttempts(classId) {
  // Step 1: Get all quiz IDs belonging to this class
  const { data: quizzes, error: qErr } = await supabase
    .from('quizzes')
    .select('id')
    .eq('class_id', classId)
  if (qErr) { console.error('getClassAttempts quizzes:', qErr.message); return [] }
  const quizIds = (quizzes || []).map(q => q.id)
  if (quizIds.length === 0) return []

  // Step 2: Fetch all attempts for those quizzes
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*, profiles!quiz_attempts_student_id_fkey(id, name, email)')
    .in('quiz_id', quizIds)
    .order('submitted_at', { ascending: false })
  if (error) { console.error('getClassAttempts:', error.message); return [] }
  return data || []
}

export async function getStudentAttemptForQuiz(quizId, studentId) {
  const { data, error } = await supabase
    .from('quiz_attempts')
    .select('*')
    .eq('quiz_id', quizId)
    .eq('student_id', studentId)
    .order('submitted_at', { ascending: false })
    .limit(1)
    .single()
  if (error && error.code !== 'PGRST116') {
    console.error('getStudentAttemptForQuiz:', error.message)
  }
  return data || null
}

/**
 * Submit a student's Course-Based Quiz using the secure `submit_course_quiz` RPC.
 * Grades answers on the server against `question_answers`, writes to `quiz_attempts`
 * and `quiz_attempt_answers`, computes strong/weak subtopics, and returns the
 * unlocked answers & explanations for immediate review.
 */
export async function submitCourseQuizAttempt({
  courseId,
  subjectId,
  topicId,
  difficulty,
  timeTaken = 0,
  autoSubmit = false,
  questions = [],
  answers = {},
}) {
  // Build responses payload matching `submit_course_quiz` RPC
  const responses = questions.map((q, idx) => {
    const selectedText = answers[idx] || ''
    const matchedOpt = (q.option_records || []).find(o => o.option_text === selectedText)
    return {
      question_id: q.id,
      selected_option_id: matchedOpt?.id || null,
      selected_answer: selectedText,
    }
  })

  const { data, error } = await supabase.rpc('submit_course_quiz', {
    p_course_id: courseId || null,
    p_subject_id: subjectId || null,
    p_topic_id: topicId || null,
    p_difficulty: difficulty || 'Normal',
    p_time_taken: Math.max(0, Math.round(timeTaken)),
    p_auto_submit: Boolean(autoSubmit),
    p_responses: responses,
  })

  if (error) {
    console.error('submitCourseQuizAttempt RPC error:', error.message)
    throw new Error(error.message)
  }

  // Compute strongAreas & weakAreas from the returned graded questions
  const gradedQuestions = data?.questions || []
  const subtopicMap = {}

  gradedQuestions.forEach((gq, i) => {
    const st = gq.subtopic || 'General'
    if (!subtopicMap[st]) subtopicMap[st] = { correct: 0, total: 0 }
    subtopicMap[st].total++
    if (answers[i] && answers[i] === (gq.correct_answer || gq.answer)) {
      subtopicMap[st].correct++
    }
  })

  const subtopicResults = Object.entries(subtopicMap)
    .map(([name, d]) => ({
      name,
      correct: d.correct,
      total: d.total,
      percentage: d.total ? Math.round((d.correct / d.total) * 100) : 0,
    }))
    .sort((a, b) => b.percentage - a.percentage)

  const strongAreas = subtopicResults.filter(s => s.percentage >= 70)
  const weakAreas = subtopicResults.filter(s => s.percentage < 70)

  // Save strong_areas and weak_areas back onto the quiz_attempts record for History/Analytics
  if (data?.attempt_id) {
    await supabase
      .from('quiz_attempts')
      .update({
        strong_areas: strongAreas,
        weak_areas: weakAreas,
      })
      .eq('id', data.attempt_id)
  }

  return {
    id: data.attempt_id,
    score: data.score,
    total: data.total,
    percentage: Math.round(Number(data.percentage || 0)),
    timeTaken: Math.max(0, Math.round(timeTaken)),
    autoSubmit: Boolean(autoSubmit),
    strongAreas,
    weakAreas,
    questions: gradedQuestions,
    answers: data.answers || answers,
  }
}
