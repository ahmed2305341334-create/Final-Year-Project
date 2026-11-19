"use client"
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getQuizById, publishQuiz, unpublishQuiz, deleteQuiz } from '@/services/quizService'
import { getQuizQuestions, updateQuestion, deleteQuestion } from '@/services/questionService'
import { getQuizAttemptsByQuiz } from '@/services/attemptService'
import { getClassById } from '@/services/classService'

function QuizDetailContent() {
  const { user } = useAuth()
  const { classId, quizId } = useParams()
  const router = useRouter()
  const [quiz, setQuiz] = useState(null)
  const [cls, setCls] = useState(null)
  const [questions, setQuestions] = useState([])
  const [attempts, setAttempts] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('questions')

  // Editing state
  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    async function load() {
      const [quizData, classData, attemptData, questionData] = await Promise.all([
        getQuizById(quizId),
        getClassById(classId),
        getQuizAttemptsByQuiz(quizId),
        getQuizQuestions(quizId),
      ])
      if (!classData || classData.teacher_id !== user?.id) {
        router.push('/teacher/classes')
        return
      }
      setQuiz(quizData)
      setCls(classData)
      setAttempts(attemptData)
      setQuestions(questionData)
      setLoading(false)
    }
    load()
  }, [classId, quizId, user])

  async function handlePublishToggle() {
    if (!quiz) return
    if (quiz.is_published) {
      await unpublishQuiz(quizId)
      setQuiz({ ...quiz, is_published: false })
    } else {
      await publishQuiz(quizId)
      setQuiz({ ...quiz, is_published: true })
    }
  }

  async function handleDeleteQuiz() {
    if (!confirm('Delete this quiz? All student attempts will be lost.')) return
    await deleteQuiz(quizId)
    router.push(`/teacher/classes/${classId}`)
  }

  // ── Question editing ──
  function startEdit(q) {
    setEditingId(q.id)
    setEditForm({
      question_text: q.question_text,
      options: [...q.options],
      correct_answer: q.correct_answer,
      explanation: q.explanation || '',
      subtopic: q.subtopic || '',
    })
  }

  function cancelEdit() {
    setEditingId(null)
    setEditForm(null)
  }

  function updateEditField(field, value) {
    setEditForm(prev => ({ ...prev, [field]: value }))
  }

  function updateEditOption(index, value) {
    setEditForm(prev => {
      const options = [...prev.options]
      if (prev.correct_answer === options[index]) {
        return { ...prev, options: options.map((o, i) => i === index ? value : o), correct_answer: value }
      }
      options[index] = value
      return { ...prev, options }
    })
  }

  async function handleSaveEdit() {
    if (!editForm || !editingId) return
    if (!editForm.question_text.trim()) return
    if (editForm.options.some(o => !o.trim())) return
    if (!editForm.options.includes(editForm.correct_answer)) {
      alert('Correct answer must match one of the options exactly.')
      return
    }
    setSaving(true)
    const updated = await updateQuestion(editingId, editForm)
    if (updated) {
      setQuestions(prev => prev.map(q => q.id === editingId ? { ...q, ...updated } : q))
    }
    setEditingId(null)
    setEditForm(null)
    setSaving(false)
  }

  async function handleDeleteQuestion(questionId) {
    if (!confirm('Delete this question?')) return
    const ok = await deleteQuestion(questionId)
    if (ok) {
      setQuestions(prev => prev.filter(q => q.id !== questionId))
    }
  }

  if (loading) return (
    <div className="page-container min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
    </div>
  )

  if (!quiz) return null

  const avgScore = attempts.length > 0
    ? Math.round(attempts.reduce((sum, a) => sum + Number(a.percentage), 0) / attempts.length)
    : 0

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-4xl mx-auto px-4 py-8">
        <button onClick={() => router.push(`/teacher/classes/${classId}`)} className="text-slate-500 hover:text-indigo-600 text-xs font-bold mb-4 inline-block transition-colors">
          ← Back to {cls?.class_name}
        </button>

        {/* Quiz Header */}
        <div className="card mb-6 fade-in bg-white border border-slate-200 shadow-xs p-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{quiz.title}</h1>
              <p className="text-slate-500 text-xs sm:text-sm mt-1">
                {quiz.topic}{quiz.subtopic ? ` → ${quiz.subtopic}` : ''} • <span className="font-semibold">{quiz.difficulty}</span> • ⏱️ {quiz.timer_minutes} mins
              </p>
              <div className="flex gap-2 mt-3 items-center">
                <span className={quiz.is_published ? 'badge-success' : 'badge-admin'}>
                  {quiz.is_published ? '🟢 Published Live' : '⚪ Draft (Unpublished)'}
                </span>
                <span className="text-xs text-slate-400 font-semibold">• {questions.length} questions</span>
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <button onClick={handlePublishToggle} className={quiz.is_published ? 'btn-secondary text-xs px-4 py-2 font-bold' : 'btn-success text-xs px-4 py-2 font-bold'}>
                {quiz.is_published ? 'Unpublish' : '🚀 Publish Live'}
              </button>
              <button onClick={handleDeleteQuiz} className="btn-danger text-xs px-4 py-2 font-bold">Delete</button>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6 stagger">
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{questions.length}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Questions</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{attempts.length}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Submissions</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">{avgScore}%</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Class Average</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-5 border-b border-slate-200 pb-2">
          {['questions', 'results'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                tab === t 
                  ? 'bg-indigo-600 text-white shadow-xs' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}>
              {t === 'questions' ? `📝 Questions (${questions.length})` : `📊 Results & Submissions (${attempts.length})`}
            </button>
          ))}
        </div>

        {/* Questions Tab */}
        {tab === 'questions' && (
          <div>
            {questions.length === 0 ? (
              <div className="card text-center py-12 bg-white border border-slate-200">
                <p className="text-4xl mb-3">📝</p>
                <p className="text-slate-400 text-sm">No questions in this quiz</p>
              </div>
            ) : (
              <div className="space-y-4 stagger">
                {questions.map((q, idx) => (
                  <div key={q.id} className="card bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
                    {editingId === q.id ? (
                      /* ── Edit Mode ── */
                      <div className="space-y-4 fade-in">
                        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                          <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Editing Question #{idx + 1}</span>
                          <div className="flex gap-2">
                            <button onClick={handleSaveEdit} disabled={saving}
                              className="text-xs px-4 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500 font-bold transition-all shadow-xs">
                              {saving ? 'Saving...' : '✓ Save Changes'}
                            </button>
                            <button onClick={cancelEdit}
                              className="text-xs px-4 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 font-semibold transition-all">
                              Cancel
                            </button>
                          </div>
                        </div>

                        {/* Question text */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Question Prompt</label>
                          <textarea
                            className="input text-xs min-h-[70px]"
                            value={editForm.question_text}
                            onChange={e => updateEditField('question_text', e.target.value)}
                          />
                        </div>

                        {/* Options */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1.5">Options (select radio for correct answer)</label>
                          <div className="space-y-2">
                            {editForm.options.map((opt, oi) => (
                              <div key={oi} className="flex items-center gap-2">
                                <input
                                  type="radio"
                                  name="correct_answer"
                                  checked={editForm.correct_answer === opt}
                                  onChange={() => updateEditField('correct_answer', opt)}
                                  className="w-4 h-4 accent-emerald-600 cursor-pointer"
                                />
                                <input
                                  className="input text-xs flex-1 py-1.5"
                                  value={opt}
                                  onChange={e => updateEditOption(oi, e.target.value)}
                                  placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                                />
                                {editForm.correct_answer === opt && (
                                  <span className="text-xs text-emerald-700 font-bold whitespace-nowrap bg-emerald-50 px-2 py-0.5 rounded">✓ Correct</span>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Explanation */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Explanation</label>
                          <textarea
                            className="input text-xs min-h-[50px]"
                            value={editForm.explanation}
                            onChange={e => updateEditField('explanation', e.target.value)}
                            placeholder="Why is this the correct answer?"
                          />
                        </div>

                        {/* Subtopic */}
                        <div>
                          <label className="block text-xs font-bold text-slate-700 mb-1">Subtopic Tag</label>
                          <input
                            className="input text-xs py-1.5"
                            value={editForm.subtopic}
                            onChange={e => updateEditField('subtopic', e.target.value)}
                            placeholder="e.g. Binary Trees"
                          />
                        </div>
                      </div>
                    ) : (
                      /* ── View Mode ── */
                      <div>
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-start gap-3 flex-1">
                            <span className="flex-shrink-0 w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold">
                              {idx + 1}
                            </span>
                            <p className="text-sm font-bold text-slate-900 leading-relaxed pt-0.5">{q.question_text}</p>
                          </div>
                          <div className="flex gap-1.5 ml-3 flex-shrink-0">
                            <button onClick={() => startEdit(q)}
                              className="text-xs px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold border border-indigo-200 transition-all">
                              Edit
                            </button>
                            <button onClick={() => handleDeleteQuestion(q.id)}
                              className="text-xs px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold border border-rose-200 transition-all">
                              Del
                            </button>
                          </div>
                        </div>

                        {/* Options display */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:ml-10 ml-0">
                          {q.options?.map((opt, oi) => (
                            <div key={oi} className={`px-3 py-2 rounded-xl text-xs border ${
                              opt === q.correct_answer
                                ? 'border-emerald-300 bg-emerald-50 text-emerald-950 font-bold'
                                : 'border-slate-200 bg-slate-50 text-slate-600'
                            }`}>
                              <span className="font-bold mr-2 text-slate-400">{String.fromCharCode(65 + oi)}.</span>
                              {opt}
                              {opt === q.correct_answer && <span className="ml-1 text-emerald-700">✓</span>}
                            </div>
                          ))}
                        </div>

                        {/* Explanation & subtopic */}
                        {(q.explanation || q.subtopic) && (
                          <div className="sm:ml-10 ml-0 mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500 pt-2 border-t border-slate-100">
                            {q.explanation && <p className="truncate max-w-md" title={q.explanation}>💡 {q.explanation}</p>}
                            {q.subtopic && <p>📌 {q.subtopic}</p>}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Results Tab */}
        {tab === 'results' && (
          <div className="space-y-6">
            {attempts.length === 0 ? (
              <div className="card text-center py-12 bg-white border border-slate-200">
                <p className="text-4xl mb-3">📊</p>
                <p className="text-slate-500 text-sm font-medium">{quiz.is_published ? 'No student submissions yet. Students can now take this quiz in their class view.' : 'Publish this quiz to allow students to take it.'}</p>
              </div>
            ) : (
              <>
                {/* ── Class-Wide Analytics Summary ── */}
                {(() => {
                  const strongMap = {}
                  const weakMap = {}
                  const scoreRanges = { excellent: 0, good: 0, average: 0, poor: 0 }
                  attempts.forEach(att => {
                    const pct = Number(att.percentage)
                    if (pct >= 80) scoreRanges.excellent++
                    else if (pct >= 60) scoreRanges.good++
                    else if (pct >= 40) scoreRanges.average++
                    else scoreRanges.poor++

                    ;(att.strong_areas || []).forEach(a => {
                      const name = typeof a === 'string' ? a : a.name
                      if (!name) return
                      strongMap[name] = (strongMap[name] || 0) + 1
                    })
                    ;(att.weak_areas || []).forEach(a => {
                      const name = typeof a === 'string' ? a : a.name
                      if (!name) return
                      weakMap[name] = (weakMap[name] || 0) + 1
                    })
                  })
                  const topStrong = Object.entries(strongMap).sort((a,b) => b[1]-a[1]).slice(0,5)
                  const topWeak = Object.entries(weakMap).sort((a,b) => b[1]-a[1]).slice(0,5)
                  const total = attempts.length

                  return (
                    <div className="card bg-white border border-slate-200 p-6 rounded-2xl shadow-xs fade-in">
                      <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                        <span>📈</span> Cohort Performance Distribution
                      </h2>

                      {/* Score Distribution */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
                        <div className="bg-emerald-50/70 border border-emerald-100 rounded-xl p-3 text-center">
                          <p className="text-2xl font-extrabold text-emerald-600">{scoreRanges.excellent}</p>
                          <p className="text-[11px] font-bold text-emerald-800 uppercase tracking-wider mt-0.5">≥80% Excellent</p>
                          <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2 overflow-hidden">
                            <div className="bg-emerald-500 h-1.5 rounded-full transition-all" style={{ width: `${total ? (scoreRanges.excellent/total)*100 : 0}%` }} />
                          </div>
                        </div>
                        <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-3 text-center">
                          <p className="text-2xl font-extrabold text-indigo-600">{scoreRanges.good}</p>
                          <p className="text-[11px] font-bold text-indigo-800 uppercase tracking-wider mt-0.5">60-79% Good</p>
                          <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2 overflow-hidden">
                            <div className="bg-indigo-500 h-1.5 rounded-full transition-all" style={{ width: `${total ? (scoreRanges.good/total)*100 : 0}%` }} />
                          </div>
                        </div>
                        <div className="bg-amber-50/70 border border-amber-100 rounded-xl p-3 text-center">
                          <p className="text-2xl font-extrabold text-amber-600">{scoreRanges.average}</p>
                          <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider mt-0.5">40-59% Average</p>
                          <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2 overflow-hidden">
                            <div className="bg-amber-500 h-1.5 rounded-full transition-all" style={{ width: `${total ? (scoreRanges.average/total)*100 : 0}%` }} />
                          </div>
                        </div>
                        <div className="bg-rose-50/70 border border-rose-100 rounded-xl p-3 text-center">
                          <p className="text-2xl font-extrabold text-rose-600">{scoreRanges.poor}</p>
                          <p className="text-[11px] font-bold text-rose-800 uppercase tracking-wider mt-0.5">&lt;40% Needs Help</p>
                          <div className="w-full bg-slate-200 rounded-full h-1.5 mt-2 overflow-hidden">
                            <div className="bg-rose-500 h-1.5 rounded-full transition-all" style={{ width: `${total ? (scoreRanges.poor/total)*100 : 0}%` }} />
                          </div>
                        </div>
                      </div>

                      {/* Top Strong & Weak Areas across all students */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4">
                          <h3 className="font-bold text-emerald-900 text-xs sm:text-sm mb-3 flex items-center justify-between">
                            <span>💪 Class Strong Areas</span>
                            <span className="text-[10px] text-emerald-700/80 font-normal">Most Frequent</span>
                          </h3>
                          {topStrong.length > 0 ? topStrong.map(([name, count], i) => (
                            <div key={i} className="flex items-center justify-between py-1.5 border-b border-emerald-100 last:border-0">
                              <span className="text-xs font-semibold text-emerald-950">{name}</span>
                              <span className="text-xs text-emerald-700 font-extrabold">{count}/{total}</span>
                            </div>
                          )) : (
                            <p className="text-xs text-slate-400 italic">No strong area data yet</p>
                          )}
                        </div>
                        <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-4">
                          <h3 className="font-bold text-rose-900 text-xs sm:text-sm mb-3 flex items-center justify-between">
                            <span>📉 Class Weak Areas</span>
                            <span className="text-[10px] text-rose-700/80 font-normal">Requires Review</span>
                          </h3>
                          {topWeak.length > 0 ? topWeak.map(([name, count], i) => (
                            <div key={i} className="flex items-center justify-between py-1.5 border-b border-rose-100 last:border-0">
                              <span className="text-xs font-semibold text-rose-950">{name}</span>
                              <span className="text-xs text-rose-700 font-extrabold">{count}/{total}</span>
                            </div>
                          )) : (
                            <p className="text-xs text-slate-400 italic">No weak area data yet</p>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })()}

                {/* ── Per-Student Result Cards ── */}
                <div>
                  <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <span>👥</span> Individual Student Submissions
                  </h2>
                  <div className="space-y-3 stagger">
                    {attempts.map(att => {
                      const strong = att.strong_areas || []
                      const weak = att.weak_areas || []
                      return (
                        <div key={att.id} className="card bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold shrink-0">
                                {att.profiles?.name?.charAt(0)?.toUpperCase() || '?'}
                              </div>
                              <div>
                                <p className="font-bold text-slate-900 text-sm">{att.profiles?.name || 'Unknown'}</p>
                                <p className="text-xs text-slate-400">{att.profiles?.email} • {new Date(att.submitted_at).toLocaleDateString()}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="text-right">
                                <p className={`text-xl font-extrabold ${att.percentage >= 70 ? 'text-emerald-600' : att.percentage >= 40 ? 'text-amber-600' : 'text-rose-600'}`}>
                                  {Math.round(att.percentage)}%
                                </p>
                                <p className="text-xs text-slate-400 font-mono">{att.score}/{att.total}</p>
                              </div>
                              <button
                                onClick={() => router.push(`/teacher/classes/${classId}/quiz/${quizId}/student/${att.student_id}`)}
                                className="text-xs px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-200 font-bold transition-all shrink-0"
                              >
                                Review Details →
                              </button>
                            </div>
                          </div>

                          {/* Score bar */}
                          <div className="w-full bg-slate-100 rounded-full h-2 mb-3 overflow-hidden border border-slate-200/60">
                            <div
                              className={`h-full rounded-full transition-all ${att.percentage >= 70 ? 'bg-emerald-500' : att.percentage >= 40 ? 'bg-amber-500' : 'bg-rose-500'}`}
                              style={{ width: `${att.percentage}%` }}
                            />
                          </div>

                          {/* Strong & Weak areas inline */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <p className="text-xs text-emerald-800 font-bold mb-1">💪 Strong Areas</p>
                              {strong.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {strong.map((a, j) => (
                                    <span key={j} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px]">
                                      {typeof a === 'string' ? a : a.name}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400 italic">None identified</p>
                              )}
                            </div>
                            <div>
                              <p className="text-xs text-rose-800 font-bold mb-1">📉 Weak Areas</p>
                              {weak.length > 0 ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {weak.map((a, j) => (
                                    <span key={j} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                                      {typeof a === 'string' ? a : a.name}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-slate-400 italic">None identified</p>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default function QuizDetailPage() {
  return (
    <ProtectedRoute role="teacher">
      <QuizDetailContent />
    </ProtectedRoute>
  )
}
