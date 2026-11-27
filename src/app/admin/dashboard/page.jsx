"use client"
import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { SplitPortalLogo } from '@/components/Sidebar'
import { getAdminStats, getAllUsers } from '@/services/adminService'
import { getCourses } from '@/services/courseService'

function DotsButton() {
  return (
    <span className="text-[#6F7D89] hover:text-[#173D56] p-1 cursor-pointer select-none" aria-hidden="true">
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="5" cy="12" r="1.75" />
        <circle cx="12" cy="12" r="1.75" />
        <circle cx="19" cy="12" r="1.75" />
      </svg>
    </span>
  )
}

function AdminDashboardContent() {
  const { profile } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)

  const [openPill, setOpenPill] = useState(null)
  const pillsRef = useRef(null)
  const [selectedAdminModule, setSelectedAdminModule] = useState('/admin/courses')

  useEffect(() => {
    function handleOutside(e) {
      if (pillsRef.current && !pillsRef.current.contains(e.target)) {
        setOpenPill(null)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  useEffect(() => {
    async function load() {
      try {
        const [s, u, c] = await Promise.all([
          getAdminStats(),
          getAllUsers().catch(() => []),
          getCourses().catch(() => []),
        ])
        setStats(s)
        setUsers(u || [])
        setCourses(c || [])
      } catch (err) {
        console.error('Admin dashboard load error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const studentCount = users.filter(u => u.role === 'student').length
  const teacherCount = users.filter(u => u.role === 'teacher').length
  const name = profile?.name || 'Administrator'

  const pillMenus = [
    {
      id: 'quick-links',
      label: 'Quick Links',
      items: [
        { label: 'Courses & Subjects', href: '/admin/courses' },
        { label: 'Topics & Taxonomy', href: '/admin/topics' },
        { label: 'Question Repository', href: '/admin/questions' },
        { label: 'University User Directory', href: '/admin/users' },
      ],
    },
    {
      id: 'curriculum',
      label: 'Academic Catalog',
      items: [
        { label: 'Manage Degree Courses', href: '/admin/courses' },
        { label: 'Manage Subjects & Topics', href: '/admin/topics' },
      ],
    },
    {
      id: 'users',
      label: 'Accounts & Roles',
      items: [
        { label: 'Student Accounts', href: '/admin/users' },
        { label: 'Faculty Teacher Accounts', href: '/admin/users' },
      ],
    },
  ]

  return (
    <div className="page-container min-h-screen pb-16">
      <Navbar />
      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-3">
        {/* Photographic Campus Welcome Banner matching reference screenshot */}
        <section className="relative rounded-xl overflow-hidden shadow-md border border-[#12334A]/20 mb-5 h-52 sm:h-60 bg-[#12334A]">
          <div
            className="absolute inset-0 bg-cover bg-left"
            style={{
              backgroundImage:
                'url("https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1400&q=80")',
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(18,51,74,0.08) 0%, rgba(18,51,74,0.28) 34%, rgba(18,51,74,0.92) 54%, #12334A 68%, #12334A 100%)',
            }}
          />
          <div className="relative z-10 h-full flex items-center justify-end px-6 sm:px-12">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5 text-right sm:text-left">
              <span className="font-heading text-xl sm:text-[26px] font-extrabold text-white tracking-wider uppercase drop-shadow-sm">
                WELCOME TO
              </span>
              <div className="inline-flex items-stretch border-2 border-[#B6A77A] overflow-hidden shadow-md">
                <span className="bg-[#173D56] text-white font-sans font-semibold px-3.5 py-2 text-sm sm:text-lg flex items-center whitespace-nowrap">
                  AI-Powered
                </span>
                <span className="bg-[#B6A77A] text-[#12334A] font-heading font-extrabold px-4 py-2 text-sm sm:text-xl tracking-tight flex items-center whitespace-nowrap">
                  Adaptive Learning Companion
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Pill Dropdown Row */}
        <section ref={pillsRef} aria-label="Admin quick menus" className="flex flex-wrap items-center gap-3 mb-7">
          {pillMenus.map(menu => {
            const isOpen = openPill === menu.id
            return (
              <div key={menu.id} className="relative">
                <button
                  type="button"
                  onClick={() => setOpenPill(isOpen ? null : menu.id)}
                  className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#173D56] hover:bg-[#12334A] text-white text-[13.5px] font-semibold shadow-sm transition-colors"
                >
                  <span>{menu.label}</span>
                  <svg
                    className={`w-3 h-3 text-white/90 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    viewBox="0 0 10 6"
                    fill="currentColor"
                  >
                    <polygon points="0,0 10,0 5,6" />
                  </svg>
                </button>
                {isOpen && (
                  <div className="absolute left-0 mt-2 w-56 bg-white border border-[#DCE5EC] rounded-lg shadow-lg py-1.5 z-40">
                    {menu.items.map(item => (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setOpenPill(null)}
                        className="block px-4 py-2 text-xs font-medium text-[#263746] hover:bg-[#F2F4F7] hover:text-[#173D56] transition-colors"
                      >
                        {item.label}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </section>

        {/* Widgets Heading */}
        <div className="flex items-center justify-between mb-5">
          <h1 className="font-heading text-[24px] sm:text-[26px] font-bold text-[#173D56] tracking-tight">
            Widgets
          </h1>
          <Link
            href="/admin/courses"
            className="px-4 py-2 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-xs font-semibold shadow-xs transition-colors"
          >
            Manage Academic Catalog
          </Link>
        </div>

        {/* 3-Column Admin Widgets matching reference screenshot */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* WIDGET 1: Reminder / Governance */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Reminder: Catalog & Taxonomy
                </h2>
                <DotsButton />
              </div>

              <p className="text-[14.5px] font-bold text-[#263746] leading-snug mb-3">
                Review and publish courses in the{' '}
                <Link href="/admin/courses" className="text-[#173D56] underline hover:text-[#12334A]">
                  University Course Registry
                </Link>
                !
              </p>

              <p className="text-[14px] text-[#263746]/90 leading-relaxed">
                Keep degree tracks, subjects, topics, and subtopics organized so faculty can author topic-linked questions and students can practice structured assessments.
              </p>
            </div>

            <div className="mt-6 pt-2">
              <Link
                href="/admin/courses"
                className="w-full py-2.5 px-4 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13.5px] font-semibold text-center block transition-colors shadow-xs"
              >
                Manage Courses & Subjects
              </Link>
            </div>
          </div>

          {/* WIDGET 2: University Platform Profile */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Platform Academic Profile
                </h2>
                <DotsButton />
              </div>

              <div className="divide-y divide-[#DCE5EC]">
                <div className="pb-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Total Registered Users</p>
                  <p className="font-heading text-[22px] font-bold text-[#263746] mt-0.5">
                    {loading ? '...' : stats?.totalUsers || users.length} Accounts
                  </p>
                </div>

                <div className="py-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Students & Teachers</p>
                  <p className="font-heading text-[18px] font-bold text-[#263746] mt-0.5">
                    {loading ? '...' : `${studentCount} Students | ${teacherCount} Faculty`}
                  </p>
                </div>

                <div className="py-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Courses, Subjects & Topics</p>
                  <p className="text-[13.5px] font-bold text-[#263746] mt-0.5">
                    {loading
                      ? '...'
                      : `${stats?.totalCourses || 0} Courses | ${stats?.totalSubjects || 0} Subjects | ${stats?.totalTopics || 0} Topics`}
                  </p>
                </div>

                <div className="pt-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Platform Activity</p>
                  <p className="text-[13.5px] font-bold text-[#263746] mt-0.5">
                    {loading
                      ? '...'
                      : `${stats?.totalManualQuestions || 0} Bank MCQs | ${stats?.totalQuizAttempts || 0} Quiz Attempts`}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-2 grid grid-cols-2 gap-3">
              <Link
                href="/admin/users"
                className="py-2.5 px-3 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13px] font-semibold text-center transition-colors shadow-xs"
              >
                User Directory
              </Link>
              <Link
                href="/admin/questions"
                className="py-2.5 px-3 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13px] font-semibold text-center transition-colors shadow-xs"
              >
                Question Bank
              </Link>
            </div>
          </div>

          {/* WIDGET 3: Administration Module Finder */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Administration Directory
                </h2>
                <DotsButton />
              </div>

              <p className="text-[12.5px] text-[#6F7D89] mb-3">
                Select System Module to Configure:
              </p>

              <form
                onSubmit={e => {
                  e.preventDefault()
                  router.push(selectedAdminModule)
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-[12.5px] font-bold text-[#263746] mb-1">
                    Management Module:
                  </label>
                  <select
                    value={selectedAdminModule}
                    onChange={e => setSelectedAdminModule(e.target.value)}
                    className="w-full bg-white border border-[#DCE5EC] rounded px-3 py-1.5 text-[13.5px] text-[#263746] focus:outline-none focus:border-[#173D56]"
                  >
                    <option value="/admin/courses">Courses & Academic Subjects</option>
                    <option value="/admin/topics">Topics & Subtopic Taxonomy</option>
                    <option value="/admin/questions">Global Question Repository</option>
                    <option value="/admin/users">Student & Faculty Role Directory</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12.5px] font-bold text-[#263746] mb-1">
                    Active Course Catalog:
                  </label>
                  <select className="w-full bg-white border border-[#DCE5EC] rounded px-3 py-1.5 text-[13.5px] text-[#263746] focus:outline-none focus:border-[#173D56]">
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.course_code ? `${c.course_code} - ` : ''}{c.course_name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13.5px] font-semibold transition-colors shadow-xs"
                >
                  Open Module
                </button>
              </form>
            </div>

            <div className="mt-4 pt-2 grid grid-cols-2 gap-3">
              <Link
                href="/admin/topics"
                className="py-2 px-3 rounded-md bg-[#F2F4F7] hover:bg-[#DCE5EC]/70 text-[#263746] text-[12.5px] font-semibold text-center transition-colors"
              >
                Topics
              </Link>
              <Link
                href="/admin/users"
                className="py-2 px-3 rounded-md bg-[#F2F4F7] hover:bg-[#DCE5EC]/70 text-[#263746] text-[12.5px] font-semibold text-center transition-colors"
              >
                Users
              </Link>
            </div>
          </div>
        </section>
      </main>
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
