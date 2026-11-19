"use client"
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getAdminStats } from '@/services/adminService'

function AdminDashboardContent() {
  const { profile } = useAuth()
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      try {
        const s = await getAdminStats()
        setStats(s)
      } catch (err) {
        console.error('Admin dashboard load error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Welcome */}
        <div className="mb-8 fade-in">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
              Platform Administration
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            Admin <span className="gradient-text">Control Panel</span> ⚙️
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">Manage topics, curriculum taxonomy, and user account roles</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5 mb-8 stagger">
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-amber-600">{loading ? '—' : stats?.totalUsers || 0}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Total Users</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-indigo-600">{loading ? '—' : stats?.totalCourses || 0}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Courses</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-blue-600">{loading ? '—' : stats?.totalSubjects || 0}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Subjects</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-indigo-600">{loading ? '—' : stats?.totalTopics || 0}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Topics</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-purple-600">{loading ? '—' : stats?.totalManualQuestions || 0}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Bank Questions</p>
          </div>
          <div className="stat-card">
            <p className="text-3xl font-extrabold text-emerald-600">{loading ? '—' : stats?.totalQuizAttempts || 0}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Quiz Attempts</p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger">
          <Link href="/admin/courses" className="card-hover group bg-white border border-slate-200 p-6 rounded-2xl">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                🎓
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Manage Courses & Subjects</h3>
                <p className="text-slate-500 text-xs mt-0.5">Create courses, add subjects, and organize academic curriculum</p>
              </div>
            </div>
          </Link>
          <Link href="/admin/topics" className="card-hover group bg-white border border-slate-200 p-6 rounded-2xl">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                📚
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">Manage Topics & Subtopics</h3>
                <p className="text-slate-500 text-xs mt-0.5">Add, edit, delete topics, and assign topics to subjects</p>
              </div>
            </div>
          </Link>
          <Link href="/admin/questions" className="card-hover group bg-white border border-slate-200 p-6 rounded-2xl">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                ❓
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-purple-600 transition-colors">Question Bank Management</h3>
                <p className="text-slate-500 text-xs mt-0.5">View teacher-created questions, add, edit, publish, or delete MCQs</p>
              </div>
            </div>
          </Link>
          <Link href="/admin/users" className="card-hover group bg-white border border-slate-200 p-6 rounded-2xl">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-2xl group-hover:scale-110 transition-transform shadow-xs">
                👥
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900 group-hover:text-amber-600 transition-colors">Manage Teachers & Students</h3>
                <p className="text-slate-500 text-xs mt-0.5">Review accounts, assign roles, and administer platform members</p>
              </div>
            </div>
          </Link>
        </div>
      </div>
    </div>
  )
}

export default function AdminDashboard() {
  return (
    <ProtectedRoute role="admin">
      <AdminDashboardContent />
    </ProtectedRoute>
  )
}
