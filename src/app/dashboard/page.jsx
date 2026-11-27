"use client"
import { useAuth } from '@/context/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'

export default function Dashboard() {
  const { user, profile, loading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (!user) {
      router.push('/login')
      return
    }

    const cookies = document.cookie.split('; ')
    const intendedCookie = cookies.find(c => c.startsWith('intended_role='))
    const intendedRole = intendedCookie ? intendedCookie.split('=')[1] : null

    if (intendedRole && profile && intendedRole !== profile.role) {
      supabase
        .from('profiles')
        .update({ role: intendedRole })
        .eq('id', user.id)
        .then(() => {
          document.cookie = 'intended_role=; path=/; max-age=0'
          window.location.href =
            intendedRole === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'
        })
      return
    }

    if (intendedCookie) {
      document.cookie = 'intended_role=; path=/; max-age=0'
    }

    const routes = {
      student: '/student/dashboard',
      teacher: '/teacher/dashboard',
      admin: '/admin/dashboard',
    }
    router.push(routes[profile?.role] || '/student/dashboard')
  }, [user, profile, loading, router])

  return (
    <div className="page-container flex items-center justify-center min-h-screen">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-slate-300 border-t-[#2563eb] rounded-full animate-spin mx-auto mb-3" />
        <p className="text-slate-600 text-xs font-medium">Opening your dashboard...</p>
      </div>
    </div>
  )
}
