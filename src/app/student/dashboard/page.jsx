"use client"
import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { SplitPortalLogo } from '@/components/Sidebar'
import { getStudentStats } from '@/services/adminService'
import { getQuizHistory } from '@/services/attemptService'
import { getStudentClasses } from '@/services/enrollmentService'
import { getCourses, getSubjects } from '@/services/courseService'
import { getPublishedCourseRoadmaps } from '@/services/courseRoadmapService'
import { getRoadmapHistory } from '@/services/roadmapService'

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

export function UniversityPortalView({ allowGuest = false }) {
  const { user, profile } = useAuth()
  const router = useRouter()

  const [stats, setStats] = useState(null)
  const [recentQuizzes, setRecentQuizzes] = useState([])
  const [classes, setClasses] = useState([])
  const [courses, setCourses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [courseRoadmaps, setCourseRoadmaps] = useState([])
  const [aiRoadmaps, setAiRoadmaps] = useState([])
  const [loadingStats, setLoadingStats] = useState(true)

  // Quick-link pill dropdowns
  const [openPill, setOpenPill] = useState(null)
  const pillsRef = useRef(null)

  // Schedule of Courses & Quizzes widget state
  const [selectedTerm, setSelectedTerm] = useState('Current Academic Term')
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [selectedSubject, setSelectedSubject] = useState('')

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
        const [allCourses, allSubjects] = await Promise.all([
          getCourses().catch(() => []),
          getSubjects().catch(() => []),
        ])
        const activeCourses = (allCourses || []).filter(c => c.is_active !== false)
        setCourses(activeCourses)
        setSubjects(allSubjects || [])
        if (activeCourses.length > 0) {
          setSelectedCourseId(activeCourses[0].id)
        }

        if (user?.id) {
          const [s, history, enrolledClasses, manualRms, personalRms] = await Promise.all([
            getStudentStats(user.id).catch(() => null),
            getQuizHistory(user.id).catch(() => []),
            getStudentClasses(user.id).catch(() => []),
            getPublishedCourseRoadmaps(user.id).catch(() => []),
            getRoadmapHistory(user.id).catch(() => []),
          ])
          setStats(s)
          setRecentQuizzes(history || [])
          setClasses(enrolledClasses || [])
          setCourseRoadmaps(manualRms || [])
          setAiRoadmaps(personalRms || [])
        } else {
          const manualRms = await getPublishedCourseRoadmaps(null).catch(() => [])
          setCourseRoadmaps(manualRms || [])
        }
      } catch (err) {
      } finally {
        setLoadingStats(false)
      }
    }
    load()
  }, [user])

  const name = profile?.name || user?.email?.split('@')[0] || 'Student'
  const avgScore = stats?.avgScore || 0
  const gpaEquivalent =
    stats?.totalQuizzes > 0
      ? (Math.min(4.0, Math.max(2.0, (avgScore / 100) * 4.0))).toFixed(2)
      : '3.45'

  // Weak areas
  const weakTopicsFromQuizzes = recentQuizzes
    .filter(q => Number(q.percentage) < 70 && (q.topic || q.field))
    .map(q => ({
      name: q.topic || q.field,
      score: Number(q.percentage) || 0,
      source: 'Quiz Diagnostic',
    }))

  const weakTopicsFromAi = aiRoadmaps
    .flatMap(r => (Array.isArray(r.weak_areas) ? r.weak_areas : []))
    .map(w =>
      typeof w === 'string'
        ? { name: w, score: null, source: 'AI Study Plan' }
        : { name: w?.subtopic || w?.name || 'Concept', score: w?.percentage ?? null, source: 'AI Study Plan' }
    )

  const uniqueWeakAreas = []
  const seenWeak = new Set()
  ;[...weakTopicsFromQuizzes, ...weakTopicsFromAi].forEach(item => {
    const key = (item.name || '').toLowerCase()
    if (key && !seenWeak.has(key) && uniqueWeakAreas.length < 4) {
      seenWeak.add(key)
      uniqueWeakAreas.push(item)
    }
  })

  const filteredSubjects = selectedCourseId
    ? subjects.filter(s => s.course_id === selectedCourseId)
    : subjects

  const pillMenus = [
    {
      id: 'quick-links',
      label: 'Quick Links',
      items: [
        { label: 'Course Quizzes & Exams', href: user ? '/student/courses' : '/login' },
        { label: 'RAG AI Document Tutor', href: user ? '/student/rag' : '/login' },
        { label: 'Topic Practice (20 MCQs)', href: user ? '/student/practice' : '/login' },
        { label: 'PDF Notes to Quiz', href: user ? '/student/notes-quiz' : '/login' },
      ],
    },
    {
      id: 'campus-info',
      label: 'Academics & Courses',
      items: [
        { label: 'Available Degree Courses', href: user ? '/student/courses' : '/login' },
        { label: 'Manual Course Roadmaps', href: user ? '/student/course-roadmaps' : '/login' },
        { label: 'AI-Personalized Study Plan', href: user ? '/student/roadmaps' : '/login' },
      ],
    },
    {
      id: 'rag-tools',
      label: 'RAG & Study Vault',
      items: [
        { label: 'Cited PDF Tutor Chat', href: user ? '/student/rag' : '/login' },
        { label: 'RAG Practice Quiz & Explainer', href: user ? '/student/rag' : '/login' },
        { label: '1-Page Exam Cheat Sheets', href: user ? '/student/rag' : '/login' },
        { label: 'Active-Recall Flashcards', href: user ? '/student/rag' : '/login' },
      ],
    },
    {
      id: 'classrooms',
      label: 'Classrooms & Records',
      items: [
        { label: 'My Enrolled Classrooms', href: user ? '/student/classes' : '/login' },
        { label: 'Academic Quiz Transcript', href: user ? '/student/quiz-history' : '/login' },
        { label: 'Faculty Portal', href: '/teacher/dashboard' },
      ],
    },
  ]

  function handleScheduleSearch(e) {
    e.preventDefault()
    router.push(user ? '/student/courses' : '/login')
  }

  return (
    <div className="page-container min-h-screen pb-16">
      <Navbar allowGuest={allowGuest} />

      <main className="max-w-7xl mx-auto px-4 sm:px-8 pt-3">
        {/* Photographic Campus Welcome Banner matching reference screenshot */}
        <section className="relative rounded-xl overflow-hidden shadow-md border border-[#12334A]/20 mb-5 h-52 sm:h-60 bg-[#12334A]">
          {/* Campus Photo on the Left Side */}
          <div
            className="absolute inset-0 bg-cover bg-left"
            style={{
              backgroundImage:
                'url("https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&w=1400&q=80")',
            }}
          />
          {/* Smooth Navy Horizontal Gradient Overlay matching reference screenshot */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(18,51,74,0.08) 0%, rgba(18,51,74,0.28) 34%, rgba(18,51,74,0.92) 54%, #12334A 68%, #12334A 100%)',
            }}
          />

          {/* Right-Aligned "WELCOME TO [ AI-Powered | Adaptive Learning Companion ]" */}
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

        {/* Pill Dropdown Buttons Row matching reference screenshot */}
        <section ref={pillsRef} aria-label="Quick portal menus" className="flex flex-wrap items-center gap-3 mb-7">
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

        {/* "Widgets" Section Header Row matching reference screenshot */}
        <div className="flex items-center justify-between mb-5">
          <h1 className="font-heading text-[24px] sm:text-[26px] font-bold text-[#173D56] tracking-tight">
            Widgets
          </h1>
          <Link
            href={user ? '/student/rag' : '/login'}
            className="px-4 py-2 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-xs font-semibold shadow-xs transition-colors"
          >
            Open RAG Study Hub
          </Link>
        </div>

        {/* Row 1: The Signature 3-Column University Portal Widgets matching reference screenshot */}
        <section aria-label="Primary dashboard widgets" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          {/* WIDGET 1: Reminder / RAG & Course Registration Card */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Reminder: RAG Study & Quizzes
                </h2>
                <DotsButton />
              </div>

              <p className="text-[14.5px] font-bold text-[#263746] leading-snug mb-3">
                Ready for your upcoming assessments? Launch{' '}
                <Link href={user ? '/student/rag' : '/login'} className="text-[#173D56] underline hover:text-[#12334A]">
                  RAG AI Document Tutor & Course Quizzes
                </Link>
                !
              </p>

              <p className="text-[14px] text-[#263746]/90 leading-relaxed">
                Prepare for your exams using the RAG Study Hub or verified Course Question Banks. Upload your lecture PDFs into your Private Study Vault to generate page-cited answers, practice MCQs, and 1-page exam cheat sheets.
              </p>
            </div>

            <div className="mt-6 pt-2">
              <Link
                href={user ? '/student/rag' : '/login'}
                className="w-full py-2.5 px-4 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13.5px] font-semibold text-center block transition-colors shadow-xs"
              >
                Launch RAG Study Hub
              </Link>
            </div>
          </div>

          {/* WIDGET 2: myALC Academic Profile Card (Exact stacked divider layout from reference) */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Student Academic Profile
                </h2>
                <DotsButton />
              </div>

              <div className="divide-y divide-[#DCE5EC]">
                <div className="pb-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Average Score / GPA</p>
                  <p className="font-heading text-[22px] font-bold text-[#263746] mt-0.5">
                    {loadingStats
                      ? '...'
                      : stats?.totalQuizzes > 0
                      ? `${gpaEquivalent} (${avgScore}%)`
                      : `${gpaEquivalent} (Active)`}
                  </p>
                </div>

                <div className="py-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Academic Standing</p>
                  <p className="font-heading text-[18px] font-bold text-[#263746] mt-0.5">
                    B.Sc. Honors Track
                  </p>
                </div>

                <div className="py-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Enrolled Courses & Cohorts</p>
                  <p className="text-[13.5px] font-bold text-[#263746] mt-0.5">
                    {courses.length} Academic Courses | {classes.length} Classrooms
                  </p>
                </div>

                <div className="pt-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Completed Quizzes & Topics</p>
                  <p className="text-[13.5px] font-bold text-[#263746] mt-0.5">
                    {stats?.totalQuizzes || 0} Quizzes Completed ({stats?.topicsCompleted || 0} Topics)
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-2 grid grid-cols-2 gap-3">
              <Link
                href={user ? '/student/quiz-history' : '/login'}
                className="py-2.5 px-3 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13px] font-semibold text-center transition-colors shadow-xs"
              >
                Quiz Transcript
              </Link>
              <Link
                href={user ? '/student/course-roadmaps' : '/login'}
                className="py-2.5 px-3 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13px] font-semibold text-center transition-colors shadow-xs"
              >
                Course Roadmaps
              </Link>
            </div>
          </div>

          {/* WIDGET 3: Schedule of Courses & Quizzes Card (Exact 3-select form layout from reference) */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Schedule of Courses & Quizzes
                </h2>
                <DotsButton />
              </div>

              <p className="text-[12.5px] text-[#6F7D89] mb-3">
                View Course & Assessment Offerings:
              </p>

              <form onSubmit={handleScheduleSearch} className="space-y-3">
                <div>
                  <label className="block text-[12.5px] font-bold text-[#263746] mb-1">
                    Difficulty / Term:
                  </label>
                  <select
                    value={selectedTerm}
                    onChange={e => setSelectedTerm(e.target.value)}
                    className="w-full bg-white border border-[#DCE5EC] rounded px-3 py-1.5 text-[13.5px] text-[#263746] focus:outline-none focus:border-[#173D56]"
                  >
                    <option value="Current Academic Term">All Difficulty Levels</option>
                    <option value="Easy">Easy Foundation Level</option>
                    <option value="Normal">Standard University Level</option>
                    <option value="Hard">Advanced Honors Level</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12.5px] font-bold text-[#263746] mb-1">
                    Course Track:
                  </label>
                  <select
                    value={selectedCourseId}
                    onChange={e => setSelectedCourseId(e.target.value)}
                    className="w-full bg-white border border-[#DCE5EC] rounded px-3 py-1.5 text-[13.5px] text-[#263746] focus:outline-none focus:border-[#173D56]"
                  >
                    {courses.length === 0 ? (
                      <option value="">Computer Science & Engineering</option>
                    ) : (
                      courses.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.course_code ? `${c.course_code} - ` : ''}{c.course_name}
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="block text-[12.5px] font-bold text-[#263746] mb-1">
                    Subject:
                  </label>
                  <select
                    value={selectedSubject}
                    onChange={e => setSelectedSubject(e.target.value)}
                    className="w-full bg-white border border-[#DCE5EC] rounded px-3 py-1.5 text-[13.5px] text-[#263746] focus:outline-none focus:border-[#173D56]"
                  >
                    <option value="">All Available Subjects</option>
                    {filteredSubjects.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.subject_name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13.5px] font-semibold transition-colors shadow-xs"
                >
                  Search
                </button>
              </form>
            </div>

            <div className="mt-4 pt-2 grid grid-cols-2 gap-3">
              <Link
                href={user ? '/student/practice' : '/login'}
                className="py-2 px-3 rounded-md bg-[#F2F4F7] hover:bg-[#DCE5EC]/70 text-[#263746] text-[12.5px] font-semibold text-center transition-colors"
              >
                Topic Practice
              </Link>
              <Link
                href={user ? '/student/notes-quiz' : '/login'}
                className="py-2 px-3 rounded-md bg-[#F2F4F7] hover:bg-[#DCE5EC]/70 text-[#263746] text-[12.5px] font-semibold text-center transition-colors"
              >
                Notes to Quiz
              </Link>
            </div>
          </div>
        </section>

        {/* Row 2: Additional Project Widgets in the Exact Same 3-Column University Portal Style */}
        <section aria-label="Learning progress and roadmaps widgets" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* WIDGET 4: Manual Course Roadmaps & Learning Progress */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Manual Course Roadmaps
                </h2>
                <DotsButton />
              </div>

              {courseRoadmaps.length === 0 ? (
                <div className="py-4">
                  <p className="text-[14px] font-semibold text-[#263746] mb-1">
                    Instructor-Guided Video Curriculum
                  </p>
                  <p className="text-[13.5px] text-[#6F7D89] leading-relaxed">
                    Follow ordered course lesson steps authored by faculty with embedded video tutorials and completion tracking.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[#DCE5EC]">
                  {courseRoadmaps.slice(0, 3).map(rm => (
                    <div key={rm.id} className="py-3 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between text-xs font-bold text-[#263746] mb-1">
                        <span className="truncate">{rm.title}</span>
                        <span className="text-[#173D56] shrink-0 ml-2">{rm.progress_percentage || 0}%</span>
                      </div>
                      <div className="w-full bg-[#F2F4F7] h-2 rounded-full overflow-hidden border border-[#DCE5EC]">
                        <div
                          className="bg-[#173D56] h-full rounded-full"
                          style={{ width: `${rm.progress_percentage || 0}%` }}
                        />
                      </div>
                      <p className="text-[11.5px] text-[#6F7D89] mt-1">
                        {rm.courses?.course_name || 'Course Track'} | {rm.completed_steps || 0}/{rm.total_steps || 0} lessons
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 pt-2">
              <Link
                href={user ? '/student/course-roadmaps' : '/login'}
                className="w-full py-2.5 px-4 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13.5px] font-semibold text-center block transition-colors shadow-xs"
              >
                Open Course Roadmaps
              </Link>
            </div>
          </div>

          {/* WIDGET 5: Weak Areas & AI-Personalized Roadmap */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Weak Areas & AI Roadmap
                </h2>
                <DotsButton />
              </div>

              {uniqueWeakAreas.length === 0 ? (
                <div className="divide-y divide-[#DCE5EC]">
                  <div className="pb-3">
                    <p className="text-[12px] text-[#6F7D89]">Diagnostic Status</p>
                    <p className="text-[15px] font-bold text-[#27845B] mt-0.5">
                      No Subtopics Below 70%
                    </p>
                  </div>
                  <div className="py-3">
                    <p className="text-[12px] text-[#6F7D89]">AI Study Plans Generated</p>
                    <p className="text-[14px] font-bold text-[#263746] mt-0.5">
                      {aiRoadmaps.length} Personalized Revision Plans
                    </p>
                  </div>
                  <div className="pt-3">
                    <p className="text-[13px] text-[#6F7D89] leading-relaxed">
                      Complete a course or topic quiz to automatically diagnose weak subtopics and build a day-by-day study schedule.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[#DCE5EC]">
                  {uniqueWeakAreas.map((w, i) => (
                    <div key={i} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-[#263746] truncate">{w.name}</p>
                        <p className="text-[11.5px] text-[#6F7D89]">{w.source}</p>
                      </div>
                      <span className="px-2 py-0.5 rounded text-xs font-bold bg-[#D69A35]/15 text-[#966616] shrink-0">
                        {w.score !== null ? `${w.score}%` : 'Focus'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 pt-2 grid grid-cols-2 gap-3">
              <Link
                href={user ? '/student/roadmaps' : '/login'}
                className="py-2.5 px-3 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13px] font-semibold text-center transition-colors shadow-xs"
              >
                AI Study Plans
              </Link>
              <Link
                href={user ? '/student/rag' : '/login'}
                className="py-2.5 px-3 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13px] font-semibold text-center transition-colors shadow-xs"
              >
                RAG Cheat Sheet
              </Link>
            </div>
          </div>

          {/* WIDGET 6: Recent Activities & Classroom Cohorts */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Recent Activities & Classes
                </h2>
                <DotsButton />
              </div>

              {recentQuizzes.length === 0 ? (
                <div className="divide-y divide-[#DCE5EC]">
                  <div className="pb-3">
                    <p className="text-[12px] text-[#6F7D89]">Classroom Enrollment</p>
                    <p className="text-[15px] font-bold text-[#263746] mt-0.5">
                      {classes.length} Active Instructor Cohorts
                    </p>
                  </div>
                  <div className="pt-3">
                    <p className="text-[13.5px] text-[#6F7D89] leading-relaxed">
                      Join your instructor&apos;s classroom with a 6-character code or start a timed practice quiz to record your first grade.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-[#DCE5EC]">
                  {recentQuizzes.slice(0, 3).map((q, i) => (
                    <div key={i} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-[#263746] truncate">
                          {q.topic || q.field || 'Course Quiz'}
                        </p>
                        <p className="text-[11.5px] text-[#6F7D89]">
                          {q.score}/{q.total} correct |{' '}
                          {new Date(q.submitted_at).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold shrink-0 ${
                          q.percentage >= 70
                            ? 'bg-[#27845B]/15 text-[#27845B]'
                            : q.percentage >= 40
                            ? 'bg-[#D69A35]/15 text-[#966616]'
                            : 'bg-[#C65353]/15 text-[#C65353]'
                        }`}
                      >
                        {q.percentage}%
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 pt-2 grid grid-cols-2 gap-3">
              <Link
                href={user ? '/student/classes' : '/login'}
                className="py-2.5 px-3 rounded-md bg-[#F2F4F7] hover:bg-[#DCE5EC]/70 text-[#263746] text-[12.5px] font-semibold text-center transition-colors"
              >
                My Classrooms
              </Link>
              <Link
                href={user ? '/student/quiz-history' : '/login'}
                className="py-2.5 px-3 rounded-md bg-[#F2F4F7] hover:bg-[#DCE5EC]/70 text-[#263746] text-[12.5px] font-semibold text-center transition-colors"
              >
                Full History
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default function StudentDashboard() {
  return (
    <ProtectedRoute role="student">
      <UniversityPortalView allowGuest={false} />
    </ProtectedRoute>
  )
}
