"use client"
import { useState, useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import ConfirmModal from '@/components/ConfirmModal'
import TeacherRoadmapBuilder from '@/components/roadmap/TeacherRoadmapBuilder'
import YouTubePlayer from '@/components/roadmap/YouTubePlayer'
import { getCourses } from '@/services/courseService'
import {
  getTeacherRoadmaps,
  deleteCourseRoadmap,
  publishCourseRoadmap,
  unpublishCourseRoadmap,
} from '@/services/courseRoadmapService'

function TeacherRoadmapsContent() {
  const { user } = useAuth()

  const [roadmaps, setRoadmaps] = useState([])
  const [courses, setCourses] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState({ text: '', type: '' })

  const [mode, setMode] = useState('list')
  const [editingRoadmap, setEditingRoadmap] = useState(null)
  const [expandedRoadmapId, setExpandedRoadmapId] = useState(null)
  const [previewVideoStepId, setPreviewVideoStepId] = useState(null)

  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Confirm',
    variant: 'danger',
    onConfirm: null,
  })
  const [actionLoading, setActionLoading] = useState(false)

  useEffect(() => {
    if (user?.id) loadData()
  }, [user])

  function showToast(text, type = 'success') {
    setMessage({ text, type })
    setTimeout(() => setMessage({ text: '', type: '' }), 4500)
  }

  async function loadData() {
    setLoading(true)
    try {
      const [rmData, courseData] = await Promise.all([
        getTeacherRoadmaps(user.id),
        getCourses(),
      ])
      setRoadmaps(rmData || [])
      setCourses((courseData || []).filter(c => c.is_active !== false))
    } catch (err) {
      showToast(err.message || 'Failed to load course roadmaps.', 'error')
    } finally {
      setLoading(false)
    }
  }

  function promptTogglePublish(rm) {
    if (rm.teacher_id !== user?.id) {
      showToast('You can only modify roadmaps you created.', 'error')
      return
    }

    const willPublish = !rm.is_published
    const stepCount = rm.roadmap_steps?.length || 0

    if (willPublish && stepCount === 0) {
      showToast('Please add at least one learning step before publishing this roadmap.', 'error')
      return
    }

    setConfirmState({
      isOpen: true,
      title: willPublish
        ? `Publish "${rm.title}"?`
        : `Unpublish "${rm.title}"?`,
      message: willPublish
        ? `Publishing this roadmap will make all ${stepCount} learning step${
            stepCount !== 1 ? 's' : ''
          } visible to students in the Course Learning Roadmaps section.`
        : 'Unpublishing this roadmap will revert it to Draft status and hide it from students until you publish it again.',
      confirmLabel: willPublish ? 'Publish Roadmap' : 'Unpublish (Draft)',
      variant: willPublish ? 'primary' : 'danger',
      onConfirm: async () => {
        setActionLoading(true)
        try {
          if (willPublish) {
            await publishCourseRoadmap(rm.id)
            showToast(`Roadmap "${rm.title}" is now Published.`)
          } else {
            await unpublishCourseRoadmap(rm.id)
            showToast(`Roadmap "${rm.title}" moved to Draft.`)
          }
          await loadData()
        } catch (err) {
          showToast(err.message, 'error')
        } finally {
          setActionLoading(false)
          setConfirmState(prev => ({ ...prev, isOpen: false }))
        }
      },
    })
  }

  function promptDeleteRoadmap(rm) {
    if (rm.teacher_id !== user?.id) {
      showToast('You can only delete roadmaps you created.', 'error')
      return
    }

    setConfirmState({
      isOpen: true,
      title: `Delete Roadmap "${rm.title}"?`,
      message: `Are you sure you want to permanently delete "${rm.title}" and all ${
        rm.roadmap_steps?.length || 0
      } learning steps? This action cannot be undone.`,
      confirmLabel: 'Delete Roadmap',
      variant: 'danger',
      onConfirm: async () => {
        setActionLoading(true)
        try {
          await deleteCourseRoadmap(rm.id)
          showToast(`Roadmap "${rm.title}" deleted.`)
          await loadData()
        } catch (err) {
          showToast(err.message, 'error')
        } finally {
          setActionLoading(false)
          setConfirmState(prev => ({ ...prev, isOpen: false }))
        }
      },
    })
  }

  const filteredRoadmaps = roadmaps.filter(rm => {
    const matchOwner = rm.teacher_id === user?.id
    const matchSearch =
      !search.trim() ||
      rm.title?.toLowerCase().includes(search.toLowerCase()) ||
      rm.description?.toLowerCase().includes(search.toLowerCase()) ||
      rm.courses?.course_name?.toLowerCase().includes(search.toLowerCase())

    const matchCourse = courseFilter === 'All' || rm.course_id === courseFilter
    const matchStatus =
      statusFilter === 'All' ||
      (statusFilter === 'Published' && rm.is_published) ||
      (statusFilter === 'Draft' && !rm.is_published)

    return matchOwner && matchSearch && matchCourse && matchStatus
  })

  const publishedCount = roadmaps.filter(r => r.is_published).length
  const draftCount = roadmaps.filter(r => !r.is_published).length
  const totalStepsCount = roadmaps.reduce((sum, r) => sum + (r.roadmap_steps?.length || 0), 0)

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
              Instructor Curriculum Builder
            </p>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Manual Course Roadmaps
            </h1>
            <p className="text-slate-600 text-xs sm:text-sm mt-0.5">
              Design structured, step-by-step course learning paths with embedded YouTube video lessons.
            </p>
          </div>

          {mode === 'list' ? (
            <button
              type="button"
              onClick={() => {
                setEditingRoadmap(null)
                setMode('create')
              }}
              className="btn-primary text-xs sm:text-sm px-4 py-2.5 font-semibold"
            >
              Create New Roadmap
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMode('list')
                setEditingRoadmap(null)
              }}
              className="btn-secondary text-xs sm:text-sm px-4 py-2.5 font-semibold"
            >
              Back to My Roadmaps
            </button>
          )}
        </div>

        {message.text && (
          <div
            className={`rounded-md p-3.5 mb-5 text-xs font-semibold flex items-center justify-between ${
              message.type === 'error'
                ? 'bg-red-50 border border-red-200 text-red-700'
                : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
            }`}
          >
            <span>{message.text}</span>
            <button onClick={() => setMessage({ text: '', type: '' })} className="ml-3">
              Close
            </button>
          </div>
        )}

        {(mode === 'create' || mode === 'edit') && (
          <TeacherRoadmapBuilder
            courses={courses}
            teacherId={user?.id}
            initialRoadmap={mode === 'edit' ? editingRoadmap : null}
            onCancel={() => {
              setMode('list')
              setEditingRoadmap(null)
            }}
            onSaved={async (saved, published) => {
              showToast(
                published
                  ? `Roadmap "${saved.title}" saved and published.`
                  : `Roadmap "${saved.title}" saved as Draft.`
              )
              setMode('list')
              setEditingRoadmap(null)
              await loadData()
            }}
          />
        )}

        {mode === 'list' && (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6">
              <div className="stat-card">
                <p className="text-2xl font-bold text-slate-900">
                  {roadmaps.length}
                </p>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
                  My Roadmaps
                </p>
              </div>
              <div className="stat-card">
                <p className="text-2xl font-bold text-emerald-700">
                  {publishedCount}
                </p>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
                  Published Live
                </p>
              </div>
              <div className="stat-card">
                <p className="text-2xl font-bold text-slate-900">
                  {draftCount}
                </p>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
                  Saved Drafts
                </p>
              </div>
              <div className="stat-card">
                <p className="text-2xl font-bold text-slate-900">
                  {totalStepsCount}
                </p>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">
                  Total Steps
                </p>
              </div>
            </div>

            <div className="card bg-white border border-slate-200 p-4 rounded-lg mb-6 flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Search your roadmaps by title, description, or course..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="input text-xs sm:text-sm py-2 flex-1"
              />
              <select
                value={courseFilter}
                onChange={e => setCourseFilter(e.target.value)}
                className="input text-xs py-2 sm:w-52"
              >
                <option value="All">All Courses</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.course_name}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="input text-xs py-2 sm:w-44"
              >
                <option value="All">All Statuses</option>
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
              </select>
            </div>

            {loading ? (
              <div className="text-center py-20 card bg-white border border-slate-200 rounded-lg">
                <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
                <p className="text-slate-500 text-xs">Loading your course roadmaps...</p>
              </div>
            ) : filteredRoadmaps.length === 0 ? (
              <div className="card text-center py-14 bg-white border border-slate-200 rounded-lg">
                <h3 className="text-base font-bold text-slate-900 mb-1">
                  {roadmaps.length === 0
                    ? 'You have not created any course roadmaps yet'
                    : 'No roadmaps match your active filters'}
                </h3>
                <p className="text-slate-500 text-xs mb-5 max-w-md mx-auto">
                  {roadmaps.length === 0
                    ? 'Select a course and create a step-by-step roadmap with optional embedded YouTube video lessons for your students.'
                    : 'Try clearing your search or changing the Course or Status dropdowns above.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingRoadmap(null)
                    setMode('create')
                  }}
                  className="btn-primary text-xs px-5 py-2.5 font-semibold"
                >
                  Create Your First Roadmap
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRoadmaps.map(rm => {
                  const steps = rm.roadmap_steps || []
                  const videoCount = steps.filter(s => s.youtube_url).length
                  const isExpanded = expandedRoadmapId === rm.id

                  return (
                    <div
                      key={rm.id}
                      className="card bg-white border border-slate-200 p-5 sm:p-6 rounded-lg"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3.5 border-b border-slate-100">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-1.5">
                            {rm.courses?.course_name && (
                              <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded border border-emerald-200">
                                {rm.courses.course_name}
                                {rm.courses.course_code ? ` (${rm.courses.course_code})` : ''}
                              </span>
                            )}
                            <span
                              className={`text-[11px] font-semibold px-2.5 py-0.5 rounded border ${
                                rm.is_published
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {rm.is_published ? 'Published' : 'Draft'}
                            </span>
                            <span className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2.5 py-0.5 rounded">
                              {steps.length} Step{steps.length !== 1 ? 's' : ''}
                            </span>
                            {videoCount > 0 && (
                              <span className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded">
                                {videoCount} Video{videoCount !== 1 ? 's' : ''}
                              </span>
                            )}
                          </div>

                          <h3 className="text-lg font-bold text-slate-900">{rm.title}</h3>
                          <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                            {rm.description}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                          <button
                            type="button"
                            onClick={() => promptTogglePublish(rm)}
                            className={`text-xs px-3 py-1.5 rounded-md font-semibold border transition-colors ${
                              rm.is_published
                                ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                                : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                            }`}
                          >
                            {rm.is_published ? 'Unpublish' : 'Publish'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingRoadmap(rm)
                              setMode('edit')
                            }}
                            className="text-xs px-3.5 py-1.5 rounded-md bg-slate-100 text-slate-800 hover:bg-slate-200 font-semibold border border-slate-200 transition-colors"
                          >
                            Edit and Manage Steps
                          </button>

                          <button
                            type="button"
                            onClick={() => promptDeleteRoadmap(rm)}
                            className="text-xs px-3 py-1.5 rounded-md bg-red-50 text-red-700 hover:bg-red-100 font-semibold border border-red-200 transition-colors"
                          >
                            Delete
                          </button>
                        </div>
                      </div>

                      <div className="pt-3 flex items-center justify-between text-xs">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRoadmapId(isExpanded ? null : rm.id)
                          }
                          className="font-semibold text-emerald-700 hover:text-emerald-800"
                        >
                          {isExpanded ? 'Hide Learning Steps' : `View ${steps.length} Ordered Learning Steps`}
                        </button>
                        <span className="text-[11px] text-slate-500">
                          Updated {new Date(rm.updated_at || rm.created_at).toLocaleDateString()}
                        </span>
                      </div>

                      {isExpanded && (
                        <div className="mt-4 pt-3 border-t border-slate-100 space-y-2.5">
                          {steps.length === 0 ? (
                            <p className="text-xs text-slate-500">
                              No steps added yet. Click "Edit and Manage Steps" to add steps.
                            </p>
                          ) : (
                            steps.map((step, idx) => {
                              const isVideoOpen = previewVideoStepId === step.id
                              return (
                                <div
                                  key={step.id}
                                  className="bg-slate-50 border border-slate-200 rounded-md p-3.5"
                                >
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div className="flex items-start gap-2.5">
                                      <span className="w-6 h-6 rounded bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                        {idx + 1}
                                      </span>
                                      <div>
                                        <p className="text-xs sm:text-sm font-bold text-slate-900">
                                          {step.title}
                                        </p>
                                        <p className="text-xs text-slate-600 mt-0.5 whitespace-pre-line">
                                          {step.description}
                                        </p>
                                      </div>
                                    </div>
                                    {step.youtube_url && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setPreviewVideoStepId(isVideoOpen ? null : step.id)
                                        }
                                        className="text-xs px-3 py-1 rounded bg-white text-emerald-700 border border-emerald-200 font-semibold shrink-0 self-start sm:self-center"
                                      >
                                        {isVideoOpen ? 'Hide Video' : 'Preview Video'}
                                      </button>
                                    )}
                                  </div>

                                  {step.youtube_url && isVideoOpen && (
                                    <div className="mt-3 pt-3 border-t border-slate-200">
                                      <YouTubePlayer url={step.youtube_url} title={step.title} />
                                    </div>
                                  )}
                                </div>
                              )
                            })
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </main>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        variant={confirmState.variant}
        loading={actionLoading}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
      />
    </div>
  )
}

export default function TeacherRoadmapsPage() {
  return (
    <ProtectedRoute role="teacher">
      <TeacherRoadmapsContent />
    </ProtectedRoute>
  )
}
