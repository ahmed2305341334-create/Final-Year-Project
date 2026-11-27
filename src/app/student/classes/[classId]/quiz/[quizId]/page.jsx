"use client"
import { useState, useEffect, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getQuizById } from '@/services/quizService'
import { getQuizQuestions } from '@/services/questionService'
import { saveQuizAttempt, getStudentAttemptForQuiz } from '@/services/attemptService'

function ClassroomQuizContent() {
  const { classId, quizId } = useParams()
  const { user } = useAuth()
  const router = useRouter()
  const topRef = useRef(null)
  const submitRef = useRef(false)

  const [quiz, setQuiz] = useState(null)
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [timeLeft, setTimeLeft] = useState(0)
  const [timerActive, setTimerActive] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(true)
  const [alreadyAttempted, setAlreadyAttempted] = useState(false)

  useEffect(() => {
    if (!quizId || !user) return
    async function load() {
      const [quizData, questionsData, existingAttempt] = await Promise.all([
        getQuizById(quizId),
        getQuizQuestions(quizId),
        getStudentAttemptForQuiz(quizId, user.id),
      ])
      setQuiz(quizData)
      setQuestions(questionsData)

      if (existingAttempt) {
        setAlreadyAttempted(true)
        setResults(existingAttempt)
      } else {
        setTimeLeft((quizData?.timer_minutes || 20) * 60)
        setTimerActive(true)
      }
      setLoading(false)
    }
    load()
  }, [quizId, user])

  useEffect(() => {
    if (!timerActive) return
    const interval = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(interval); if (!submitRef.current) submitQuiz(true); return 0 }
        return t - 1
      })
    }, 1000)
    return () => clearInterval(interval)
  }, [timerActive])

  const formatTime = s =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

  const handleAnswer = (index, option) => {
    if (submitted) return
    setAnswers(prev => ({ ...prev, [index]: option }))
  }

  const submitQuiz = async (autoSubmit = false) => {
    if (submitRef.current) return
    submitRef.current = true
    setSubmitted(true)
    setTimerActive(false)

    let score = 0
    const subtopicMap = {}
    questions.forEach((q, i) => {
      const st = q.subtopic || quiz?.topic || 'General'
      if (!subtopicMap[st]) subtopicMap[st] = { correct: 0, total: 0 }
      subtopicMap[st].total++
      if (answers[i] === q.correct_answer) { score++; subtopicMap[st].correct++ }
    })

    const subtopicResults = Object.entries(subtopicMap)
      .map(([name, d]) => ({ name, correct: d.correct, total: d.total, percentage: Math.round((d.correct / d.total) * 100) }))
      .sort((a, b) => b.percentage - a.percentage)

    const timeTaken = (quiz?.timer_minutes || 20) * 60 - timeLeft
    const percentage = Math.round((score / questions.length) * 100)

    const attempt = {
      quizId: quiz.id,
      studentId: user.id,
      score, total: questions.length, percentage, timeTaken,
      autoSubmit, answers,
      strongAreas: subtopicResults.filter(s => s.percentage >= 70),
      weakAreas: subtopicResults.filter(s => s.percentage < 70),
      topic: quiz.topic, subtopic: quiz.subtopic || '',
      field: quiz.topic, difficulty: quiz.difficulty,
      quizType: 'classroom',
    }

    const saved = await saveQuizAttempt(attempt)
    setResults({ ...attempt, id: saved?.id })
  }

  if (loading) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    </div>
  )

  if (alreadyAttempted && results) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="card text-center bg-white border border-slate-200 p-8 rounded-lg">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">Exam Status</p>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Quiz Already Completed</h1>
          <p className="text-slate-600 mb-5">
            You scored <strong className="text-emerald-700">{results.percentage}%</strong> ({results.score}/{results.total})
          </p>
          <button onClick={() => router.push(`/student/classes/${classId}`)} className="btn-primary px-6 py-2.5 text-xs font-semibold">
            Back to Class
          </button>
        </div>
      </main>
    </div>
  )

  const answeredCount = Object.keys(answers).length
  const totalQ = questions.length

  if (!submitted && !results) return (
    <div className="min-h-screen bg-slate-50" ref={topRef}>
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex justify-between items-center">
          <div>
            <p className="font-bold text-slate-900 text-sm">{quiz?.title}</p>
            <p className="text-xs text-slate-500">{quiz?.topic} | {quiz?.difficulty} | {answeredCount} of {totalQ} answered</p>
          </div>
          <div className={`text-xs font-bold font-mono px-3 py-1.5 rounded-md border ${
            timeLeft < 120 ? 'border-red-200 bg-red-50 text-red-700' :
            timeLeft < 300 ? 'border-amber-200 bg-amber-50 text-amber-700' :
            'border-slate-200 bg-slate-50 text-slate-800'
          }`}>
            Time: {formatTime(timeLeft)}
          </div>
        </div>
        <div className="max-w-3xl mx-auto px-4 pb-2">
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div className="bg-emerald-700 h-1.5 rounded-full transition-all" style={{ width: `${(answeredCount / totalQ) * 100}%` }} />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-4 space-y-4 pb-28 pt-6">
        {questions.map((q, i) => (
          <div key={i} className={`rounded-lg p-5 border bg-white ${answers[i] ? 'border-emerald-700' : 'border-slate-200'}`}>
            <div className="flex items-start gap-3 mb-4 pb-3 border-b border-slate-100">
              <span className={`shrink-0 w-7 h-7 rounded flex items-center justify-center text-xs font-bold ${
                answers[i] ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
              }`}>{i + 1}</span>
              <div>
                <p className="font-semibold text-slate-900 leading-relaxed text-sm sm:text-base">{q.question_text}</p>
                {q.subtopic && <p className="text-[11px] text-slate-500 mt-1">Topic: {q.subtopic}</p>}
              </div>
            </div>
            <div className="space-y-2 sm:ml-10 ml-0">
              {(q.options || []).map((opt, j) => {
                const isSelected = answers[i] === opt
                return (
                  <button
                    key={j}
                    onClick={() => handleAnswer(i, opt)}
                    className={`w-full text-left px-4 py-3 rounded-md border text-xs sm:text-sm transition-colors flex items-center justify-between ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/50 text-slate-900 font-semibold'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-semibold text-slate-500">{['A','B','C','D'][j]}.</span>
                      <span>{opt}</span>
                    </div>
                    {isSelected && <span className="text-emerald-700 text-xs font-semibold">Selected</span>}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 z-50">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <div className="flex-1">
            {answeredCount < totalQ
              ? <p className="text-xs sm:text-sm font-medium text-slate-600">{totalQ - answeredCount} questions remaining</p>
              : <p className="text-xs sm:text-sm font-semibold text-emerald-700">All questions answered.</p>}
          </div>
          <button
            onClick={() => submitQuiz(false)}
            className="btn-primary px-6 py-2.5 text-sm font-semibold"
          >
            {answeredCount === totalQ ? 'Submit Exam' : `Submit (${answeredCount}/${totalQ})`}
          </button>
        </div>
      </div>
    </div>
  )

  if (results) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="card text-center mb-6 bg-white border border-slate-200 p-6 sm:p-8 rounded-lg">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">Exam Completed</p>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">
            {results.percentage >= 80 ? 'Strong Performance' : results.percentage >= 60 ? 'Good Progress' : results.percentage >= 40 ? 'Keep Practicing' : 'Review Recommended'}
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm mb-4">{quiz?.title}</p>
          {results.autoSubmit && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-3 py-1.5 text-xs font-medium mb-4 inline-block">
              Auto-submitted when the exam timer reached zero
            </div>
          )}
          <div className="grid grid-cols-3 gap-3 mb-2">
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
              <p className="text-2xl font-bold text-slate-900">{results.percentage}%</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Score</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
              <p className="text-2xl font-bold text-slate-900">{results.score}/{results.total}</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Correct</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
              <p className="text-2xl font-bold text-slate-900">{Math.floor(results.timeTaken / 60)}m</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Time</p>
            </div>
          </div>
        </div>

        <div className="card mb-6 bg-white border border-slate-200 p-6 rounded-lg">
          <h2 className="text-base font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100">
            Exam Review
          </h2>
          <div className="space-y-3">
            {questions.map((q, i) => {
              const userAns = answers[i]
              const isCorrect = userAns === q.correct_answer
              return (
                <div key={i} className={`rounded-lg p-4 border ${
                  !userAns ? 'border-slate-200 bg-slate-50' : isCorrect ? 'border-emerald-200 bg-emerald-50/20' : 'border-red-200 bg-red-50/20'
                }`}>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="font-semibold text-xs sm:text-sm text-slate-900">{i + 1}. {q.question_text}</p>
                    <span className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                      !userAns ? 'bg-slate-200 text-slate-700' : isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {!userAns ? 'Skipped' : isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>
                  <div className="space-y-1.5 mb-2">
                    {(q.options || []).map((opt, j) => (
                      <div key={j} className={`text-xs px-3 py-2 rounded-md border flex justify-between items-center ${
                        opt === q.correct_answer ? 'bg-emerald-50 text-emerald-950 font-semibold border-emerald-300' :
                        opt === userAns && !isCorrect ? 'bg-red-50 text-red-950 font-medium border-red-300' : 'bg-white text-slate-600 border-slate-200'
                      }`}>
                        <span>{['A','B','C','D'][j]}. {opt}</span>
                        {opt === q.correct_answer && <span className="font-semibold text-emerald-700">Correct Answer</span>}
                        {opt === userAns && !isCorrect && <span className="font-semibold text-red-700">Your Choice</span>}
                      </div>
                    ))}
                  </div>
                  {q.explanation && (
                    <div className="bg-slate-50 rounded-md p-3 text-xs text-slate-700 border border-slate-200">
                      <span className="font-semibold text-slate-900">Explanation: </span>
                      {q.explanation}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <button onClick={() => router.push(`/student/classes/${classId}`)} className="btn-primary w-full py-3 text-sm font-semibold">
          Back to Class
        </button>
      </main>
    </div>
  )

  return null
}

export default function ClassroomQuiz() {
  return (
    <ProtectedRoute role="student">
      <ClassroomQuizContent />
    </ProtectedRoute>
  )
}
