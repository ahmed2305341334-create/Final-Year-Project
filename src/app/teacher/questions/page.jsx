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

  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('All')
  const [subjectFilter, setSubjectFilter] = useState('All')
  const [topicFilter, setTopicFilter] = useState('All')
  const [difficultyFilter, setDifficultyFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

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
      showToast('You can only modify questions you created.', 'error')
      return
    }
    const nextStatus = q.status === 'Published' ? 'Draft' : 'Published'
    try {
      await updateManualQuestionStatus(q.id, nextStatus)
      showToast(`Question status updated to ${nextStatus}.`)
      await loadData()
    } catch (err) {
      showToast(err.message, 'error')
    }
  }

  function promptDeleteQuestion(q) {
    if (q.creator_id !== user?.id) {
      showToast('You can only delete questions you created.', 'error')
      return
    }
    setConfirmState({
      isOpen: true,
      title: 'Delete Question?',
      message: `Are you sure you want to permanently delete "${q.question_text.slice(0, 80)}..."? This cannot be undone.`,
      onConfirm: async () => {
        setDeleting(true)
        const ok = await deleteQuestion(q.id)
        setDeleting(false)
        setConfirmState({ isOpen: false, title: '', message: '', onConfirm: null })
        if (ok) {
          showToast('Question deleted.')
          await loadData()
        } else {
          showToast('Failed to delete question.', 'error')
        }
      },
    })
  }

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
    if (diff === 'Hard') return 'bg-red-50 text-red-700 border-red-200'
    return 'bg-amber-50 text-amber-700 border-amber-200'
  }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
              Instructor Question Bank
            </p>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              My Questions
            </h1>
            <p className="text-slate-600 text-xs sm:text-sm mt-0.5">
              Create, organize, and publish manual multiple-choice questions by Course, Subject, and Topic.
            </p>
          </div>

          <Link
            href="/teacher/questions/add"
            className="btn-primary text-xs sm:text-sm px-4 py-2.5 font-semibold"
          >
            Add New Question
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-4 mb-6">
          <div className="stat-card">
            <p className="text-2xl font-bold text-slate-900">{questions.length}</p>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">My Questions</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl font-bold text-emerald-700">{publishedCount}</p>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Published Live</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl font-bold text-slate-900">{draftCount}</p>
            <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mt-0.5">Saved as Draft</p>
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

        <div className="card bg-white border border-slate-200 p-5 rounded-lg mb-6 space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              placeholder="Search your questions by prompt, concept, or explanation..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input text-xs sm:text-sm py-2 flex-1"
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
                className="btn-secondary text-xs px-4 py-2 font-semibold shrink-0"
              >
                Clear Filters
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
              <option value="All">All Courses</option>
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
              <option value="All">All Subjects</option>
              {availableSubjects.map(s => (
                <option key={s.id} value={s.id}>{s.subject_name}</option>
              ))}
            </select>

            <select
              value={topicFilter}
              onChange={e => setTopicFilter(e.target.value)}
              className="input text-xs py-2"
            >
              <option value="All">All Topics</option>
              {availableTopics.map(t => (
                <option key={t.id} value={t.id}>{t.topic_name}</option>
              ))}
            </select>

            <select
              value={difficultyFilter}
              onChange={e => setDifficultyFilter(e.target.value)}
              className="input text-xs py-2"
            >
              <option value="All">All Difficulties</option>
              <option value="Easy">Easy</option>
              <option value="Normal">Normal</option>
              <option value="Hard">Hard</option>
            </select>

            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value)}
              className="input text-xs py-2"
            >
              <option value="All">All Statuses</option>
              <option value="Published">Published</option>
              <option value="Draft">Draft</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20 card bg-white border border-slate-200 rounded-lg">
            <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-500 text-xs">Loading your questions...</p>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="card text-center py-14 bg-white border border-slate-200 rounded-lg">
            <h3 className="text-base font-bold text-slate-900 mb-1">
              {questions.length === 0 ? 'You have not created any questions yet' : 'No questions match your filters'}
            </h3>
            <p className="text-slate-500 text-xs mb-5 max-w-md mx-auto">
              {questions.length === 0
                ? 'Start building your manual MCQ question bank by selecting a Course, Subject, and Topic.'
                : 'Try adjusting your search query or filter dropdowns above.'}
            </p>
            <Link href="/teacher/questions/add" className="btn-primary text-xs px-5 py-2.5 font-semibold">
              Add Your First Question
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredQuestions.map((q, idx) => {
              const courseName = q.topics?.subjects?.courses?.course_name
              const subjectName = q.topics?.subjects?.subject_name
              const topicName = q.topics?.topic_name

              return (
                <div key={q.id} className="card bg-white border border-slate-200 p-5 rounded-lg">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-slate-100">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span className="w-7 h-7 rounded bg-slate-100 border border-slate-200 text-slate-800 flex items-center justify-center text-xs font-bold">
                        #{idx + 1}
                      </span>
                      {courseName && (
                        <span className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded">
                          {courseName}
                        </span>
                      )}
                      {subjectName && (
                        <span className="text-[11px] font-medium bg-slate-100 text-slate-700 px-2.5 py-0.5 rounded">
                          {subjectName}
                        </span>
                      )}
                      {topicName && (
                        <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded border border-emerald-200">
                          {topicName}
                        </span>
                      )}
                      {q.subtopic && (
                        <span className="text-[11px] font-medium bg-slate-50 text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                          {q.subtopic}
                        </span>
                      )}
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded border ${difficultyBadge(q.difficulty)}`}>
                        {q.difficulty}
                      </span>
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded border ${
                        q.status === 'Published'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}>
                        {q.status}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleToggleStatus(q)}
                        className={`text-xs px-3 py-1.5 rounded-md font-semibold border transition-colors ${
                          q.status === 'Published'
                            ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {q.status === 'Published' ? 'Unpublish' : 'Publish'}
                      </button>
                      <button
                        onClick={() => router.push(`/teacher/questions/${q.id}/edit`)}
                        className="text-xs px-3 py-1.5 rounded-md bg-slate-100 text-slate-800 hover:bg-slate-200 font-semibold border border-slate-200 transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => promptDeleteQuestion(q)}
                        className="text-xs px-3 py-1.5 rounded-md bg-red-50 text-red-700 hover:bg-red-100 font-semibold border border-red-200 transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base font-semibold text-slate-900 mb-3 leading-relaxed">
                    {q.question_text}
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                    {q.normalized_options.map((opt, oi) => {
                      const isCorrect = opt === q.resolved_correct_answer
                      return (
                        <div
                          key={oi}
                          className={`px-3.5 py-2.5 rounded-md text-xs border flex items-center justify-between ${
                            isCorrect
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-950 font-semibold'
                              : 'border-slate-200 bg-slate-50 text-slate-700'
                          }`}
                        >
                          <div>
                            <span className="font-bold mr-2 text-slate-500">
                              {['A', 'B', 'C', 'D'][oi]}.
                            </span>
                            <span>{opt}</span>
                          </div>
                          {isCorrect && (
                            <span className="text-[11px] font-semibold text-emerald-700">
                              Correct
                            </span>
                          )}
                        </div>
                      )
                    })}
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs">
                    <div className="flex-1">
                      {q.resolved_explanation ? (
                        <p className="text-slate-700 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-md">
                          <strong className="text-slate-900">Explanation:</strong> {q.resolved_explanation}
                        </p>
                      ) : (
                        <span className="text-slate-400">No explanation provided</span>
                      )}
                    </div>
                    <span className="text-[11px] text-slate-500 shrink-0">
                      Added {new Date(q.created_at).toLocaleDateString()}
                    </span>
                  </div>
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

export default function TeacherQuestionsPage() {
  return (
    <ProtectedRoute role="teacher">
      <TeacherQuestionsContent />
    </ProtectedRoute>
  )
}
