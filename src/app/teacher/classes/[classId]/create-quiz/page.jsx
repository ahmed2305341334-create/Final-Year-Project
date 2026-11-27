"use client"
import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { getClassById } from '@/services/classService'
import { getTopics } from '@/services/topicService'
import { createQuiz } from '@/services/quizService'
import { generateClassroomQuiz } from '@/lib/gemini'

function CreateQuizContent() {
  const { user } = useAuth()
  const { classId } = useParams()
  const router = useRouter()
  const [cls, setCls] = useState(null)
  const [topics, setTopics] = useState([])
  const [title, setTitle] = useState('')
  const [selectedTopic, setSelectedTopic] = useState('')
  const [selectedSubtopic, setSelectedSubtopic] = useState('')
  const [customSubtopic, setCustomSubtopic] = useState('')
  const [useCustomSubtopic, setUseCustomSubtopic] = useState(false)
  const [difficulty, setDifficulty] = useState('Medium')
  const [timerMinutes, setTimerMinutes] = useState(20)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    async function load() {
      const [classData, topicData] = await Promise.all([
        getClassById(classId),
        getTopics(),
      ])
      if (!classData || classData.teacher_id !== user?.id) {
        router.push('/teacher/classes')
        return
      }
      setCls(classData)
      setTopics(topicData)
      setLoading(false)
    }
    load()
  }, [classId, user])

  const currentTopicObj = topics.find(t => t.topic_name === selectedTopic)
  const availableSubtopics = currentTopicObj?.subtopics || []
  const finalSubtopic = useCustomSubtopic ? customSubtopic.trim() : selectedSubtopic

  function handleTopicSelect(topicName) {
    setSelectedTopic(topicName)
    setSelectedSubtopic('')
    setCustomSubtopic('')
    setUseCustomSubtopic(false)
  }

  function handleSubtopicSelect(subtopicName) {
    setSelectedSubtopic(subtopicName)
    setUseCustomSubtopic(false)
    setCustomSubtopic('')
  }

  function handleCustomToggle() {
    setUseCustomSubtopic(true)
    setSelectedSubtopic('')
  }

  async function handleGenerate(e) {
    e.preventDefault()
    if (!selectedTopic || !title.trim()) {
      setError('Please enter a title and select a topic.')
      return
    }
    setError('')
    setGenerating(true)
    setSuccess('')

    try {
      const questions = await generateClassroomQuiz(selectedTopic, difficulty, finalSubtopic)
      if (!Array.isArray(questions) || questions.length < 5) {
        throw new Error('Returned insufficient questions. Please try again.')
      }

      const quiz = await createQuiz({
        title: title.trim(),
        quizType: 'classroom',
        classId,
        topic: selectedTopic,
        subtopic: finalSubtopic,
        difficulty,
        creatorId: user.id,
        timerMinutes,
        isPublished: false,
      }, questions)

      if (quiz) {
        setSuccess(`Quiz "${quiz.title}" created with ${questions.length} questions. It is saved as Draft so you can review questions before publishing.`)
        setTitle('')
        setSelectedTopic('')
        setSelectedSubtopic('')
        setCustomSubtopic('')
        setUseCustomSubtopic(false)
      } else {
        setError('Failed to save quiz. Please try again.')
      }
    } catch (err) {
      setError(err.message || 'Failed to generate quiz.')
    }
    setGenerating(false)
  }

  if (loading) return (
    <div className="page-container min-h-screen flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
    </div>
  )

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6">
          <button onClick={() => router.push(`/teacher/classes/${classId}`)} className="text-slate-600 hover:text-slate-900 text-xs font-semibold mb-3 inline-block">
            Back to {cls?.class_name}
          </button>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            Classroom Assessment
          </p>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Create Class Quiz</h1>
          <p className="text-slate-600 text-xs sm:text-sm mt-0.5">Generate 20 multiple-choice questions for this classroom cohort.</p>
        </div>

        {error && <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3.5 mb-4 text-xs font-medium">{error}</div>}
        {success && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-md p-3.5 mb-4 text-xs font-semibold">{success}</div>}

        <form onSubmit={handleGenerate} className="card bg-white border border-slate-200 space-y-5 p-6 sm:p-8 rounded-lg">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Quiz Title *</label>
            <input className="input" type="text" placeholder="e.g. Week 3: Data Structures Assessment" value={title} onChange={e => setTitle(e.target.value)} required />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Subject Topic *</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {topics.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleTopicSelect(t.topic_name)}
                  className={`p-3 rounded-md text-xs font-semibold text-left border transition-colors ${
                    selectedTopic === t.topic_name
                      ? 'border-blue-600 bg-blue-50/60 text-slate-900'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate block">{t.topic_name}</span>
                </button>
              ))}
            </div>
          </div>

          {selectedTopic && (
            <div className="bg-slate-50 p-4 rounded-md border border-slate-200">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Subtopic <span className="text-slate-500 font-normal">(optional: narrows question focus)</span>
              </label>

              {availableSubtopics.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {availableSubtopics.map(sub => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSubtopicSelect(sub.subtopic_name)}
                      className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                        !useCustomSubtopic && selectedSubtopic === sub.subtopic_name
                          ? 'border-emerald-700 bg-blue-600 text-white'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                      }`}
                    >
                      {sub.subtopic_name}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={handleCustomToggle}
                    className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                      useCustomSubtopic
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-dashed border-slate-300 text-slate-600 bg-white hover:border-slate-400'
                    }`}
                  >
                    Custom Focus
                  </button>
                </div>
              )}

              {(useCustomSubtopic || availableSubtopics.length === 0) && (
                <input
                  className="input text-xs"
                  type="text"
                  placeholder="Type a custom subtopic, e.g. Binary Search Trees"
                  value={customSubtopic}
                  onChange={e => setCustomSubtopic(e.target.value)}
                  autoFocus
                />
              )}

              {(selectedSubtopic || customSubtopic) && (
                <button
                  type="button"
                  onClick={() => { setSelectedSubtopic(''); setCustomSubtopic(''); setUseCustomSubtopic(false) }}
                  className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 mt-2"
                >
                  Clear subtopic (generate from entire subject)
                </button>
              )}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Difficulty Level *</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { level: 'Easy', desc: 'Foundational' },
                { level: 'Medium', desc: 'Intermediate' },
                { level: 'Hard', desc: 'Advanced' },
              ].map(d => (
                <button
                  key={d.level}
                  type="button"
                  onClick={() => setDifficulty(d.level)}
                  className={`p-3 rounded-md text-center border transition-colors ${
                    difficulty === d.level
                      ? 'border-blue-600 bg-blue-50/60 text-slate-900'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                  }`}
                >
                  <div className="font-bold text-slate-900 text-xs">{d.level}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{d.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Exam Timer (minutes)</label>
            <input className="input w-36" type="number" min={5} max={120} value={timerMinutes} onChange={e => setTimerMinutes(Number(e.target.value))} />
          </div>

          {selectedTopic && (
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 text-xs text-slate-700">
              Generating <strong className="text-slate-900">20 {difficulty} MCQs</strong> on{' '}
              <strong className="text-slate-900">{selectedTopic}</strong>
              {finalSubtopic && <> ({finalSubtopic})</>}
            </div>
          )}

          <button type="submit" disabled={generating} className="btn-primary w-full py-3.5 text-sm font-semibold">
            {generating ? 'Generating 20 questions...' : 'Generate and Save Quiz'}
          </button>
        </form>
      </main>
    </div>
  )
}

export default function CreateQuizPage() {
  return (
    <ProtectedRoute role="teacher">
      <CreateQuizContent />
    </ProtectedRoute>
  )
}
