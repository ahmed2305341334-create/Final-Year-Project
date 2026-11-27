"use client"
import { useAuth } from '@/context/AuthContext'
import { UniversityPortalView } from './student/dashboard/page'
import TeacherDashboard from './teacher/dashboard/page'
import AdminDashboard from './admin/dashboard/page'

export default function Home() {
  const { user, profile } = useAuth()

  if (user && profile?.role === 'teacher') {
    return <TeacherDashboard />
  }

  if (user && profile?.role === 'admin') {
    return <AdminDashboard />
  }

  return <UniversityPortalView allowGuest={true} />
}
