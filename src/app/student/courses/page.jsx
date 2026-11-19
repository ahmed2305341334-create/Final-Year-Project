"use client"
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useQuizTimer } from '@/hooks/useQuizTimer'
import RoleGate from '@/components/RoleGate'
import Navbar from '@/components/Navbar'
import LoadingScreen from '@/components/LoadingScreen'

// Reusable Quiz Components
import QuizCard from '@/components/quiz/QuizCard'
import Timer from '@/components/quiz/Timer'
import ResultCard from '@/components/quiz/ResultCard'
import QuizReview from '@/components/quiz/QuizReview'

// Services
import { getCoursesWithHierarchy } from '@/services/courseService'
import {
  getPublishedTopicQuestionCounts,
  getPublishedQuestionsForStudentQuiz,
} from '@/services/questionService'
import { submitCourseQuizAttempt } from '@/services/attemptService'
import { ROLES } from '@/constants/roles'

function StudentCoursesQuizContent() {
  const { user } = useAuth()
  const router = useRouter()
  const topRef = useRef(null)
  const submitRef = useRef(false)

  // Step state: 'setup' | 'loading' | 'quiz' | 'submitting' | 'results'
  const [step, setStep] = useState('setup')
  const [courses, setCourses] = useState([])
  const [loadingCourses, setLoadingCourses] = useState(true)

  // Cascading Selection State (Steps 1-8)
  const [selectedCourse, setSelectedCourse] = useState(null)
  const [selectedSubject, setSelectedSubject] = useState(null)
  const [selectedTopic, setSelectedTopic] = useState(null)
  const [difficulty, setDifficulty] = useState('Normal')
  const [questionCount, setQuestionCount] = useState(10)

  // Available Published Question Counts per Difficulty for Selected Topic
  const [topicCounts, setTopicCounts] = useState({ Easy: 0, Normal: 0, Hard: 0, total: 0 })
  const [loadingCounts, setLoadingCounts] = useState(false)

  // Quiz Session State
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')
  const [quizDurationSeconds, setQuizDurationSeconds] = useState(20 * 60)

  // Timer Hook
  const { timeLeft, resetTimer, stopTimer } = useQuizTimer(
    quizDurationSeconds,
    () => {
      if (!submitRef.current) handleSubmitQuiz(true)
    },
    false
  )

  // Load Available Courses (with nested Subjects & Topics)
  useEffect(() => {
    async function load() {
      try {
        const data = await getCoursesWithHierarchy()
        setCourses((data || []).filter(c => c.is_active !== false))
      } catch (err) {
        console.error('Failed to load courses:', err)
        setError('Failed to load available courses.')
      } finally {
        setLoadingCourses(false)
      }
    }
    load()
  }, [])

  // Whenever student selects a Topic, check how many Published questions exist
  useEffect(() => {
    if (!selectedTopic?.id) {
      setTopicCounts({ Easy: 0, Normal: 0, Hard: 0, total: 0 })
      return
    }
    let active = true
    setLoadingCounts(true)
    getPublishedTopicQuestionCounts(selectedTopic.id)
      .then(counts => {
        if (!active) return
        setTopicCounts(counts)
        // Auto-select a difficulty that has questions if current difficulty has 0
        if (counts[difficulty] === 0) {
          if (counts.Normal > 0) setDifficulty('Normal')
          else if (counts.Easy > 0) setDifficulty('Easy')
          else if (counts.Hard > 0) setDifficulty('Hard')
        }
      })
      .finally(() => {
        if (active) setLoadingCounts(false)
      })
    return () => {
      active = false
    }
  }, [selectedTopic])

  const availableSubjects = selectedCourse?.subjects || []
  const availableTopics = selectedSubject?.topics || []
  const availableForDifficulty = topicCounts[difficulty] || 0

  // Start Quiz (Fetch published questions from Supabase DB, NO AI)
  async function handleStartQuiz() {
    setError('')
    if (!selectedCourse) {
      setError('Please select a Course.')
      return
    }
    if (!selectedSubject) {
      setError('Please select a Subject.')
      return
    }
    if (!selectedTopic) {
      setError('Please select a Topic.')
      return
    }
    if (!difficulty) {
      setError('Please select a Difficulty level (Easy, Normal, or Hard).')
      return
    }

    setStep('loading')
    try {
      const fetchedQuestions = await getPublishedQuestionsForStudentQuiz({
        topicId: selectedTopic.id,
        difficulty,
        limit: questionCount,
      })

      if (!fetchedQuestions || fetchedQuestions.length === 0) {
        setError(
          `No published ${difficulty} questions are available yet for "${selectedTopic.topic_name}". Please try another difficulty level or topic.`
        )
        setStep('setup')
        return
      }

      // 1 minute per question (minimum 5 minutes)
      const durationSec = Math.max(5, fetchedQuestions.length) * 60
      setQuizDurationSeconds(durationSec)
      setQuestions(fetchedQuestions)
      setAnswers({})
      setResults(null)
      submitRef.current = false
      setStep('quiz')
      resetTimer(durationSec)
      setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    } catch (err) {
      setError(err.message || 'Failed to load published questions.')
      setStep('setup')
    }
  }

  // Submit Quiz & Grade via Supabase Server-Side RPC
  async function handleSubmitQuiz(autoSubmit = false) {
    if (submitRef.current) return
    submitRef.current = true
    stopTimer()
    setStep('submitting')

    const timeTaken = Math.max(1, quizDurationSeconds - timeLeft)

    try {
      const graded = await submitCourseQuizAttempt({
        courseId: selectedCourse?.id,
        subjectId: selectedSubject?.id,
        topicId: selectedTopic?.id,
        difficulty,
        timeTaken,
        autoSubmit,
        questions,
        answers,
      })

      setQuestions(graded.questions || questions)
      setResults({
        ...graded,
        topic: selectedTopic?.topic_name || 'Course Quiz',
        subtopic: `${selectedCourse?.course_name} • ${selectedSubject?.subject_name} → ${selectedTopic?.topic_name}`,
        difficulty,
      })
      setStep('results')
      setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    } catch (err) {
      console.error('Course quiz submit error:', err)
      setError(err.message || 'Failed to submit quiz.')
      submitRef.current = false
      setStep('quiz')
    }
  }

  // Loading states
  if (step === 'loading') {
    return (
      <LoadingScreen
        message={`Fetching published ${difficulty} questions for ${selectedTopic?.topic_name}...`}
      />
    )
  }

  if (step === 'submitting') {
    return (
      <LoadingScreen
        message="Submitting your answers & calculating your score..."
      />
    )
  }

  // ═════════════════════════════════════════════════════════════
  // STEP: SETUP (Workflow Steps 1 through 9)
  // ═════════════════════════════════════════════════════════════
  if (step === 'setup') {
    return (
      <div className="page-container min-h-screen" ref={topRef}>
        <Navbar />
        <div className="max-w-4xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="mb-6 fade-in">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                Instructor-Curated Question Bank
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              🎓 Available Courses & Quizzes
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-1">
              Select your Course, Subject, Topic, Difficulty, and number of questions to take a verified course quiz
            </p>
          </div>

          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3.5 mb-5 text-xs font-bold flex items-center justify-between fade-in">
              <span>⚠️ {error}</span>
              <button onClick={() => setError('')} className="ml-3 font-extrabold">✕</button>
            </div>
          )}

          {loadingCourses ? (
            <div className="card bg-white border border-slate-200 p-16 text-center">
              <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3"></div>
              <p className="text-slate-400 text-xs">Loading available courses...</p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* 1 & 2. Select a Course */}
              <div className="card bg-white border border-slate-200 shadow-xs p-6 fade-in">
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-extrabold flex items-center justify-center">
                    1
                  </span>
                  <h2 className="text-base font-bold text-slate-900">Select a Course</h2>
                </div>
                <p className="text-slate-500 text-xs mb-4 ml-8">
                  Choose an available academic course to view its subjects
                </p>

                {courses.length === 0 ? (
                  <p className="text-xs text-slate-400 italic ml-8">No courses available yet.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {courses.map(course => {
                      const isSelected = selectedCourse?.id === course.id
                      const subjectCount = course.subjects?.length || 0
                      return (
                        <button
                          key={course.id}
                          type="button"
                          onClick={() => {
                            setSelectedCourse(course)
                            setSelectedSubject(null)
                            setSelectedTopic(null)
                            setError('')
                          }}
                          className={`p-4 rounded-2xl text-left border-2 transition-all flex items-start gap-3.5 ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 shadow-xs ring-2 ring-indigo-600/10'
                              : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50/70 text-slate-800'
                          }`}
                        >
                          <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl shrink-0">
                            {course.icon || '🎓'}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-sm text-slate-900 truncate">
                                {course.course_name}
                              </h3>
                              {course.course_code && (
                                <span className="text-[10px] font-mono font-bold text-indigo-700 bg-white px-2 py-0.5 rounded border border-indigo-200">
                                  {course.course_code}
                                </span>
                              )}
                            </div>
                            {course.description && (
                              <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                                {course.description}
                              </p>
                            )}
                            <p className="text-[11px] font-semibold text-indigo-600 mt-1.5">
                              {subjectCount} subject{subjectCount !== 1 ? 's' : ''} available
                            </p>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* 3 & 4. Display & Select Subject Belonging to Selected Course */}
              {selectedCourse && (
                <div className="card bg-white border border-slate-200 shadow-xs p-6 fade-in">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-6 h-6 rounded-full bg-purple-100 text-purple-700 text-xs font-extrabold flex items-center justify-center">
                      2
                    </span>
                    <h2 className="text-base font-bold text-slate-900">Select a Subject</h2>
                  </div>
                  <p className="text-slate-500 text-xs mb-4 ml-8">
                    Subjects under <span className="font-bold text-slate-700">{selectedCourse.course_name}</span>
                  </p>

                  {availableSubjects.length === 0 ? (
                    <p className="text-xs text-slate-400 italic ml-8">
                      No subjects have been added to this course yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {availableSubjects.map(subject => {
                        const isSelected = selectedSubject?.id === subject.id
                        const topicCount = subject.topics?.length || 0
                        return (
                          <button
                            key={subject.id}
                            type="button"
                            onClick={() => {
                              setSelectedSubject(subject)
                              setSelectedTopic(null)
                              setError('')
                            }}
                            className={`p-4 rounded-2xl text-left border-2 transition-all flex items-center gap-3 ${
                              isSelected
                                ? 'border-purple-600 bg-purple-50/80 text-purple-950 shadow-xs ring-2 ring-purple-600/10'
                                : 'border-slate-200 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-800'
                            }`}
                          >
                            <span className="text-2xl shrink-0">{subject.icon || '📘'}</span>
                            <div className="min-w-0">
                              <h3 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                                {subject.subject_name}
                              </h3>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {topicCount} topic{topicCount !== 1 ? 's' : ''}
                              </p>
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 5 & 6. Display & Select Topic Belonging to Selected Subject */}
              {selectedSubject && (
                <div className="card bg-white border border-slate-200 shadow-xs p-6 fade-in">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 text-xs font-extrabold flex items-center justify-center">
                      3
                    </span>
                    <h2 className="text-base font-bold text-slate-900">Select a Topic</h2>
                  </div>
                  <p className="text-slate-500 text-xs mb-4 ml-8">
                    Topics available in <span className="font-bold text-slate-700">{selectedSubject.subject_name}</span>
                  </p>

                  {availableTopics.length === 0 ? (
                    <p className="text-xs text-slate-400 italic ml-8">
                      No topics assigned to this subject yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {availableTopics.map(topic => {
                        const isSelected = selectedTopic?.id === topic.id
                        return (
                          <button
                            key={topic.id}
                            type="button"
                            onClick={() => {
                              setSelectedTopic(topic)
                              setError('')
                            }}
                            className={`p-3.5 rounded-xl text-xs font-bold text-left border-2 transition-all flex items-center gap-2.5 ${
                              isSelected
                                ? 'border-emerald-600 bg-emerald-50 text-emerald-950 shadow-xs ring-2 ring-emerald-600/10'
                                : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                            }`}
                          >
                            <span className="text-xl shrink-0">{topic.icon || '📚'}</span>
                            <span className="truncate">{topic.topic_name}</span>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* 7 & 8. Select Difficulty (Easy, Normal, Hard) & Number of Questions */}
              {selectedTopic && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 fade-in">
                  {/* 7. Difficulty Selector */}
                  <div className="card bg-white border border-slate-200 shadow-xs p-6">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2">
                        <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 text-xs font-extrabold flex items-center justify-center">
                          4
                        </span>
                        <h2 className="text-base font-bold text-slate-900">Select Difficulty</h2>
                      </div>
                      {loadingCounts ? (
                        <span className="text-[11px] text-slate-400">Checking bank...</span>
                      ) : (
                        <span className="text-[11px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full">
                          {topicCounts.total} published total
                        </span>
                      )}
                    </div>
                    <p className="text-slate-500 text-xs mb-4 ml-8">Choose your challenge level</p>

                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { level: 'Easy', icon: '🟢', desc: 'Fundamentals' },
                        { level: 'Normal', icon: '🟡', desc: 'Standard' },
                        { level: 'Hard', icon: '🔴', desc: 'Advanced' },
                      ].map(d => {
                        const isSelected = difficulty === d.level
                        const count = topicCounts[d.level] || 0
                        return (
                          <button
                            key={d.level}
                            type="button"
                            onClick={() => setDifficulty(d.level)}
                            className={`p-3.5 rounded-xl text-center border-2 transition-all ${
                              isSelected
                                ? 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-600/15'
                                : 'border-slate-200 hover:border-slate-300 bg-white'
                            }`}
                          >
                            <div className="text-xl mb-1">{d.icon}</div>
                            <div className="font-bold text-xs text-slate-900">{d.level}</div>
                            <div className={`text-[10px] font-bold mt-1 px-1.5 py-0.5 rounded-full inline-block ${
                              count > 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-400'
                            }`}>
                              {count} Q{count !== 1 ? 's' : ''}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* 8. Number of Questions Selector */}
                  <div className="card bg-white border border-slate-200 shadow-xs p-6">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-extrabold flex items-center justify-center">
                        5
                      </span>
                      <h2 className="text-base font-bold text-slate-900">Number of Questions</h2>
                    </div>
                    <p className="text-slate-500 text-xs mb-4 ml-8">
                      Questions are randomized when more are available
                    </p>

                    <div className="grid grid-cols-4 gap-2.5 mb-4">
                      {[5, 10, 15, 20].map(cnt => {
                        const isSelected = questionCount === cnt
                        return (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setQuestionCount(cnt)}
                            className={`py-3.5 rounded-xl text-xs font-extrabold border-2 transition-all ${
                              isSelected
                                ? 'border-indigo-600 bg-indigo-600 text-white shadow-xs'
                                : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            {cnt} Qs
                          </button>
                        )
                      })}
                    </div>

                    <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-3 text-xs text-slate-600">
                      {availableForDifficulty === 0 ? (
                        <span className="text-rose-600 font-semibold">
                          ⚠️ No published {difficulty} questions in "{selectedTopic.topic_name}" yet.
                        </span>
                      ) : availableForDifficulty < questionCount ? (
                        <span>
                          ℹ️ <b>{availableForDifficulty}</b> published {difficulty} question{availableForDifficulty !== 1 ? 's' : ''} available — your quiz will include all <b>{availableForDifficulty}</b> randomized questions.
                        </span>
                      ) : (
                        <span>
                          ✅ <b>{questionCount}</b> randomized questions will be selected from <b>{availableForDifficulty}</b> published {difficulty} questions.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* 9. Start Quiz Button */}
              {selectedTopic && (
                <button
                  type="button"
                  onClick={handleStartQuiz}
                  disabled={!selectedCourse || !selectedSubject || !selectedTopic || availableForDifficulty === 0}
                  className="btn-primary w-full py-4 text-base font-extrabold shadow-lg shadow-indigo-600/20 disabled:shadow-none fade-in"
                >
                  🚀 Start Course Quiz ({Math.min(questionCount, availableForDifficulty || questionCount)} Questions)
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    )
  }

  // ═════════════════════════════════════════════════════════════
  // STEP: QUIZ PLAYER (Workflow Steps 11, 12, 13)
  // Reuses existing QuizCard and Timer components
  // ═════════════════════════════════════════════════════════════
  if (step === 'quiz') {
    const answeredCount = Object.keys(answers).length
    return (
      <div className="min-h-screen bg-slate-50" ref={topRef}>
        {/* Sticky Quiz Header */}
        <div className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200 shadow-xs">
          <div className="max-w-3xl mx-auto px-4 py-3 flex justify-between items-center">
            <div>
              <p className="font-extrabold text-indigo-600 text-sm">
                {selectedTopic?.topic_name} • {difficulty}
              </p>
              <p className="text-xs text-slate-500 font-medium">
                {selectedCourse?.course_name} → {selectedSubject?.subject_name} • {answeredCount} of {questions.length} answered
              </p>
            </div>
            <Timer timeLeft={timeLeft} />
          </div>
          <div className="max-w-3xl mx-auto px-4 pb-2">
            <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-indigo-600 h-1.5 rounded-full transition-all"
                style={{ width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>

        {/* Questions List using reusable QuizCard */}
        <div className="max-w-3xl mx-auto p-4 space-y-5 pb-32 pt-6">
          {questions.map((q, i) => (
            <QuizCard
              key={q.id || i}
              question={q}
              index={i}
              total={questions.length}
              selectedAnswer={answers[i]}
              onAnswer={ans => setAnswers(prev => ({ ...prev, [i]: ans }))}
            />
          ))}
        </div>

        {/* Bottom Sticky Submit Bar */}
        <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-slate-200 p-4 z-50 shadow-lg">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <p className="text-xs sm:text-sm font-semibold text-slate-600">
              {answeredCount === questions.length
                ? '✅ All questions answered!'
                : `⏱️ ${questions.length - answeredCount} question${questions.length - answeredCount !== 1 ? 's' : ''} remaining`}
            </p>
            <button
              onClick={() => handleSubmitQuiz(false)}
              className="btn-success px-8 py-3 text-sm font-bold shadow-md shadow-emerald-600/25"
            >
              Submit Quiz
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ═════════════════════════════════════════════════════════════
  // STEP: FINAL RESULTS & REVIEW (Workflow Steps 14, 15, 16)
  // Reuses existing ResultCard and QuizReview components
  // ═════════════════════════════════════════════════════════════
  if (step === 'results' && results) {
    return (
      <div className="page-container min-h-screen" ref={topRef}>
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 py-8 pb-20">
          <ResultCard results={results} />
          <QuizReview questions={questions} answers={results.answers || answers} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
            <button
              onClick={() => {
                localStorage.setItem(
                  'roadmapData',
                  JSON.stringify({
                    subject: selectedTopic?.topic_name || selectedSubject?.subject_name,
                    field: selectedCourse?.course_name || 'Course',
                    difficulty,
                    score: results.percentage,
                    weakAreas: results.weakAreas || [],
                    strongAreas: results.strongAreas || [],
                  })
                )
                router.push('/student/roadmaps')
              }}
              className="btn-purple py-3.5 text-sm font-bold"
            >
              🗺️ Get Learning Roadmap
            </button>
            <button
              onClick={() => {
                setStep('setup')
                setAnswers({})
                setQuestions([])
                setResults(null)
              }}
              className="btn-primary py-3.5 text-sm font-bold"
            >
              🔄 Take Another Course Quiz
            </button>
            <Link
              href="/student/quiz-history"
              className="btn-secondary py-3.5 text-sm font-bold text-center"
            >
              📋 View Quiz History
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return null
}

export default function StudentCoursesPage() {
  return (
    <RoleGate role={ROLES.STUDENT}>
      <StudentCoursesQuizContent />
    </RoleGate>
  )
}

