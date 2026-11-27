"use client"
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export default function ProtectedRoute({ children, role }) {
  const { user, profile, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return

    if (!user) {
      router.push('/login')
      return
    }

    if (role && profile && profile.role !== role) {
      const dashboardMap = {
        student: '/student/dashboard',
        teacher: '/teacher/dashboard',
        admin: '/admin/dashboard',
      }
      router.push(dashboardMap[profile.role] || '/login')
    }
  }, [user, profile, loading, role, router])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-slate-300 border-t-[#2563eb] rounded-full animate-spin mx-auto mb-3" />
          <p className="text-slate-600 text-xs font-medium">Loading account...</p>
        </div>
      </div>
    )
  }

  if (!user) return null

  if (user && !profile) {
    return (
      <div className="min-h-screen bg-[#f8fafc] flex flex-col items-center justify-center p-6 text-center">
        <div className="card max-w-md w-full p-6 bg-white border border-slate-200">
          <h2 className="text-lg font-bold text-red-700 mb-2">Account Profile Not Found</h2>
          <p className="text-slate-600 text-sm mb-6 leading-relaxed">
            Your user profile could not be loaded. Sign out to clear the current session, then sign in again.
          </p>
          <button
            type="button"
            onClick={async () => {
              try { await supabase.auth.signOut() } catch (e) {}
              localStorage.clear()
              sessionStorage.clear()
              document.cookie.split(';').forEach(c => {
                document.cookie = c.replace(/^ +/, '').replace(/=.*/, '=;expires=' + new Date().toUTCString() + ';path=/')
              })
              window.location.href = '/login'
            }}
            className="btn-danger w-full"
          >
            Reset Session and Sign Out
          </button>
        </div>
      </div>
    )
  }

  if (role && profile?.role !== role) return null

  return children
}
