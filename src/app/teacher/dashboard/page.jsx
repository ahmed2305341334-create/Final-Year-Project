"use client"
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getTeacherStats } from '@/services/adminService'
import { getTeacherClasses } from '@/services/classService'

function TeacherDashboardContent() {
  const { user, profile } = useAuth()
  const [stats, setStats] = useState(null)
  const [classes, setClasses] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!user) return
    async function load() {
      try {
        const [s, c] = await Promise.all([
          getTeacherStats(user.id),
          getTeacherClasses(user.id),
        ])
        setStats(s)
        setClasses(c)
      } catch (err) {
        console.error('Teacher dashboard load error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user])

  const name = profile?.name || 'Teacher'

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Welcome */}
        <div className="mb-8 fade-in">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
              Instructor Portal
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Welcome back, <span className="gradient-text">{name}</span> 👩‍🏫
          </h1>
          <p className="text-slate-500 text-sm mt-0.5">Manage your classroom cohorts, generate AI exams, and track student scores</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8 stagger">
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-purple-600">{loading ? '—' : stats?.totalClasses || 0}</p>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mt-1">Active Classes</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-indigo-600">{loading ? '—' : stats?.totalStudents || 0}</p>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mt-1">Enrolled Students</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-emerald-600">{loading ? '—' : stats?.totalQuizzes || 0}</p>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mt-1">Class Quizzes</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-amber-600">{loading ? '—' : stats?.totalQuestions || 0}</p>
            <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider mt-1">My Bank Questions</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 stagger">
          <Link href="/teacher/questions/add" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                ✍️
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">Add Manual Question</h3>
                <p className="text-slate-500 text-xs mt-0.5">Create MCQs by Course, Subject, Topic & Difficulty</p>
              </div>
            </div>
          </Link>
          <Link href="/teacher/questions" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                📝
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-600 transition-colors">My Questions Bank</h3>
                <p className="text-slate-500 text-xs mt-0.5">View, filter, edit, publish, or delete your questions</p>
              </div>
            </div>
          </Link>
          <Link href="/teacher/roadmaps" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                🧭
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Manual Course Roadmaps</h3>
                <p className="text-slate-500 text-xs mt-0.5">Create step-by-step course lessons with embedded YouTube videos</p>
              </div>
            </div>
          </Link>
          <Link href="/teacher/classes" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                ➕
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Create New Class</h3>
                <p className="text-slate-500 text-xs mt-0.5">Set up a cohort with auto-generated passcodes</p>
              </div>
            </div>
          </Link>
          <Link href="/teacher/classes" className="card-hover group bg-white border border-slate-200">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                🏫
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Manage Classes & Quizzes</h3>
                <p className="text-slate-500 text-xs mt-0.5">View classes, generate AI tests, review scores</p>
              </div>
            </div>
          </Link>
        </div>

        {/* My Classes */}
        <div className="card fade-in bg-white border border-slate-200">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <span>🏫</span> My Classes ({classes.length})
            </h2>
            <Link href="/teacher/classes" className="text-indigo-600 text-xs font-bold hover:text-indigo-700 transition-colors">
              View All →
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-12">
              <div className="w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-2"></div>
              <p className="text-slate-400 text-xs">Loading classes...</p>
            </div>
          ) : classes.length === 0 ? (
            <div className="text-center py-10">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-2xl mx-auto mb-3">
                🏫
              </div>
              <p className="text-slate-700 font-semibold text-sm mb-1">No classes created yet</p>
              <p className="text-slate-400 text-xs mb-4">Create your first class cohort to start assigning quizzes.</p>
              <Link href="/teacher/classes" className="btn-primary text-xs px-6 py-2.5 font-bold">
                ➕ Create First Class
              </Link>
            </div>
          ) : (
            <div className="space-y-2.5">
              {classes.slice(0, 5).map((cls) => (
                <Link
                  key={cls.id}
                  href={`/teacher/classes/${cls.id}`}
                  className="flex items-center justify-between bg-slate-50/70 rounded-xl px-4 py-3 hover:bg-slate-100/80 transition-colors border border-slate-100"
                >
                  <div>
                    <p className="text-sm font-bold text-slate-900">{cls.class_name}</p>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Join Code: <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">{cls.class_code}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
                      {cls.enrollments?.[0]?.count || 0} students
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function TeacherDashboard() {
  return (
    <ProtectedRoute role="teacher">
      <TeacherDashboardContent />
    </ProtectedRoute>
  )
}
