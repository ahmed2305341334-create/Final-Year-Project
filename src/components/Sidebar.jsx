"use client"
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { usePathname } from 'next/navigation'

const navLinks = {
  student: [
    { href: '/student/dashboard', label: 'Dashboard', icon: '🏠' },
    { href: '/student/courses', label: 'Courses Quiz', icon: '🎓' },
    { href: '/student/practice', label: 'Practice', icon: '🧠' },
    { href: '/student/notes-quiz', label: 'Notes to Quiz', icon: '📄' },
    { href: '/student/classes', label: 'Classes', icon: '🏫' },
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

export default function Sidebar() {
  const { user, profile, signOut } = useAuth()
  const pathname = usePathname()

  if (!user || !profile) return null

  const links = navLinks[profile.role] || []
  const name = profile.name || user.email?.split('@')[0] || 'User'
  const initial = name.charAt(0).toUpperCase()

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-slate-200 min-h-screen sticky top-0 shadow-xs">
      {/* Logo */}
      <div className="flex items-center gap-2.5 p-5 border-b border-slate-100">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white text-lg shadow-sm">
          🎓
        </div>
        <div>
          <span className="font-extrabold text-slate-900 text-sm block leading-none">AI Learning</span>
          <span className="text-[10px] text-indigo-600 font-semibold tracking-wide uppercase block mt-0.5">Platform</span>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 p-3.5 space-y-1">
        {links.map(link => {
          const isActive = pathname === link.href || (link.href !== '/' && pathname?.startsWith(link.href + '/'))
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                isActive
                  ? 'bg-indigo-50 text-indigo-700 border border-indigo-100 shadow-xs font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span className="text-base">{link.icon}</span>
              {link.label}
            </Link>
          )
        })}
      </nav>

      {/* User Info */}
      <div className="p-4 border-t border-slate-100 bg-slate-50/50">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-indigo-700 flex items-center justify-center text-xs font-bold text-white shadow-xs">
            {initial}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold text-slate-800 truncate">{name}</p>
            <p className="text-[11px] text-slate-500 capitalize">{profile.role}</p>
          </div>
        </div>
        <button
          onClick={async () => { await signOut(); window.location.href = '/login' }}
          className="w-full text-left text-xs font-medium text-slate-600 hover:text-rose-600 transition-colors px-3 py-2 rounded-lg hover:bg-rose-50"
        >
          ← Sign Out
        </button>
      </div>
    </aside>
  )
}
