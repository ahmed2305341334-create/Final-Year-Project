"use client"
import { useState, useEffect } from 'react'
import Link from 'next/link'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import ConfirmModal from '@/components/ConfirmModal'
import {
  getCoursesWithHierarchy,
  createCourse,
  updateCourse,
  deleteCourse,
  createSubject,
  updateSubject,
  deleteSubject,
} from '@/services/courseService'
import { getTopics, assignTopicToSubject } from '@/services/topicService'

function AdminCoursesContent() {
  const [courses, setCourses] = useState([])
  const [allTopics, setAllTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [expandedCourse, setExpandedCourse] = useState(null)
  const [message, setMessage] = useState({ text: '', type: '' })

  const [showAddCourse, setShowAddCourse] = useState(false)
  const [courseForm, setCourseForm] = useState({
    courseName: '',
    courseCode: '',
    description: '',
    icon: '',
  })
  const [editingCourse, setEditingCourse] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const [addingSubjectForCourse, setAddingSubjectForCourse] = useState(null)
  const [subjectForm, setSubjectForm] = useState({
    subjectName: '',
    subjectCode: '',
    description: '',
    icon: '',
  })
  const [editingSubject, setEditingSubject] = useState(null)

  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
  })
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  function showToast(text, type = 'success') {
    setMessage({ text, type })
    setTimeout(() => setMessage({ text: '', type: '' }), 4500)
  }

  async function loadData() {
    setLoading(true)
    try {
      const [courseData, topicData] = await Promise.all([
        getCoursesWithHierarchy(),
        getTopics(),
      ])
      setCourses(courseData || [])
      setAllTopics(topicData || [])
      if (!expandedCourse && courseData?.length > 0) {
        setExpandedCourse(courseData[0].id)
      }
    } catch (err) {
      showToast(err.message || 'Failed to load courses', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreateCourse(e) {
    e.preventDefault()
    if (!courseForm.courseName.trim()) return
    setSubmitting(true)
    try {
      const created = await createCourse(courseForm)
      showToast(`Course "${created.course_name}" created.`)
      setCourseForm({ courseName: '', courseCode: '', description: '', icon: '' })
      setShowAddCourse(false)
      setExpandedCourse(created.id)
      await loadData()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSaveCourseEdit(courseId) {
    if (!editingCourse?.course_name?.trim()) return
    setSubmitting(true)
    try {
      await updateCourse(courseId, editingCourse)
      showToast('Course updated.')
      setEditingCourse(null)
      await loadData()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  function promptDeleteCourse(course) {
    setConfirmState({
      isOpen: true,
      title: `Delete Course "${course.course_name}"?`,
      message: `This will permanently delete the course "${course.course_name}" and all ${course.subjects?.length || 0} subjects assigned to it. This action cannot be undone.`,
      onConfirm: async () => {
        setDeleting(true)
        try {
          await deleteCourse(course.id)
          showToast(`Course "${course.course_name}" deleted.`)
          setConfirmState({ isOpen: false, title: '', message: '', onConfirm: null })
          await loadData()
        } catch (err) {
          showToast(err.message, 'error')
        } finally {
          setDeleting(false)
        }
      },
    })
  }

  async function handleCreateSubject(e, courseId) {
    e.preventDefault()
    if (!subjectForm.subjectName.trim()) return
    setSubmitting(true)
    try {
      const created = await createSubject({
        courseId,
        subjectName: subjectForm.subjectName,
        subjectCode: subjectForm.subjectCode,
        description: subjectForm.description,
        icon: subjectForm.icon,
      })
      showToast(`Subject "${created.subject_name}" added.`)
      setSubjectForm({ subjectName: '', subjectCode: '', description: '', icon: '' })
      setAddingSubjectForCourse(null)
      await loadData()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSaveSubjectEdit(subjectId) {
    if (!editingSubject?.subject_name?.trim()) return
    setSubmitting(true)
    try {
      await updateSubject(subjectId, editingSubject)
      showToast('Subject updated.')
      setEditingSubject(null)
      await loadData()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setSubmitting(false)
    }
  }

  function promptDeleteSubject(subject) {
    setConfirmState({
      isOpen: true,
      title: `Delete Subject "${subject.subject_name}"?`,
      message: `Are you sure you want to delete "${subject.subject_name}"? Any topics under it will be unlinked or removed.`,
      onConfirm: async () => {
        setDeleting(true)
        try {
          await deleteSubject(subject.id)
          showToast(`Subject "${subject.subject_name}" deleted.`)
          setConfirmState({ isOpen: false, title: '', message: '', onConfirm: null })
          await loadData()
        } catch (err) {
          showToast(err.message, 'error')
        } finally {
          setDeleting(false)
        }
      },
    })
  }

  async function handleQuickAssignTopic(topicId, subjectId) {
    if (!topicId) return
    await assignTopicToSubject(topicId, subjectId)
    showToast('Topic assignment updated.')
    await loadData()
  }

  const totalSubjects = courses.reduce((sum, c) => sum + (c.subjects?.length || 0), 0)
  const unassignedTopics = allTopics.filter(t => !t.subject_id)

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
              Academic Structure
            </p>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Courses and Subjects
            </h1>
            <p className="text-slate-600 text-xs sm:text-sm mt-0.5">
              {courses.length} courses | {totalSubjects} subjects | {allTopics.length} topics
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/admin/topics" className="btn-secondary text-xs px-4 py-2.5 font-semibold">
              Manage Topics
            </Link>
            <button
              onClick={() => setShowAddCourse(!showAddCourse)}
              className="btn-primary text-xs sm:text-sm px-4 py-2.5 font-semibold"
            >
              {showAddCourse ? 'Cancel' : 'New Course'}
            </button>
          </div>
        </div>

        {message.text && (
          <div className={`rounded-md p-3.5 mb-5 text-xs font-semibold flex items-center justify-between ${
            message.type === 'error'
              ? 'bg-red-50 border border-red-200 text-red-700'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}>
            <span>{message.text}</span>
            <button onClick={() => setMessage({ text: '', type: '' })} className="ml-3">Close</button>
          </div>
        )}

        {showAddCourse && (
          <form onSubmit={handleCreateCourse} className="card mb-6 bg-white border border-slate-200 p-6 rounded-lg space-y-4">
            <h3 className="font-bold text-slate-900 text-base">Create New Academic Course</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Course Name *</label>
                <input
                  className="input text-xs sm:text-sm"
                  placeholder="e.g. Computer Science and Engineering"
                  value={courseForm.courseName}
                  onChange={e => setCourseForm({ ...courseForm, courseName: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Course Code</label>
                <input
                  className="input text-xs sm:text-sm font-mono uppercase"
                  placeholder="e.g. CSE-101"
                  value={courseForm.courseCode}
                  onChange={e => setCourseForm({ ...courseForm, courseCode: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description (optional)</label>
              <input
                className="input text-xs sm:text-sm"
                placeholder="Brief overview of what this course covers..."
                value={courseForm.description}
                onChange={e => setCourseForm({ ...courseForm, description: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowAddCourse(false)} className="btn-secondary text-xs px-4 py-2 font-semibold">
                Cancel
              </button>
              <button type="submit" disabled={submitting} className="btn-primary text-xs px-5 py-2 font-semibold">
                {submitting ? 'Creating...' : 'Create Course'}
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <div className="text-center py-20 card bg-white border border-slate-200 rounded-lg">
            <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-500 text-xs">Loading courses and subjects...</p>
          </div>
        ) : courses.length === 0 ? (
          <div className="card text-center py-14 bg-white border border-slate-200 rounded-lg">
            <h3 className="text-base font-bold text-slate-900 mb-1">No courses created yet</h3>
            <p className="text-slate-500 text-xs mb-4">
              Create your first course to organize subjects, topics, and manual questions.
            </p>
            <button onClick={() => setShowAddCourse(true)} className="btn-primary text-xs px-5 py-2.5 font-semibold">
              Create First Course
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {courses.map(course => {
              const isExpanded = expandedCourse === course.id
              const subjects = course.subjects || []

              return (
                <div key={course.id} className="card bg-white border border-slate-200 p-5 sm:p-6 rounded-lg">
                  {editingCourse?.id === course.id ? (
                    <div className="space-y-3 pb-3 border-b border-slate-100">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        <input
                          className="input sm:col-span-2 text-xs py-2"
                          value={editingCourse.course_name}
                          onChange={e => setEditingCourse({ ...editingCourse, course_name: e.target.value })}
                          placeholder="Course Name"
                        />
                        <input
                          className="input text-xs font-mono uppercase py-2"
                          value={editingCourse.course_code || ''}
                          onChange={e => setEditingCourse({ ...editingCourse, course_code: e.target.value })}
                          placeholder="Course Code"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          className="input flex-1 text-xs py-2"
                          value={editingCourse.description || ''}
                          onChange={e => setEditingCourse({ ...editingCourse, description: e.target.value })}
                          placeholder="Course description..."
                        />
                        <button
                          onClick={() => handleSaveCourseEdit(course.id)}
                          disabled={submitting}
                          className="btn-primary text-xs px-4 py-2 font-semibold"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingCourse(null)}
                          className="btn-secondary text-xs px-4 py-2 font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <button
                        onClick={() => setExpandedCourse(isExpanded ? null : course.id)}
                        className="flex items-center gap-3.5 text-left flex-1 group"
                      >
                        <div className="w-11 h-11 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-mono font-bold text-slate-700 shrink-0">
                          {course.course_code ? course.course_code.slice(0, 3) : 'CRS'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h2 className="text-base sm:text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                              {course.course_name}
                            </h2>
                            {course.course_code && (
                              <span className="text-[11px] font-mono font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                {course.course_code}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {subjects.length} subject{subjects.length !== 1 ? 's' : ''} |{' '}
                            {subjects.reduce((acc, s) => acc + (s.topics?.length || 0), 0)} assigned topics
                            {course.description ? ` | ${course.description}` : ''}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => {
                            setAddingSubjectForCourse(course.id)
                            setExpandedCourse(course.id)
                          }}
                          className="text-xs px-3 py-1.5 rounded-md bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-semibold border border-emerald-200 transition-colors"
                        >
                          Add Subject
                        </button>
                        <button
                          onClick={() => setEditingCourse({ ...course })}
                          className="text-xs px-3 py-1.5 rounded-md bg-slate-100 text-slate-800 hover:bg-slate-200 font-semibold border border-slate-200 transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => promptDeleteCourse(course)}
                          className="text-xs px-3 py-1.5 rounded-md bg-red-50 text-red-700 hover:bg-red-100 font-semibold border border-red-200 transition-colors"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  )}

                  {isExpanded && (
                    <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                      {addingSubjectForCourse === course.id && (
                        <form
                          onSubmit={e => handleCreateSubject(e, course.id)}
                          className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3"
                        >
                          <h4 className="text-xs font-bold uppercase tracking-wider text-blue-600">
                            Add New Subject to {course.course_name}
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input
                              className="input sm:col-span-2 text-xs py-2 bg-white"
                              placeholder="Subject Name (e.g. Data Structures and Algorithms) *"
                              value={subjectForm.subjectName}
                              onChange={e => setSubjectForm({ ...subjectForm, subjectName: e.target.value })}
                              required
                              autoFocus
                            />
                            <input
                              className="input text-xs font-mono uppercase py-2 bg-white"
                              placeholder="Code (e.g. CS-201)"
                              value={subjectForm.subjectCode}
                              onChange={e => setSubjectForm({ ...subjectForm, subjectCode: e.target.value })}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <input
                              className="input flex-1 text-xs py-2 bg-white"
                              placeholder="Optional subject description..."
                              value={subjectForm.description}
                              onChange={e => setSubjectForm({ ...subjectForm, description: e.target.value })}
                            />
                            <button type="submit" disabled={submitting} className="btn-primary text-xs px-4 py-2 font-semibold">
                              Add Subject
                            </button>
                            <button
                              type="button"
                              onClick={() => setAddingSubjectForCourse(null)}
                              className="btn-secondary text-xs px-3 py-2 font-semibold"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}

                      {subjects.length === 0 ? (
                        <p className="text-xs text-slate-500 py-2 pl-2">
                          No subjects assigned to this course yet. Click "Add Subject" above.
                        </p>
                      ) : (
                        <div className="space-y-2.5">
                          {subjects.map(sub => (
                            <div
                              key={sub.id}
                              className="bg-slate-50 border border-slate-200 rounded-lg p-4"
                            >
                              {editingSubject?.id === sub.id ? (
                                <div className="space-y-2.5">
                                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                    <input
                                      className="input sm:col-span-2 text-xs py-1.5 bg-white"
                                      value={editingSubject.subject_name}
                                      onChange={e => setEditingSubject({ ...editingSubject, subject_name: e.target.value })}
                                      placeholder="Subject Name"
                                    />
                                    <input
                                      className="input text-xs font-mono uppercase py-1.5 bg-white"
                                      value={editingSubject.subject_code || ''}
                                      onChange={e => setEditingSubject({ ...editingSubject, subject_code: e.target.value })}
                                      placeholder="Code"
                                    />
                                  </div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <label className="text-xs font-semibold text-slate-700">Assigned Course:</label>
                                    <select
                                      value={editingSubject.course_id}
                                      onChange={e => setEditingSubject({ ...editingSubject, course_id: e.target.value })}
                                      className="input text-xs py-1.5 w-auto flex-1 bg-white"
                                    >
                                      {courses.map(c => (
                                        <option key={c.id} value={c.id}>
                                          {c.course_name}
                                        </option>
                                      ))}
                                    </select>
                                    <button
                                      onClick={() => handleSaveSubjectEdit(sub.id)}
                                      disabled={submitting}
                                      className="btn-primary text-xs px-4 py-1.5 font-semibold"
                                    >
                                      Save
                                    </button>
                                    <button
                                      onClick={() => setEditingSubject(null)}
                                      className="btn-secondary text-xs px-3 py-1.5 font-semibold"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <h4 className="text-sm font-bold text-slate-900">{sub.subject_name}</h4>
                                        {sub.subject_code && (
                                          <span className="text-[10px] font-mono font-semibold bg-white text-slate-700 px-2 py-0.5 rounded border border-slate-200">
                                            {sub.subject_code}
                                          </span>
                                        )}
                                      </div>
                                      {sub.description && (
                                        <p className="text-xs text-slate-500 mt-0.5">{sub.description}</p>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-1.5">
                                      {unassignedTopics.length > 0 && (
                                        <select
                                          defaultValue=""
                                          onChange={e => handleQuickAssignTopic(e.target.value, sub.id)}
                                          className="bg-white border border-slate-200 rounded-md px-2.5 py-1 text-[11px] font-semibold text-slate-700 focus:outline-none focus:border-blue-600"
                                        >
                                          <option value="" disabled>Assign Topic...</option>
                                          {unassignedTopics.map(ut => (
                                            <option key={ut.id} value={ut.id}>
                                              {ut.topic_name}
                                            </option>
                                          ))}
                                        </select>
                                      )}
                                      <button
                                        onClick={() => setEditingSubject({ ...sub })}
                                        className="text-[11px] px-2.5 py-1 rounded bg-white border border-slate-200 text-slate-700 hover:text-slate-900 font-semibold"
                                      >
                                        Edit or Move
                                      </button>
                                      <button
                                        onClick={() => promptDeleteSubject(sub)}
                                        className="text-[11px] px-2.5 py-1 rounded bg-red-50 border border-red-200 text-red-700 hover:bg-red-100 font-semibold"
                                      >
                                        Delete
                                      </button>
                                    </div>
                                  </div>

                                  <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center flex-wrap gap-1.5">
                                    <span className="text-[11px] font-semibold text-slate-500 mr-1">Topics:</span>
                                    {sub.topics && sub.topics.length > 0 ? (
                                      sub.topics.map(t => (
                                        <span
                                          key={t.id}
                                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-slate-200 text-xs font-medium text-slate-700"
                                        >
                                          <span>{t.topic_name}</span>
                                          <button
                                            type="button"
                                            onClick={() => handleQuickAssignTopic(t.id, null)}
                                            className="text-slate-400 hover:text-red-600 ml-1 font-bold"
                                            title="Unassign topic from this subject"
                                          >
                                            x
                                          </button>
                                        </span>
                                      ))
                                    ) : (
                                      <span className="text-[11px] text-slate-500">
                                        No topics assigned yet. Assign from dropdown or Manage Topics page.
                                      </span>
                                    )}
                                  </div>
                                </>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </main>

      <ConfirmModal
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        loading={deleting}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState({ isOpen: false, title: '', message: '', onConfirm: null })}
      />
    </div>
  )
}

export default function AdminCoursesPage() {
  return (
    <ProtectedRoute role="admin">
      <AdminCoursesContent />
    </ProtectedRoute>
  )
}
