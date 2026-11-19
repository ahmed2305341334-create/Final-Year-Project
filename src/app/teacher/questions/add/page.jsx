"use client"
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getCourses, getSubjects } from '@/services/courseService'
import { getTopics } from '@/services/topicService'
import { saveManualQuestion } from '@/services/questionService'

function AddTeacherQuestionContent() {
  const router = useRouter()

  // Hierarchy Lists
  const [courses, setCourses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [loadingTaxonomy, setLoadingTaxonomy] = useState(true)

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

  // Status & Feedback
  const [savingStatus, setSavingStatus] = useState('') // '' | 'Draft' | 'Published'
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function loadTaxonomy() {
      try {
        const [cData, sData, tData] = await Promise.all([
          getCourses(),
          getSubjects(),
          getTopics(),
        ])
        setCourses(cData || [])
        setSubjects(sData || [])
        setTopics(tData || [])
      } catch (err) {
        setError('Failed to load courses, subjects, and topics.')
      } finally {
        setLoadingTaxonomy(false)
      }
    }
    loadTaxonomy()
  }, [])

  // Cascading Filter Logic: Course -> Subject -> Topic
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

  async function handleSave(targetStatus, addAnother = false) {
    setError('')
    setSuccess('')

    if (!courseId) {
      setError('Please select a Course (Step 1).')
      return
    }
    if (!subjectId) {
      setError('Please select a Subject (Step 2).')
      return
    }
    if (!topicId) {
      setError('Please select a Topic (Step 3).')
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
        questionId: null,
        topicId,
        questionText: questionText.trim(),
        difficulty,
        status: targetStatus,
        subtopic: subtopic.trim(),
        options: options.map(o => o.trim()),
        correctIndex,
        explanation: explanation.trim(),
      })

      if (addAnother) {
        setSuccess(
          `✅ Question saved as ${targetStatus}! You can immediately add another question under this topic.`
        )
        setQuestionText('')
        setOptions(['', '', '', ''])
        setCorrectIndex(0)
        setExplanation('')
        window.scrollTo({ top: 0, behavior: 'smooth' })
      } else {
        router.push('/teacher/questions')
      }
    } catch (err) {
      setError(err.message || 'Failed to save question.')
    } finally {
      setSavingStatus('')
    }
  }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-6 fade-in">
          <Link
            href="/teacher/questions"
            className="text-slate-500 hover:text-indigo-600 text-xs font-bold mb-3 inline-block transition-colors"
          >
            ← Back to My Questions
          </Link>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
              Manual Authoring
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
            ✍️ Add New MCQ Question
          </h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">
            Select Course, Subject, and Topic, then craft your 4-option multiple-choice question manually
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3.5 mb-5 text-xs font-bold flex items-center justify-between fade-in">
            <span>⚠️ {error}</span>
            <button onClick={() => setError('')} className="ml-3">✕</button>
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3.5 mb-5 text-xs font-bold flex items-center justify-between fade-in">
            <span>{success}</span>
            <button onClick={() => setSuccess('')} className="ml-3">✕</button>
          </div>
        )}

        {loadingTaxonomy ? (
          <div className="card bg-white border border-slate-200 p-16 text-center">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-400 text-xs">Loading Courses, Subjects, and Topics...</p>
          </div>
        ) : (
          <div className="card bg-white border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6 fade-in">
            {/* Step 1-3: Cascading Course -> Subject -> Topic Selection */}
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

                {/* 2. Subject (Filtered by Course) */}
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
                      {!courseId
                        ? 'Select a Course first'
                        : availableSubjects.length === 0
                        ? 'No subjects in this course'
                        : '-- Choose Subject --'}
                    </option>
                    {availableSubjects.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.icon || '📘'} {s.subject_name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. Topic (Filtered by Subject) */}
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
                      {!subjectId
                        ? 'Select a Subject first'
                        : availableTopics.length === 0
                        ? 'No topics in this subject'
                        : '-- Choose Topic --'}
                    </option>
                    {availableTopics.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.icon || '📚'} {t.topic_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Optional Subtopic Tag */}
              {topicId && (
                <div className="pt-2 border-t border-slate-200/70">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Subtopic / Concept Tag <span className="text-slate-400 font-normal">(optional — helps student weak-area diagnostics)</span>
                  </label>
                  <input
                    type="text"
                    list="teacher-subtopics"
                    className="input text-xs py-2 bg-white"
                    placeholder="e.g. Binary Search Trees, Newton's Second Law..."
                    value={subtopic}
                    onChange={e => setSubtopic(e.target.value)}
                  />
                  {availableSubtopics.length > 0 && (
                    <datalist id="teacher-subtopics">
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
                placeholder="Type the complete multiple-choice question here..."
                value={questionText}
                onChange={e => setQuestionText(e.target.value)}
                required
              />
            </div>

            {/* Four Options (A, B, C, D) & Correct Answer Selection */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-bold text-slate-700">
                  MCQ Options (A, B, C, D) & Correct Answer *
                </label>
                <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  ✓ Correct Answer: Option {['A', 'B', 'C', 'D'][correctIndex]}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mb-3">
                Enter all four options and click the letter badge or radio button next to the correct option.
              </p>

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
                          name="correct_option"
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

            {/* Answer Explanation */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Answer Explanation *
              </label>
              <textarea
                className="input text-xs sm:text-sm min-h-[80px]"
                placeholder="Explain clearly why the selected option is correct (students will only see this after submitting their quiz)..."
                value={explanation}
                onChange={e => setExplanation(e.target.value)}
                required
              />
            </div>

            {/* Difficulty Selection: Easy, Normal, Hard */}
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

            {/* Save as Draft or Publish Actions */}
            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                disabled={!!savingStatus}
                onClick={() => handleSave('Draft', false)}
                className="btn-secondary w-full sm:w-auto text-xs sm:text-sm px-5 py-3 font-bold"
              >
                {savingStatus === 'Draft' ? 'Saving Draft...' : '📝 Save as Draft'}
              </button>

              <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={!!savingStatus}
                  onClick={() => handleSave('Published', true)}
                  className="btn-purple w-full sm:w-auto text-xs sm:text-sm px-5 py-3 font-bold"
                >
                  ➕ Publish & Add Another
                </button>
                <button
                  type="button"
                  disabled={!!savingStatus}
                  onClick={() => handleSave('Published', false)}
                  className="btn-success w-full sm:w-auto text-xs sm:text-sm px-6 py-3 font-bold shadow-md shadow-emerald-600/20"
                >
                  {savingStatus === 'Published' ? 'Publishing...' : '🚀 Publish Question'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function AddTeacherQuestionPage() {
  return (
    <ProtectedRoute role="teacher">
      <AddTeacherQuestionContent />
    </ProtectedRoute>
  )
}

