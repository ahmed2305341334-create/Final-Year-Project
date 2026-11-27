"use client"
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getQuizAttemptById } from '@/services/attemptService'

function ResultContent() {
  const { user } = useAuth()
  const { attemptId } = useParams()
  const router = useRouter()
  const [attempt, setAttempt] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!attemptId) return
    async function load() {
      const data = await getQuizAttemptById(attemptId)
      if (!data || data.student_id !== user?.id) {
        router.push('/student/quiz-history')
        return
      }
      setAttempt(data)
      setLoading(false)
    }
    load()
  }, [attemptId, user])

  if (loading) return (
    <div className="page-container min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  )

  if (!attempt) return null

  const questions = attempt.questions || []
  const answers = attempt.answers || {}

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="card mb-6 text-center bg-white border border-slate-200 p-6 sm:p-8 rounded-lg">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">Assessment Report</p>
          <h1 className="text-2xl font-bold text-slate-900 mb-1">Quiz Results</h1>
          <p className="text-slate-600 text-xs sm:text-sm mb-5">
            <span className="font-semibold text-slate-800">{attempt.subtopic || attempt.topic}</span> | {attempt.difficulty} Difficulty
          </p>
          {attempt.auto_submit && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-md px-3.5 py-1.5 text-xs font-medium mb-5 inline-block">
              Auto-submitted when the timer reached zero
            </div>
          )}
          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
              <p className="text-2xl font-bold text-slate-900">{Math.round(attempt.percentage)}%</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Score</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
              <p className="text-2xl font-bold text-slate-900">{attempt.score}/{attempt.total}</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Correct</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
              <p className="text-2xl font-bold text-slate-900">
                {Math.floor(attempt.time_taken / 60)}m {attempt.time_taken % 60}s
              </p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Time</p>
            </div>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                attempt.percentage >= 70 ? 'bg-emerald-600' : attempt.percentage >= 40 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${attempt.percentage}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-bold text-slate-900 mb-3">
              Strong Areas
            </h2>
            {(attempt.strong_areas || []).length > 0 ? attempt.strong_areas.map((a, i) => (
              <div key={i} className="bg-emerald-50/50 border border-emerald-200 rounded-md px-3 py-2 mb-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-slate-900">{a.name}</span>
                  <span className="text-emerald-700 font-bold text-xs">{a.percentage}%</span>
                </div>
              </div>
            )) : <p className="text-slate-500 text-xs">Keep practicing to build strong areas.</p>}
          </div>
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <h2 className="text-sm font-bold text-slate-900 mb-3">
              Weak Areas
            </h2>
            {(attempt.weak_areas || []).length > 0 ? attempt.weak_areas.map((a, i) => (
              <div key={i} className="bg-red-50/50 border border-red-200 rounded-md px-3 py-2 mb-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-medium text-slate-900">{a.name}</span>
                  <span className="text-red-700 font-bold text-xs">{a.percentage}%</span>
                </div>
              </div>
            )) : <p className="text-emerald-700 text-xs font-semibold">No weak areas identified.</p>}
          </div>
        </div>

        {questions.length > 0 && (
          <div className="card mb-6 bg-white border border-slate-200 p-6 rounded-lg">
            <h2 className="text-base font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100">
              Question Review and Explanations
            </h2>
            <div className="space-y-3.5">
              {questions.map((q, i) => {
                const userAns = answers[i]
                const actualAns = q.answer || q.correct_answer
                const isCorrect = userAns === actualAns
                return (
                  <div key={i} className={`rounded-lg p-4 border ${
                    !userAns ? 'border-slate-200 bg-slate-50' :
                    isCorrect ? 'border-emerald-200 bg-emerald-50/20' :
                    'border-red-200 bg-red-50/20'
                  }`}>
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="font-semibold text-xs sm:text-sm text-slate-900">{i + 1}. {q.question || q.question_text}</p>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                        !userAns ? 'bg-slate-200 text-slate-700' : isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {!userAns ? 'Skipped' : isCorrect ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>
                    <div className="space-y-1.5 mb-2">
                      {(q.options || []).map((opt, j) => (
                        <div key={j} className={`text-xs px-3 py-2 rounded-md border flex justify-between items-center ${
                          opt === actualAns ? 'bg-emerald-50 text-emerald-950 font-semibold border-emerald-300' :
                          opt === userAns && !isCorrect ? 'bg-red-50 text-red-950 font-medium border-red-300' :
                          'text-slate-600 bg-white border-slate-200'
                        }`}>
                          <span>{['A','B','C','D'][j]}. {opt}</span>
                          <span>
                            {opt === actualAns && <span className="font-semibold text-emerald-700">Correct Answer</span>}
                            {opt === userAns && !isCorrect && <span className="font-semibold text-red-700">Your Answer</span>}
                          </span>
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
        )}

        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => router.push('/student/practice')} className="btn-primary py-3 text-xs sm:text-sm font-semibold">Start New Quiz</button>
          <button onClick={() => router.push('/student/quiz-history')} className="btn-secondary py-3 text-xs sm:text-sm font-semibold">View All History</button>
        </div>
      </main>
    </div>
  )
}

export default function ResultPage() {
  return (
    <ProtectedRoute role="student">
      <ResultContent />
    </ProtectedRoute>
  )
}
