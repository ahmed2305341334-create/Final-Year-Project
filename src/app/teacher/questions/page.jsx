"use client"
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import ConfirmModal from '@/components/ConfirmModal'
import { getCourses, getSubjects } from '@/services/courseService'
import { getTopics } from '@/services/topicService'
import {
  getManualQuestions,
  updateManualQuestionStatus,
  deleteQuestion,
} from '@/services/questionService'

function TeacherQuestionsContent() {
  const { user } = useAuth()
  const router = useRouter()

  const [questions, setQuestions] = useState([])
  const [courses, setCourses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState({ text: '', type: '' })

  // Search & Filters
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('All')
  const [subjectFilter, setSubjectFilter] = useState('All')
  const [topicFilter, setTopicFilter] = useState('All')
  const [difficultyFilter, setDifficultyFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  // Delete Confirmation Modal
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
  })
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (user?.id) loadData()
  }, [user])

  function showToast(text, type = 'success') {
    setMessage({ text, type })
    setTimeout(() => setMessage({ text: '', type: '' }), 4000)
  }

  async function loadData() {
    setLoading(true)
    try {
      const [qData, cData, sData, tData] = await Promise.all([
        getManualQuestions({ creatorId: user.id }),
        getCourses(),
        getSubjects(),
        getTopics(),
      ])
      setQuestions(qData || [])
      setCourses(cData || [])
      setSubjects(sData || [])
      setTopics(tData || [])
    } catch (err) {
      showToast(err.message || 'Failed to load questions.', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleToggleStatus(q) {
    if (q.creator_id !== user?.id) {
      showToast('❌ You can only modify questions you created.', 'error')
      return
    }
    const nextStatus = q.status === 'Published' ? 'Draft' : 'Published'
    try {
      await updateManualQuestionStatus(q.id, nextStatus)
      showToast(`✅ Question status updated to ${nextStatus}!`)
      await loadData()
    } catch (err) {
      showToast(`❌ ${err.message}`, 'error')
    }
  }

  function promptDeleteQuestion(q) {
    if (q.creator_id !== user?.id) {
      showToast('❌ You can only delete questions you created.', 'error')
      return
    }
    setConfirmState({
      isOpen: true,
      title: 'Delete Your Question?',
      message: `Are you sure you want to permanently delete "${q.question_text.slice(0, 80)}..."? This cannot be undone.`,
      onConfirm: async () => {
        setDeleting(true)
        const ok = await deleteQuestion(q.id)
        setDeleting(false)
        setConfirmState({ isOpen: false, title: '', message: '', onConfirm: null })
        if (ok) {
          showToast('✅ Question deleted successfully.')
          await loadData()
        } else {
          showToast('❌ Failed to delete question.', 'error')
        }
      },
    })
  }

  // Cascading filter options
  const availableSubjects = courseFilter === 'All'
    ? subjects
    : subjects.filter(s => s.course_id === courseFilter)

  const availableTopics = subjectFilter !== 'All'
    ? topics.filter(t => t.subject_id === subjectFilter)
    : courseFilter !== 'All'
    ? topics.filter(t => availableSubjects.some(s => s.id === t.subject_id))
    : topics

  const filteredQuestions = questions.filter(q => {
    const matchOwner = q.creator_id === user?.id
    const matchSearch =
      !search.trim() ||
      q.question_text?.toLowerCase().includes(search.toLowerCase()) ||
      q.subtopic?.toLowerCase().includes(search.toLowerCase()) ||
      q.resolved_explanation?.toLowerCase().includes(search.toLowerCase())

    const qCourseId = q.topics?.subjects?.course_id
    const qSubjectId = q.topics?.subject_id

    const matchCourse = courseFilter === 'All' || qCourseId === courseFilter
    const matchSubject = subjectFilter === 'All' || qSubjectId === subjectFilter
    const matchTopic = topicFilter === 'All' || q.topic_id === topicFilter
    const matchDifficulty = difficultyFilter === 'All' || q.difficulty === difficultyFilter
    const matchStatus = statusFilter === 'All' || q.status === statusFilter

    return (
      matchOwner &&
      matchSearch &&
      matchCourse &&
      matchSubject &&
      matchTopic &&
      matchDifficulty &&
      matchStatus
    )
  })

  const publishedCount = questions.filter(q => q.status === 'Published').length
  const draftCount = questions.filter(q => q.status === 'Draft').length

  const difficultyBadge = diff => {
    if (diff === 'Easy') return 'bg-emerald-50 text-emerald-700 border-emerald-200'
    if (diff === 'Hard') return 'bg-rose-50 text-rose-700 border-rose-200'
    return 'bg-amber-50 text-amber-700 border-amber-200'
  }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 fade-in">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-widest text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
                Instructor Question Bank
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              📝 My Questions
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              Create, organize, and publish manual MCQ questions by Course, Subject, and Topic
            </p>
          </div>

          <Link
            href="/teacher/questions/add"
            className="btn-primary text-xs sm:text-sm px-5 py-2.5 font-bold shadow-md shadow-indigo-600/20"
          >
            ➕ Add New Question
          </Link>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-4 mb-6 stagger">
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{questions.length}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">My Questions</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{publishedCount}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Published Live</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-600">{draftCount}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Saved as Draft</p>
          </div>
        </div>

        {message.text && (
          <div className={`rounded-xl p-3.5 mb-5 text-xs font-bold fade-in flex items-center justify-between ${
            message.type === 'error'
              ? 'bg-rose-50 border border-rose-200 text-rose-700'
              : 'bg-emerald-50 border border-emerald-200 text-emerald-800'
          }`}>
            <span>{message.text}</span>
            <button onClick={() => setMessage({ text: '', type: '' })} className="ml-3">✕</button>
          </div>
        )}

        {/* Search & Filter Controls */}
        <div className="card bg-white border border-slate-200 p-5 rounded-2xl shadow-xs mb-6 space-y-3 fade-in">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="🔍 Search your questions by prompt, concept, or explanation..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input text-xs sm:text-sm py-2.5 flex-1"
            />
            {(search || courseFilter !== 'All' || subjectFilter !== 'All' || topicFilter !== 'All' || difficultyFilter !== 'All' || statusFilter !== 'All') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('')
                  setCourseFilter('All')
                  setSubjectFilter('All')
                  setTopicFilter('All')
                  setDifficultyFilter('All')
                  setStatusFilter('All')
                }}
                className="btn-secondary text-xs px-4 py-2 font-bold shrink-0"
              >
                ✕ Clear Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <select
              value={courseFilter}
              onChange={e => {
                setCourseFilter(e.target.value)
                setSubjectFilter('All')
                setTopicFilter('All')
              }}
              className="input text-xs py-2"
            >
              <option value="All">🎓 All Courses</option>
              {courses.map(c => (
                <option key={c.id} value={c.id}>{c.course_name}</option>
              ))}
            </select>

            <select
              value={subjectFilter}
              onChange={e => {
                setSubjectFilter(e.target.value)
                setTopicFilter('All')
              }}
              className="input text-xs py-2"
            >
              <option value="All">📘 All Subjects</option>
              {availableSubjects.map(s => (
                <option key={s.id} value={s.id}>{s.subject_name}</option>
              ))}
            </select>

            <select
              value={topicFilter}
              onChange={e => setTopicFilter(e.target.value)}
              className="input text-xs py-2"
            >
              <option value="All">📚 All Topics</option>
              {availableTopics.map(t => (
                <option key={t.id} value={t.id}>{t.topic_name}</option>
              ))}
            </select>

            <select
              value={difficultyFilter}
              onChange={e => setDifficultyFilter(e.target.value)}
              className="input text-xs py-2"
            >
              <option value="All">⚡ All Difficulties</option>
              <option value="Easy">🟢 Easy</option>
              <option value="Normal">🟡 Normal</option>
              <option value="Hard">🔴 Hard</option>
            </select>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="input text-xs py-2"
            >
              <option value="All">📌 All Statuses</option>
              <option value="Published">🟢 Published</option>
              <option value="Draft">⚪ Draft</option>
            </select>
          </div>
        </div>

        {/* Questions List */}
        {loading ? (
          <div className="text-center py-20 card bg-white border border-slate-200">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-400 text-xs">Loading your questions...</p>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="card text-center py-16 bg-white border border-slate-200">
            <div className="w-16 h-16 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-3xl mx-auto mb-3">
              ✍️
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">
              {questions.length === 0 ? 'You have not created any questions yet' : 'No questions match your filters'}
            </h3>
            <p className="text-slate-400 text-xs mb-5 max-w-md mx-auto">
              {questions.length === 0
                ? 'Start building your manual MCQ question bank by selecting a Course, Subject, and Topic.'
                : 'Try adjusting your search query or filter dropdowns above.'}
            </p>
            <Link href="/teacher/questions/add" className="btn-primary text-xs px-6 py-2.5 font-bold">
              ➕ Add Your First Question
            </Link>
          </div>
        ) : (
          <div className="space-y-4 stagger">
            {filteredQuestions.map((q, idx) => {
              const courseName = q.topics?.subjects?.courses?.course_name
              const subjectName = q.topics?.subjects?.subject_name
              const topicName = q.topics?.topic_name

              return (
                <div key={q.id} className="card bg-white border border-slate-200 p-5 sm:p-6 rounded-2xl shadow-xs">
                  {/* Top Meta & Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-extrabold">
                        #{idx + 1}
                      </span>
                      {courseName && (
                        <span className="text-[11px] font-semibold bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded-full">
                          🎓 {courseName}
                        </span>
                      )}
                      {subjectName && (
                        <span className="text-[11px] font-semibold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full border border-indigo-100">
                          📘 {subjectName}
                        </span>
                      )}
                      {topicName && (
                        <span className="text-[11px] font-bold bg-purple-50 text-purple-700 px-2.5 py-0.5 rounded-full border border-purple-100">
                          {q.topics?.icon || '📚'} {topicName}
                        </span>
                      )}
                      {q.subtopic && (
                        <span className="text-[11px] font-medium bg-slate-50 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                          📌 {q.subtopic}
                        </span>
                      )}
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${difficultyBadge(q.difficulty)}`}>
                        {q.difficulty}
                      </span>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        q.status === 'Published'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {q.status === 'Published' ? '🟢 Published' : '⚪ Draft'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleToggleStatus(q)}
                        className={`text-xs px-3 py-1.5 rounded-xl font-bold border transition-all ${
                          q.status === 'Published'
                            ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {q.status === 'Published' ? 'Unpublish (Draft)' : '🚀 Publish'}
                      </button>
                      <button
                        onClick={() => router.push(`/teacher/questions/${q.id}/edit`)}
                        className="text-xs px-3.5 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold border border-indigo-200 transition-all"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => promptDeleteQuestion(q)}
                        className="text-xs px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold border border-rose-200 transition-all"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* Question Text */}
                  <p className="text-sm sm:text-base font-bold text-slate-900 mb-3 leading-relaxed">
                    {q.question_text}
                  </p>

                  {/* 4 MCQ Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                    {q.normalized_options.map((opt, oi) => {
                      const isCorrect = opt === q.resolved_correct_answer
                      return (
                        <div
                          key={oi}
                          className={`px-3.5 py-2.5 rounded-xl text-xs border flex items-center justify-between ${
                            isCorrect
                              ? 'border-emerald-300 bg-emerald-50/80 text-emerald-950 font-bold'
                              : 'border-slate-200 bg-slate-50/70 text-slate-700'
                          }`}
                        >
                          <div>
                            <span className="font-extrabold mr-2 text-slate-400">
                              {['A', 'B', 'C', 'D'][oi]}.
                            </span>
                            <span>{opt}</span>
                          </div>
                          {isCorrect && (
                            <span className="text-[11px] font-extrabold text-emerald-700 bg-white px-2 py-0.5 rounded-full border border-emerald-200">
                              ✓ Correct
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  {/* Explanation Footer */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                    <div className="flex-1">
                      {q.resolved_explanation ? (
                        <p className="text-amber-900 bg-amber-50/80 border-l-4 border-amber-500 px-3 py-1.5 rounded-r-lg">
                          <b>💡 Explanation:</b> {q.resolved_explanation}
                        </p>
                      ) : (
                        <span className="italic text-slate-400">No explanation provided</span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-400 shrink-0">
                      Added {new Date(q.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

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

export default function TeacherQuestionsPage() {
  return (
    <ProtectedRoute role="teacher">
      <TeacherQuestionsContent />
    </ProtectedRoute>
  )
}

