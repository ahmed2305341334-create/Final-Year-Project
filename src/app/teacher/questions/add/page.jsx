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

  const [courses, setCourses] = useState([])
  const [subjects, setSubjects] = useState([])
  const [topics, setTopics] = useState([])
  const [loadingTaxonomy, setLoadingTaxonomy] = useState(true)

  const [courseId, setCourseId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [topicId, setTopicId] = useState('')
  const [subtopic, setSubtopic] = useState('')
  const [questionText, setQuestionText] = useState('')
  const [options, setOptions] = useState(['', '', '', ''])
  const [correctIndex, setCorrectIndex] = useState(0)
  const [explanation, setExplanation] = useState('')
  const [difficulty, setDifficulty] = useState('Normal')

  const [savingStatus, setSavingStatus] = useState('')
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
          `Question saved as ${targetStatus}. You can now add another question under this topic.`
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
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6">
          <Link
            href="/teacher/questions"
            className="text-slate-600 hover:text-slate-900 text-xs font-semibold mb-3 inline-block"
          >
            Back to My Questions
          </Link>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            Question Authoring
          </p>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Add New Multiple-Choice Question
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm mt-0.5">
            Select Course, Subject, and Topic, then write your 4-option question and answer explanation.
          </p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3.5 mb-5 text-xs font-semibold flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError('')} className="ml-3">Close</button>
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md p-3.5 mb-5 text-xs font-semibold flex items-center justify-between">
            <span>{success}</span>
            <button onClick={() => setSuccess('')} className="ml-3">Close</button>
          </div>
        )}

        {loadingTaxonomy ? (
          <div className="card bg-white border border-slate-200 p-16 text-center rounded-lg">
            <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-3"></div>
            <p className="text-slate-500 text-xs">Loading Courses, Subjects, and Topics...</p>
          </div>
        ) : (
          <div className="card bg-white border border-slate-200 p-6 sm:p-8 space-y-6 rounded-lg">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-4">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Course, Subject, and Topic Selection
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    1. Select Course *
                  </label>
                  <select
                    value={courseId}
                    onChange={e => {
                      setCourseId(e.target.value)
                      setSubjectId('')
                      setTopicId('')
                    }}
                    className="input text-xs py-2 font-medium"
                    required
                  >
                    <option value="">Choose Course</option>
                    {courses.map(c => (
                      <option key={c.id} value={c.id}>
                        {c.course_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    2. Select Subject *
                  </label>
                  <select
                    value={subjectId}
                    onChange={e => {
                      setSubjectId(e.target.value)
                      setTopicId('')
                    }}
                    disabled={!courseId}
                    className="input text-xs py-2 font-medium disabled:bg-slate-100 disabled:text-slate-400"
                    required
                  >
                    <option value="">
                      {!courseId
                        ? 'Select a Course first'
                        : availableSubjects.length === 0
                        ? 'No subjects in this course'
                        : 'Choose Subject'}
                    </option>
                    {availableSubjects.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.subject_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    3. Select Topic *
                  </label>
                  <select
                    value={topicId}
                    onChange={e => setTopicId(e.target.value)}
                    disabled={!subjectId}
                    className="input text-xs py-2 font-medium disabled:bg-slate-100 disabled:text-slate-400"
                    required
                  >
                    <option value="">
                      {!subjectId
                        ? 'Select a Subject first'
                        : availableTopics.length === 0
                        ? 'No topics in this subject'
                        : 'Choose Topic'}
                    </option>
                    {availableTopics.map(t => (
                      <option key={t.id} value={t.id}>
                        {t.topic_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {topicId && (
                <div className="pt-2 border-t border-slate-200">
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Subtopic or Concept Tag <span className="text-slate-500 font-normal">(optional: supports student weak-area diagnostics)</span>
                  </label>
                  <input
                    type="text"
                    list="teacher-subtopics"
                    className="input text-xs py-2 bg-white"
                    placeholder="e.g. Binary Search Trees, Second Law of Motion"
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

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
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

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-xs font-semibold text-slate-700">
                  MCQ Options (A, B, C, D) and Correct Answer *
                </label>
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded border border-emerald-200">
                  Correct Answer: Option {['A', 'B', 'C', 'D'][correctIndex]}
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mb-3">
                Enter all four options and select the radio button next to the correct option.
              </p>

              <div className="space-y-2.5">
                {['A', 'B', 'C', 'D'].map((letter, idx) => {
                  const isCorrect = correctIndex === idx
                  return (
                    <div
                      key={letter}
                      className={`flex items-center gap-3 p-2.5 rounded-md border transition-colors ${
                        isCorrect
                          ? 'border-blue-600 bg-blue-50/40'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setCorrectIndex(idx)}
                        className={`w-8 h-8 rounded text-xs font-bold flex items-center justify-center shrink-0 transition-colors ${
                          isCorrect
                            ? 'bg-blue-600 text-white'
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

                      <label className="flex items-center gap-1.5 cursor-pointer pr-2 text-xs font-semibold text-slate-600">
                        <input
                          type="radio"
                          name="correct_option"
                          checked={isCorrect}
                          onChange={() => setCorrectIndex(idx)}
                          className="w-4 h-4 accent-blue-600 cursor-pointer"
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

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Answer Explanation *
              </label>
              <textarea
                className="input text-xs sm:text-sm min-h-[80px]"
                placeholder="Explain clearly why the selected option is correct (shown to students after submission)..."
                value={explanation}
                onChange={e => setExplanation(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Difficulty Level *
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { level: 'Easy', desc: 'Foundational concepts' },
                  { level: 'Normal', desc: 'Standard course level' },
                  { level: 'Hard', desc: 'Advanced problem solving' },
                ].map(d => (
                  <button
                    key={d.level}
                    type="button"
                    onClick={() => setDifficulty(d.level)}
                    className={`p-3 rounded-md text-center border transition-colors ${
                      difficulty === d.level
                        ? 'border-blue-600 bg-blue-50/50 text-slate-900'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="font-bold text-slate-900 text-xs sm:text-sm">{d.level}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{d.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
              <button
                type="button"
                disabled={!!savingStatus}
                onClick={() => handleSave('Draft', false)}
                className="btn-secondary w-full sm:w-auto text-xs sm:text-sm px-5 py-2.5 font-semibold"
              >
                {savingStatus === 'Draft' ? 'Saving Draft...' : 'Save as Draft'}
              </button>

              <div className="flex flex-col sm:flex-row gap-2.5 w-full sm:w-auto">
                <button
                  type="button"
                  disabled={!!savingStatus}
                  onClick={() => handleSave('Published', true)}
                  className="btn-secondary w-full sm:w-auto text-xs sm:text-sm px-5 py-2.5 font-semibold"
                >
                  Publish and Add Another
                </button>
                <button
                  type="button"
                  disabled={!!savingStatus}
                  onClick={() => handleSave('Published', false)}
                  className="btn-primary w-full sm:w-auto text-xs sm:text-sm px-6 py-2.5 font-semibold"
                >
                  {savingStatus === 'Published' ? 'Publishing...' : 'Publish Question'}
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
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
