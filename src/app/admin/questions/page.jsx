"use client"
import { useState, useEffect } from 'react'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import ConfirmModal from '@/components/ConfirmModal'
import QuestionFormModal from '@/components/quiz/QuestionFormModal'
import { getCourses, getSubjects } from '@/services/courseService'
import { getTopics } from '@/services/topicService'
import {
  getManualQuestions,
  saveManualQuestion,
  updateManualQuestionStatus,
  deleteQuestion,
} from '@/services/questionService'

function AdminQuestionsContent() {
  const [questions, setQuestions] = useState([])
  const [courses, setCourses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState({ text: '', type: '' })

  // Filters
  const [search, setSearch] = useState('')
  const [courseFilter, setCourseFilter] = useState('All')
  const [subjectFilter, setSubjectFilter] = useState('All')
  const [topicFilter, setTopicFilter] = useState('All')
  const [difficultyFilter, setDifficultyFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [creatorFilter, setCreatorFilter] = useState('All')

  // Modal State for Add / Edit Question
  const [modalOpen, setModalOpen] = useState(false)
  const [editingQuestion, setEditingQuestion] = useState(null)

  // Delete Confirmation Modal
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: null,
  })
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadAll()
  }, [])

  function showToast(text, type = 'success') {
    setMessage({ text, type })
    setTimeout(() => setMessage({ text: '', type: '' }), 4500)
  }

  async function loadAll() {
    setLoading(true)
    try {
      const [qData, cData, sData, tData] = await Promise.all([
        getManualQuestions(),
        getCourses(),
        getSubjects(),
        getTopics(),
      ])
      setQuestions(qData || [])
      setCourses(cData || [])
      setSubjects(sData || [])
      setTopics(tData || [])
    } catch (err) {
      showToast(err.message || 'Failed to load questions', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveQuestion(formData) {
    await saveManualQuestion(formData)
    showToast(
      formData.questionId
        ? '✅ Question updated successfully!'
        : '✅ New question added to Question Bank!'
    )
    await loadAll()
  }

  async function handleToggleStatus(q) {
    const nextStatus = q.status === 'Published' ? 'Draft' : 'Published'
    try {
      await updateManualQuestionStatus(q.id, nextStatus)
      showToast(`✅ Question status changed to ${nextStatus}!`)
      await loadAll()
    } catch (err) {
      showToast(`❌ ${err.message}`, 'error')
    }
  }

  function promptDeleteQuestion(q) {
    setConfirmState({
      isOpen: true,
      title: 'Delete Question?',
      message: `Are you sure you want to permanently delete "${q.question_text.slice(0, 80)}..."? Its options and answer explanation will also be removed.`,
      onConfirm: async () => {
        setDeleting(true)
        const ok = await deleteQuestion(q.id)
        setDeleting(false)
        setConfirmState({ isOpen: false, title: '', message: '', onConfirm: null })
        if (ok) {
          showToast('✅ Question deleted.')
          await loadAll()
        } else {
          showToast('❌ Failed to delete question.', 'error')
        }
      },
    })
  }

  // Unique creators (teachers/admins) for filtering
  const creators = Array.from(
    new Map(
      questions
        .filter(q => q.profiles?.id)
        .map(q => [q.profiles.id, q.profiles])
    ).values()
  )

  const filteredSubjects = courseFilter === 'All'
    ? subjects
    : subjects.filter(s => s.course_id === courseFilter)

  const filteredTopics = subjectFilter !== 'All'
    ? topics.filter(t => t.subject_id === subjectFilter)
    : courseFilter !== 'All'
    ? topics.filter(t => filteredSubjects.some(s => s.id === t.subject_id))
    : topics

  const filteredQuestions = questions.filter(q => {
    const matchSearch =
      !search.trim() ||
      q.question_text?.toLowerCase().includes(search.toLowerCase()) ||
      q.subtopic?.toLowerCase().includes(search.toLowerCase()) ||
      q.profiles?.name?.toLowerCase().includes(search.toLowerCase())

    const qCourseId = q.topics?.subjects?.course_id
    const qSubjectId = q.topics?.subject_id

    const matchCourse = courseFilter === 'All' || qCourseId === courseFilter
    const matchSubject = subjectFilter === 'All' || qSubjectId === subjectFilter
    const matchTopic = topicFilter === 'All' || q.topic_id === topicFilter
    const matchDifficulty = difficultyFilter === 'All' || q.difficulty === difficultyFilter
    const matchStatus = statusFilter === 'All' || q.status === statusFilter
    const matchCreator = creatorFilter === 'All' || q.creator_id === creatorFilter

    return (
      matchSearch &&
      matchCourse &&
      matchSubject &&
      matchTopic &&
      matchDifficulty &&
      matchStatus &&
      matchCreator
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
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 fade-in">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-widest text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
                Course Question Repository
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              ❓ Question Bank Management
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
              View all teacher-created questions, review quality, or add, edit, and publish MCQs
            </p>
          </div>

          <button
            onClick={() => {
              setEditingQuestion(null)
              setModalOpen(true)
            }}
            className="btn-primary text-xs sm:text-sm px-5 py-2.5 font-bold"
          >
            ➕ Add Manual Question
          </button>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 mb-6 stagger">
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{questions.length}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Total Questions</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{publishedCount}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Published Live</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-amber-600">{draftCount}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Drafts</p>
          </div>
          <div className="stat-card">
            <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">{creators.length}</p>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mt-0.5">Contributing Authors</p>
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

        {/* Filter Bar */}
        <div className="card bg-white border border-slate-200 p-5 rounded-2xl shadow-xs mb-6 space-y-3 fade-in">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              placeholder="🔍 Search by question text, subtopic, or teacher..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="input text-xs py-2.5 sm:col-span-2"
            />
            <select
              value={creatorFilter}
              onChange={e => setCreatorFilter(e.target.value)}
              className="input text-xs py-2.5"
            >
              <option value="All">👤 All Teachers / Creators</option>
              {creators.map(c => (
                <option key={c.id} value={c.id}>
                  {c.name || c.email} ({c.role})
                </option>
              ))}
            </select>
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
              {filteredSubjects.map(s => (
                <option key={s.id} value={s.id}>{s.subject_name}</option>
              ))}
            </select>

            <select
              value={topicFilter}
              onChange={e => setTopicFilter(e.target.value)}
              className="input text-xs py-2"
            >
              <option value="All">📚 All Topics</option>
              {filteredTopics.map(t => (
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
            <p className="text-slate-400 text-xs">Loading question bank...</p>
          </div>
        ) : filteredQuestions.length === 0 ? (
          <div className="card text-center py-16 bg-white border border-slate-200">
            <div className="w-16 h-16 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-3xl mx-auto mb-3">
              ❓
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">No manual questions found</h3>
            <p className="text-slate-400 text-xs mb-4">
              {questions.length === 0
                ? 'Click "+ Add Manual Question" to add the first course-based MCQ.'
                : 'No questions match your active filters.'}
            </p>
            <button
              onClick={() => {
                setEditingQuestion(null)
                setModalOpen(true)
              }}
              className="btn-primary text-xs px-6 py-2.5 font-bold"
            >
              ➕ Add First Question
            </button>
          </div>
        ) : (
          <div className="space-y-4 stagger">
            {filteredQuestions.map((q, idx) => {
              const courseName = q.topics?.subjects?.courses?.course_name
              const subjectName = q.topics?.subjects?.subject_name
              const topicName = q.topics?.topic_name

              return (
                <div key={q.id} className="card bg-white border border-slate-200 p-5 sm:p-6 rounded-2xl shadow-xs">
                  {/* Top Meta Row */}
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
                        className={`text-xs px-3 py-1 rounded-lg font-bold border transition-all ${
                          q.status === 'Published'
                            ? 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        {q.status === 'Published' ? 'Move to Draft' : 'Publish'}
                      </button>
                      <button
                        onClick={() => {
                          setEditingQuestion(q)
                          setModalOpen(true)
                        }}
                        className="text-xs px-3 py-1 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold border border-indigo-200"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => promptDeleteQuestion(q)}
                        className="text-xs px-3 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold border border-rose-200"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* Question Text */}
                  <p className="text-sm sm:text-base font-bold text-slate-900 mb-3 leading-relaxed">
                    {q.question_text}
                  </p>

                  {/* 4 Options Grid */}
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

                  {/* Explanation & Author Footer */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-100 text-xs text-slate-500">
                    <div className="flex-1">
                      {q.resolved_explanation ? (
                        <p className="text-amber-900 bg-amber-50/80 border-l-4 border-amber-500 px-3 py-1.5 rounded-r-lg">
                          <b>💡 Explanation:</b> {q.resolved_explanation}
                        </p>
                      ) : (
                        <span className="italic text-slate-400">No explanation provided</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 shrink-0 sm:text-right">
                      Created by:{' '}
                      <span className="font-bold text-slate-700">
                        {q.profiles?.name || q.profiles?.email || 'Instructor'}
                      </span>{' '}
                      • {new Date(q.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Question Modal */}
      <QuestionFormModal
        isOpen={modalOpen}
        onClose={() => {
          setModalOpen(false)
          setEditingQuestion(null)
        }}
        onSave={handleSaveQuestion}
        initialQuestion={editingQuestion}
        courses={courses}
        subjects={subjects}
        topics={topics}
        defaultCourseId={courseFilter !== 'All' ? courseFilter : ''}
        defaultSubjectId={subjectFilter !== 'All' ? subjectFilter : ''}
        defaultTopicId={topicFilter !== 'All' ? topicFilter : ''}
      />

      {/* Delete Confirmation Modal */}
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

export default function AdminQuestionsPage() {
  return (
    <ProtectedRoute role="admin">
      <AdminQuestionsContent />
    </ProtectedRoute>
  )
}

