"use client"
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { usePathname } from 'next/navigation'

export function SplitPortalLogo({ size = 'sm' }) {
  const isLarge = size === 'lg'
  return (
    <div className="inline-flex items-center gap-2.5 select-none shrink-0">
      <div
        className={`${
          isLarge ? 'w-11 h-11 rounded-lg' : 'w-8 h-8 rounded-md'
        } bg-[#B6A77A] text-[#12334A] flex items-center justify-center shadow-xs shrink-0`}
      >
        <svg
          className={isLarge ? 'w-6 h-6' : 'w-4 h-4'}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
          <path d="M6 12v5c3 3 9 3 12 0v-5" />
        </svg>
      </div>
      <div className="min-w-0">
        <span
          className={`font-heading font-bold text-white tracking-tight block leading-none ${
            isLarge ? 'text-xl sm:text-2xl' : 'text-[14px]'
          }`}
        >
          Adaptive Learning
        </span>
        <span
          className={`text-[#B6A77A] font-semibold uppercase tracking-wider block mt-0.5 ${
            isLarge ? 'text-xs' : 'text-[10px]'
          }`}
        >
          Academic Portal
        </span>
      </div>
    </div>
  )
}

export function NavIcon({ name, className = "w-[18px] h-[18px] shrink-0" }) {
  switch (name) {
    case 'dashboard':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="20" height="14" x="2" y="3" rx="2" />
          <line x1="8" x2="16" y1="21" y2="21" />
          <line x1="12" x2="12" y1="17" y2="21" />
        </svg>
      )
    case 'activity':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 11a9 9 0 0 1 9 9" />
          <path d="M4 4a16 16 0 0 1 16 16" />
          <circle cx="5" cy="19" r="1" />
        </svg>
      )
    case 'announcements':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m3 11 18-5v12L3 14v-3z" />
          <path d="M11.6 16.8a3 3 0 1 1-5.8-1.6" />
        </svg>
      )
    case 'directory':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
          <circle cx="12" cy="10" r="2" />
          <path d="M9 15c.8-1.5 2-2 3-2s2.2.5 3 2" />
        </svg>
      )
    case 'courses':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
      )
    case 'practice':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      )
    case 'notes':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" x2="8" y1="13" y2="13" />
          <line x1="16" x2="8" y1="17" y2="17" />
        </svg>
      )
    case 'rag':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="16" height="16" x="4" y="4" rx="2" />
          <path d="M9 9h6v6H9z" />
          <path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3" />
        </svg>
      )
    case 'classes':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="16" height="20" x="4" y="2" rx="2" ry="2" />
          <path d="M9 22v-4h6v4" />
          <path d="M8 6h.01M16 6h.01M12 6h.01M12 10h.01M12 14h.01M16 10h.01M16 14h.01M8 10h.01M8 14h.01" />
        </svg>
      )
    case 'roadmaps':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2v20" />
          <path d="m17 5-5-3-5 3v4l5 3 5-3Z" />
          <path d="m17 15-5-3-5 3v4l5 3 5-3Z" />
        </svg>
      )
    case 'planner':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
          <line x1="16" x2="16" y1="2" y2="6" />
          <line x1="8" x2="8" y1="2" y2="6" />
          <line x1="3" x2="21" y1="10" y2="10" />
        </svg>
      )
    case 'history':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect width="18" height="14" x="3" y="5" rx="2" />
          <line x1="3" x2="21" y1="10" y2="10" />
        </svg>
      )
    case 'questions':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 11l3 3L22 4" />
          <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
        </svg>
      )
    case 'add':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" x2="12" y1="8" y2="16" />
          <line x1="8" x2="16" y1="12" y2="12" />
        </svg>
      )
    case 'topics':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      )
    default:
      return null
  }
}

