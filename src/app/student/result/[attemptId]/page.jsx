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
      <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
    </div>
  )

  if (!attempt) return null

  const questions = attempt.questions || []
  const answers = attempt.answers || {}

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Score Header */}
        <div className="card mb-6 text-center fade-in bg-white border border-slate-200 shadow-xs p-6 sm:p-8">
          <p className="text-6xl mb-3">
            {attempt.percentage >= 80 ? '🏆' : attempt.percentage >= 60 ? '🌟' : attempt.percentage >= 40 ? '📚' : '💪'}
          </p>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">Quiz Results</h1>
          <p className="text-slate-500 text-xs sm:text-sm mb-5 font-medium">
            <span className="font-bold text-slate-700">{attempt.subtopic || attempt.topic}</span> • {attempt.difficulty} Difficulty
          </p>
          {attempt.auto_submit && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-3.5 py-1.5 text-xs font-semibold mb-5 inline-block">
              ⏱️ Auto-submitted — timer reached zero
            </div>
          )}
          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-3.5">
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{Math.round(attempt.percentage)}%</p>
              <p className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mt-0.5">Score</p>
            </div>
            <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-3.5">
              <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{attempt.score}/{attempt.total}</p>
              <p className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider mt-0.5">Correct</p>
            </div>
            <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-3.5">
              <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">
                {Math.floor(attempt.time_taken / 60)}m {attempt.time_taken % 60}s
              </p>
              <p className="text-[11px] font-bold text-purple-800 uppercase tracking-wider mt-0.5">Time</p>
            </div>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200/60">
            <div className={`h-full rounded-full transition-all ${
              attempt.percentage >= 70 ? 'bg-emerald-500' : attempt.percentage >= 40 ? 'bg-amber-500' : 'bg-rose-500'
            }`} style={{ width: `${attempt.percentage}%` }} />
          </div>
        </div>

        {/* Strong / Weak Areas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 stagger">
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-emerald-900 mb-3 flex items-center gap-1.5">
              <span>💪</span> Strong Areas
            </h2>
            {(attempt.strong_areas || []).length > 0 ? attempt.strong_areas.map((a, i) => (
              <div key={i} className="bg-white border border-emerald-100 rounded-xl px-3 py-2 mb-2 shadow-xs">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-emerald-950">{a.name}</span>
                  <span className="text-emerald-700 font-extrabold text-xs bg-emerald-50 px-2 py-0.5 rounded-full">{a.percentage}%</span>
                </div>
              </div>
            )) : <p className="text-slate-400 text-xs italic">Keep practicing!</p>}
          </div>
          <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-rose-900 mb-3 flex items-center gap-1.5">
              <span>📉</span> Weak Areas
            </h2>
            {(attempt.weak_areas || []).length > 0 ? attempt.weak_areas.map((a, i) => (
              <div key={i} className="bg-white border border-rose-100 rounded-xl px-3 py-2 mb-2 shadow-xs">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-rose-950">{a.name}</span>
                  <span className="text-rose-700 font-extrabold text-xs bg-rose-50 px-2 py-0.5 rounded-full">{a.percentage}%</span>
                </div>
              </div>
            )) : <p className="text-emerald-700 text-xs font-bold">No weak areas! 🎉</p>}
          </div>
        </div>

        {/* Q&A Review */}
        {questions.length > 0 && (
          <div className="card mb-6 bg-white border border-slate-200 p-6 rounded-2xl shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100 flex items-center gap-2">
              <span>📋</span> Question Review & Explanations
            </h2>
            <div className="space-y-3.5">
              {questions.map((q, i) => {
                const userAns = answers[i]
                const actualAns = q.answer || q.correct_answer
                const isCorrect = userAns === actualAns
                return (
                  <div key={i} className={`rounded-2xl p-4 border ${
                    !userAns ? 'border-slate-200 bg-slate-50' :
                    isCorrect ? 'border-emerald-200 bg-emerald-50/30' :
                    'border-rose-200 bg-rose-50/30'
                  }`}>
                    <div className="flex items-start gap-2 mb-2">
                      <span className="text-sm">{!userAns ? '⬜' : isCorrect ? '✅' : '❌'}</span>
                      <p className="font-bold text-xs sm:text-sm text-slate-900">{i + 1}. {q.question || q.question_text}</p>
                    </div>
                    <div className="space-y-1.5 sm:ml-6 ml-0 mb-2">
                      {(q.options || []).map((opt, j) => (
                        <div key={j} className={`text-xs px-3 py-2 rounded-xl border flex justify-between items-center ${
                          opt === actualAns ? 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-200' :
                          opt === userAns && !isCorrect ? 'bg-rose-100 text-rose-950 font-semibold border border-rose-200' :
                          'text-slate-600 bg-white border border-slate-200'
                        }`}>
                          <span>{['A','B','C','D'][j]}. {opt}</span>
                          <span>
                            {opt === actualAns && <span className="font-bold text-emerald-700">✓ Correct</span>}
                            {opt === userAns && !isCorrect && <span className="font-bold text-rose-700">✗ Your answer</span>}
                          </span>
                        </div>
                      ))}
                    </div>
                    {q.explanation && (
                      <div className="sm:ml-6 ml-0 bg-amber-50 rounded-xl p-3 text-xs text-amber-950 border-l-4 border-amber-500">
                        💡 <b>Explanation:</b> {q.explanation}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => router.push('/student/practice')} className="btn-primary py-3.5 text-xs sm:text-sm font-bold">🔄 Start New Quiz</button>
          <button onClick={() => router.push('/student/quiz-history')} className="btn-secondary py-3.5 text-xs sm:text-sm font-bold">📋 View All History</button>
        </div>
      </div>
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
