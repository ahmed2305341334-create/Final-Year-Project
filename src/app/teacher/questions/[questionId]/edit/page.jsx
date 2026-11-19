"use client"
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import ConfirmModal from '@/components/ConfirmModal'
import { getCourses, getSubjects } from '@/services/courseService'
import { getTopics } from '@/services/topicService'
import {
  getManualQuestionById,
  saveManualQuestion,
  deleteQuestion,
} from '@/services/questionService'

function EditTeacherQuestionContent() {
  const { questionId } = useParams()
  const { user } = useAuth()
  const router = useRouter()

  const [courses, setCourses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [loading, setLoading] = useState(true)
  const [unauthorized, setUnauthorized] = useState(false)

  // Form State
  const [courseId, setCourseId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')
  const [subtopic, setSubtopic] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [options, setOptions] = useState(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState(0)
  const [explanation, setExplanation] = useState('')
  const [difficulty, setDifficulty] = useState('Normal')
  const [status, setStatus] = useState('Draft')

  // Action State
  const [savingStatus, setSavingStatus] = useState('')
  const [error, setError] = useState('')
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!questionId || !user?.id) return
    async function loadQuestionAndTaxonomy() {
      setLoading(true)
      try {
        const [qData, cData, sData, tData] = await Promise.all([
          getManualQuestionById(questionId),
          getCourses(),
          getSubjects(),
          getTopics(),
        ])

        if (!qData) {
          setError('Question not found.')
          setLoading(false)
          return
        }

        // Enforce strict teacher ownership check
        if (qData.creator_id !== user.id) {
          setUnauthorized(true)
          setLoading(false)
          return
        }

        setCourses(cData || [])
        setSubjects(sData || [])
        setTopics(tData || [])

        const tId = qData.topic_id || ''
        const matchedTopic = (tData || []).find(t => t.id === tId)
        const sId = matchedTopic?.subject_id || qData.topics?.subject_id || ''
        const matchedSubject = (sData || []).find(s => s.id === sId)
        const cId = matchedSubject?.course_id || qData.topics?.subjects?.course_id || ''

        setCourseId(cId)
        setSubjectId(sId)
        setTopicId(tId)
        setSubtopic(qData.subtopic || '')
        setQuestionText(qData.question_text || '')
        setOptions(
          Array.isArray(qData.normalized_options) && qData.normalized_options.length === 4
            ? [...qData.normalized_options]
            : ['', '', '', '']
        )
        setCorrectIndex(qData.resolved_correct_index ?? 0)
        setExplanation(qData.resolved_explanation || '')
        setDifficulty(qData.difficulty === 'Medium' ? 'Normal' : qData.difficulty || 'Normal')
        setStatus(qData.status || 'Draft')
      } catch (err) {
        setError(err.message || 'Failed to load question.')
      } finally {
        setLoading(false)
      }
    }
    loadQuestionAndTaxonomy()
  }, [questionId, user])

  const availableSubjects = courseId
    ? subjects.filter(s => s.course_id === courseId)
    : []

  const availableTopics = subjectId
    ? topics.filter(t => t.subject_id === subjectId)
    : []

  const selectedTopicObj = topics.find(t => t.id === topicId)
  const availableSubtopics = selectedTopicObj?.subtopics || []

  function handleOptionChange(idx, val) {
    setOptions(prev => prev.map((o, i) => (i === idx ? val : o)))
  }

  async function handleUpdate(targetStatus) {
    setError('')

    if (!courseId) {
      setError('Please select a Course.')
      return
    }
    if (!subjectId) {
      setError('Please select a Subject.')
      return
    }
    if (!topicId) {
      setError('Please select a Topic.')
      return
    }
    if (!questionText.trim()) {
      setError('Please enter the question prompt.')
      return
    }
    if (options.some(o => !o.trim())) {
      setError('Please fill in all four options (A, B, C, D).')
      return
    }
    const distinctOpts = new Set(options.map(o => o.trim().toLowerCase()))
    if (distinctOpts.size !== 4) {
      setError('All four options (A, B, C, D) must be unique.')
      return
    }
    if (!explanation.trim()) {
      setError('Please provide an explanation for the correct answer.')
      return
    }

    setSavingStatus(targetStatus)
    try {
      await saveManualQuestion({
        questionId,
        topicId,
        questionText: questionText.trim(),
        difficulty,
        status: targetStatus,
        subtopic: subtopic.trim(),
        options: options.map(o => o.trim()),
        correctIndex,
        explanation: explanation.trim(),
      })
      router.push('/teacher/questions')
    } catch (err) {
      setError(err.message || 'Failed to update question.')
    } finally {
      setSavingStatus('')
    }
  }

  async function handleConfirmDelete() {
    setDeleting(true)
    const ok = await deleteQuestion(questionId)
    setDeleting(false)
    setConfirmDeleteOpen(false)
    if (ok) {
      router.push('/teacher/questions')
    } else {
      setError('Failed to delete question.')
    }
  }

  if (loading) {
    return (
      <div className="page-container min-h-screen">
        <Navbar />
        <div className="flex items-center justify-center py-24">
          <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
        </div>
      </div>
    )
  }

  if (unauthorized) {
    return (
      <div className="page-container min-h-screen">
        <Navbar />
        <div className="max-w-md mx-auto px-4 py-20 text-center">
          <div className="card bg-white border border-slate-200 p-8">
            <p className="text-4xl mb-3">🔒</p>
            <h2 className="text-lg font-extrabold text-slate-900 mb-1">Access Denied</h2>
            <p className="text-xs text-slate-500 mb-5">
              You can only edit or delete questions that you created.
            </p>
            <Link href="/teacher/questions" className="btn-primary text-xs px-6 py-2.5 font-bold">
              ← Back to My Questions
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 fade-in">
          <div>
            <Link
              href="/teacher/questions"
              className="text-slate-500 hover:text-indigo-600 text-xs font-bold mb-2 inline-block transition-colors"
            >
              ← Back to My Questions
            </Link>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full border border-indigo-100">
                Edit Question
              </span>
              <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                status === 'Published'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}>
                Current: {status}
              </span>
            </div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
              ✏️ Edit MCQ Question
            </h1>
          </div>

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="text-xs px-4 py-2.5 rounded-xl bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold border border-rose-200 transition-all self-start sm:self-center"
          >
            🗑️ Delete Question
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3.5 mb-5 text-xs font-bold flex items-center justify-between fade-in">
            <span>⚠️ {error}</span>
            <button onClick={() => setError('')} className="ml-3">✕</button>
          </div>
        )}

        <div className="card bg-white border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6 fade-in">
          {/* Course -> Subject -> Topic Selection */}
          <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-5 space-y-4">
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <span>🎯</span> Course, Subject & Topic Selection
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              {/* 1. Course */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  1. Select Course *
                </label>
                <select
                  value={courseId}
                  onChange={e => {
                    setCourseId(e.target.value)
                    setSubjectId('')
                    setTopicId('')
                  }}
                  className="input text-xs py-2.5 font-semibold"
                  required
                >
                  <option value="">-- Choose Course --</option>
                  {courses.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.icon || '🎓'} {c.course_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 2. Subject */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  2. Select Subject *
                </label>
                <select
                  value={subjectId}
                  onChange={e => {
                    setSubjectId(e.target.value)
                    setTopicId('')
                  }}
                  disabled={!courseId}
                  className="input text-xs py-2.5 font-semibold disabled:bg-slate-100 disabled:text-slate-400"
                  required
                >
                  <option value="">
                    {!courseId ? 'Select a Course first' : '-- Choose Subject --'}
                  </option>
                  {availableSubjects.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.icon || '📘'} {s.subject_name}
                    </option>
                  ))}
                </select>
              </div>

              {/* 3. Topic */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  3. Select Topic *
                </label>
                <select
                  value={topicId}
                  onChange={e => setTopicId(e.target.value)}
                  disabled={!subjectId}
                  className="input text-xs py-2.5 font-semibold disabled:bg-slate-100 disabled:text-slate-400"
                  required
                >
                  <option value="">
                    {!subjectId ? 'Select a Subject first' : '-- Choose Topic --'}
                  </option>
                  {availableTopics.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.icon || '📚'} {t.topic_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Subtopic Tag */}
            {topicId && (
              <div className="pt-2 border-t border-slate-200/70">
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Subtopic / Concept Tag <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  list="edit-teacher-subtopics"
                  className="input text-xs py-2 bg-white"
                  placeholder="e.g. Binary Search Trees, Newton's Second Law..."
                  value={subtopic}
                  onChange={e => setSubtopic(e.target.value)}
                />
                {availableSubtopics.length > 0 && (
                  <datalist id="edit-teacher-subtopics">
                    {availableSubtopics.map(st => (
                      <option key={st.id} value={st.subtopic_name} />
                    ))}
                  </datalist>
                )}
              </div>
            )}
          </div>

          {/* Question Text */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Question Prompt *
            </label>
            <textarea
              className="input text-xs sm:text-sm min-h-[100px]"
              value={questionText}
              onChange={e => setQuestionText(e.target.value)}
              required
            />
          </div>

          {/* Four Options (A, B, C, D) & Correct Answer */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-slate-700">
                MCQ Options (A, B, C, D) & Correct Answer *
              </label>
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                ✓ Correct Answer: Option {['A', 'B', 'C', 'D'][correctIndex]}
              </span>
            </div>

            <div className="space-y-2.5">
              {['A', 'B', 'C', 'D'].map((letter, idx) => {
                const isCorrect = correctIndex === idx
                return (
                  <div
                    key={letter}
                    className={`flex items-center gap-3 p-2.5 rounded-2xl border-2 transition-all ${
                      isCorrect
                        ? 'border-emerald-500 bg-emerald-50/40 ring-2 ring-emerald-500/10'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setCorrectIndex(idx)}
                      className={`w-9 h-9 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 transition-all ${
                        isCorrect
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {letter}
                    </button>

                    <input
                      type="text"
                      className="flex-1 bg-transparent text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                      placeholder={`Option ${letter} text...`}
                      value={options[idx]}
                      onChange={e => handleOptionChange(idx, e.target.value)}
                      required
                    />

                    <label className="flex items-center gap-1.5 cursor-pointer pr-2 text-xs font-bold text-slate-600">
                      <input
                        type="radio"
                        name="edit_correct_option"
                        checked={isCorrect}
                        onChange={() => setCorrectIndex(idx)}
                        className="w-4 h-4 accent-emerald-600 cursor-pointer"
                      />
                      <span className="hidden sm:inline">
                        {isCorrect ? 'Correct' : 'Mark Correct'}
                      </span>
                    </label>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Explanation */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Answer Explanation *
            </label>
            <textarea
              className="input text-xs sm:text-sm min-h-[80px]"
              value={explanation}
              onChange={e => setExplanation(e.target.value)}
              required
            />
          </div>

          {/* Difficulty Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">
              Select Difficulty Level *
            </label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { level: 'Easy', icon: '🟢', desc: 'Foundational concepts' },
                { level: 'Normal', icon: '🟡', desc: 'Standard course level' },
                { level: 'Hard', icon: '🔴', desc: 'Advanced problem solving' },
              ].map(d => (
                <button
                  key={d.level}
                  type="button"
                  onClick={() => setDifficulty(d.level)}
                  className={`p-3.5 rounded-2xl text-center border-2 transition-all ${
                    difficulty === d.level
                      ? 'border-indigo-600 bg-indigo-50/80 ring-2 ring-indigo-600/15'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="text-xl mb-0.5">{d.icon}</div>
                  <div className="font-extrabold text-slate-900 text-xs sm:text-sm">{d.level}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{d.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
            <Link
              href="/teacher/questions"
              className="btn-secondary w-full sm:w-auto text-xs sm:text-sm px-5 py-3 font-bold text-center"
            >
              Cancel
            </Link>

            <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                disabled={!!savingStatus}
                onClick={() => handleUpdate('Draft')}
                className="btn-secondary w-full sm:w-auto text-xs sm:text-sm px-5 py-3 font-bold"
              >
                {savingStatus === 'Draft' ? 'Saving Draft...' : '📝 Save as Draft'}
              </button>
              <button
                type="button"
                disabled={!!savingStatus}
                onClick={() => handleUpdate('Published')}
                className="btn-success w-full sm:w-auto text-xs sm:text-sm px-6 py-3 font-bold shadow-md shadow-emerald-600/20"
              >
                {savingStatus === 'Published' ? 'Publishing...' : '🚀 Save & Publish'}
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={confirmDeleteOpen}
        title="Delete This Question?"
        message="Are you sure you want to permanently delete this question and all its options? This cannot be undone."
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
    </div>
  )
}

export default function EditTeacherQuestionPage() {
  return (
    <ProtectedRoute role="teacher">
      <EditTeacherQuestionContent />
    </ProtectedRoute>
  )
}

