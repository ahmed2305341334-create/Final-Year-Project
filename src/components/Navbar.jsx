"use client"
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { useRouter, usePathname } from 'next/navigation'
import { useState } from 'react'

export default function Navbar() {
  const { user, profile, signOut } = useAuth()
  const router = useRouter()
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)

  if (!user || !profile) return null

  const role = profile.role
  const name = profile.name || user.email?.split('@')[0] || 'User'
  const initial = name.charAt(0).toUpperCase()

  const navLinks = {
    student: [
      { href: '/student/dashboard', label: 'Dashboard', icon: '🏠' },
      { href: '/student/courses', label: 'Courses Quiz', icon: '🎓' },
      { href: '/student/practice', label: 'Practice Quiz', icon: '🧠' },
      { href: '/student/notes-quiz', label: 'Notes to Quiz', icon: '📄' },
      { href: '/student/classes', label: 'My Classes', icon: '🏫' },
      { href: '/student/quiz-history', label: 'History', icon: '📋' },
      { href: '/student/course-roadmaps', label: 'Course Roadmaps', icon: '🧭' },
      { href: '/student/roadmaps', label: 'AI Roadmaps', icon: '🗺️' },
    ],
    teacher: [
      { href: '/teacher/dashboard', label: 'Dashboard', icon: '🏠' },
      { href: '/teacher/classes', label: 'My Classes', icon: '🏫' },
      { href: '/teacher/questions', label: 'My Questions', icon: '📝' },
      { href: '/teacher/questions/add', label: 'Add Question', icon: '➕' },
      { href: '/teacher/roadmaps', label: 'Course Roadmaps', icon: '🧭' },
    ],
    admin: [
      { href: '/admin/dashboard', label: 'Dashboard', icon: '🏠' },
      { href: '/admin/courses', label: 'Courses & Subjects', icon: '🎓' },
      { href: '/admin/topics', label: 'Topics', icon: '📚' },
      { href: '/admin/questions', label: 'Questions', icon: '❓' },
      { href: '/admin/users', label: 'Users', icon: '👥' },
    ],
  }

  const links = navLinks[role] || []
  const roleBadge = {
    student: 'badge-student',
    teacher: 'badge-teacher',
    admin: 'badge-admin',
  }[role]

  async function handleLogout() {
    await signOut()
    window.location.href = '/login'
  }

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-xl border-b border-slate-200/80 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href={links[0]?.href || '/'} className="flex items-center gap-2.5 shrink-0 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white text-lg shadow-sm shadow-indigo-500/20 group-hover:scale-105 transition-transform">
              🎓
            </div>
            <div>
              <span className="font-extrabold text-slate-900 text-base tracking-tight block leading-none">
                AI Learning
              </span>
              <span className="text-[10px] text-indigo-600 font-semibold tracking-wide uppercase block mt-0.5">
                Companion
              </span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-1.5 bg-slate-100/70 p-1 rounded-xl border border-slate-200/60">
            {links.map(link => {
              const isActive = pathname === link.href || (link.href !== '/' && pathname?.startsWith(link.href + '/'))
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                    isActive
                      ? 'bg-white text-indigo-700 shadow-xs border border-slate-200/60 font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <span className="text-sm">{link.icon}</span>
                  {link.label}
                </Link>
              )
            })}
          </div>

          {/* User Menu */}
          <div className="flex items-center gap-3">
            <span className={roleBadge}>{role}</span>
            <div className="hidden sm:flex items-center gap-2.5 pl-2 border-l border-slate-200">
              <div className="w-8 h-8 rounded-full bg-gradient-to-r from-indigo-600 to-indigo-700 flex items-center justify-center text-xs font-bold text-white shadow-xs">
                {initial}
              </div>
              <span className="text-xs font-semibold text-slate-700 max-w-[120px] truncate">{name}</span>
            </div>
            <button
              onClick={handleLogout}
              className="text-slate-500 hover:text-rose-600 text-xs font-medium transition-colors px-2.5 py-1.5 rounded-lg hover:bg-rose-50"
            >
              Sign out
            </button>

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileOpen(!mobileOpen)}
              className="md:hidden text-slate-600 hover:text-slate-900 p-1.5 rounded-lg hover:bg-slate-100"
            >
              {mobileOpen ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
                </svg>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Nav */}
        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 py-3 pb-4 space-y-1 fade-in">
            {links.map(link => {
              const isActive = pathname === link.href || (link.href !== '/' && pathname?.startsWith(link.href + '/'))
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                    isActive
                      ? 'bg-indigo-50 text-indigo-700 font-bold border border-indigo-100'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="text-base">{link.icon}</span>
                  {link.label}
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </nav>
  )
}
