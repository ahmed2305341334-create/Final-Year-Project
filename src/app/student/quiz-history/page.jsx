"use client"
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getQuizHistory } from '@/services/attemptService'

function QuizHistoryContent() {
  const { user } = useAuth()
  const router = useRouter()
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('All')
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (!user) return
    getQuizHistory(user.id).then(data => { setHistory(data); setLoading(false) })
  }, [user])

  const topics = ['All', ...new Set(history.map(h => h.topic).filter(Boolean))]
  const filtered = filter === 'All' ? history : history.filter(h => h.topic === filter)

  if (loading) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
      </div>
    </div>
  )

  if (selected) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <button onClick={() => setSelected(null)} className="btn-secondary text-xs px-4 py-2 mb-5 font-semibold">
          Back to History List
        </button>

        <div className="card text-center mb-6 border border-slate-200 bg-white p-6 sm:p-8 rounded-lg">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">Attempt Report</p>
          <h1 className="text-2xl font-bold text-slate-900">{selected.topic || 'Quiz'}</h1>
          <p className="text-slate-500 text-xs sm:text-sm mb-5 mt-1">
            {selected.field} | {selected.difficulty} Difficulty | {new Date(selected.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>

          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
              <p className="text-2xl font-bold text-slate-900">{selected.percentage}%</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Score</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
              <p className="text-2xl font-bold text-slate-900">{selected.score}/{selected.total}</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Correct</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5">
              <p className="text-2xl font-bold text-slate-900">{Math.floor((selected.time_taken || 0) / 60)}m</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Time</p>
            </div>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full ${
                selected.percentage >= 70 ? 'bg-emerald-600' : selected.percentage >= 40 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${selected.percentage}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <h3 className="font-bold text-slate-900 text-xs sm:text-sm mb-2.5">
              Strong Areas (70% or higher)
            </h3>
            {(selected.strong_areas || []).length > 0 ? (
              <div className="space-y-1.5">
                {selected.strong_areas.map((a, i) => (
                  <div key={i} className="flex justify-between items-center text-xs text-slate-900 bg-emerald-50/50 rounded px-3 py-1.5 border border-emerald-200">
                    <span className="font-medium">{a.name}</span>
                    <span className="font-bold text-emerald-700">{a.percentage}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">None identified in this attempt.</p>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <h3 className="font-bold text-slate-900 text-xs sm:text-sm mb-2.5">
              Weak Areas (Below 70%)
            </h3>
            {(selected.weak_areas || []).length > 0 ? (
              <div className="space-y-1.5">
                {selected.weak_areas.map((a, i) => (
                  <div key={i} className="flex justify-between items-center text-xs text-slate-900 bg-red-50/50 rounded px-3 py-1.5 border border-red-200">
                    <span className="font-medium">{a.name}</span>
                    <span className="font-bold text-red-700">{a.percentage}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-700 font-medium">No weak areas identified.</p>
            )}
          </div>
        </div>

        {selected.questions && selected.questions.length > 0 && (
          <div className="card mb-6 text-left border border-slate-200 bg-white p-6 rounded-lg">
            <h2 className="text-base font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100">
              Review Questions and Explanations
            </h2>
            <div className="space-y-4">
              {selected.questions.map((q, i) => {
                const userAns = selected.answers?.[i]
                const actualAnswer = q.answer || q.correct_answer
                const isCorrect = userAns === actualAnswer

                return (
                  <div key={i} className={`rounded-lg p-4 border ${
                    !userAns ? 'border-slate-200 bg-slate-50' :
                    isCorrect ? 'border-emerald-200 bg-emerald-50/20' :
                    'border-red-200 bg-red-50/20'
                  }`}>
                    <div className="flex items-start justify-between gap-2 mb-2.5">
                      <p className="font-semibold text-sm text-slate-900">{i + 1}. {q.question || q.question_text}</p>
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded shrink-0 ${
                        !userAns ? 'bg-slate-200 text-slate-700' : isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {!userAns ? 'Skipped' : isCorrect ? 'Correct' : 'Incorrect'}
                      </span>
                    </div>

                    <div className="space-y-1.5 mb-2">
                      {q.options?.map((opt, j) => {
                        const isActual = opt === actualAnswer
                        const isUserChoice = opt === userAns
                        return (
                          <div key={j} className={`text-xs px-3 py-2 rounded-md border flex justify-between items-center ${
                            isActual ? 'bg-emerald-50 text-emerald-950 font-semibold border-emerald-300' :
                            isUserChoice && !isCorrect ? 'bg-red-50 text-red-950 font-medium border-red-300' :
                            'bg-white text-slate-600 border-slate-200'
                          }`}>
                            <span>{['A','B','C','D'][j]}. {opt}</span>
                            {isActual && <span className="font-semibold text-emerald-700">Correct Answer</span>}
                            {isUserChoice && !isCorrect && <span className="font-semibold text-red-700">Your Choice</span>}
                          </div>
                        )
                      })}
                    </div>

                    {q.explanation && (
                      <div className="bg-slate-50 rounded-md p-3 text-xs text-slate-700 border border-slate-200 mt-2.5">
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
          <button
            onClick={() => {
              localStorage.setItem('roadmapData', JSON.stringify({
                subject: selected.subtopic || selected.topic, field: selected.field || selected.topic,
                difficulty: selected.difficulty, score: selected.percentage,
                weakAreas: selected.weak_areas || [], strongAreas: selected.strong_areas || [],
              }))
              router.push('/student/roadmaps')
            }}
            className="btn-primary py-3 text-xs sm:text-sm font-semibold"
          >
            Build Study Plan
          </button>
          <button
            onClick={() => router.push(selected.quiz_type === 'course' ? '/student/courses' : '/student/practice')}
            className="btn-secondary py-3 text-xs sm:text-sm font-semibold"
          >
            {selected.quiz_type === 'course' ? 'Take Another Course Quiz' : 'Retake Practice Quiz'}
          </button>
        </div>
      </main>
    </div>
  )

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
              Performance Archive
            </p>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Quiz History</h1>
            <p className="text-slate-600 text-xs sm:text-sm mt-0.5">{history.length} completed quiz sessions</p>
          </div>
          <button onClick={() => router.push('/student/practice')} className="btn-primary text-xs sm:text-sm px-4 py-2.5 font-semibold">
            New Quiz
          </button>
        </div>

        {history.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
            <div className="stat-card">
              <p className="text-2xl font-bold text-slate-900">{history.length}</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Total Quizzes</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl font-bold text-emerald-700">{Math.round(history.reduce((s, h) => s + Number(h.percentage || 0), 0) / history.length)}%</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Average Score</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl font-bold text-slate-900">{history.filter(h => h.percentage >= 70).length}</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Passed (70%+)</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl font-bold text-slate-900">{Math.max(...history.map(h => h.percentage || 0), 0)}%</p>
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Best Score</p>
            </div>
          </div>
        )}

        {topics.length > 1 && (
          <div className="flex gap-2 mb-5 flex-wrap">
            {topics.map(t => (
              <button
                key={t}
                onClick={() => setFilter(t)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  filter === t
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="card text-center py-14 bg-white border border-slate-200 rounded-lg">
            <p className="text-base font-bold text-slate-900 mb-1">No quiz records found</p>
            <p className="text-xs text-slate-500 mb-4">Complete a practice quiz to view your score breakdown and question history here.</p>
            <button onClick={() => router.push('/student/practice')} className="btn-primary text-xs px-5 py-2.5 font-semibold">
              Start a Practice Quiz
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filtered.map((quiz, i) => (
              <button
                key={i}
                onClick={() => setSelected(quiz)}
                className="w-full card-hover text-left bg-white border border-slate-200 p-4 rounded-lg flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-bold text-slate-900 text-sm">{quiz.topic || 'Quiz'}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-semibold uppercase tracking-wider ${
                      quiz.difficulty === 'Hard' ? 'bg-red-50 text-red-700 border border-red-200' :
                      quiz.difficulty === 'Medium' || quiz.difficulty === 'Normal' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>{quiz.difficulty}</span>
                    {quiz.quiz_type === 'classroom' && <span className="badge-teacher text-[10px]">Classroom</span>}
                    {quiz.quiz_type === 'course' && <span className="badge-student text-[10px]">Course Quiz</span>}
                  </div>
                  <p className="text-slate-500 text-xs">
                    {new Date(quiz.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-xl font-bold ${quiz.percentage >= 70 ? 'text-emerald-700' : quiz.percentage >= 40 ? 'text-amber-600' : 'text-red-600'}`}>
                    {quiz.percentage}%
                  </p>
                  <p className="text-slate-500 text-[11px]">{quiz.score}/{quiz.total} correct</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}

export default function QuizHistory() {
  return (
    <ProtectedRoute role="student">
      <QuizHistoryContent />
    </ProtectedRoute>
  )
}
