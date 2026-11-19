"use client"
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getStudentAttemptForQuiz } from '@/services/attemptService'
import { getQuizById } from '@/services/quizService'
import { supabase } from '@/lib/supabase'

function StudentDetailContent() {
  const { user } = useAuth()
  const { classId, quizId, studentId } = useParams()
  const router = useRouter()
  const [attempt, setAttempt] = useState(null)
  const [quiz, setQuiz] = useState(null)
  const [studentProfile, setStudentProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showReview, setShowReview] = useState(false)

  useEffect(() => {
    async function load() {
      const [attemptData, quizData, profileData] = await Promise.all([
        getStudentAttemptForQuiz(quizId, studentId),
        getQuizById(quizId),
        supabase.from('profiles').select('name, email').eq('id', studentId).single().then(r => r.data),
      ])
      setAttempt(attemptData)
      setQuiz(quizData)
      setStudentProfile(profileData)
      setLoading(false)
    }
    load()
  }, [quizId, studentId])

  if (loading) return (
    <div className="page-container min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
    </div>
  )

  if (!attempt) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8 text-center">
        <div className="card max-w-sm mx-auto p-8 bg-white border border-slate-200">
          <p className="text-4xl mb-3">📭</p>
          <p className="text-slate-700 font-bold text-base mb-1">No attempt record found</p>
          <p className="text-slate-400 text-xs mb-4">This student has not submitted this quiz yet.</p>
          <button onClick={() => router.back()} className="btn-secondary text-xs px-6 py-2 font-bold">← Go Back</button>
        </div>
      </div>
    </div>
  )

  const questions = attempt.questions || []
  const answers = attempt.answers || {}
  const strongAreas = attempt.strong_areas || []
  const weakAreas = attempt.weak_areas || []
  const pct = Math.round(attempt.percentage)
  const grade = pct >= 80 ? { label: 'Excellent', emoji: '🏆', color: 'emerald' }
    : pct >= 60 ? { label: 'Good', emoji: '🌟', color: 'indigo' }
    : pct >= 40 ? { label: 'Average', emoji: '📚', color: 'amber' }
    : { label: 'Needs Improvement', emoji: '💪', color: 'rose' }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={() => router.push(`/teacher/classes/${classId}/quiz/${quizId}`)} className="text-slate-500 hover:text-indigo-600 text-xs font-bold mb-4 inline-block transition-colors">
          ← Back to Quiz Cohort Overview
        </button>

        {/* ── Student Header Card ── */}
        <div className="card mb-6 fade-in bg-white border border-slate-200 shadow-xs p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-xl font-bold text-indigo-700 shadow-xs">
                {studentProfile?.name?.[0]?.toUpperCase() || '?'}
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-slate-900">{studentProfile?.name || 'Unknown Student'}</h1>
                <p className="text-slate-500 text-xs">{studentProfile?.email}</p>
                <p className="text-slate-400 text-xs mt-0.5">
                  {quiz?.title} • Submitted {new Date(attempt.submitted_at).toLocaleDateString()}
                  {attempt.auto_submit && <span className="ml-2 text-amber-700 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">⏱️ Auto-submitted</span>}
                </p>
              </div>
            </div>
            <div className="text-center sm:text-right">
              <p className="text-3xl">{grade.emoji}</p>
              <p className="text-xs font-extrabold text-slate-700 uppercase tracking-wider mt-0.5">{grade.label}</p>
            </div>
          </div>

          {/* Score Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div className="stat-card">
              <p className={`text-2xl sm:text-3xl font-extrabold ${pct >= 70 ? 'text-emerald-600' : pct >= 40 ? 'text-amber-600' : 'text-rose-600'}`}>{pct}%</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Score</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{attempt.score}/{attempt.total}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Correct</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">
                {Math.floor(attempt.time_taken / 60)}m {attempt.time_taken % 60}s
              </p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Time Taken</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl sm:text-3xl font-extrabold text-slate-700">{attempt.difficulty || quiz?.difficulty || '—'}</p>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Difficulty</p>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200/60">
            <div
              className={`h-full rounded-full transition-all ${pct >= 70 ? 'bg-emerald-500' : pct >= 40 ? 'bg-amber-500' : 'bg-rose-500'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        {/* ── Strong & Weak Areas Section ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6 stagger">
          {/* Strong Areas */}
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-5 fade-in">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">💪</span>
              <div>
                <h2 className="font-bold text-emerald-900 text-sm">Strong Areas</h2>
                <p className="text-[11px] text-emerald-700/80">{strongAreas.length} topic{strongAreas.length !== 1 ? 's' : ''} mastered</p>
              </div>
            </div>
            {strongAreas.length > 0 ? (
              <div className="space-y-2">
                {strongAreas.map((area, i) => {
                  const name = typeof area === 'string' ? area : area.name
                  const areaPct = typeof area === 'string' ? null : area.percentage
                  return (
                    <div key={i} className="bg-white rounded-xl p-3 border border-emerald-100 shadow-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-emerald-950">{name}</span>
                        {areaPct != null && <span className="text-xs font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">{areaPct}%</span>}
                      </div>
                      {typeof area !== 'string' && area.correct != null && (
                        <p className="text-[11px] text-slate-500">{area.correct}/{area.total} correct answers</p>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic py-2">No specific strong areas recorded</p>
            )}
          </div>

          {/* Weak Areas */}
          <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-5 fade-in">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-lg">📉</span>
              <div>
                <h2 className="font-bold text-rose-900 text-sm">Weak Areas (Needs Attention)</h2>
                <p className="text-[11px] text-rose-700/80">{weakAreas.length} topic{weakAreas.length !== 1 ? 's' : ''} flagged</p>
              </div>
            </div>
            {weakAreas.length > 0 ? (
              <div className="space-y-2">
                {weakAreas.map((area, i) => {
                  const name = typeof area === 'string' ? area : area.name
                  const areaPct = typeof area === 'string' ? null : area.percentage
                  return (
                    <div key={i} className="bg-white rounded-xl p-3 border border-rose-100 shadow-xs">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold text-rose-950">{name}</span>
                        {areaPct != null && <span className="text-xs font-extrabold text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">{areaPct}%</span>}
                      </div>
                      {typeof area !== 'string' && area.correct != null && (
                        <p className="text-[11px] text-slate-500">{area.correct}/{area.total} correct</p>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-xs text-emerald-700 font-bold py-2">✨ No weak areas! Full mastery shown.</p>
            )}
          </div>
        </div>

        {/* ── Answer Review Section ── */}
        {questions.length > 0 && (
          <div className="card bg-white border border-slate-200 p-6 rounded-2xl shadow-xs fade-in">
            <button
              onClick={() => setShowReview(!showReview)}
              className="w-full flex items-center justify-between"
            >
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span>📋</span> Student Question Responses
                <span className="text-xs font-normal text-slate-400">({attempt.score} correct, {attempt.total - attempt.score} incorrect)</span>
              </h2>
              <span className="text-xs font-bold text-indigo-600 hover:text-indigo-700 px-3 py-1.5 rounded-lg bg-indigo-50 border border-indigo-100">
                {showReview ? 'Hide Responses ▲' : 'Show Responses ▼'}
              </span>
            </button>

            {showReview && (
              <div className="space-y-3.5 mt-5 stagger pt-4 border-t border-slate-100">
                {questions.map((q, i) => {
                  const userAns = answers[i]
                  const actualAns = q.answer || q.correct_answer
                  const isCorrect = userAns === actualAns
                  return (
                    <div key={i} className={`rounded-xl p-4 border ${
                      !userAns ? 'border-slate-200 bg-slate-50' :
                      isCorrect ? 'border-emerald-200 bg-emerald-50/30' :
                      'border-rose-200 bg-rose-50/30'
                    }`}>
                      <div className="flex items-start gap-2 mb-2">
                        <span className="text-sm font-bold">{!userAns ? '⬜' : isCorrect ? '✅' : '❌'}</span>
                        <p className="font-bold text-xs sm:text-sm text-slate-900">{i + 1}. {q.question || q.question_text}</p>
                      </div>
                      <div className="space-y-1.5 sm:ml-6 ml-0 mb-2">
                        {(q.options || []).map((opt, j) => (
                          <div key={j} className={`text-xs px-3 py-2 rounded-lg flex justify-between items-center ${
                            opt === actualAns ? 'bg-emerald-100 text-emerald-950 font-bold border border-emerald-200' :
                            opt === userAns && !isCorrect ? 'bg-rose-100 text-rose-950 font-semibold border border-rose-200' :
                            'text-slate-600 bg-white border border-slate-200'
                          }`}>
                            <span>{['A','B','C','D'][j]}. {opt}</span>
                            <span>
                              {opt === actualAns && <span className="font-bold text-emerald-700">✓ Correct</span>}
                              {opt === userAns && !isCorrect && <span className="font-bold text-rose-700">✗ Student's Answer</span>}
                            </span>
                          </div>
                        ))}
                      </div>
                      {q.explanation && (
                        <div className="sm:ml-6 ml-0 mt-2 text-xs text-amber-950 bg-amber-50 rounded-lg p-2.5 border-l-4 border-amber-500">
                          💡 <b>Explanation:</b> {q.explanation}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function StudentDetailPage() {
  return (
    <ProtectedRoute role="teacher">
      <StudentDetailContent />
    </ProtectedRoute>
  )
}
