"use client"
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import { usePathname, useRouter } from 'next/navigation'
import { useState, useRef, useEffect } from 'react'
import Sidebar, { NAV_LINKS, NavIcon, SplitPortalLogo } from './Sidebar'

export default function Navbar({ allowGuest = false }) {
  const { user, profile, signOut } = useAuth()
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)

  const notifRef = useRef(null)
  const profileRef = useRef(null)
  const searchRef = useRef(null)

  useEffect(() => {
    function handleClickOutside(e) {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false)
      if (profileRef.current && !profileRef.current.contains(e.target)) setProfileOpen(false)
      if (searchRef.current && !searchRef.current.contains(e.target)) setSearchOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  if ((!user || !profile) && !allowGuest) return null

  const role = profile?.role || 'student'
  const name = profile?.name || user?.email?.split('@')[0] || 'Guest Student'
  const links = NAV_LINKS[role] || NAV_LINKS.student

  const filteredLinks = searchQuery.trim()
    ? links.filter(l => l.label.toLowerCase().includes(searchQuery.toLowerCase()))
    : links

  const notifications =
    role === 'teacher'
      ? [
          {
            id: 1,
            title: 'RAG Content Studio Active',
            desc: 'Upload official course PDFs and generate cited MCQs or student handouts.',
            href: '/teacher/rag',
          },
          {
            id: 2,
            title: 'Question Bank Repository',
            desc: 'Manage and publish topic-linked multiple-choice questions.',
            href: '/teacher/questions',
          },
        ]
      : [
          {
            id: 1,
            title: 'Spring / Fall Course Quizzes Open',
            desc: 'Practice verified instructor exams or launch the RAG AI Document Tutor.',
            href: user ? '/student/rag' : '/login',
          },
          {
            id: 2,
            title: 'Course Roadmaps & Video Lectures',
            desc: 'Follow step-by-step course lessons and track your completion progress.',
            href: user ? '/student/course-roadmaps' : '/login',
          },
        ]

  async function handleLogout() {
    await signOut()
    window.location.href = '/login'
  }

  return (
    <>
      <Sidebar allowGuest={allowGuest} />
      {/* Clean Top Bar matching reference screenshot: white Search Box on left, Navy Bell & Circular Avatar on right */}
      <header className="relative z-40 pt-4 pb-2 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          {/* Mobile Logo + Desktop White Search Bar */}
          <div className="flex items-center gap-3 flex-1 max-w-md">
            <Link href="/" className="lg:hidden shrink-0 bg-[#173D56] px-2.5 py-1.5 rounded-md">
              <SplitPortalLogo size="sm" />
            </Link>

            <div ref={searchRef} className="relative w-full">
              <div className="relative">
                <svg
                  className="w-4 h-4 text-[#6F7D89] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" x2="16.65" y1="21" y2="16.65" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchOpen(true)}
                  onChange={e => {
                    setSearchQuery(e.target.value)
                    setSearchOpen(true)
                  }}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && filteredLinks.length > 0) {
                      router.push(user ? filteredLinks[0].href : '/login')
                      setSearchOpen(false)
                      setSearchQuery('')
                    }
                  }}
                  placeholder="Search"
                  className="w-full bg-white border border-[#DCE5EC] focus:border-[#173D56] rounded-md pl-10 pr-4 py-2 text-[14px] text-[#263746] placeholder-[#6F7D89] shadow-xs focus:outline-none transition-colors"
                />
              </div>

              {searchOpen && (
                <div className="absolute left-0 right-0 mt-1.5 bg-white border border-[#DCE5EC] rounded-lg shadow-lg py-1.5 z-50 max-h-64 overflow-y-auto">
                  {filteredLinks.map(item => (
                    <Link
                      key={item.href}
                      href={user ? item.href : '/login'}
                      onClick={() => {
                        setSearchOpen(false)
                        setSearchQuery('')
                      }}
                      className="flex items-center justify-between px-3.5 py-2 text-xs text-[#263746] hover:bg-[#F2F4F7] transition-colors"
                    >
                      <span className="flex items-center gap-2.5 font-medium">
                        <NavIcon name={item.icon} className="w-4 h-4 text-[#173D56]" />
                        <span>{item.label}</span>
                      </span>
                      <span className="text-[11px] text-[#6F7D89]">{item.group}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Controls: Dark Navy Bell Icon + Circular Avatar matching reference screenshot */}
          <div className="flex items-center gap-4 shrink-0">
            {!user && (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold text-[#173D56] bg-white hover:bg-[#F2F4F7] border border-[#DCE5EC] shadow-xs"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold text-white bg-[#173D56] hover:bg-[#12334A] shadow-xs"
                >
                  Register
                </Link>
              </div>
            )}

            {/* Solid Dark Navy Notification Bell */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  setNotifOpen(!notifOpen)
                  setProfileOpen(false)
                }}
                className="text-[#173D56] hover:text-[#12334A] p-1.5 transition-colors relative"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 22c1.1 0 2-.9 2-2h-4a2 2 0 0 0 2 2zm6-6v-5c0-3.07-1.64-5.64-4.5-6.32V4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v.68C7.63 5.36 6 7.92 6 11v5l-2 2v1h16v-1l-2-2z" />
                </svg>
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#DCE5EC] rounded-lg shadow-lg z-50 overflow-hidden">
                  <div className="px-4 py-2.5 bg-[#173D56] text-white flex items-center justify-between">
                    <span className="text-xs font-semibold">Portal Announcements</span>
                    <span className="text-[11px] bg-[#B6A77A] text-[#12334A] font-bold px-2 py-0.5 rounded">
                      {notifications.length}
                    </span>
                  </div>
                  <div className="divide-y divide-[#DCE5EC]">
                    {notifications.map(n => (
                      <Link
                        key={n.id}
                        href={n.href}
                        onClick={() => setNotifOpen(false)}
                        className="block px-4 py-3 hover:bg-[#F2F4F7] transition-colors"
                      >
                        <p className="text-xs font-semibold text-[#173D56]">{n.title}</p>
                        <p className="text-[12px] text-[#6F7D89] mt-0.5 leading-snug">{n.desc}</p>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Circular Navy User Avatar with subtle accent ring */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                aria-label="User profile menu"
                onClick={() => {
                  setProfileOpen(!profileOpen)
                  setNotifOpen(false)
                }}
                className="w-9 h-9 rounded-full bg-[#173D56] text-white ring-2 ring-[#C65353]/40 hover:ring-[#B6A77A] flex items-center justify-center transition-all shadow-xs"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
                </svg>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 bg-white border border-[#DCE5EC] rounded-lg shadow-lg z-50 overflow-hidden">
                  {user ? (
                    <>
                      <div className="px-4 py-3 bg-[#F2F4F7] border-b border-[#DCE5EC]">
                        <p className="text-xs font-bold text-[#263746] truncate">{name}</p>
                        <p className="text-[11px] text-[#6F7D89] truncate">{user.email}</p>
                        <span className="inline-block mt-1.5 px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-[#173D56] text-white">
                          {role} Portal
                        </span>
                      </div>
                      <div className="py-1">
                        {links.slice(0, 5).map(l => (
                          <Link
                            key={l.href}
                            href={l.href}
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs text-[#263746] hover:bg-[#F2F4F7]"
                          >
                            <NavIcon name={l.icon} className="w-3.5 h-3.5 text-[#173D56]" />
                            <span>{l.label}</span>
                          </Link>
                        ))}
                      </div>
                      <div className="border-t border-[#DCE5EC] p-2 bg-[#F2F4F7]/50">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center justify-center gap-1.5 text-xs font-semibold text-[#C65353] hover:bg-[#C65353]/10 py-1.5 rounded transition-colors"
                        >
                          <span>Sign Out of Portal</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="p-4 space-y-2.5">
                      <p className="text-xs font-bold text-[#263746]">University Portal Access</p>
                      <p className="text-[11px] text-[#6F7D89]">
                        Sign in to access your courses, RAG study vault, and academic records.
                      </p>
                      <Link
                        href="/login"
                        onClick={() => setProfileOpen(false)}
                        className="btn-primary w-full text-xs py-2"
                      >
                        Sign In to Portal
                      </Link>
                      <Link
                        href="/register"
                        onClick={() => setProfileOpen(false)}
                        className="btn-secondary w-full text-xs py-2"
                      >
                        Register Account
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mobile menu button */}
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden text-[#173D56] p-2 rounded-md bg-white border border-[#DCE5EC]"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <nav className="lg:hidden mt-3 bg-white border border-[#DCE5EC] rounded-lg p-3 space-y-1 shadow-lg">
            {links.map(link => {
              const isActive = pathname === link.href
              return (
                <Link
                  key={link.href}
                  href={user ? link.href : '/login'}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium ${
                    isActive
                      ? 'bg-[#B6A77A] text-[#12334A] font-semibold'
                      : 'text-[#263746] hover:bg-[#F2F4F7]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <NavIcon name={link.icon} className="w-4 h-4" />
                    <span>{link.label}</span>
                  </span>
                </Link>
              )
            })}
          </nav>
        )}
      </header>
    </>
  )
}