export const NAV_LINKS = {
  student: [
    { href: '/student/dashboard', label: 'Dashboard', icon: 'dashboard', group: 'Primary' },
    { href: '/student/courses', label: 'Academics & Courses', icon: 'courses', group: 'Tools' },
    { href: '/student/classes', label: 'Classroom Living', icon: 'classes', group: 'Tools' },
    { href: '/student/rag', label: 'RAG Study Resources', icon: 'rag', group: 'Tools' },
    { href: '/student/course-roadmaps', label: 'Course Roadmaps', icon: 'roadmaps', group: 'Tools' },
    { href: '/student/roadmaps', label: 'AI Study Planner', icon: 'planner', group: 'Tools' },
    { href: '/student/notes-quiz', label: 'PDF Notes to Quiz', icon: 'notes', group: 'Tools' },
    { href: '/student/practice', label: 'Topic Practice Exam', icon: 'practice', group: 'Tools' },
    { href: '/student/quiz-history', label: 'Academic Transcript', icon: 'history', group: 'Tools' },
  ],
  teacher: [
    { href: '/teacher/dashboard', label: 'Dashboard', icon: 'dashboard', group: 'Primary' },
    { href: '/teacher/classes', label: 'Classroom Cohorts', icon: 'classes', group: 'Tools' },
    { href: '/teacher/rag', label: 'RAG Content Studio', icon: 'rag', group: 'Tools' },
    { href: '/teacher/questions', label: 'Question Bank', icon: 'questions', group: 'Tools' },
    { href: '/teacher/questions/add', label: 'Author Question', icon: 'add', group: 'Tools' },
    { href: '/teacher/roadmaps', label: 'Course Roadmaps', icon: 'roadmaps', group: 'Tools' },
  ],
  admin: [
    { href: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard', group: 'Primary' },
    { href: '/admin/courses', label: 'Courses & Subjects', icon: 'courses', group: 'Tools' },
    { href: '/admin/topics', label: 'Topics & Taxonomy', icon: 'topics', group: 'Tools' },
    { href: '/admin/questions', label: 'Question Repository', icon: 'questions', group: 'Tools' },
    { href: '/admin/users', label: 'University Directory', icon: 'directory', group: 'Tools' },
  ],
}

const TOP_MENU_ITEMS = {
  student: [
    { href: '/student/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { href: '/student/quiz-history', label: 'Activity', icon: 'activity' },
    { href: '/student/rag', label: 'Announcements & RAG', icon: 'announcements' },
    { href: '/student/courses', label: 'Directory', icon: 'directory' },
  ],
  teacher: [
    { href: '/teacher/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { href: '/teacher/classes', label: 'Activity', icon: 'activity' },
    { href: '/teacher/rag', label: 'Announcements & RAG', icon: 'announcements' },
    { href: '/teacher/questions', label: 'Directory', icon: 'directory' },
  ],
  admin: [
    { href: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { href: '/admin/questions', label: 'Activity', icon: 'activity' },
    { href: '/admin/courses', label: 'Announcements', icon: 'announcements' },
    { href: '/admin/users', label: 'Directory', icon: 'directory' },
  ],
}

const TOOL_MENU_ITEMS = {
  student: [
    {
      id: 'academics',
      label: 'Academics',
      icon: 'courses',
      href: '/student/courses',
      subItems: [
        { href: '/student/courses', label: 'Course Quizzes' },
        { href: '/student/practice', label: 'Topic Practice (20 MCQs)' },
      ],
    },
    {
      id: 'classrooms',
      label: 'Classroom Cohorts',
      icon: 'classes',
      href: '/student/classes',
      subItems: [{ href: '/student/classes', label: 'Enrolled Classrooms & Exams' }],
    },
    {
      id: 'rag-resources',
      label: 'Campus RAG Resources',
      icon: 'rag',
      href: '/student/rag',
      subItems: [
        { href: '/student/rag', label: 'RAG AI Document Tutor' },
        { href: '/student/notes-quiz', label: 'PDF Notes to Quiz' },
      ],
    },
    {
      id: 'course-roadmaps',
      label: 'Course Roadmaps',
      icon: 'roadmaps',
      href: '/student/course-roadmaps',
      subItems: [{ href: '/student/course-roadmaps', label: 'Instructor Video Roadmaps' }],
    },
    {
      id: 'study-planner',
      label: 'AI Study Planner',
      icon: 'planner',
      href: '/student/roadmaps',
      subItems: [{ href: '/student/roadmaps', label: 'Weak-Area Revision Plans' }],
    },
    {
      id: 'notes-quiz',
      label: 'Notes & PDF Quizzes',
      icon: 'notes',
      href: '/student/notes-quiz',
    },
    {
      id: 'topic-practice',
      label: 'Topic Practice & Diagnostics',
      icon: 'practice',
      href: '/student/practice',
    },
    {
      id: 'transcript',
      label: 'Academic Transcript',
      icon: 'history',
      href: '/student/quiz-history',
    },
  ],
  teacher: [
    {
      id: 'academics',
      label: 'Academics & Cohorts',
      icon: 'classes',
      href: '/teacher/classes',
      subItems: [{ href: '/teacher/classes', label: 'Manage Classrooms & Exams' }],
    },
    {
      id: 'rag-studio',
      label: 'RAG Content Studio',
      icon: 'rag',
      href: '/teacher/rag',
      subItems: [{ href: '/teacher/rag', label: 'Course PDFs, Cited MCQs & Handouts' }],
    },
    {
      id: 'question-bank',
      label: 'Question Bank',
      icon: 'questions',
      href: '/teacher/questions',
      subItems: [
        { href: '/teacher/questions', label: 'View Question Repository' },
        { href: '/teacher/questions/add', label: 'Add Manual Question' },
      ],
    },
    {
      id: 'author-question',
      label: 'Author New Question',
      icon: 'add',
      href: '/teacher/questions/add',
    },
    {
      id: 'course-roadmaps',
      label: 'Course Roadmaps',
      icon: 'roadmaps',
      href: '/teacher/roadmaps',
    },
  ],
  admin: [
    {
      id: 'courses',
      label: 'Academics & Courses',
      icon: 'courses',
      href: '/admin/courses',
      subItems: [{ href: '/admin/courses', label: 'Manage Courses & Subjects' }],
    },
    {
      id: 'topics',
      label: 'Topics & Taxonomy',
      icon: 'topics',
      href: '/admin/topics',
    },
    {
      id: 'questions',
      label: 'Question Repository',
      icon: 'questions',
      href: '/admin/questions',
    },
    {
      id: 'users',
      label: 'University Users',
      icon: 'directory',
      href: '/admin/users',
    },
  ],
}

export default function Sidebar({ allowGuest = false }) {
  const { user, profile, signOut } = useAuth()
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [expandedTool, setExpandedTool] = useState(null)
  const [expandAll, setExpandAll] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('uni_portal_sidebar_collapsed')
      if (saved === 'true') {
        setCollapsed(true)
        document.documentElement.style.setProperty('--sidebar-width', '4.75rem')
      } else {
        document.documentElement.style.setProperty('--sidebar-width', '15.5rem')
      }
    } catch {
      document.documentElement.style.setProperty('--sidebar-width', '15.5rem')
    }
  }, [])

  function toggleSidebar() {
    const next = !collapsed
    setCollapsed(next)
    const width = next ? '4.75rem' : '15.5rem'
    document.documentElement.style.setProperty('--sidebar-width', width)
    try {
      localStorage.setItem('uni_portal_sidebar_collapsed', String(next))
    } catch {}
  }

  if ((!user || !profile) && !allowGuest) return null

  const role = profile?.role || 'student'
  const topItems = TOP_MENU_ITEMS[role] || TOP_MENU_ITEMS.student
  const toolItems = TOOL_MENU_ITEMS[role] || TOOL_MENU_ITEMS.student

  return (
    <aside
      aria-label="University portal sidebar"
      className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:z-50 bg-[#173D56] text-white select-none transition-all duration-200 shadow-lg ${
        collapsed ? 'lg:w-[4.75rem]' : 'lg:w-[15.5rem]'
      }`}
    >
      {/* Top University Split Logo Box [ my | ALC ] + Collapse Button */}
      <div className="h-16 flex items-center justify-between px-4 pt-2">
        <Link href={topItems[0]?.href || '/'} className="flex items-center">
          {collapsed ? (
            <div className="w-9 h-9 rounded-md bg-[#B6A77A] text-[#12334A] flex items-center justify-center shadow-xs">
              <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                <path d="M6 12v5c3 3 9 3 12 0v-5" />
              </svg>
            </div>
          ) : (
            <SplitPortalLogo size="sm" />
          )}
        </Link>

        {!collapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="text-white/85 hover:text-[#B6A77A] p-1.5 transition-colors"
          >
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 17l-5-5 5-5" />
              <path d="M18 17H9" />
              <path d="M18 12H7" />
              <path d="M18 7H9" />
            </svg>
          </button>
        )}
      </div>

      {collapsed && (
        <div className="px-3 pb-2 flex justify-center">
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="text-white/80 hover:text-[#B6A77A] p-1.5"
          >
            <svg className="w-5 h-5 rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 17l-5-5 5-5" />
              <path d="M18 17H9" />
              <path d="M18 12H7" />
              <path d="M18 7H9" />
            </svg>
          </button>
        </div>
      )}

      {/* Main Scrollable Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {/* Top Primary Items: Dashboard (Gold pill active), Activity, Announcements, Directory */}
        <nav aria-label="Primary navigation" className="space-y-1">
          {topItems.map((item, idx) => {
            const isDashboardRoot =
              idx === 0 && (pathname === item.href || pathname === '/')
            const isActive = isDashboardRoot || pathname === item.href

            return (
              <Link
                key={item.label}
                href={user ? item.href : '/login'}
                title={collapsed ? item.label : undefined}
                className={`flex items-center ${
                  collapsed ? 'justify-center px-2 py-2.5' : 'gap-3.5 px-3.5 py-2.5'
                } rounded-lg text-[15px] transition-all duration-150 ${
                  isActive
                    ? 'bg-[#B6A77A] text-[#12334A] font-semibold shadow-xs'
                    : 'text-white/90 hover:text-white hover:bg-[#12334A]/60 font-normal'
                }`}
              >
                <NavIcon
                  name={item.icon}
                  className={`w-[18px] h-[18px] shrink-0 ${
                    isActive ? 'text-[#12334A]' : 'text-white'
                  }`}
                />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* Horizontal Divider matching reference */}
        <div className="border-t border-white/15 my-4 mx-1" />

        {/* "Tools" Header + "View all" */}
        {!collapsed && (
          <div className="flex items-center justify-between px-3.5 mb-2.5">
            <span className="font-heading text-[16px] font-bold text-white tracking-tight">
              Tools
            </span>
            <button
              type="button"
              onClick={() => setExpandAll(!expandAll)}
              className="text-[12px] text-white/75 hover:text-[#B6A77A] transition-colors"
            >
              {expandAll ? 'Collapse' : 'View all'}
            </button>
          </div>
        )}

        {/* Tools Items with inline right caret ▸ right after the label */}
        <nav aria-label="Portal tools" className="space-y-1">
          {toolItems.map(tool => {
            const isActive =
              pathname === tool.href ||
              (tool.href !== '/teacher/questions' &&
                tool.href !== '/' &&
                pathname?.startsWith(tool.href + '/'))
            const isOpen = expandAll || expandedTool === tool.id

            return (
              <div key={tool.id}>
                <div className="flex items-center">
                  <Link
                    href={user ? tool.href : '/login'}
                    title={collapsed ? tool.label : undefined}
                    onClick={e => {
                      if (tool.subItems && !collapsed) {
                        setExpandedTool(expandedTool === tool.id ? null : tool.id)
                      }
                    }}
                    className={`w-full flex items-center ${
                      collapsed ? 'justify-center px-2 py-2.5' : 'gap-3.5 px-3.5 py-2.5'
                    } rounded-lg text-[14.5px] transition-all duration-150 ${
                      isActive
                        ? 'bg-[#B6A77A] text-[#12334A] font-semibold'
                        : 'text-white/90 hover:text-white hover:bg-[#12334A]/60 font-normal'
                    }`}
                  >
                    <NavIcon
                      name={tool.icon}
                      className={`w-[18px] h-[18px] shrink-0 ${
                        isActive ? 'text-[#12334A]' : 'text-white'
                      }`}
                    />
                    {!collapsed && (
                      <span className="inline-flex items-center gap-2 truncate">
                        <span className="truncate">{tool.label}</span>
                        <svg
                          className={`w-2.5 h-2.5 shrink-0 transition-transform ${
                            isActive ? 'text-[#12334A]' : 'text-white/80'
                          } ${isOpen && tool.subItems ? 'rotate-90' : ''}`}
                          viewBox="0 0 10 10"
                          fill="currentColor"
                        >
                          <polygon points="2,1 8,5 2,9" />
                        </svg>
                      </span>
                    )}
                  </Link>
                </div>

                {/* Expandable Submenu */}
                {!collapsed && isOpen && tool.subItems && (
                  <div className="ml-9 mt-0.5 mb-1.5 pl-2.5 border-l border-white/20 space-y-1">
                    {tool.subItems.map(sub => (
                      <Link
                        key={sub.href + sub.label}
                        href={user ? sub.href : '/login'}
                        className={`block px-2.5 py-1.5 rounded text-[13px] transition-colors ${
                          pathname === sub.href
                            ? 'text-[#B6A77A] font-semibold'
                            : 'text-white/75 hover:text-white'
                        }`}
                      >
                        {sub.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </nav>
      </div>

      {/* Subtle Bottom Sign Out / Account Bar */}
      {user && (
        <div className="p-3 border-t border-white/10 bg-[#12334A]">
          {!collapsed ? (
            <button
              type="button"
              onClick={async () => {
                await signOut()
                window.location.href = '/login'
              }}
              className="w-full flex items-center justify-between px-3 py-2 rounded-md text-xs text-white/80 hover:text-white hover:bg-[#173D56] transition-colors"
            >
              <span className="truncate font-medium">
                {profile?.name || user.email?.split('@')[0] || 'Account'}
              </span>
              <span className="text-[#B6A77A] font-semibold shrink-0 ml-2">Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              title="Sign Out"
              onClick={async () => {
                await signOut()
                window.location.href = '/login'
              }}
              className="w-full flex items-center justify-center p-2 rounded-md text-white/80 hover:text-white hover:bg-[#C65353]"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" x2="9" y1="12" y2="12" />
              </svg>
            </button>
          )}
        </div>
      )}
    </aside>
  )
}
