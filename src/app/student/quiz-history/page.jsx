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
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    </div>
  )

  // Detailed Quiz Attempt View
  if (selected) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <button onClick={() => setSelected(null)} className="btn-secondary text-xs px-4 py-2 mb-5 font-bold">
          ← Back to History List
        </button>

        <div className="card text-center mb-6 fade-in border border-slate-200 shadow-xs bg-white p-6 sm:p-8">
          <p className="text-5xl mb-2">{selected.percentage >= 80 ? '🏆' : selected.percentage >= 60 ? '🌟' : '📚'}</p>
          <h1 className="text-2xl font-extrabold text-slate-900">{selected.topic || 'Quiz'}</h1>
          <p className="text-slate-500 text-xs sm:text-sm mb-5 font-medium">
            {selected.field} • {selected.difficulty} Difficulty • {new Date(selected.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
          </p>

          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="bg-emerald-50/70 border border-emerald-100 rounded-2xl p-3.5">
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{selected.percentage}%</p>
              <p className="text-xs font-semibold text-emerald-800 uppercase tracking-wider mt-0.5">Score</p>
            </div>
            <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-3.5">
              <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{selected.score}/{selected.total}</p>
              <p className="text-xs font-semibold text-indigo-800 uppercase tracking-wider mt-0.5">Correct</p>
            </div>
            <div className="bg-purple-50/70 border border-purple-100 rounded-2xl p-3.5">
              <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">{Math.floor((selected.time_taken || 0) / 60)}m</p>
              <p className="text-xs font-semibold text-purple-800 uppercase tracking-wider mt-0.5">Time</p>
            </div>
          </div>

          <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200/60">
            <div 
              className={`h-full rounded-full transition-all ${
                selected.percentage >= 70 ? 'bg-emerald-500' : selected.percentage >= 40 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${selected.percentage}%` }} 
            />
          </div>
        </div>

        {/* Strong & Weak Areas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4">
            <h3 className="font-bold text-emerald-900 text-xs sm:text-sm mb-2.5 flex items-center gap-1.5">
              <span>💪</span> Strong Areas
            </h3>
            {(selected.strong_areas || []).length > 0 ? (
              <div className="space-y-1.5">
                {selected.strong_areas.map((a, i) => (
                  <div key={i} className="flex justify-between items-center text-xs text-emerald-900 bg-white/80 rounded-lg px-3 py-1.5 border border-emerald-100">
                    <span className="font-medium">{a.name}</span>
                    <span className="font-bold">{a.percentage}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500 italic">None identified</p>
            )}
          </div>

          <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-4">
            <h3 className="font-bold text-rose-900 text-xs sm:text-sm mb-2.5 flex items-center gap-1.5">
              <span>📉</span> Weak Areas
            </h3>
            {(selected.weak_areas || []).length > 0 ? (
              <div className="space-y-1.5">
                {selected.weak_areas.map((a, i) => (
                  <div key={i} className="flex justify-between items-center text-xs text-rose-900 bg-white/80 rounded-lg px-3 py-1.5 border border-rose-100">
                    <span className="font-medium">{a.name}</span>
                    <span className="font-bold">{a.percentage}%</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-emerald-700 font-medium">🎉 Great! No weak areas identified.</p>
            )}
          </div>
        </div>

        {/* Q&A Review */}
        {selected.questions && selected.questions.length > 0 && (
          <div className="card mb-6 text-left border border-slate-200 bg-white shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-4 pb-3 border-b border-slate-100 flex items-center gap-2">
              <span>📋</span> Review Questions & Explanations
            </h2>
            <div className="space-y-4">
              {selected.questions.map((q, i) => {
                const userAns = selected.answers?.[i]
                const actualAnswer = q.answer || q.correct_answer
                const isCorrect = userAns === actualAnswer
                
                return (
                  <div key={i} className={`rounded-2xl p-4 border transition-all ${
                    !userAns ? 'border-slate-200 bg-slate-50' :
                    isCorrect ? 'border-emerald-200 bg-emerald-50/30' :
                    'border-rose-200 bg-rose-50/30'
                  }`}>
                    <div className="flex items-start gap-2 mb-2.5">
                      <span className="text-base shrink-0">{!userAns ? '⚪' : isCorrect ? '✅' : '❌'}</span>
                      <p className="font-bold text-sm text-slate-900">{i + 1}. {q.question || q.question_text}</p>
                    </div>

                    <div className="space-y-1.5 mb-2 sm:ml-6 ml-0">
                      {q.options?.map((opt, j) => {
                        const isActual = opt === actualAnswer;
                        const isUserChoice = opt === userAns;
                        return (
                          <div key={j} className={`text-xs px-3 py-2 rounded-xl border flex justify-between items-center ${
                            isActual ? 'bg-emerald-100 text-emerald-950 font-bold border-emerald-300' :
                            isUserChoice && !isCorrect ? 'bg-rose-100 text-rose-950 font-semibold border-rose-300' :
                            'bg-white text-slate-600 border-slate-200'
                          }`}>
                            <span>{['A','B','C','D'][j]}. {opt}</span>
                            {isActual && <span className="font-bold text-emerald-700">✓ Correct</span>}
                            {isUserChoice && !isCorrect && <span className="font-bold text-rose-700">✗ Your Choice</span>}
                          </div>
                        )
                      })}
                    </div>

                    {q.explanation && (
                      <div className="sm:ml-6 ml-0 bg-amber-50 rounded-xl p-3 text-xs text-amber-950 border-l-4 border-amber-500 mt-2.5">
                        <span className="font-bold text-amber-900 block mb-0.5">💡 Explanation:</span> 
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
          <button onClick={() => {
            localStorage.setItem('roadmapData', JSON.stringify({
              subject: selected.subtopic || selected.topic, field: selected.field || selected.topic,
              difficulty: selected.difficulty, score: selected.percentage,
              weakAreas: selected.weak_areas || [], strongAreas: selected.strong_areas || [],
            }))
            router.push('/student/roadmaps')
          }} className="btn-purple py-3.5 text-xs sm:text-sm font-bold">
            🗺️ Generate AI Roadmap
          </button>
          <button onClick={() => router.push(selected.quiz_type === 'course' ? '/student/courses' : '/student/practice')} className="btn-primary py-3.5 text-xs sm:text-sm font-bold">
            🔄 {selected.quiz_type === 'course' ? 'Take Another Course Quiz' : 'Retake Practice Quiz'}
          </button>
        </div>
      </div>
    </div>
  )

  // History List
  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-6 fade-in">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                Attempt Records
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">📋 Quiz History</h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">{history.length} completed quiz sessions</p>
          </div>
          <button onClick={() => router.push('/student/practice')} className="btn-primary text-xs sm:text-sm px-5 py-2.5 font-bold">
            + New Quiz
          </button>
        </div>

        {/* Stats */}
        {history.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 stagger">
            <div className="stat-card">
              <p className="text-2xl font-extrabold text-indigo-600">{history.length}</p>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Total Quizzes</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl font-extrabold text-emerald-600">{Math.round(history.reduce((s, h) => s + Number(h.percentage || 0), 0) / history.length)}%</p>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Average Score</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl font-extrabold text-amber-600">{history.filter(h => h.percentage >= 70).length}</p>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Passed (&gt;70%)</p>
            </div>
            <div className="stat-card">
              <p className="text-2xl font-extrabold text-purple-600">{Math.max(...history.map(h => h.percentage || 0), 0)}%</p>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Best Score</p>
            </div>
          </div>
        )}

        {/* Topic Filters */}
        {topics.length > 1 && (
          <div className="flex gap-2 mb-5 flex-wrap">
            {topics.map(t => (
              <button key={t} onClick={() => setFilter(t)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  filter === t 
                    ? 'bg-indigo-600 text-white shadow-xs' 
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}>{t}</button>
            ))}
          </div>
        )}

        {filtered.length === 0 ? (
          <div className="card text-center py-16 bg-white border border-slate-200">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-3xl mx-auto mb-3">
              📭
            </div>
            <p className="text-lg font-bold text-slate-800 mb-1">No quizzes found</p>
            <p className="text-xs text-slate-400 mb-4">Complete your first practice quiz to see history records here!</p>
            <button onClick={() => router.push('/student/practice')} className="btn-primary text-xs px-6 py-2.5 font-bold">
              🚀 Start a Practice Quiz
            </button>
          </div>
        ) : (
          <div className="space-y-3 stagger">
            {filtered.map((quiz, i) => (
              <button key={i} onClick={() => setSelected(quiz)}
                className="w-full card-hover text-left bg-white border border-slate-200 p-4.5 rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-xl shrink-0">
                    {quiz.percentage >= 80 ? '🏆' : quiz.percentage >= 60 ? '🌟' : '📚'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <span className="font-bold text-slate-900 text-sm">{quiz.topic || 'Quiz'}</span>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        quiz.difficulty === 'Hard' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                        quiz.difficulty === 'Medium' || quiz.difficulty === 'Normal' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                        'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>{quiz.difficulty}</span>
                      {quiz.quiz_type === 'classroom' && <span className="badge-teacher text-[10px]">Classroom</span>}
                      {quiz.quiz_type === 'course' && <span className="badge-student text-[10px]">🎓 Course Quiz</span>}
                    </div>
                    <p className="text-slate-400 text-xs font-medium">
                      {new Date(quiz.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className={`text-xl sm:text-2xl font-extrabold ${quiz.percentage >= 70 ? 'text-emerald-600' : quiz.percentage >= 40 ? 'text-amber-600' : 'text-rose-600'}`}>
                    {quiz.percentage}%
                  </p>
                  <p className="text-slate-400 text-[11px] font-semibold">{quiz.score}/{quiz.total} correct</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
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
