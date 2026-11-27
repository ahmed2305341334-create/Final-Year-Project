"use client"
import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { SplitPortalLogo } from '@/components/Sidebar'
import { getTeacherStats } from '@/services/adminService'
import { getTeacherClasses } from '@/services/classService'
import { getCourses, getSubjects } from '@/services/courseService'
import { getTeacherRoadmaps } from '@/services/courseRoadmapService'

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

function TeacherDashboardContent() {
  const { user, profile } = useAuth()
  const router = useRouter()
  const [stats, setStats] = useState(null)
  const [classes, setClasses] = useState([])
  const [courses, setCourses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [roadmaps, setRoadmaps] = useState([])
  const [loading, setLoading] = useState(true)

  const [openPill, setOpenPill] = useState(null)
  const pillsRef = useRef(null)

  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [selectedSubjectId, setSelectedSubjectId] = useState('')
  const [selectedAction, setSelectedAction] = useState('/teacher/questions/add')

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
    if (!user) return
    async function load() {
      try {
        const [s, c, allCourses, allSubjects, teacherRms] = await Promise.all([
          getTeacherStats(user.id),
          getTeacherClasses(user.id),
          getCourses().catch(() => []),
          getSubjects().catch(() => []),
          getTeacherRoadmaps(user.id).catch(() => []),
        ])
        setStats(s)
        setClasses(c || [])
        setCourses(allCourses || [])
        setSubjects(allSubjects || [])
        setRoadmaps(teacherRms || [])
        if (allCourses?.length > 0) setSelectedCourseId(allCourses[0].id)
      } catch (err) {
        console.error('Teacher dashboard load error:', err)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user])

  const name = profile?.name || 'Instructor'
  const filteredSubjects = selectedCourseId
    ? subjects.filter(s => s.course_id === selectedCourseId)
    : subjects

  const pillMenus = [
    {
      id: 'quick-links',
      label: 'Quick Links',
      items: [
        { label: 'RAG Content Studio', href: '/teacher/rag' },
        { label: 'Add Manual Question', href: '/teacher/questions/add' },
        { label: 'My Question Bank', href: '/teacher/questions' },
        { label: 'Course Roadmaps', href: '/teacher/roadmaps' },
      ],
    },
    {
      id: 'classrooms',
      label: 'Classroom Cohorts',
      items: [
        { label: 'Manage All Classrooms', href: '/teacher/classes' },
        ...classes.slice(0, 4).map(c => ({
          label: `${c.class_name} (${c.class_code})`,
          href: `/teacher/classes/${c.id}`,
        })),
      ],
    },
    {
      id: 'rag-studio',
      label: 'RAG & Curriculum',
      items: [
        { label: 'Index Official Course PDFs', href: '/teacher/rag' },
        { label: 'Generate Cited MCQs', href: '/teacher/rag' },
        { label: 'Publish Student Cheat Sheets', href: '/teacher/rag' },
        { label: 'Course Roadmap Builder', href: '/teacher/roadmaps' },
      ],
    },
    {
      id: 'assessments',
      label: 'Question Repository',
      items: [
        { label: 'Author 4-Option MCQ', href: '/teacher/questions/add' },
        { label: 'Filter & Publish Questions', href: '/teacher/questions' },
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
        <section ref={pillsRef} aria-label="Faculty quick menus" className="flex flex-wrap items-center gap-3 mb-7">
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
                  <div className="absolute left-0 mt-2 w-60 bg-white border border-[#DCE5EC] rounded-lg shadow-lg py-1.5 z-40">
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
            href="/teacher/rag"
            className="px-4 py-2 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-xs font-semibold shadow-xs transition-colors"
          >
            Open RAG Content Studio
          </Link>
        </div>

        {/* Row 1: 3-Column Faculty Widgets matching reference screenshot */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-6">
          {/* WIDGET 1: Reminder / RAG Content Studio */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Reminder: RAG Content Studio
                </h2>
                <DotsButton />
              </div>

              <p className="text-[14.5px] font-bold text-[#263746] leading-snug mb-3">
                Index your official course PDFs in the{' '}
                <Link href="/teacher/rag" className="text-[#173D56] underline hover:text-[#12334A]">
                  Instructor RAG Knowledge Base
                </Link>
                !
              </p>

              <p className="text-[14px] text-[#263746]/90 leading-relaxed">
                Upload syllabus documents or lecture chapters to automatically generate page-cited Question Bank MCQs, assign classroom exams, and publish 1-page revision handouts to your students.
              </p>
            </div>

            <div className="mt-6 pt-2">
              <Link
                href="/teacher/rag"
                className="w-full py-2.5 px-4 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13.5px] font-semibold text-center block transition-colors shadow-xs"
              >
                Launch RAG Content Studio
              </Link>
            </div>
          </div>

          {/* WIDGET 2: Faculty Academic Profile */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Faculty Academic Profile
                </h2>
                <DotsButton />
              </div>

              <div className="divide-y divide-[#DCE5EC]">
                <div className="pb-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Enrolled Cohort Students</p>
                  <p className="font-heading text-[22px] font-bold text-[#263746] mt-0.5">
                    {loading ? '...' : stats?.totalStudents || 0} Students
                  </p>
                </div>

                <div className="py-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Managed Classrooms & Courses</p>
                  <p className="font-heading text-[18px] font-bold text-[#263746] mt-0.5">
                    {loading ? '...' : `${stats?.totalClasses || 0} Classes | ${courses.length} Courses`}
                  </p>
                </div>

                <div className="py-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Created Question Bank Items</p>
                  <p className="text-[13.5px] font-bold text-[#263746] mt-0.5">
                    {loading ? '...' : `${stats?.totalQuestions || 0} Authored MCQs`}
                  </p>
                </div>

                <div className="pt-3">
                  <p className="text-[12px] font-medium text-[#6F7D89]">Published Quizzes & Roadmaps</p>
                  <p className="text-[13.5px] font-bold text-[#263746] mt-0.5">
                    {loading ? '...' : `${stats?.totalQuizzes || 0} Class Quizzes | ${roadmaps.length} Roadmaps`}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-2 grid grid-cols-2 gap-3">
              <Link
                href="/teacher/questions"
                className="py-2.5 px-3 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13px] font-semibold text-center transition-colors shadow-xs"
              >
                Question Bank
              </Link>
              <Link
                href="/teacher/classes"
                className="py-2.5 px-3 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13px] font-semibold text-center transition-colors shadow-xs"
              >
                My Classrooms
              </Link>
            </div>
          </div>

          {/* WIDGET 3: Curriculum & Question Builder Selector */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Curriculum & Exam Builder
                </h2>
                <DotsButton />
              </div>

              <p className="text-[12.5px] text-[#6F7D89] mb-3">
                Select Course & Authoring Tool:
              </p>

              <form
                onSubmit={e => {
                  e.preventDefault()
                  router.push(selectedAction)
                }}
                className="space-y-3"
              >
                <div>
                  <label className="block text-[12.5px] font-bold text-[#263746] mb-1">
                    Faculty Action:
                  </label>
                  <select
                    value={selectedAction}
                    onChange={e => setSelectedAction(e.target.value)}
                    className="w-full bg-white border border-[#DCE5EC] rounded px-3 py-1.5 text-[13.5px] text-[#263746] focus:outline-none focus:border-[#173D56]"
                  >
                    <option value="/teacher/questions/add">Author New Manual MCQ</option>
                    <option value="/teacher/rag">Generate Cited MCQs from PDF (RAG)</option>
                    <option value="/teacher/roadmaps">Build Manual Course Roadmap</option>
                    <option value="/teacher/classes">Create Classroom & Assign Exam</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12.5px] font-bold text-[#263746] mb-1">
                    Course:
                  </label>
                  <select
                    value={selectedCourseId}
                    onChange={e => setSelectedCourseId(e.target.value)}
                    className="w-full bg-white border border-[#DCE5EC] rounded px-3 py-1.5 text-[13.5px] text-[#263746] focus:outline-none focus:border-[#173D56]"
                  >
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.course_code ? `${c.course_code} - ` : ''}{c.course_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[12.5px] font-bold text-[#263746] mb-1">
                    Subject:
                  </label>
                  <select
                    value={selectedSubjectId}
                    onChange={e => setSelectedSubjectId(e.target.value)}
                    className="w-full bg-white border border-[#DCE5EC] rounded px-3 py-1.5 text-[13.5px] text-[#263746] focus:outline-none focus:border-[#173D56]"
                  >
                    <option value="">All Course Subjects</option>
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
                  Open Selected Tool
                </button>
              </form>
            </div>

            <div className="mt-4 pt-2 grid grid-cols-2 gap-3">
              <Link
                href="/teacher/questions/add"
                className="py-2 px-3 rounded-md bg-[#F2F4F7] hover:bg-[#DCE5EC]/70 text-[#263746] text-[12.5px] font-semibold text-center transition-colors"
              >
                Add Question
              </Link>
              <Link
                href="/teacher/roadmaps"
                className="py-2 px-3 rounded-md bg-[#F2F4F7] hover:bg-[#DCE5EC]/70 text-[#263746] text-[12.5px] font-semibold text-center transition-colors"
              >
                Roadmaps
              </Link>
            </div>
          </div>
        </section>

        {/* Row 2: Active Classrooms, Manual Course Roadmaps, and Student Performance */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* WIDGET 4: Classroom Management */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Classroom Management ({classes.length})
                </h2>
                <DotsButton />
              </div>

              {classes.length === 0 ? (
                <p className="text-[13.5px] text-[#6F7D89] leading-relaxed">
                  No classroom cohorts created yet. Create a class to generate a 6-character join code and assign exams.
                </p>
              ) : (
                <div className="divide-y divide-[#DCE5EC]">
                  {classes.slice(0, 4).map(cls => (
                    <Link
                      key={cls.id}
                      href={`/teacher/classes/${cls.id}`}
                      className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2 group"
                    >
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-[#263746] group-hover:text-[#173D56] truncate">
                          {cls.class_name}
                        </p>
                        <p className="text-[11.5px] text-[#6F7D89]">
                          Code: <span className="font-mono font-bold text-[#173D56]">{cls.class_code}</span>
                        </p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded text-xs font-semibold bg-[#F2F4F7] text-[#173D56] border border-[#DCE5EC] shrink-0">
                        {cls.enrollments?.[0]?.count || 0} students
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 pt-2">
              <Link
                href="/teacher/classes"
                className="w-full py-2.5 px-4 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13.5px] font-semibold text-center block transition-colors shadow-xs"
              >
                Manage All Classrooms
              </Link>
            </div>
          </div>

          {/* WIDGET 5: Manual Course Roadmaps */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Manual Course Roadmaps ({roadmaps.length})
                </h2>
                <DotsButton />
              </div>

              {roadmaps.length === 0 ? (
                <p className="text-[13.5px] text-[#6F7D89] leading-relaxed">
                  No manual course roadmaps created yet. Build ordered learning steps with embedded YouTube lectures for your courses.
                </p>
              ) : (
                <div className="divide-y divide-[#DCE5EC]">
                  {roadmaps.slice(0, 4).map(rm => (
                    <div key={rm.id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[13.5px] font-bold text-[#263746] truncate">{rm.title}</p>
                        <p className="text-[11.5px] text-[#6F7D89]">
                          {rm.courses?.course_name || 'Course'} | {rm.roadmap_steps?.length || 0} lessons
                        </p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded text-[11px] font-bold shrink-0 ${
                          rm.is_published
                            ? 'bg-[#27845B]/15 text-[#27845B]'
                            : 'bg-[#D69A35]/15 text-[#966616]'
                        }`}
                      >
                        {rm.is_published ? 'Published' : 'Draft'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 pt-2">
              <Link
                href="/teacher/roadmaps"
                className="w-full py-2.5 px-4 rounded-md bg-[#173D56] hover:bg-[#12334A] text-white text-[13.5px] font-semibold text-center block transition-colors shadow-xs"
              >
                Open Roadmap Builder
              </Link>
            </div>
          </div>

          {/* WIDGET 6: Question Bank & Student Performance */}
          <div className="card flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2 mb-4">
                <h2 className="font-heading text-[18px] font-bold text-[#263746]">
                  Assessments & Question Bank
                </h2>
                <DotsButton />
              </div>

              <div className="divide-y divide-[#DCE5EC]">
                <div className="pb-3">
                  <p className="text-[12px] text-[#6F7D89]">Repository Status</p>
                  <p className="text-[15px] font-bold text-[#263746] mt-0.5">
                    {stats?.totalQuestions || 0} Topic-Linked MCQs
                  </p>
                </div>
                <div className="py-3">
                  <p className="text-[12px] text-[#6F7D89]">Assigned Classroom Exams</p>
                  <p className="text-[15px] font-bold text-[#27845B] mt-0.5">
                    {stats?.totalQuizzes || 0} Active Class Quizzes
                  </p>
                </div>
                <div className="pt-3">
                  <p className="text-[13px] text-[#6F7D89] leading-relaxed">
                    Author manual 4-option MCQs or use the RAG Studio to extract cited questions directly from official course textbooks.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-2 grid grid-cols-2 gap-3">
              <Link
                href="/teacher/questions/add"
                className="py-2.5 px-3 rounded-md bg-[#F2F4F7] hover:bg-[#DCE5EC]/70 text-[#263746] text-[12.5px] font-semibold text-center transition-colors"
              >
                Add Question
              </Link>
              <Link
                href="/teacher/questions"
                className="py-2.5 px-3 rounded-md bg-[#F2F4F7] hover:bg-[#DCE5EC]/70 text-[#263746] text-[12.5px] font-semibold text-center transition-colors"
              >
                View All MCQs
              </Link>
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default function TeacherDashboard() {
  return (
    <ProtectedRoute role="teacher">
      <TeacherDashboardContent />
    </ProtectedRoute>
  )
}
