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

  // Search & Course Filter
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
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 fade-in">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                Instructor-Guided Learning Paths
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              🧭 Course Learning Roadmaps
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              Follow structured step-by-step course lessons with embedded video tutorials and track your completion progress
            </p>
          </div>

          <Link
            href="/student/roadmaps"
            className="btn-secondary text-xs sm:text-sm px-4 py-2.5 font-bold shrink-0 self-start sm:self-center"
          >
            🗺️ AI-Personalized Roadmaps →
          </Link>
        </div>

        {/* Summary Stats */}
        {roadmaps.length > 0 && (
          <div className="grid grid-cols-3 gap-3.5 mb-6 stagger">
            <div className="stat-card">
              <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">
                {roadmaps.length}
              </p>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                Available Roadmaps
              </p>
            </div>
            <div className="stat-card">
              <p className="text-2xl sm:text-3xl font-extrabold text-amber-600">
                {inProgressCount}
              </p>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                In Progress
              </p>
            </div>
            <div className="stat-card">
              <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">
                {completedRoadmapsCount}
              </p>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">
                Completed (100%)
              </p>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3.5 mb-5 text-xs font-bold">
            ⚠️ {error}
          </div>
        )}

        {/* Search & Course Filter */}
        <div className="card bg-white border border-slate-200 p-4 sm:p-5 rounded-2xl shadow-xs mb-6 flex flex-col sm:flex-row gap-3 fade-in">
          <input
            type="text"
            placeholder="🔍 Search course roadmaps by title, topic, or course name..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input text-xs sm:text-sm py-2.5 flex-1"
          />
          <select
            value={courseFilter}
            onChange={e => setCourseFilter(e.target.value)}
            className="input text-xs py-2.5 sm:w-64 font-semibold"
          >
            <option value="All">🎓 All Courses ({roadmaps.length})</option>
            {courses.map(c => (
              <option key={c.id} value={c.id}>
                {c.icon || '🎓'} {c.course_name}
              </option>
            ))}
          </select>
        </div>

        {/* Roadmaps Grid */}
        {loading ? (
          <div className="text-center py-20 card bg-white border border-slate-200">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-400 text-xs">Loading published course roadmaps...</p>
          </div>
        ) : filteredRoadmaps.length === 0 ? (
          <div className="card text-center py-16 bg-white border border-slate-200">
            <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-3xl mx-auto mb-3">
              🧭
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              {roadmaps.length === 0
                ? 'No published course roadmaps available yet'
                : 'No roadmaps match your search filter'}
            </h3>
            <p className="text-slate-400 text-xs mb-5 max-w-md mx-auto">
              {roadmaps.length === 0
                ? 'Your teachers have not published any manual course roadmaps yet. Check back soon or generate a personalized AI roadmap!'
                : 'Try selecting "All Courses" or clearing your search box.'}
            </p>
            <Link
              href="/student/roadmaps"
              className="btn-purple text-xs px-6 py-2.5 font-bold"
            >
              🗺️ Open AI-Personalized Roadmaps
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 stagger">
            {filteredRoadmaps.map(rm => {
              const videoStepsCount = (rm.roadmap_steps || []).filter(s => s.youtube_url).length
              return (
                <Link
                  key={rm.id}
                  href={`/student/course-roadmaps/${rm.id}`}
                  className="card-hover bg-white border border-slate-200 p-5 sm:p-6 rounded-2xl flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 flex-wrap mb-2.5">
                      <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
                        {rm.courses?.icon || '🎓'} {rm.courses?.course_name || 'Course'}
                        {rm.courses?.course_code ? ` • ${rm.courses.course_code}` : ''}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                          📚 {rm.total_steps} Step{rm.total_steps !== 1 ? 's' : ''}
                        </span>
                        {videoStepsCount > 0 && (
                          <span className="text-[11px] font-semibold bg-purple-50 text-purple-700 px-2 py-0.5 rounded-full border border-purple-100">
                            🎬 {videoStepsCount} Video{videoStepsCount !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    <h2 className="text-lg font-extrabold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {rm.title}
                    </h2>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {rm.description}
                    </p>
                    {rm.profiles?.name && (
                      <p className="text-[11px] text-slate-400 font-medium mt-2">
                        👩‍🏫 Instructor: <span className="text-slate-600 font-semibold">{rm.profiles.name}</span>
                      </p>
                    )}
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 space-y-2.5">
                    <RoadmapProgressBar
                      totalSteps={rm.total_steps}
                      completedSteps={rm.completed_steps}
                      compact
                    />
                    <div className="flex items-center justify-between text-xs font-bold text-indigo-600 pt-1">
                      <span>
                        {rm.progress_percentage === 100
                          ? '🎉 Review Completed Roadmap'
                          : rm.completed_steps > 0
                          ? '▶ Continue Learning'
                          : '🚀 Start Learning Roadmap'}
                      </span>
                      <span className="group-hover:translate-x-1 transition-transform">→</span>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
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
