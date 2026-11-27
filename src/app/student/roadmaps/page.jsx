"use client"
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import { saveRoadmap, getRoadmapHistory } from '@/services/roadmapService'
import { generateRoadmapAI } from '@/lib/gemini'

function RoadmapsContent() {
  const { user } = useAuth()
  const router = useRouter()
  const [roadmaps, setRoadmaps] = useState([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [currentRoadmap, setCurrentRoadmap] = useState(null)
  const [quizData, setQuizData] = useState(null)
  const [manualTopic, setManualTopic] = useState('')
  const [error, setError] = useState('')
  const [activePhase, setActivePhase] = useState(0)

  useEffect(() => {
    if (!user) return
    loadRoadmaps()
    const saved = localStorage.getItem('roadmapData')
    if (saved) {
      const data = JSON.parse(saved)
      setQuizData(data)
      localStorage.removeItem('roadmapData')
      handleGenerate(data)
    }
  }, [user])

  async function loadRoadmaps() {
    const data = await getRoadmapHistory(user.id)
    setRoadmaps(data)
    setLoading(false)
  }

  async function handleGenerate(data = null) {
    const d = data || quizData
    const subject = d?.subject || manualTopic
    const field = d?.field || 'General'
    if (!subject) { setError('Please enter a topic or subject name.'); return }

    setError('')
    setGenerating(true)
    try {
      const result = await generateRoadmapAI(
        subject, field, d?.weakAreas || [], d?.strongAreas || [],
        d?.score || 0, d?.difficulty || 'Medium'
      )
      setCurrentRoadmap(result)
      setActivePhase(0)

      await saveRoadmap(user.id, {
        ...result, subject, field,
        score: d?.score || 0,
        weakAreas: d?.weakAreas || [],
        strongAreas: d?.strongAreas || [],
      })
      await loadRoadmaps()
    } catch (err) {
      setError(err.message || 'Failed to generate study plan.')
    }
    setGenerating(false)
  }

  const getResourceTypeLabel = (type) => ({
    youtube: 'Video',
    article: 'Article',
    docs: 'Documentation',
    practice: 'Exercise'
  }[type] || 'Resource')

  if (generating) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="flex items-center justify-center py-20 px-4">
        <div className="card max-w-md w-full text-center py-10 px-6 border border-slate-200 bg-white rounded-lg">
          <div className="w-9 h-9 border-2 border-slate-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-lg font-bold text-slate-900 mb-1">Building Your Study Plan</h2>
          <p className="text-xs text-slate-500 mb-4">Analyzing performance metrics and organizing study phases...</p>

          {quizData?.weakAreas?.length > 0 && (
            <div className="mt-3 space-y-1.5 text-left max-w-sm mx-auto">
              <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Targeting Weak Areas:</p>
              {quizData.weakAreas.slice(0, 3).map((a, i) => (
                <div key={i} className="bg-red-50 border border-red-200 rounded-md px-3 py-1.5 text-xs text-red-800 flex justify-between font-medium">
                  <span>{a.name}</span>
                  <span className="font-bold">{a.percentage}%</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )

  if (currentRoadmap) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="card mb-5 border border-slate-200 bg-white p-6 rounded-lg">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            Personalized Study Plan
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">{currentRoadmap.title}</h1>
          <p className="text-slate-600 text-xs sm:text-sm mb-4 leading-relaxed">{currentRoadmap.summary}</p>
          {currentRoadmap.focusMessage && (
            <div className="bg-amber-50 border border-amber-200 rounded-md p-3.5">
              <p className="text-amber-900 text-xs sm:text-sm"><strong>Key Focus:</strong> {currentRoadmap.focusMessage}</p>
            </div>
          )}
        </div>

        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          {currentRoadmap.phases?.map((p, i) => (
            <button
              key={i}
              onClick={() => setActivePhase(i)}
              className={`shrink-0 px-4 py-2 rounded-md text-xs font-semibold border transition-colors ${
                activePhase === i
                  ? 'border-emerald-700 bg-blue-600 text-white'
                  : 'border-slate-200 text-slate-700 hover:border-slate-300 bg-white'
              }`}
            >
              Phase {p.phase} ({p.priority || 'normal'})
            </button>
          ))}
        </div>

        {currentRoadmap.phases?.[activePhase] && (() => {
          const phase = currentRoadmap.phases[activePhase]
          return (
            <div className="card mb-5 border border-slate-200 bg-white p-6 rounded-lg">
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{phase.title}</h2>
                  <p className="text-slate-500 text-xs">Estimated Duration: {phase.duration}</p>
                </div>
                <span className={`badge ${
                  phase.priority === 'high' ? 'badge-danger' : phase.priority === 'medium' ? 'badge-admin' : 'badge-success'
                }`}>{phase.priority?.toUpperCase()} PRIORITY</span>
              </div>

              <div className="space-y-3 mb-5">
                {phase.topics?.map((t, j) => (
                  <div key={j} className={`rounded-md p-4 border ${t.isWeak ? 'bg-red-50/40 border-red-200' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-xs sm:text-sm text-slate-900">{t.name}</h3>
                      {t.isWeak && <span className="text-[10px] font-semibold bg-red-100 text-red-800 px-2 py-0.5 rounded border border-red-200">Priority Review</span>}
                    </div>
                    <p className="text-slate-600 text-xs mb-2 leading-relaxed">{t.description}</p>
                    {t.tips?.map((tip, k) => (
                      <p key={k} className="text-xs text-slate-700 font-medium mt-1">Study Tip: {tip}</p>
                    ))}
                  </div>
                ))}
              </div>

              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">Recommended Resources</h3>
              <div className="space-y-2">
                {phase.resources?.map((r, j) => {
                  const isYouTube = r.type === 'youtube' || (r.url && (r.url.includes('youtube.com') || r.url.includes('youtu.be')))
                  const safeUrl = isYouTube
                    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(r.title + ' ' + (currentRoadmap.subject || ''))}`
                    : r.url

                  return (
                    <a
                      key={j}
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-start justify-between gap-3 bg-slate-50 hover:bg-emerald-50/40 rounded-md p-3 border border-slate-200 hover:border-emerald-300 transition-colors"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-0.5">
                          <span className="text-[10px] font-semibold uppercase tracking-wider bg-white border border-slate-200 text-slate-600 px-1.5 py-0.5 rounded">
                            {getResourceTypeLabel(r.type)}
                          </span>
                          <p className="font-semibold text-xs sm:text-sm text-emerald-700">{r.title}</p>
                        </div>
                        <p className="text-xs text-slate-500">{r.description}</p>
                      </div>
                      <span className="text-emerald-700 text-xs font-semibold shrink-0">Open</span>
                    </a>
                  )
                })}
              </div>
            </div>
          )
        })()}

        {currentRoadmap.dailyPlan && (
          <div className="card mb-5 border border-slate-200 bg-white p-6 rounded-lg">
            <h2 className="text-base font-bold text-slate-900 mb-1">
              Suggested Daily Study Schedule
            </h2>
            <p className="text-slate-500 text-xs mb-4">Recommended daily commitment: <span className="font-semibold text-slate-800">{currentRoadmap.dailyPlan.studyTime}</span></p>
            <div className="space-y-2">
              {currentRoadmap.dailyPlan.schedule?.map((item, i) => (
                <div key={i} className="flex gap-3 bg-slate-50 rounded-md p-3 border border-slate-200">
                  <span className="bg-white text-slate-800 text-xs font-semibold px-2.5 py-1 rounded shrink-0 border border-slate-200">{item.day}</span>
                  <p className="text-xs text-slate-700 font-medium self-center">{item.task}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {currentRoadmap.motivationalTip && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-md p-4 mb-5">
            <p className="text-emerald-950 text-xs sm:text-sm"><strong>Advisor Note:</strong> {currentRoadmap.motivationalTip}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => router.push('/student/practice')} className="btn-primary py-3 text-sm font-semibold">Practice Quiz</button>
          <button onClick={() => { setCurrentRoadmap(null); setQuizData(null) }} className="btn-secondary py-3 text-sm font-semibold">Create Another Plan</button>
        </div>
      </main>
    </div>
  )

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <main className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-600 mb-1">
            Study Planner
          </p>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Personalized Study Plans</h1>
          <p className="text-slate-600 text-sm mt-1">Generate structured multi-phase study plans based on your quiz results or target subject.</p>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-md p-3 mb-4 text-xs font-medium">
            {error}
          </div>
        )}

        <div className="card mb-6 border border-slate-200 bg-white p-6 rounded-lg">
          <div className="bg-slate-50 border border-slate-200 rounded-md p-3.5 mb-4">
            <p className="text-slate-700 text-xs sm:text-sm"><strong>Note:</strong> Completing a practice quiz first allows the study planner to target weak subtopics automatically.</p>
          </div>

          <label className="block text-xs font-semibold text-slate-700 mb-1.5">Topic or Subject Name</label>
          <input
            type="text"
            placeholder="e.g. Data Structures, Operating Systems, Organic Chemistry"
            value={manualTopic}
            onChange={e => setManualTopic(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleGenerate()}
            className="input mb-3.5"
          />
          <button
            onClick={() => handleGenerate()}
            disabled={!manualTopic}
            className="btn-primary w-full py-3 text-sm font-semibold"
          >
            Generate Study Plan
          </button>
        </div>

        {roadmaps.length > 0 && (
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">
              Saved Study Plans ({roadmaps.length})
            </h2>
            <div className="space-y-2.5">
              {roadmaps.map((rm) => (
                <button
                  key={rm.id}
                  onClick={() => setCurrentRoadmap(rm)}
                  className="w-full card-hover text-left bg-white border border-slate-200 p-4 rounded-lg flex items-center justify-between"
                >
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">{rm.title || rm.subject}</h3>
                    <p className="text-slate-500 text-xs mt-0.5">
                      {rm.subject} | Diagnostic Score: {rm.score}% | {new Date(rm.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="text-emerald-700 text-xs font-semibold">Open Plan</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

export default function Roadmaps() {
  return (
    <ProtectedRoute role="student">
      <RoadmapsContent />
    </ProtectedRoute>
  )
}
