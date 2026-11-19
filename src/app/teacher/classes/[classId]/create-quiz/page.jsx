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

  // Get subtopics for the currently selected topic
  const currentTopicObj = topics.find(t => t.topic_name === selectedTopic)
  const availableSubtopics = currentTopicObj?.subtopics || []

  // Resolve the final subtopic value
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
      // Generate 20 questions using Gemini AI (with optional subtopic)
      const questions = await generateClassroomQuiz(selectedTopic, difficulty, finalSubtopic)
      if (!Array.isArray(questions) || questions.length < 5) {
        throw new Error('AI returned insufficient questions. Try again.')
      }

      // Save quiz + questions to DB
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
        setSuccess(`✅ Quiz "${quiz.title}" created with ${questions.length} questions! It's currently unpublished — you can publish it whenever you are ready.`)
        setTitle('')
        setSelectedTopic('')
        setSelectedSubtopic('')
        setCustomSubtopic('')
        setUseCustomSubtopic(false)
      } else {
        setError('Failed to save quiz. Try again.')
      }
    } catch (err) {
      setError(`❌ ${err.message}`)
    }
    setGenerating(false)
  }

  if (loading) return (
    <div className="page-container min-h-screen flex items-center justify-center">
      <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
    </div>
  )

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="mb-6 fade-in">
          <button onClick={() => router.push(`/teacher/classes/${classId}`)} className="text-slate-500 hover:text-indigo-600 text-xs font-bold mb-3 inline-block transition-colors">
            ← Back to {cls?.class_name}
          </button>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
              Exam Generator
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">🤖 Create AI Quiz</h1>
          <p className="text-slate-500 text-xs sm:text-sm mt-0.5">Generate 20 tailored MCQs using Gemini AI for this classroom cohort</p>
        </div>

        {error && <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3.5 mb-4 text-xs font-semibold">⚠️ {error}</div>}
        {success && <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3.5 mb-4 text-xs font-bold">{success}</div>}

        <form onSubmit={handleGenerate} className="card bg-white border border-slate-200 shadow-sm space-y-5 p-6 sm:p-8 fade-in">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Quiz Title *</label>
            <input className="input" type="text" placeholder="e.g. Week 3 — Data Structures Test" value={title} onChange={e => setTitle(e.target.value)} required />
          </div>

          {/* Topic Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">Subject Topic *</label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {topics.map(t => (
                <button key={t.id} type="button" onClick={() => handleTopicSelect(t.topic_name)}
                  className={`p-3 rounded-xl text-xs font-semibold text-left border-2 transition-all flex items-center gap-2 ${
                    selectedTopic === t.topic_name
                      ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 shadow-xs'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                  }`}>
                  <span className="text-lg shrink-0">{t.icon || '📚'}</span>
                  <span className="truncate">{t.topic_name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Subtopic Selection */}
          {selectedTopic && (
            <div className="fade-in bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Subtopic <span className="text-slate-400 font-normal">(optional — narrows down questions)</span>
              </label>

              {availableSubtopics.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {availableSubtopics.map(sub => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => handleSubtopicSelect(sub.subtopic_name)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                        !useCustomSubtopic && selectedSubtopic === sub.subtopic_name
                          ? 'border-purple-600 bg-purple-100 text-purple-900 font-bold'
                          : 'border-slate-200 hover:border-slate-300 text-slate-600 bg-white'
                      }`}
                    >
                      {sub.subtopic_name}
                    </button>
                  ))}

                  {/* Custom subtopic chip */}
                  <button
                    type="button"
                    onClick={handleCustomToggle}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      useCustomSubtopic
                        ? 'border-amber-600 bg-amber-100 text-amber-900 font-bold'
                        : 'border-dashed border-slate-300 text-slate-500 bg-white hover:border-slate-400'
                    }`}
                  >
                    ✏️ Custom Focus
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
                  className="text-[11px] font-bold text-slate-400 hover:text-slate-600 mt-2 transition-colors"
                >
                  ✕ Clear subtopic (generate from entire subject)
                </button>
              )}
            </div>
          )}

          {/* Difficulty Selection */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-2">Difficulty Level *</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { level: 'Easy', icon: '🟢', desc: 'Basic fundamentals' },
                { level: 'Medium', icon: '🟡', desc: 'Intermediate' },
                { level: 'Hard', icon: '🔴', desc: 'Advanced challenge' },
              ].map(d => (
                <button key={d.level} type="button" onClick={() => setDifficulty(d.level)}
                  className={`p-3.5 rounded-xl text-center border-2 transition-all ${
                    difficulty === d.level ? 'border-amber-500 bg-amber-50/80 ring-2 ring-amber-500/20' : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
                  }`}>
                  <div className="text-xl mb-1">{d.icon}</div>
                  <div className="font-bold text-slate-900 text-xs">{d.level}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Timer */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">Exam Timer (minutes)</label>
            <input className="input w-36" type="number" min={5} max={120} value={timerMinutes} onChange={e => setTimerMinutes(Number(e.target.value))} />
          </div>

          {/* Summary Box */}
          {selectedTopic && (
            <div className="bg-indigo-50/70 border border-indigo-100 rounded-xl p-3.5 text-xs text-indigo-950 fade-in">
              📋 Generating <b className="text-indigo-900">20 {difficulty} MCQs</b> on{' '}
              <b className="text-indigo-900">{selectedTopic}</b>
              {finalSubtopic && <> → <b className="text-purple-900">{finalSubtopic}</b></>}
            </div>
          )}

          <button type="submit" disabled={generating} className="btn-primary w-full py-4 text-base font-extrabold shadow-lg shadow-indigo-600/20 disabled:shadow-none">
            {generating ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                Generating 20 questions with AI...
              </span>
            ) : '🤖 Generate & Save Quiz'}
          </button>
        </form>
      </div>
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
