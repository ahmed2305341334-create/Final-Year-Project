"use client"
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import RoadmapProgressBar from '@/components/roadmap/RoadmapProgressBar'
import { getCourses } from '@/services/courseService'
import { getPublishedCourseRoadmaps } from '@/services/courseRoadmapService'

function StudentCourseRoadmapsHubContent() {
  const { user } = useAuth()

  const [roadmaps, setRoadmaps] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('All')

  useEffect(() => {
    if (!user?.id) return
    async function load() {
      setLoading(true)
      try {
        const [rmData, courseData] = await Promise.all([
          getPublishedCourseRoadmaps(user.id),
          getCourses(),
        ])
        setRoadmaps(rmData || [])
        setCourses((courseData || []).filter(c => c.is_active !== false))
      } catch (err) {
        setError(err.message || 'Failed to load published course roadmaps.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user])

  const filteredRoadmaps = roadmaps.filter(rm => {
    const matchCourse = courseFilter === 'All' || rm.course_id === courseFilter
    const matchSearch =
      !search.trim() ||
      rm.title?.toLowerCase().includes(search.toLowerCase()) ||
      rm.description?.toLowerCase().includes(search.toLowerCase()) ||
      rm.courses?.course_name?.toLowerCase().includes(search.toLowerCase())
    return matchCourse && matchSearch
  })

  const completedRoadmapsCount = roadmaps.filter(
    r => r.total_steps > 0 && r.completed_steps === r.total_steps
  ).length
  const inProgressCount = roadmaps.filter(
    r => r.completed_steps > 0 && r.completed_steps < r.total_steps
  ).length

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="welcome-banner mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-300 mb-1">
                Instructor Curriculum
              </p>
              <h1 className="text-2xl font-bold text-white">
                Course Learning Roadmaps
              </h1>
              <p className="text-slate-300 text-xs sm:text-sm mt-1">
                Follow ordered course lessons with embedded video tutorials and track your completion progress.
              </p>
            </div>

            <Link
              href="/student/roadmaps"
              className="px-4 py-2.5 rounded-lg text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 transition-colors shrink-0 self-start sm:self-center"
            >
              Open Personalized Study Plans
            </Link>
          </div>
        </div>

        {roadmaps.length > 0 && (
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="stat-card">
              <p className="text-xs font-medium text-slate-500">Published Roadmaps</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{roadmaps.length}</p>
            </div>
            <div className="stat-card">
              <p className="text-xs font-medium text-slate-500">In Progress</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">{inProgressCount}</p>
            </div>
            <div className="stat-card">
              <p className="text-xs font-medium text-slate-500">Completed (100%)</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">{completedRoadmapsCount}</p>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg p-3.5 mb-5 text-xs font-medium">
            {error}
          </div>
        )}

        <div className="card bg-white border border-slate-200 p-4 mb-6 flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            placeholder="Search roadmaps by title, topic, or course name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input text-sm py-2 flex-1"
          />
          <select
            value={courseFilter}
            onChange={e => setCourseFilter(e.target.value)}
            className="input text-xs py-2 sm:w-64 font-medium"
          >
            <option value="All">All Courses ({roadmaps.length})</option>
            {courses.map(c => (
              <option key={c.id} value={c.id}>
                {c.course_name}
              </option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="text-center py-16 card bg-white border border-slate-200">
            <div className="w-8 h-8 border-2 border-slate-200 border-t-[#2563eb] rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-500 text-xs">Loading published course roadmaps...</p>
          </div>
        ) : filteredRoadmaps.length === 0 ? (
          <div className="card text-center py-12 bg-white border border-slate-200">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              {roadmaps.length === 0
                ? 'No published course roadmaps available yet'
                : 'No roadmaps match your search filter'}
            </h3>
            <p className="text-slate-500 text-xs mb-5 max-w-md mx-auto">
              {roadmaps.length === 0
                ? 'Your instructors have not published any course roadmaps yet. Check back soon or generate a personalized study plan.'
                : 'Try selecting "All Courses" or clearing your search query.'}
            </p>
            <Link
              href="/student/roadmaps"
              className="btn-primary text-xs px-5 py-2.5"
            >
              Open Personalized Study Plans
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRoadmaps.map(rm => {
              const videoStepsCount = (rm.roadmap_steps || []).filter(s => s.youtube_url).length
              return (
                <Link
                  key={rm.id}
                  href={`/student/course-roadmaps/${rm.id}`}
                  className="card-hover bg-white border border-slate-200 p-5 flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-3">
                      <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
                        {rm.courses?.course_name || 'Course'}
                        {rm.courses?.course_code ? ` (${rm.courses.course_code})` : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">
                          {rm.total_steps} Lesson{rm.total_steps !== 1 ? 's' : ''}
                        </span>
                        {videoStepsCount > 0 && (
                          <span className="text-xs font-medium bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-md border border-emerald-200">
                            {videoStepsCount} Video{videoStepsCount !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-[#0f172a] text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                        <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="10" />
                          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
                        </svg>
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                          {rm.title}
                        </h2>
                        <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                          {rm.description}
                        </p>
                        {rm.profiles?.name && (
                          <p className="text-xs text-slate-500 mt-2">
                            Instructor: <strong className="text-slate-700">{rm.profiles.name}</strong>
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-200 space-y-2">
                    <RoadmapProgressBar
                      totalSteps={rm.total_steps}
                      completedSteps={rm.completed_steps}
                      compact
                    />
                    <div className="flex items-center justify-between text-xs font-semibold text-[#2563eb] pt-1">
                      <span>
                        {rm.progress_percentage === 100
                          ? 'Review Completed Course'
                          : rm.completed_steps > 0
                          ? 'Continue Lessons'
                          : 'Start Course Lessons'}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span>Open</span>
                        <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <line x1="5" x2="19" y1="12" y2="12" />
                          <polyline points="12 5 19 12 12 19" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

export default function StudentCourseRoadmapsPage() {
  return (
    <ProtectedRoute role="student">
      <StudentCourseRoadmapsHubContent />
    </ProtectedRoute>
  )
}
