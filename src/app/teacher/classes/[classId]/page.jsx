"use client"
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getClassById } from '@/services/classService'
import { getClassStudents } from '@/services/enrollmentService'
import { getClassQuizzes, publishQuiz, unpublishQuiz, deleteQuiz } from '@/services/quizService'
import { getClassAttempts } from '@/services/attemptService'

function TeacherClassDetailContent() {
  const { classId } = useParams()
  const { user } = useAuth()
  const router = useRouter()
  const [cls, setCls] = useState(null)
  const [students, setStudents] = useState([])
  const [quizzes, setQuizzes] = useState([])
  const [classAttempts, setClassAttempts] = useState([])
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState('quizzes')

  useEffect(() => {
    if (!classId || !user) return
    loadAll()
  }, [classId, user])

  async function loadAll() {
    const [classData, studentData, quizData, attemptData] = await Promise.all([
      getClassById(classId),
      getClassStudents(classId),
      getClassQuizzes(classId),
      getClassAttempts(classId),
    ])
    setCls(classData)
    setStudents(studentData)
    setQuizzes(quizData)
    setClassAttempts(attemptData)
    setLoading(false)
  }

  async function handleTogglePublish(quiz) {
    if (quiz.is_published) {
      await unpublishQuiz(quiz.id)
    } else {
      await publishQuiz(quiz.id)
    }
    await loadAll()
  }

  async function handleDeleteQuiz(quizId) {
    if (!confirm('Delete this quiz? This cannot be undone.')) return
    await deleteQuiz(quizId)
    await loadAll()
  }

  if (loading) return (
    <div className="page-container min-h-screen"><Navbar />
      <div className="flex items-center justify-center py-24">
        <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
      </div>
    </div>
  )

  if (!cls) return (
    <div className="page-container min-h-screen"><Navbar />
      <div className="text-center py-20 px-4">
        <div className="card max-w-sm mx-auto p-8 border border-slate-200 bg-white">
          <p className="text-4xl mb-3">❌</p>
          <p className="text-base font-bold text-slate-800">Class not found</p>
          <button onClick={() => router.push('/teacher/classes')} className="btn-primary mt-4 text-xs px-6 py-2.5 font-bold">
            ← Back to Classes
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="page-container min-h-screen"><Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="card mb-6 fade-in bg-white border border-slate-200 shadow-xs p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-2xl shrink-0 shadow-xs">
                🏫
              </div>
              <div>
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">{cls.class_name}</h1>
                <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
                  Code: <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">{cls.class_code}</span> • Password: <span className="font-semibold text-slate-700">{cls.class_password}</span>
                </p>
                {cls.description && <p className="text-slate-400 text-xs mt-1">{cls.description}</p>}
              </div>
            </div>
            <Link href={`/teacher/classes/${classId}/create-quiz`} className="btn-primary text-xs sm:text-sm px-5 py-2.5 font-bold shadow-md shadow-indigo-600/20">
              🤖 + Create AI Quiz
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6 stagger">
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{students.length}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Enrolled Students</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">{quizzes.length}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Total Quizzes</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{quizzes.filter(q => q.is_published).length}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Published Live</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-5 border-b border-slate-200 pb-2">
          {['quizzes', 'students', 'performance'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                tab === t 
                  ? 'bg-indigo-600 text-white shadow-xs' 
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}>
              {t === 'quizzes' ? '📝 Class Quizzes' : t === 'students' ? '👥 Student Roster' : '📊 Analytics & Weak Areas'}
            </button>
          ))}
        </div>

        {/* Quizzes Tab */}
        {tab === 'quizzes' && (
          <div>
            {quizzes.length === 0 ? (
              <div className="card text-center py-12 bg-white border border-slate-200">
                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-2xl mx-auto mb-2.5">
                  📝
                </div>
                <p className="text-sm font-bold text-slate-800 mb-1">No quizzes in this class yet</p>
                <p className="text-slate-400 text-xs mb-4">Generate 20 MCQs with AI to assign an exam to your class cohort.</p>
                <Link href={`/teacher/classes/${classId}/create-quiz`} className="btn-primary text-xs px-6 py-2.5 font-bold">
                  🤖 Create First Quiz
                </Link>
              </div>
            ) : (
              <div className="space-y-3 stagger">
                {quizzes.map(quiz => (
                  <div key={quiz.id} className="card bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="font-bold text-slate-900 text-base">{quiz.title}</h3>
                          <span className={`badge text-[10px] ${quiz.is_published ? 'badge-success' : 'badge-admin'}`}>
                            {quiz.is_published ? '🟢 Live / Published' : '⚪ Draft (Unpublished)'}
                          </span>
                        </div>
                        <p className="text-slate-500 text-xs">
                          {quiz.topic} • <span className="font-semibold">{quiz.difficulty}</span> • ⏱️ {quiz.timer_minutes} mins
                          {quiz.quiz_attempts?.[0]?.count > 0 && ` • 👥 ${quiz.quiz_attempts[0].count} student attempts`}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button onClick={() => handleTogglePublish(quiz)}
                          className={`text-xs px-3.5 py-1.5 rounded-xl font-bold transition-all ${
                            quiz.is_published
                              ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                          }`}>
                          {quiz.is_published ? 'Unpublish' : 'Publish Live'}
                        </button>
                        <Link href={`/teacher/classes/${classId}/quiz/${quiz.id}`}
                          className="text-xs px-3.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold border border-indigo-200 transition-all">
                          Review Questions
                        </Link>
                        <button onClick={() => handleDeleteQuiz(quiz.id)}
                          className="text-xs px-2.5 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200 transition-all">
                          🗑️
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Students Tab */}
        {tab === 'students' && (
          <div>
            {students.length === 0 ? (
              <div className="card text-center py-12 bg-white border border-slate-200">
                <div className="w-12 h-12 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-2xl mx-auto mb-2.5">
                  👥
                </div>
                <p className="text-sm font-bold text-slate-800">No students enrolled yet</p>
                <p className="text-slate-400 text-xs mt-1">Share the join code <span className="font-mono font-bold text-indigo-600">{cls.class_code}</span> with your students</p>
              </div>
            ) : (
              <div className="card bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
                <div className="space-y-2.5">
                  {students.map((enrollment, i) => (
                    <div key={i} className="flex items-center justify-between bg-slate-50/70 rounded-xl px-4 py-3 border border-slate-100">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold shadow-xs">
                          {enrollment.profiles?.name?.charAt(0)?.toUpperCase() || '?'}
                        </div>
                        <div>
                          <p className="text-xs sm:text-sm font-bold text-slate-900">{enrollment.profiles?.name || 'Unknown'}</p>
                          <p className="text-[11px] text-slate-400">{enrollment.profiles?.email}</p>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-400 font-medium">
                        Joined {new Date(enrollment.enrolled_at).toLocaleDateString()}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Performance Tab */}
        {tab === 'performance' && (
          <div className="space-y-6">
            {classAttempts.length === 0 ? (
              <div className="card text-center py-12 bg-white border border-slate-200">
                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-2xl mx-auto mb-2.5">
                  📊
                </div>
                <p className="text-sm font-bold text-slate-800">No quiz attempts in this class yet</p>
                <p className="text-slate-400 text-xs mt-1">Student performance analytics will populate as students complete quizzes.</p>
              </div>
            ) : (() => {
              // Aggregate per student
              const studentMap = {}
              classAttempts.forEach(att => {
                const sid = att.student_id
                if (!studentMap[sid]) {
                  studentMap[sid] = {
                    id: sid,
                    name: att.profiles?.name || 'Unknown',
                    email: att.profiles?.email || '',
                    attempts: [],
                    totalScore: 0,
                    totalQuestions: 0,
                    strongMap: {},
                    weakMap: {},
                  }
                }
                const s = studentMap[sid]
                s.attempts.push(att)
                s.totalScore += Number(att.score) || 0
                s.totalQuestions += Number(att.total) || 0
                ;(att.strong_areas || []).forEach(a => {
                  const name = typeof a === 'string' ? a : a.name
                  if (!name) return
                  s.strongMap[name] = (s.strongMap[name] || 0) + 1
                })
                ;(att.weak_areas || []).forEach(a => {
                  const name = typeof a === 'string' ? a : a.name
                  if (!name) return
                  s.weakMap[name] = (s.weakMap[name] || 0) + 1
                })
              })

              const studentList = Object.values(studentMap).sort((a, b) => {
                const avgA = a.totalQuestions ? (a.totalScore / a.totalQuestions) * 100 : 0
                const avgB = b.totalQuestions ? (b.totalScore / b.totalQuestions) * 100 : 0
                return avgB - avgA
              })

              // Class-wide aggregation
              const classStrongMap = {}
              const classWeakMap = {}
              classAttempts.forEach(att => {
                ;(att.strong_areas || []).forEach(a => {
                  const name = typeof a === 'string' ? a : a.name
                  if (!name) return
                  classStrongMap[name] = (classStrongMap[name] || 0) + 1
                })
                ;(att.weak_areas || []).forEach(a => {
                  const name = typeof a === 'string' ? a : a.name
                  if (!name) return
                  classWeakMap[name] = (classWeakMap[name] || 0) + 1
                })
              })
              const topClassStrong = Object.entries(classStrongMap).sort((a,b) => b[1]-a[1]).slice(0,5)
              const topClassWeak = Object.entries(classWeakMap).sort((a,b) => b[1]-a[1]).slice(0,5)
              const totalAttempts = classAttempts.length

              return (
                <>
                  {/* Class-wide overview */}
                  <div className="card fade-in bg-white border border-slate-200 p-6 rounded-2xl shadow-xs">
                    <h2 className="text-base font-bold text-slate-900 mb-4 flex items-center gap-2">
                      <span>📈</span> Class-Wide Performance Summary
                    </h2>
                    <div className="grid grid-cols-3 gap-3 mb-6">
                      <div className="stat-card">
                        <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{totalAttempts}</p>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Total Submissions</p>
                      </div>
                      <div className="stat-card">
                        <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">{studentList.length}</p>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Active Learners</p>
                      </div>
                      <div className="stat-card">
                        <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">
                          {classAttempts.length > 0 ? Math.round(classAttempts.reduce((s,a) => s + Number(a.percentage), 0) / classAttempts.length) : 0}%
                        </p>
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Class Average</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4">
                        <h3 className="font-bold text-emerald-900 text-xs sm:text-sm mb-3">💪 Top Strong Subtopics (Class-Wide)</h3>
                        {topClassStrong.length > 0 ? topClassStrong.map(([name, count], i) => (
                          <div key={i} className="flex items-center justify-between py-2 border-b border-emerald-100 last:border-0">
                            <span className="text-xs font-semibold text-emerald-900">{name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-emerald-700 font-extrabold bg-emerald-100 px-2 py-0.5 rounded-full">{count}x mastered</span>
                            </div>
                          </div>
                        )) : <p className="text-xs text-slate-400 italic">No data yet</p>}
                      </div>
                      <div className="bg-rose-50/60 border border-rose-200 rounded-2xl p-4">
                        <h3 className="font-bold text-rose-900 text-xs sm:text-sm mb-3">📉 Top Weak Subtopics (Needs Review)</h3>
                        {topClassWeak.length > 0 ? topClassWeak.map(([name, count], i) => (
                          <div key={i} className="flex items-center justify-between py-2 border-b border-rose-100 last:border-0">
                            <span className="text-xs font-semibold text-rose-900">{name}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-rose-700 font-extrabold bg-rose-100 px-2 py-0.5 rounded-full">{count}x flagged</span>
                            </div>
                          </div>
                        )) : <p className="text-xs text-slate-400 italic">No weak areas identified!</p>}
                      </div>
                    </div>
                  </div>

                  {/* Student-by-student cards */}
                  <div>
                    <h2 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
                      <span>👤</span> Individual Student Analytics
                    </h2>
                    <div className="space-y-3.5 stagger">
                      {studentList.map(s => {
                        const avg = s.totalQuestions ? Math.round((s.totalScore / s.totalQuestions) * 100) : 0
                        const topStrong = Object.entries(s.strongMap).sort((a,b) => b[1]-a[1]).slice(0, 4)
                        const topWeak = Object.entries(s.weakMap).sort((a,b) => b[1]-a[1]).slice(0, 4)
                        return (
                          <div key={s.id} className="card bg-white border border-slate-200 p-5 rounded-2xl shadow-xs">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-bold shrink-0">
                                  {s.name.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                  <p className="font-bold text-slate-900 text-sm">{s.name}</p>
                                  <p className="text-xs text-slate-400">{s.email} • {s.attempts.length} quiz{s.attempts.length !== 1 ? 'zes' : ''} taken</p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className={`text-xl font-extrabold ${avg >= 70 ? 'text-emerald-600' : avg >= 40 ? 'text-amber-600' : 'text-rose-600'}`}>
                                  {avg}%
                                </p>
                                <p className="text-[10px] uppercase font-bold text-slate-400">avg score</p>
                              </div>
                            </div>

                            {/* Progress bar */}
                            <div className="w-full bg-slate-100 rounded-full h-2 mb-4 overflow-hidden border border-slate-200/60">
                              <div
                                className={`h-full rounded-full transition-all ${avg >= 70 ? 'bg-emerald-500' : avg >= 40 ? 'bg-amber-500' : 'bg-rose-500'}`}
                                style={{ width: `${avg}%` }}
                              />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div>
                                <p className="text-xs text-emerald-800 font-bold mb-1.5">💪 Strong Areas</p>
                                {topStrong.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {topStrong.map(([name, count], j) => (
                                      <span key={j} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
                                        {name}
                                        <span className="font-bold text-emerald-600">×{count}</span>
                                      </span>
                                    ))}
                                  </div>
                                ) : <p className="text-xs text-slate-400 italic">None identified</p>}
                              </div>
                              <div>
                                <p className="text-xs text-rose-800 font-bold mb-1.5">📉 Weak Areas</p>
                                {topWeak.length > 0 ? (
                                  <div className="flex flex-wrap gap-1.5">
                                    {topWeak.map(([name, count], j) => (
                                      <span key={j} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium">
                                        {name}
                                        <span className="font-bold text-rose-600">×{count}</span>
                                      </span>
                                    ))}
                                  </div>
                                ) : <p className="text-xs text-slate-400 italic">None identified</p>}
                              </div>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                </>
              )
            })()}
          </div>
        )}

        <button onClick={() => router.push('/teacher/classes')} className="btn-secondary w-full py-3 mt-6 text-xs sm:text-sm font-bold">
          ← Back to All Classes
        </button>
      </div>
    </div>
  )
}

export default function TeacherClassDetail() {
  return (
    <ProtectedRoute role="teacher">
      <TeacherClassDetailContent />
    </ProtectedRoute>
  )
}
