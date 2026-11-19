"use client"
import { useState, useEffect } from 'react'

/**
 * Reusable Manual Question Form Modal for both Admin and Teacher Portals.
 * Supports Course → Subject → Topic cascading selection, 4 MCQ options,
 * single correct answer selection, explanation, difficulty (Easy, Normal, Hard),
 * and Draft / Published status.
 */
export default function QuestionFormModal({
  isOpen,
  onClose,
  onSave,
  initialQuestion = null,
  courses = [],
  subjects = [],
  topics = [],
  defaultCourseId = '',
  defaultSubjectId = '',
  defaultTopicId = '',
}) {
  const [courseId, setCourseId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')
  const [subtopic, setSubtopic] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [options, setOptions] = useState(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState(0)
  const [explanation, setExplanation] = useState('')
  const [difficulty, setDifficulty] = useState('Normal')
  const [status, setStatus] = useState('Published')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setError('')

    if (initialQuestion) {
      const tId = initialQuestion.topic_id || ''
      const matchedTopic = topics.find(t => t.id === tId)
      const sId = matchedTopic?.subject_id || initialQuestion.topics?.subject_id || ''
      const matchedSubject = subjects.find(s => s.id === sId)
      const cId = matchedSubject?.course_id || initialQuestion.topics?.subjects?.course_id || ''

      setCourseId(cId)
      setSubjectId(sId)
      setTopicId(tId)
      setSubtopic(initialQuestion.subtopic || '')
      setQuestionText(initialQuestion.question_text || '')
      setOptions(
        Array.isArray(initialQuestion.normalized_options) && initialQuestion.normalized_options.length === 4
          ? [...initialQuestion.normalized_options]
          : ['', '', '', '']
      )
      setCorrectIndex(initialQuestion.resolved_correct_index ?? 0)
      setExplanation(initialQuestion.resolved_explanation || '')
      setDifficulty(initialQuestion.difficulty || 'Normal')
      setStatus(initialQuestion.status || 'Draft')
    } else {
      setCourseId(defaultCourseId || '')
      setSubjectId(defaultSubjectId || '')
      setTopicId(defaultTopicId || '')
      setSubtopic('')
      setQuestionText('')
      setOptions(['', '', '', ''])
      setCorrectIndex(0)
      setExplanation('')
      setDifficulty('Normal')
      setStatus('Published')
    }
  }, [isOpen, initialQuestion, defaultCourseId, defaultSubjectId, defaultTopicId, topics, subjects])

  if (!isOpen) return null

  const filteredSubjects = courseId
    ? subjects.filter(s => s.course_id === courseId)
    : subjects

  const filteredTopics = subjectId
    ? topics.filter(t => t.subject_id === subjectId)
    : courseId
    ? topics.filter(t => filteredSubjects.some(s => s.id === t.subject_id))
    : topics

  const selectedTopicObj = topics.find(t => t.id === topicId)
  const availableSubtopics = selectedTopicObj?.subtopics || []

  function handleOptionChange(idx, val) {
    setOptions(prev => prev.map((o, i) => (i === idx ? val : o)))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    if (!topicId) {
      setError('Please select a Topic for this question.')
      return
    }
    if (!questionText.trim()) {
      setError('Please enter the question prompt.')
      return
    }
    if (options.some(o => !o.trim())) {
      setError('All four MCQ options (A, B, C, D) are required.')
      return
    }
    // Check for duplicate options
    const trimmedOpts = options.map(o => o.trim().toLowerCase())
    if (new Set(trimmedOpts).size !== 4) {
      setError('All 4 options must be distinct.')
      return
    }

    setSaving(true)
    try {
      await onSave({
        questionId: initialQuestion?.id || null,
        topicId,
        questionText: questionText.trim(),
        difficulty,
        status,
        subtopic: subtopic.trim(),
        options: options.map(o => o.trim()),
        correctIndex,
        explanation: explanation.trim(),
      })
      onClose()
    } catch (err) {
      setError(err.message || 'Failed to save question.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-2xl w-full p-6 sm:p-8 my-8 max-h-[92vh] overflow-y-auto fade-in">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-slate-100">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
              {initialQuestion ? 'Edit Question' : 'New Question'}
            </span>
            <h2 className="text-xl font-extrabold text-slate-900 mt-1">
              {initialQuestion ? '✏️ Update MCQ Question' : '➕ Add Manual MCQ Question'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-sm"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3.5 mb-5 text-xs font-bold">
            ⚠️ {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Course -> Subject -> Topic Hierarchy Selectors */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                1. Course
              </label>
              <select
                value={courseId}
                onChange={e => {
                  setCourseId(e.target.value)
                  setSubjectId('')
                  setTopicId('')
                }}
                className="input text-xs py-2"
              >
                <option value="">All Courses</option>
                {courses.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.course_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1">
                2. Subject
              </label>
              <select
                value={subjectId}
                onChange={e => {
                  const sId = e.target.value
                  setSubjectId(sId)
                  setTopicId('')
                  const subj = subjects.find(s => s.id === sId)
                  if (subj?.course_id && !courseId) setCourseId(subj.course_id)
                }}
                className="input text-xs py-2"
              >
                <option value="">All Subjects</option>
                {filteredSubjects.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.icon || '📘'} {s.subject_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-indigo-700 uppercase tracking-wider mb-1">
                3. Topic *
              </label>
              <select
                value={topicId}
                onChange={e => {
                  const tId = e.target.value
                  setTopicId(tId)
                  const top = topics.find(t => t.id === tId)
                  if (top?.subject_id) {
                    setSubjectId(top.subject_id)
                    const subj = subjects.find(s => s.id === top.subject_id)
                    if (subj?.course_id) setCourseId(subj.course_id)
                  }
                }}
                className="input text-xs py-2 border-indigo-200 font-semibold"
                required
              >
                <option value="">Select Topic...</option>
                {filteredTopics.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.icon || '📚'} {t.topic_name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Question Text */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Question Text *</label>
            <textarea
              className="input text-xs sm:text-sm min-h-[80px]"
              placeholder="Write a clear, unambiguous multiple-choice question..."
              value={questionText}
              onChange={e => setQuestionText(e.target.value)}
              required
            />
          </div>

          {/* Four MCQ Options */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-bold text-slate-700">
                Four MCQ Options * <span className="text-slate-400 font-normal">(Select the radio button for the correct answer)</span>
              </label>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                Correct: Option {['A', 'B', 'C', 'D'][correctIndex]}
              </span>
            </div>

            <div className="space-y-2.5">
              {['A', 'B', 'C', 'D'].map((letter, idx) => {
                const isCorrect = correctIndex === idx
                return (
                  <div
                    key={letter}
                    className={`flex items-center gap-2.5 p-2 rounded-xl border transition-all ${
                      isCorrect
                        ? 'border-emerald-400 bg-emerald-50/40 ring-2 ring-emerald-500/10'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setCorrectIndex(idx)}
                      className={`w-8 h-8 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 transition-all ${
                        isCorrect
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                      title={`Mark Option ${letter} as Correct`}
                    >
                      {letter}
                    </button>
                    <input
                      type="text"
                      className="flex-1 bg-transparent text-xs sm:text-sm text-slate-900 placeholder-slate-400 focus:outline-none px-1"
                      placeholder={`Enter Option ${letter}...`}
                      value={options[idx]}
                      onChange={e => handleOptionChange(idx, e.target.value)}
                      required
                    />
                    <input
                      type="radio"
                      name="correct_mcq_option"
                      checked={isCorrect}
                      onChange={() => setCorrectIndex(idx)}
                      className="w-4 h-4 accent-emerald-600 cursor-pointer mr-1"
                    />
                  </div>
                )
              })}
            </div>
          </div>

          {/* Explanation & Subtopic */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Answer Explanation *
              </label>
              <textarea
                className="input text-xs min-h-[70px]"
                placeholder="Explain why the correct answer is right (shown to students after quiz submission)..."
                value={explanation}
                onChange={e => setExplanation(e.target.value)}
                required
              />
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Subtopic / Concept Tag <span className="text-slate-400 font-normal">(optional)</span>
                </label>
                <input
                  type="text"
                  list="subtopic-suggestions"
                  className="input text-xs py-2"
                  placeholder="e.g. Binary Search Trees, Newton's Laws"
                  value={subtopic}
                  onChange={e => setSubtopic(e.target.value)}
                />
                {availableSubtopics.length > 0 && (
                  <datalist id="subtopic-suggestions">
                    {availableSubtopics.map(st => (
                      <option key={st.id} value={st.subtopic_name} />
                    ))}
                  </datalist>
                )}
              </div>

              {/* Difficulty & Status */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Difficulty *</label>
                  <select
                    value={difficulty}
                    onChange={e => setDifficulty(e.target.value)}
                    className="input text-xs py-2 font-semibold"
                  >
                    <option value="Easy">🟢 Easy</option>
                    <option value="Normal">🟡 Normal</option>
                    <option value="Hard">🔴 Hard</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Status *</label>
                  <select
                    value={status}
                    onChange={e => setStatus(e.target.value)}
                    className="input text-xs py-2 font-semibold"
                  >
                    <option value="Published">🟢 Published</option>
                    <option value="Draft">⚪ Draft</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="btn-secondary text-xs px-5 py-2.5 font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-primary text-xs px-6 py-2.5 font-bold"
            >
              {saving ? 'Saving Question...' : initialQuestion ? '✓ Save Changes' : '🚀 Save Question'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

