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

  // Timer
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
    <div className="page-container min-h-screen"><Navbar />
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    </div>
  )

  // Already attempted — show results
  if (alreadyAttempted && results) return (
    <div className="page-container min-h-screen"><Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="card text-center fade-in bg-white border border-slate-200 shadow-sm p-8">
          <p className="text-5xl mb-3">{results.percentage >= 70 ? '🏆' : results.percentage >= 40 ? '📚' : '💪'}</p>
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">Quiz Already Completed</h1>
          <p className="text-slate-500 mb-5">You scored <b className="text-emerald-600 text-lg">{results.percentage}%</b> ({results.score}/{results.total})</p>
          <button onClick={() => router.push(`/student/classes/${classId}`)} className="btn-primary px-6 py-2.5 font-bold">
            ← Back to Class
          </button>
        </div>
      </div>
    </div>
  )

  const answeredCount = Object.keys(answers).length
  const totalQ = questions.length

  // Quiz in progress
  if (!submitted && !results) return (
    <div className="min-h-screen bg-slate-50" ref={topRef}>
      <div className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200 shadow-xs">
        <div className="max-w-3xl mx-auto px-4 py-3 flex justify-between items-center">
          <div>
            <p className="font-bold text-indigo-600 text-sm">{quiz?.title}</p>
            <p className="text-xs text-slate-500 font-medium">{quiz?.topic} • {quiz?.difficulty} • {answeredCount} of {totalQ} answered</p>
          </div>
          <div className={`text-sm font-bold font-mono px-3.5 py-1.5 rounded-full border transition-colors shadow-xs ${
            timeLeft < 120 ? 'border-rose-200 bg-rose-50 text-rose-700 animate-pulse' :
            timeLeft < 300 ? 'border-amber-200 bg-amber-50 text-amber-700' :
            'border-indigo-200 bg-indigo-50 text-indigo-700'
          }`}>⏱️ {formatTime(timeLeft)}</div>
        </div>
        <div className="max-w-3xl mx-auto px-4 pb-2">
          <div className="w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div className="bg-indigo-600 h-1.5 rounded-full transition-all" style={{ width: `${(answeredCount / totalQ) * 100}%` }} />
          </div>
        </div>
      </div>

      <div className="max-w-3xl mx-auto p-4 space-y-4 pb-32 pt-6">
        {questions.map((q, i) => (
          <div key={i} className={`rounded-2xl p-5 border-2 bg-white shadow-xs transition-all ${answers[i] ? 'border-indigo-500 ring-2 ring-indigo-500/10' : 'border-slate-200'}`}>
            <div className="flex items-start gap-3 mb-4 pb-3 border-b border-slate-100">
              <span className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold ${
                answers[i] ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'}`}>{i + 1}</span>
              <div>
                <p className="font-bold text-slate-900 leading-relaxed text-sm sm:text-base">{q.question_text}</p>
                {q.subtopic && <p className="text-[11px] text-slate-400 font-semibold mt-1">📌 {q.subtopic}</p>}
              </div>
            </div>
            <div className="space-y-2 sm:ml-11 ml-0">
              {(q.options || []).map((opt, j) => {
                const isSelected = answers[i] === opt;
                return (
                  <button key={j} onClick={() => handleAnswer(i, opt)}
                    className={`w-full text-left px-4 py-3 rounded-xl border-2 text-xs sm:text-sm transition-all flex items-center justify-between ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 font-bold shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                    }`}>
                    <div className="flex items-center gap-2.5">
                      <span className="font-bold text-slate-400">{['A','B','C','D'][j]}.</span>
                      <span>{opt}</span>
                    </div>
                    {isSelected && <span className="text-indigo-600 font-bold">✓</span>}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur-xl border-t border-slate-200 p-4 z-50 shadow-lg">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <div className="flex-1">
            {answeredCount < totalQ
              ? <p className="text-xs sm:text-sm font-semibold text-amber-700">⚠️ {totalQ - answeredCount} questions remaining</p>
              : <p className="text-xs sm:text-sm font-semibold text-emerald-700">✅ All questions answered!</p>}
          </div>
          <button onClick={() => submitQuiz(false)}
            className={`px-8 py-3 rounded-xl font-bold text-sm text-white transition-all shadow-md ${
              answeredCount === totalQ ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20' : 'bg-amber-600 hover:bg-amber-500 shadow-amber-600/20'
            }`}>
            {answeredCount === totalQ ? 'Submit Exam' : `Submit (${answeredCount}/${totalQ})`}
          </button>
        </div>
      </div>
    </div>
  )

  // Results after submission
  if (results) return (
    <div className="page-container min-h-screen"><Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="card text-center mb-6 fade-in bg-white border border-slate-200 shadow-xs p-6 sm:p-8">
          <p className="text-6xl mb-3">{results.percentage >= 80 ? '🏆' : results.percentage >= 60 ? '🌟' : results.percentage >= 40 ? '📚' : '💪'}</p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">
            {results.percentage >= 80 ? 'Excellent!' : results.percentage >= 60 ? 'Good Job!' : results.percentage >= 40 ? 'Keep Practicing!' : 'Needs Improvement'}
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mb-4 font-medium">{quiz?.title}</p>
          {results.autoSubmit && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3 py-1.5 text-xs font-semibold mb-4 inline-block">
              ⏱️ Auto-submitted — exam timer reached zero
            </div>
          )}
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-3.5"><p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{results.percentage}%</p><p className="text-xs font-bold text-emerald-800 uppercase tracking-wider mt-0.5">Score</p></div>
            <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-3.5"><p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{results.score}/{results.total}</p><p className="text-xs font-bold text-indigo-800 uppercase tracking-wider mt-0.5">Correct</p></div>
            <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-3.5"><p className="text-2xl sm:text-3xl font-extrabold text-purple-600">{Math.floor(results.timeTaken / 60)}m</p><p className="text-xs font-bold text-purple-800 uppercase tracking-wider mt-0.5">Time</p></div>
          </div>
        </div>

        {/* Q&A Review */}
        <div className="card mb-6 bg-white border border-slate-200 shadow-xs">
          <h2 className="text-lg font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100 flex items-center gap-2">
            <span>📋</span> Exam Review
          </h2>
          <div className="space-y-3">
            {questions.map((q, i) => {
              const userAns = answers[i]
              const isCorrect = userAns === q.correct_answer
              return (
                <div key={i} className={`rounded-2xl p-4 border ${
                  !userAns ? 'border-slate-200 bg-slate-50' : isCorrect ? 'border-emerald-200 bg-emerald-50/30' : 'border-rose-200 bg-rose-50/30'
                }`}>
                  <p className="font-bold text-xs sm:text-sm text-slate-900 mb-2">{!userAns ? '⬜' : isCorrect ? '✅' : '❌'} {i + 1}. {q.question_text}</p>
                  <div className="space-y-1.5 sm:ml-6 ml-0 mb-2">
                    {(q.options || []).map((opt, j) => (
                      <div key={j} className={`text-xs px-3 py-2 rounded-xl border flex justify-between items-center ${
                        opt === q.correct_answer ? 'bg-emerald-100 text-emerald-950 font-bold border-emerald-300' :
                        opt === userAns && !isCorrect ? 'bg-rose-100 text-rose-950 font-semibold border-rose-300' : 'bg-white text-slate-600 border-slate-200'
                      }`}>
                        <span>{['A','B','C','D'][j]}. {opt}</span>
                        {opt === q.correct_answer && <span className="font-bold text-emerald-700">✓ Correct</span>}
                        {opt === userAns && !isCorrect && <span className="font-bold text-rose-700">✗ Your Choice</span>}
                      </div>
                    ))}
                  </div>
                  {q.explanation && (
                    <div className="sm:ml-6 ml-0 bg-amber-50 rounded-xl p-3 text-xs text-amber-950 border-l-4 border-amber-500">
                      💡 {q.explanation}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        <button onClick={() => router.push(`/student/classes/${classId}`)} className="btn-primary w-full py-3.5 text-sm font-bold">
          ← Back to Class
        </button>
      </div>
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
