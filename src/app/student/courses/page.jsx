"use client"
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useQuizTimer } from '@/hooks/useQuizTimer'
import RoleGate from '@/components/RoleGate'
import Navbar from '@/components/Navbar'
import LoadingScreen from '@/components/LoadingScreen'

import QuizCard from '@/components/quiz/QuizCard'
import Timer from '@/components/quiz/Timer'
import ResultCard from '@/components/quiz/ResultCard'
import QuizReview from '@/components/quiz/QuizReview'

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

  const [step, setStep] = useState('setup')
  const [courses, setCourses] = useState([])
  const [loadingCourses, setLoadingCourses] = useState(true)

  const [selectedCourse, setSelectedCourse] = useState(null)
  const [selectedSubject, setSelectedSubject] = useState(null)
  const [selectedTopic, setSelectedTopic] = useState(null)
  const [difficulty, setDifficulty] = useState('Normal')
  const [questionCount, setQuestionCount] = useState(10)

  const [topicCounts, setTopicCounts] = useState({ Easy: 0, Normal: 0, Hard: 0, total: 0 })
  const [loadingCounts, setLoadingCounts] = useState(false)

  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')
  const [quizDurationSeconds, setQuizDurationSeconds] = useState(20 * 60)

  const { timeLeft, resetTimer, stopTimer } = useQuizTimer(
    quizDurationSeconds,
    () => {
      if (!submitRef.current) handleSubmitQuiz(true)
    },
    false
  )

  useEffect(() => {
    async function load() {
      try {
        const data = await getCoursesWithHierarchy()
        setCourses((data || []).filter(c => c.is_active !== false))
      } catch (err) {
        setError('Failed to load available courses.')
      } finally {
        setLoadingCourses(false)
      }
    }
    load()
  }, [])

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

  async function handleStartQuiz() {
    setError('')
    if (!selectedCourse) {
      setError('Please select a course.')
      return
    }
    if (!selectedSubject) {
      setError('Please select a subject.')
      return
    }
    if (!selectedTopic) {
      setError('Please select a topic.')
      return
    }
    if (!difficulty) {
      setError('Please select a difficulty level (Easy, Normal, or Hard).')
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
          `No published ${difficulty} questions are available yet for "${selectedTopic.topic_name}". Please select another difficulty or topic.`
        )
        setStep('setup')
        return
      }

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
        subtopic: `${selectedCourse?.course_name} / ${selectedSubject?.subject_name} / ${selectedTopic?.topic_name}`,
        difficulty,
      })
      setStep('results')
      setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    } catch (err) {
      setError(err.message || 'Failed to submit quiz.')
      submitRef.current = false
      setStep('quiz')
    }
  }

  if (step === 'loading') {
    return (
      <LoadingScreen
        message={`Loading published ${difficulty} questions for ${selectedTopic?.topic_name}...`}
      />
    )
  }

  if (step === 'submitting') {
    return (
      <LoadingScreen
        message="Submitting your responses and grading your exam..."
      />
    )
  }

  if (step === 'setup') {
    return (
      <div className="page-container min-h-screen" ref={topRef}>
        <Navbar />
        <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
          <div className="welcome-banner mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-300 mb-1">
              Instructor Question Bank
            </p>
            <h1 className="text-2xl font-bold text-white">
              Available Courses and Quizzes
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm mt-1">
              Select a course, subject, topic, difficulty, and question count to start a timed course assessment.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3.5 mb-5 text-xs font-medium flex items-center justify-between">
              <span>{error}</span>
              <button type="button" onClick={() => setError('')} className="ml-3 font-bold">
                Close
              </button>
            </div>
          )}

          {loadingCourses ? (
            <div className="card bg-white border border-slate-200 p-12 text-center">
              <div className="w-8 h-8 border-2 border-slate-200 border-t-[#2563eb] rounded-full animate-spin mx-auto mb-3" />
              <p className="text-slate-500 text-xs">Loading available courses...</p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Step 1: Select a Course */}
              <div className="card bg-white border border-slate-200 p-5">
                <div className="flex items-center gap-2.5 mb-1">
                  <span className="w-6 h-6 rounded-md bg-[#0f172a] text-white text-xs font-bold flex items-center justify-center">
                    1
                  </span>
                  <h2 className="text-base font-bold text-slate-900">Select a Course</h2>
                </div>
                <p className="text-slate-600 text-xs mb-4 ml-8">
                  Choose an academic course to view its subjects
                </p>

                {courses.length === 0 ? (
                  <p className="text-xs text-slate-500 ml-8">No courses available yet.</p>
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
                          className={`p-4 rounded-xl text-left border transition-all duration-150 ${
                            isSelected
                              ? 'border-[#2563eb] bg-blue-50/70 text-slate-900 shadow-xs'
                              : 'border-slate-200 hover:border-blue-300 bg-white text-slate-800'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                                isSelected ? 'bg-[#2563eb] text-white' : 'bg-[#0f172a] text-blue-400'
                              }`}>
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                                </svg>
                              </div>
                              <h3 className="font-bold text-sm text-slate-900 truncate">
                                {course.course_name}
                              </h3>
                            </div>
                            {course.course_code && (
                              <span className="text-[11px] font-mono font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200 shrink-0">
                                {course.course_code}
                              </span>
                            )}
                          </div>
                          {course.description && (
                            <p className="text-xs text-slate-600 line-clamp-1 mb-2">
                              {course.description}
                            </p>
                          )}
                          <p className="text-xs font-semibold text-[#2563eb]">
                            {subjectCount} subject{subjectCount !== 1 ? 's' : ''} available
                          </p>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* Step 2: Select a Subject */}
              {selectedCourse && (
                <div className="card bg-white border border-slate-200 p-5">
                  <div className="flex items-center gap-2.5 mb-1">
                    <span className="w-6 h-6 rounded-md bg-[#0f172a] text-white text-xs font-bold flex items-center justify-center">
                      2
                    </span>
                    <h2 className="text-base font-bold text-slate-900">Select a Subject</h2>
                  </div>
                  <p className="text-slate-600 text-xs mb-4 ml-8">
                    Subjects under <span className="font-semibold text-slate-800">{selectedCourse.course_name}</span>
                  </p>

                  {availableSubjects.length === 0 ? (
                    <p className="text-xs text-slate-500 ml-8">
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
                            className={`p-3.5 rounded-lg text-left border transition-colors duration-150 ${
                              isSelected
                                ? 'border-[#2563eb] bg-blue-50/70 text-slate-900'
                                : 'border-slate-200 hover:border-blue-300 bg-white text-slate-800'
                            }`}
                          >
                            <h3 className="font-bold text-xs sm:text-sm text-slate-900 truncate">
                              {subject.subject_name}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                              {topicCount} topic{topicCount !== 1 ? 's' : ''}
                            </p>
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Step 3: Select a Topic */}
              {selectedSubject && (
                <div className="card bg-white border border-slate-200 p-5">
                  <div className="flex items-center gap-2.5 mb-1">
                    <span className="w-6 h-6 rounded-md bg-[#0f172a] text-white text-xs font-bold flex items-center justify-center">
                      3
                    </span>
                    <h2 className="text-base font-bold text-slate-900">Select a Topic</h2>
                  </div>
                  <p className="text-slate-600 text-xs mb-4 ml-8">
                    Topics available in <span className="font-semibold text-slate-800">{selectedSubject.subject_name}</span>
                  </p>

                  {availableTopics.length === 0 ? (
                    <p className="text-xs text-slate-500 ml-8">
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
                            className={`p-3 rounded-lg text-xs font-medium text-left border transition-colors duration-150 truncate ${
                              isSelected
                                ? 'border-[#2563eb] bg-blue-50 text-blue-950 font-semibold'
                                : 'border-slate-200 hover:border-blue-300 text-slate-700 bg-white hover:bg-slate-50'
                            }`}
                          >
                            {topic.topic_name}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* Steps 4 & 5: Difficulty and Number of Questions */}
              {selectedTopic && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div className="card bg-white border border-slate-200 p-5">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-md bg-[#0f172a] text-white text-xs font-bold flex items-center justify-center">
                          4
                        </span>
                        <h2 className="text-base font-bold text-slate-900">Select Difficulty</h2>
                      </div>
                      {loadingCounts ? (
                        <span className="text-xs text-slate-500">Checking bank...</span>
                      ) : (
                        <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {topicCounts.total} published
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600 text-xs mb-4 ml-8">Choose question complexity</p>

                    <div className="grid grid-cols-3 gap-2.5">
                      {[
                        { level: 'Easy', desc: 'Fundamentals' },
                        { level: 'Normal', desc: 'Standard' },
                        { level: 'Hard', desc: 'Advanced' },
                      ].map(d => {
                        const isSelected = difficulty === d.level
                        const count = topicCounts[d.level] || 0
                        return (
                          <button
                            key={d.level}
                            type="button"
                            onClick={() => setDifficulty(d.level)}
                            className={`p-3 rounded-lg text-center border transition-colors duration-150 ${
                              isSelected
                                ? 'border-[#2563eb] bg-blue-50/70'
                                : 'border-slate-200 hover:border-slate-300 bg-white'
                            }`}
                          >
                            <div className="font-bold text-xs text-slate-900">{d.level}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{d.desc}</div>
                            <div
                              className={`text-[11px] font-semibold mt-1.5 px-2 py-0.5 rounded inline-block ${
                                count > 0
                                  ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {count} Q{count !== 1 ? 's' : ''}
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  <div className="card bg-white border border-slate-200 p-5">
                    <div className="flex items-center gap-2.5 mb-1">
                      <span className="w-6 h-6 rounded-md bg-[#0f172a] text-white text-xs font-bold flex items-center justify-center">
                        5
                      </span>
                      <h2 className="text-base font-bold text-slate-900">Number of Questions</h2>
                    </div>
                    <p className="text-slate-600 text-xs mb-4 ml-8">
                      Questions are randomized from the published bank
                    </p>

                    <div className="grid grid-cols-4 gap-2 mb-4">
                      {[5, 10, 15, 20].map(cnt => {
                        const isSelected = questionCount === cnt
                        return (
                          <button
                            key={cnt}
                            type="button"
                            onClick={() => setQuestionCount(cnt)}
                            className={`py-2.5 rounded-lg text-xs font-semibold border transition-colors duration-150 ${
                              isSelected
                                ? 'border-[#2563eb] bg-[#2563eb] text-white'
                                : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                            }`}
                          >
                            {cnt} Qs
                          </button>
                        )
                      })}
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-600">
                      {availableForDifficulty === 0 ? (
                        <span className="text-red-700 font-medium">
                          No published {difficulty} questions in "{selectedTopic.topic_name}" yet.
                        </span>
                      ) : availableForDifficulty < questionCount ? (
                        <span>
                          <strong>{availableForDifficulty}</strong> published {difficulty} question{availableForDifficulty !== 1 ? 's' : ''} available. Your quiz will include all <strong>{availableForDifficulty}</strong> questions.
                        </span>
                      ) : (
                        <span>
                          <strong>{questionCount}</strong> randomized questions will be selected from <strong>{availableForDifficulty}</strong> published {difficulty} questions.
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {selectedTopic && (
                <button
                  type="button"
                  onClick={handleStartQuiz}
                  disabled={!selectedCourse || !selectedSubject || !selectedTopic || availableForDifficulty === 0}
                  className="btn-primary w-full py-3.5 text-sm font-semibold"
                >
                  Start Course Quiz ({Math.min(questionCount, availableForDifficulty || questionCount)} Questions)
                </button>
              )}
            </div>
          )}
        </main>
      </div>
    )
  }

  if (step === 'quiz') {
    const answeredCount = Object.keys(answers).length
    return (
      <div className="min-h-screen bg-[#f8fafc]" ref={topRef}>
        <div className="sticky top-0 z-50 bg-white border-b border-slate-200">
          <div className="max-w-3xl mx-auto px-4 py-3 flex justify-between items-center">
            <div>
              <p className="font-bold text-slate-900 text-sm">
                {selectedTopic?.topic_name} ({difficulty})
              </p>
              <p className="text-xs text-slate-500">
                {selectedCourse?.course_name} / {selectedSubject?.subject_name} | {answeredCount} of {questions.length} answered
              </p>
            </div>
            <Timer timeLeft={timeLeft} />
          </div>
          <div className="max-w-3xl mx-auto px-4 pb-2">
            <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
              <div
                className="bg-[#2563eb] h-1.5 rounded-full transition-all"
                style={{ width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>

        <div className="max-w-3xl mx-auto p-4 space-y-4 pb-28 pt-6">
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

        <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 z-50">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <p className="text-xs sm:text-sm font-medium text-slate-600">
              {answeredCount === questions.length
                ? 'All questions answered'
                : `${questions.length - answeredCount} question${questions.length - answeredCount !== 1 ? 's' : ''} remaining`}
            </p>
            <button
              type="button"
              onClick={() => handleSubmitQuiz(false)}
              className="btn-primary px-6 py-2.5 text-sm"
            >
              Submit Quiz
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (step === 'results' && results) {
    return (
      <div className="page-container min-h-screen" ref={topRef}>
        <Navbar />
        <main className="max-w-3xl mx-auto px-4 py-8 pb-20">
          <ResultCard results={results} />
          <QuizReview questions={questions} answers={results.answers || answers} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
            <button
              type="button"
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
              className="btn-navy py-3 text-xs sm:text-sm"
            >
              Generate Study Plan
            </button>
            <button
              type="button"
              onClick={() => {
                setStep('setup')
                setAnswers({})
                setQuestions([])
                setResults(null)
              }}
              className="btn-primary py-3 text-xs sm:text-sm"
            >
              Take Another Course Quiz
            </button>
            <Link
              href="/student/quiz-history"
              className="btn-secondary py-3 text-xs sm:text-sm text-center"
            >
              View Quiz History
            </Link>
          </div>
        </main>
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
