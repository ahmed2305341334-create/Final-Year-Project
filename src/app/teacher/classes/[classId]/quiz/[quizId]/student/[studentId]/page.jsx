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
      <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  )

  if (!attempt) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8 text-center">
        <div className="card max-w-sm mx-auto p-8 bg-white border border-slate-200 rounded-lg">
          <p className="text-slate-900 font-bold text-base mb-1">No attempt record found</p>
          <p className="text-slate-500 text-xs mb-4">This student has not submitted this quiz yet.</p>
          <button onClick={() => router.back()} className="btn-secondary text-xs px-5 py-2 font-semibold">Go Back</button>
        </div>
      </div>
    </div>
  )

  const questions = attempt.questions || []
  const answers = attempt.answers || {}
  const strongAreas = attempt.strong_areas || []
  const weakAreas = attempt.weak_areas || []
  const pct = Math.round(attempt.percentage)
  const grade = pct >= 80 ? { label: 'Excellent', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
    : pct >= 60 ? { label: 'Good', badge: 'bg-slate-100 text-slate-800 border-slate-200' }
    : pct >= 40 ? { label: 'Average', badge: 'bg-amber-50 text-amber-800 border-amber-200' }
    : { label: 'Needs Improvement', badge: 'bg-red-50 text-red-700 border-red-200' }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={() => router.push(`/teacher/classes/${classId}/quiz/${quizId}`)} className="text-slate-600 hover:text-slate-900 text-xs font-semibold mb-4 inline-block">
          Back to Quiz Cohort Overview
        </button>

        <div className="card mb-6 bg-white border border-slate-200 p-6 rounded-lg">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-base font-bold text-slate-800">
                {studentProfile?.name?.[0]?.toUpperCase() || 'S'}
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900">{studentProfile?.name || 'Student'}</h1>
                <p className="text-slate-500 text-xs">{studentProfile?.email}</p>
                <p className="text-slate-500 text-xs mt-0.5">
                  {quiz?.title} | Submitted {new Date(attempt.submitted_at).toLocaleDateString()}
                  {attempt.auto_submit && <span className="ml-2 text-amber-800 font-semibold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">Auto-submitted</span>}
                </p>
              </div>
            </div>
            <div className="sm:text-right">
              <span className={`inline-block text-xs font-semibold px-3 py-1 rounded border ${grade.badge}`}>
                {grade.label}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            <div className="stat-card">
              <p className={`text-2xl font-bold ${pct >= 70 ? 'text-emerald-700' : pct >= 40 ? 'text-amber-600' : 'text-red-600'}`}>{pct}%</p>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Score</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl font-bold text-slate-900">{attempt.score}/{attempt.total}</p>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Correct</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl font-bold text-slate-900">
                {Math.floor(attempt.time_taken / 60)}m {attempt.time_taken % 60}s
              </p>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Time Taken</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl font-bold text-slate-900">{attempt.difficulty || quiz?.difficulty || 'Normal'}</p>
              <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Difficulty</p>
            </div>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${pct >= 70 ? 'bg-emerald-600' : pct >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="mb-3">
              <h2 className="font-bold text-slate-900 text-sm">Strong Areas</h2>
              <p className="text-[11px] text-slate-500">{strongAreas.length} topic{strongAreas.length !== 1 ? 's' : ''} mastered</p>
            </div>
            {strongAreas.length > 0 ? (
              <div className="space-y-2">
                {strongAreas.map((area, i) => {
                  const name = typeof area === 'string' ? area : area.name
                  const areaPct = typeof area === 'string' ? null : area.percentage
                  return (
                    <div key={i} className="bg-emerald-50/50 rounded-md p-3 border border-emerald-200">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-xs font-semibold text-slate-900">{name}</span>
                        {areaPct != null && <span className="text-xs font-bold text-emerald-700">{areaPct}%</span>}
                      </div>
                      {typeof area !== 'string' && area.correct != null && (
                        <p className="text-[11px] text-slate-500">{area.correct}/{area.total} correct answers</p>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-xs text-slate-500 py-2">No specific strong areas recorded.</p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5">
            <div className="mb-3">
              <h2 className="font-bold text-slate-900 text-sm">Weak Areas (Needs Attention)</h2>
              <p className="text-[11px] text-slate-500">{weakAreas.length} topic{weakAreas.length !== 1 ? 's' : ''} flagged</p>
            </div>
            {weakAreas.length > 0 ? (
              <div className="space-y-2">
                {weakAreas.map((area, i) => {
                  const name = typeof area === 'string' ? area : area.name
                  const areaPct = typeof area === 'string' ? null : area.percentage
                  return (
                    <div key={i} className="bg-red-50/50 rounded-md p-3 border border-red-200">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-xs font-semibold text-slate-900">{name}</span>
                        {areaPct != null && <span className="text-xs font-bold text-red-700">{areaPct}%</span>}
                      </div>
                      {typeof area !== 'string' && area.correct != null && (
                        <p className="text-[11px] text-slate-500">{area.correct}/{area.total} correct</p>
                      )}
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="text-xs text-emerald-700 font-semibold py-2">No weak areas identified.</p>
            )}
          </div>
        </div>

        {questions.length > 0 && (
          <div className="card bg-white border border-slate-200 p-6 rounded-lg">
            <button
              onClick={() => setShowReview(!showReview)}
              className="w-full flex items-center justify-between"
            >
              <h2 className="text-base font-bold text-slate-900">
                Student Question Responses
                <span className="text-xs font-normal text-slate-500 ml-2">({attempt.score} correct, {attempt.total - attempt.score} incorrect)</span>
              </h2>
              <span className="text-xs font-semibold text-slate-700 hover:text-slate-900 px-3 py-1.5 rounded bg-slate-100 border border-slate-200">
                {showReview ? 'Hide Responses' : 'Show Responses'}
              </span>
            </button>

            {showReview && (
              <div className="space-y-3.5 mt-5 pt-4 border-t border-slate-100">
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
                          <div key={j} className={`text-xs px-3 py-2 rounded-md flex justify-between items-center ${
                            opt === actualAns ? 'bg-emerald-50 text-emerald-950 font-semibold border border-emerald-300' :
                            opt === userAns && !isCorrect ? 'bg-red-50 text-red-950 font-medium border border-red-300' :
                            'text-slate-600 bg-white border border-slate-200'
                          }`}>
                            <span>{['A','B','C','D'][j]}. {opt}</span>
                            <span>
                              {opt === actualAns && <span className="font-semibold text-emerald-700">Correct Answer</span>}
                              {opt === userAns && !isCorrect && <span className="font-semibold text-red-700">Student Answer</span>}
                            </span>
                          </div>
                        ))}
                      </div>
                      {q.explanation && (
                        <div className="mt-2 text-xs text-slate-700 bg-slate-50 rounded-md p-2.5 border border-slate-200">
                          <strong className="text-slate-900">Explanation:</strong> {q.explanation}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </main>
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
