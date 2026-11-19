"use client"
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getStudentStats } from '@/services/adminService'
import { getQuizHistory } from '@/services/attemptService'
import { getStudentClasses } from '@/services/enrollmentService'

function StudentDashboardContent() {
  const { user, profile } = useAuth()
  const [stats, setStats] = useState(null)
  const [recentQuizzes, setRecentQuizzes] = useState([])
  const [classCount, setClassCount] = useState(0)
  const [loadingStats, setLoadingStats] = useState(true)

  useEffect(() => {
    if (!user) return
    async function load() {
      try {
        const [s, history, classes] = await Promise.all([
          getStudentStats(user.id),
          getQuizHistory(user.id),
          getStudentClasses(user.id),
        ])
        setStats(s)
        setRecentQuizzes(history.slice(0, 5))
        setClassCount(classes.length)
      } catch (err) {
        console.error('Student dashboard load error:', err)
      } finally {
        setLoadingStats(false)
      }
    }
    load()
  }, [user])

  const name = profile?.name || user?.email?.split('@')[0] || 'Student'

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Welcome */}
        <div className="mb-8 fade-in">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
              Student Space
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, <span className="gradient-text">{name}</span> 👋
          </h1>
          <p className="text-slate-500 text-sm mt-1">Ready to challenge yourself with adaptive AI quizzes today?</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 stagger">
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-indigo-600">{loadingStats ? '—' : stats?.totalQuizzes || 0}</p>
            <p className="text-slate-500 text-xs font-semibold mt-1 uppercase tracking-wider">Quizzes Taken</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-emerald-600">{loadingStats ? '—' : `${stats?.avgScore || 0}%`}</p>
            <p className="text-slate-500 text-xs font-semibold mt-1 uppercase tracking-wider">Average Score</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-purple-600">{loadingStats ? '—' : stats?.topicsCompleted || 0}</p>
            <p className="text-slate-500 text-xs font-semibold mt-1 uppercase tracking-wider">Topics Covered</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-amber-600">{loadingStats ? '—' : classCount}</p>
            <p className="text-slate-500 text-xs font-semibold mt-1 uppercase tracking-wider">Classes Joined</p>
          </div>
        </div>

        {/* Featured Banner: PDF / Notes to Quiz */}
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-3xl p-6 sm:p-7 text-white shadow-lg shadow-indigo-500/20 mb-8 fade-in flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center text-2xl shrink-0 border border-white/20">
              📄
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider mb-1.5 backdrop-blur-sm">
                <span>✨</span> New Feature
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white">Generate Quiz from Your Notes & PDFs</h2>
              <p className="text-indigo-100 text-xs sm:text-sm mt-0.5 max-w-xl">
                Upload your lecture slides, readings, or paste study notes. Gemini AI creates tailored MCQs strictly grounded in your material.
              </p>
            </div>
          </div>
          <Link
            href="/student/notes-quiz"
            className="bg-white text-indigo-700 hover:bg-indigo-50 font-bold px-5 py-3 rounded-xl text-xs sm:text-sm transition-all shadow-sm shrink-0 text-center"
          >
            Try Notes to Quiz →
          </Link>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8 stagger">
          <Link href="/student/courses" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                🎓
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Available Courses</h3>
                <p className="text-slate-500 text-xs mt-0.5">Course, subject & topic MCQs</p>
              </div>
            </div>
          </Link>
          <Link href="/student/notes-quiz" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                📄
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Notes to Quiz</h3>
                <p className="text-slate-500 text-xs mt-0.5">Upload PDF slides or paste notes</p>
              </div>
            </div>
          </Link>
          <Link href="/student/practice" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                🧠
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Practice Quiz</h3>
                <p className="text-slate-500 text-xs mt-0.5">20 MCQs with timer & analysis</p>
              </div>
            </div>
          </Link>
          <Link href="/student/classes" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                🏫
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-purple-600 transition-colors">My Classes</h3>
                <p className="text-slate-500 text-xs mt-0.5">Join a class or take exams</p>
              </div>
            </div>
          </Link>
          <Link href="/student/quiz-history" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                📋
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Quiz History</h3>
                <p className="text-slate-500 text-xs mt-0.5">Review attempts & explanations</p>
              </div>
            </div>
          </Link>
          <Link href="/student/course-roadmaps" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                🧭
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Course Learning Roadmaps</h3>
                <p className="text-slate-500 text-xs mt-0.5">Teacher-guided lessons & video tutorials</p>
              </div>
            </div>
          </Link>
          <Link href="/student/roadmaps" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                🗺️
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-600 transition-colors">AI-Personalized Roadmaps</h3>
                <p className="text-slate-500 text-xs mt-0.5">Personalized weak area plans</p>
              </div>
            </div>
          </Link>
        </div>

        {/* Recent Activity */}
        <div className="card fade-in border border-slate-200 bg-white">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <span>📊</span> Recent Quizzes & Activity
            </h2>
            {recentQuizzes.length > 0 && (
              <Link href="/student/quiz-history" className="text-xs font-bold text-indigo-600 hover:text-indigo-700">
                View All →
              </Link>
            )}
          </div>

          {recentQuizzes.length === 0 ? (
            <div className="text-center py-10">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl mx-auto mb-3">
                🎯
              </div>
              <p className="text-slate-600 font-semibold text-sm mb-1">No quizzes taken yet</p>
              <p className="text-slate-400 text-xs mb-4">Start your first AI practice quiz to track your progress!</p>
              <Link href="/student/practice" className="btn-primary text-xs font-bold px-6 py-2.5">
                🚀 Start Practice Quiz
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {recentQuizzes.map((q, i) => (
                <div key={i} className="flex items-center justify-between bg-slate-50/70 rounded-xl px-4 py-3 hover:bg-slate-100/80 transition-colors border border-slate-100">
                  <div className="flex items-center gap-3">
                    <span className="text-xl">{q.percentage >= 70 ? '🏆' : q.percentage >= 40 ? '📚' : '💪'}</span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{q.topic || q.field || 'Quiz'}</p>
                      <p className="text-[11px] text-slate-500 font-medium">
                        {q.difficulty} • {new Date(q.submitted_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                  <span className={`text-base font-extrabold ${q.percentage >= 70 ? 'text-emerald-600' : q.percentage >= 40 ? 'text-amber-600' : 'text-rose-600'
                    }`}>
                    {q.percentage}%
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function StudentDashboard() {
  return (
    <ProtectedRoute role="student">
      <StudentDashboardContent />
    </ProtectedRoute>
  )
}
