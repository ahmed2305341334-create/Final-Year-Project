"use client"
import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import { useQuizTimer } from '@/hooks/useQuizTimer'
import RoleGate from '@/components/RoleGate'
import Navbar from '@/components/Navbar'
import LoadingScreen from '@/components/LoadingScreen'

import TopicSelector from '@/components/quiz/TopicSelector'
import SubtopicSelector from '@/components/quiz/SubtopicSelector'
import DifficultySelector from '@/components/quiz/DifficultySelector'
import QuizCard from '@/components/quiz/QuizCard'
import Timer from '@/components/quiz/Timer'
import ResultCard from '@/components/quiz/ResultCard'
import QuizReview from '@/components/quiz/QuizReview'

import { getTopics } from '@/services/topicService'
import { saveQuizAttempt } from '@/services/attemptService'
import { generateFullQuiz } from '@/lib/gemini'

import { calculatePercentage } from '@/lib/utils'
import { ROLES } from '@/constants/roles'
import { QUIZ_TYPES } from '@/constants/quizTypes'

function PracticeContent() {
  const { user } = useAuth()
  const router = useRouter()
  const topRef = useRef(null)

  const [step, setStep] = useState('setup')
  const [topics, setTopics] = useState([])
  const [selectedTopic, setSelectedTopic] = useState(null)
  const [selectedSubtopic, setSelectedSubtopic] = useState('')
  const [difficulty, setDifficulty] = useState('')
  const [questions, setQuestions] = useState([])
  const [answers, setAnswers] = useState({})
  const [results, setResults] = useState(null)
  const [error, setError] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [loadingTopics, setLoadingTopics] = useState(true)

  const submitRef = useRef(false)

  const { timeLeft, isActive, resetTimer, stopTimer } = useQuizTimer(
    20 * 60,
    () => { if (!submitRef.current) submitQuiz(true) },
    false
  )

  useEffect(() => {
    async function load() {
      try {
        const data = await getTopics()
        setTopics(data || [])
      } catch (err) {
        console.error('Failed to load topics:', err)
      } finally {
        setLoadingTopics(false)
      }
    }
    load()
  }, [])

  const generateQuiz = async () => {
    if (!selectedTopic || !selectedSubtopic || !difficulty) {
      setError('Please select a subject topic, subtopic, and difficulty level.')
      return
    }
    setError('')
    setStep('loading')

    try {
      const parsed = await generateFullQuiz(selectedTopic.topic_name, selectedSubtopic, difficulty)
      if (!Array.isArray(parsed) || parsed.length < 3) {
        throw new Error('Not enough questions returned.')
      }

      setQuestions(parsed)
      setAnswers({})
      setSubmitted(false)
      submitRef.current = false
      setStep('quiz')
      resetTimer(20 * 60)
      setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    } catch (err) {
      console.error(err)
      setError(`Failed to generate quiz: ${err.message}. Please try again or select another subtopic.`)
      setStep('setup')
    }
  }

  const submitQuiz = async (autoSubmit = false) => {
    if (submitRef.current) return
    submitRef.current = true
    setSubmitted(true)
    stopTimer()

    let score = 0
    const subtopicMap = {}

    questions.forEach((q, i) => {
      const st = q.subtopic || selectedSubtopic
      if (!subtopicMap[st]) subtopicMap[st] = { correct: 0, total: 0 }
      subtopicMap[st].total++
      if (answers[i] === q.answer) {
        score++
        subtopicMap[st].correct++
      }
    })

    const subtopicResults = Object.entries(subtopicMap).map(([name, d]) => ({
      name,
      correct: d.correct,
      total: d.total,
      percentage: calculatePercentage(d.correct, d.total),
    })).sort((a, b) => b.percentage - a.percentage)

    const strongAreas = subtopicResults.filter(s => s.percentage >= 70)
    const weakAreas = subtopicResults.filter(s => s.percentage < 70)
    const timeTaken = 20 * 60 - timeLeft
    const percentage = calculatePercentage(score, questions.length)

    const quizResult = {
      topic: selectedTopic.topic_name,
      subtopic: selectedSubtopic,
      difficulty,
      score,
      total: questions.length,
      percentage,
      strongAreas,
      weakAreas,
      timeTaken,
      autoSubmit,
      answers,
      questions,
      quizType: QUIZ_TYPES.SELF_PRACTICE,
      studentId: user?.id,
    }

    try {
      const saved = await saveQuizAttempt(quizResult)
      setResults({ ...quizResult, id: saved?.id })
    } catch (err) {
      console.error('Failed to save attempt:', err)
      setResults(quizResult)
    }

    setStep('results')
    setTimeout(() => topRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
  }

  if (step === 'setup') return (
    <div className="page-container min-h-screen" ref={topRef}>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="flex bg-slate-100 p-1 rounded-md mb-6 gap-1 border border-slate-200">
          <button className="flex-1 py-2.5 rounded text-xs font-semibold bg-white text-slate-900 shadow-xs">
            Topic Practice
          </button>
          <Link
            href="/student/notes-quiz"
            className="flex-1 py-2.5 rounded text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors flex items-center justify-center gap-2"
          >
            <span>Generate from Notes or PDF</span>
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] px-1.5 py-0.5 rounded font-semibold">PDF</span>
          </Link>
        </div>

        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            Curriculum Assessment
          </p>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Topic Practice Quiz</h1>
          <p className="text-slate-600 text-sm mt-1">Select a subject, subtopic, and difficulty level to begin a 20-question timed session.</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3 mb-5 text-xs font-medium flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError('')} className="text-red-500 hover:text-red-700 font-semibold ml-2">Close</button>
          </div>
        )}

        {loadingTopics ? (
          <div className="text-center py-12 card bg-white border border-slate-200">
            <div className="w-7 h-7 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-xs text-slate-500">Loading curriculum subjects...</p>
          </div>
        ) : (
          <>
            <TopicSelector
              topics={topics}
              selectedTopic={selectedTopic}
              onSelect={(t) => { setSelectedTopic(t); setSelectedSubtopic('') }}
            />
            <SubtopicSelector
              selectedTopic={selectedTopic}
              selectedSubtopic={selectedSubtopic}
              onSelect={setSelectedSubtopic}
            />
            {selectedSubtopic && (
              <DifficultySelector
                difficulty={difficulty}
                onSelect={setDifficulty}
              />
            )}

            <button
              onClick={generateQuiz}
              disabled={!selectedTopic || !selectedSubtopic || !difficulty}
              className="btn-primary w-full py-3.5 text-sm font-semibold mb-3 mt-4"
            >
              Start Practice Quiz (20 Questions)
            </button>
          </>
        )}
      </main>
    </div>
  )

  if (step === 'loading') return <LoadingScreen message={`Preparing 20 ${difficulty} questions on ${selectedSubtopic}...`} />

  if (step === 'quiz') return (
    <div className="min-h-screen bg-slate-50" ref={topRef}>
      <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-3 flex justify-between items-center">
          <div>
            <p className="font-semibold text-slate-900 text-sm">{selectedSubtopic}</p>
            <p className="text-xs text-slate-500">{Object.keys(answers).length} of {questions.length} answered</p>
          </div>
          <Timer timeLeft={timeLeft} />
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-4 space-y-4 pb-28 pt-6">
        {questions.map((q, i) => (
          <QuizCard
            key={i}
            question={q}
            index={i}
            total={questions.length}
            selectedAnswer={answers[i]}
            onAnswer={(ans) => setAnswers(prev => ({ ...prev, [i]: ans }))}
          />
        ))}
      </main>

      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 z-50">
        <div className="max-w-3xl mx-auto flex items-center justify-between">
          <p className="text-xs sm:text-sm font-medium text-slate-600">
            {Object.keys(answers).length === questions.length
              ? 'All questions answered.'
              : `${questions.length - Object.keys(answers).length} questions remaining`}
          </p>
          <button
            onClick={() => submitQuiz(false)}
            className="btn-primary px-6 py-2.5 text-sm font-semibold"
          >
            Submit Quiz
          </button>
        </div>
      </div>
    </div>
  )

  if (step === 'results') return (
    <div className="page-container min-h-screen" ref={topRef}>
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8 pb-20">
        <ResultCard results={results} />
        <QuizReview questions={questions} answers={answers} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6">
          <button
            onClick={() => {
              localStorage.setItem('roadmapData', JSON.stringify({
                subject: selectedSubtopic || selectedTopic.topic_name,
                field: selectedTopic.topic_name,
                difficulty,
                score: results.percentage,
                weakAreas: results.weakAreas || [],
                strongAreas: results.strongAreas || [],
              }))
              router.push('/student/roadmaps')
            }}
            className="btn-primary py-3 text-sm font-semibold"
          >
            Build Study Plan
          </button>
          <button onClick={() => { setStep('setup'); setAnswers({}); setQuestions([]) }} className="btn-secondary py-3 text-sm font-semibold">
            New Practice Quiz
          </button>
          <button onClick={() => router.push('/student/dashboard')} className="btn-secondary py-3 text-sm font-semibold">
            Back to Dashboard
          </button>
        </div>
      </main>
    </div>
  )

  return null
}

export default function PracticeQuiz() {
  return (
    <RoleGate role={ROLES.STUDENT}>
      <PracticeContent />
    </RoleGate>
  )
}
