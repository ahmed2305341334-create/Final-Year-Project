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
    // Check for quiz-triggered roadmap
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
    if (!subject) { setError('⚠️ Please enter a topic!'); return }

    setError('')
    setGenerating(true)
    try {
      const result = await generateRoadmapAI(
        subject, field, d?.weakAreas || [], d?.strongAreas || [],
        d?.score || 0, d?.difficulty || 'Medium'
      )
      setCurrentRoadmap(result)
      setActivePhase(0)

      // Save to Supabase
      await saveRoadmap(user.id, {
        ...result, subject, field,
        score: d?.score || 0,
        weakAreas: d?.weakAreas || [],
        strongAreas: d?.strongAreas || [],
      })
      await loadRoadmaps()
    } catch (err) {
      setError(`❌ ${err.message}`)
    }
    setGenerating(false)
  }

  const getIcon = (type) => ({ youtube: '▶️', article: '📄', docs: '📚', practice: '💻' }[type] || '🔗')

  // Loading Screen
  if (generating) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="flex items-center justify-center py-20 px-4">
        <div className="card max-w-md w-full text-center py-12 border border-slate-200 shadow-md fade-in bg-white">
          <div className="text-6xl mb-4 float">🗺️</div>
          <h2 className="text-xl font-extrabold text-slate-900 mb-2">Building Your AI Roadmap...</h2>
          <p className="text-xs text-slate-500 mb-4">Analyzing performance metrics & curating learning steps</p>
          
          {quizData?.weakAreas?.length > 0 && (
            <div className="mt-3 space-y-1.5 text-left max-w-sm mx-auto">
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Targeting Weak Areas:</p>
              {quizData.weakAreas.slice(0, 3).map((a, i) => (
                <div key={i} className="bg-rose-50 border border-rose-200/80 rounded-xl px-3 py-1.5 text-xs text-rose-800 flex justify-between font-medium">
                  <span>📉 {a.name}</span>
                  <span className="font-bold">{a.percentage}%</span>
                </div>
              ))}
            </div>
          )}
          
          <div className="mt-6 flex justify-center gap-2">
            {[0,1,2,3].map(i => (
              <div key={i} className="w-2.5 h-2.5 bg-indigo-600 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  )

  // View Roadmap Detail
  if (currentRoadmap) return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Header Card */}
        <div className="card mb-5 fade-in border border-slate-200 shadow-xs bg-white">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
              Personalized Plan
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 mb-2">🗺️ {currentRoadmap.title}</h1>
          <p className="text-slate-600 text-xs sm:text-sm mb-4 leading-relaxed">{currentRoadmap.summary}</p>
          {currentRoadmap.focusMessage && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5">
              <p className="text-amber-900 text-xs sm:text-sm">⚡ <b>Key Focus:</b> {currentRoadmap.focusMessage}</p>
            </div>
          )}
        </div>

        {/* Phase Tabs */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
          {currentRoadmap.phases?.map((p, i) => (
            <button key={i} onClick={() => setActivePhase(i)}
              className={`shrink-0 px-4 py-2 rounded-xl text-xs font-bold border-2 transition-all ${
                activePhase === i 
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-900 shadow-xs' 
                  : 'border-slate-200 text-slate-600 hover:border-slate-300 bg-white'
              }`}>
              Phase {p.phase} {p.priority === 'high' ? '🔴' : p.priority === 'medium' ? '🟡' : '🟢'}
            </button>
          ))}
        </div>

        {/* Phase Detail */}
        {currentRoadmap.phases?.[activePhase] && (() => {
          const phase = currentRoadmap.phases[activePhase]
          return (
            <div className={`card mb-5 border-l-4 bg-white shadow-xs ${
              phase.priority === 'high' ? 'border-l-rose-500' : phase.priority === 'medium' ? 'border-l-amber-500' : 'border-l-emerald-500'
            }`}>
              <div className="flex justify-between items-center mb-4 pb-3 border-b border-slate-100">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">{phase.title}</h2>
                  <p className="text-slate-500 text-xs font-medium">⏱️ Estimated Duration: {phase.duration}</p>
                </div>
                <span className={`badge ${
                  phase.priority === 'high' ? 'badge-danger' : phase.priority === 'medium' ? 'badge-admin' : 'badge-success'
                }`}>{phase.priority?.toUpperCase()} PRIORITY</span>
              </div>

              {/* Topics */}
              <div className="space-y-3 mb-5">
                {phase.topics?.map((t, j) => (
                  <div key={j} className={`rounded-xl p-4 border ${t.isWeak ? 'bg-rose-50/50 border-rose-200' : 'bg-slate-50 border-slate-200'}`}>
                    <div className="flex items-center gap-2 mb-1">
                      <span>{t.isWeak ? '📉' : '📖'}</span>
                      <h3 className="font-bold text-xs sm:text-sm text-slate-900">{t.name}</h3>
                      {t.isWeak && <span className="text-[10px] font-bold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full border border-rose-200">Weak Area Target</span>}
                    </div>
                    <p className="text-slate-600 text-xs mb-2 leading-relaxed">{t.description}</p>
                    {t.tips?.map((tip, k) => (
                      <p key={k} className="text-xs text-amber-800 font-medium mt-1">💡 {tip}</p>
                    ))}
                  </div>
                ))}
              </div>

              {/* Resources */}
              <h3 className="font-bold text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">📚 Recommended Resources</h3>
              <div className="space-y-2">
                {phase.resources?.map((r, j) => {
                  const isYouTube = r.type === 'youtube' || (r.url && (r.url.includes('youtube.com') || r.url.includes('youtu.be')))
                  const safeUrl = isYouTube 
                    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(r.title + ' ' + (currentRoadmap.subject || ''))}`
                    : r.url

                  return (
                    <a key={j} href={safeUrl} target="_blank" rel="noopener noreferrer"
                      className="flex items-start gap-3 bg-slate-50 hover:bg-indigo-50/50 rounded-xl p-3 border border-slate-200 hover:border-indigo-200 transition-all">
                      <span className="text-xl">{getIcon(r.type)}</span>
                      <div className="flex-1">
                        <p className="font-bold text-xs sm:text-sm text-indigo-700">{r.title}</p>
                        <p className="text-xs text-slate-500">{r.description}</p>
                      </div>
                      <span className="text-slate-400 text-xs">↗</span>
                    </a>
                  )
                })}
              </div>
            </div>
          )
        })()}

        {/* Daily Study Schedule */}
        {currentRoadmap.dailyPlan && (
          <div className="card mb-5 border border-slate-200 bg-white shadow-xs">
            <h2 className="text-base font-bold text-slate-900 mb-1 flex items-center gap-2">
              <span>📅</span> Suggested Daily Study Plan
            </h2>
            <p className="text-slate-500 text-xs mb-4">⏰ Recommended daily commitment: <span className="font-semibold text-slate-700">{currentRoadmap.dailyPlan.studyTime}</span></p>
            <div className="space-y-2">
              {currentRoadmap.dailyPlan.schedule?.map((item, i) => (
                <div key={i} className="flex gap-3 bg-slate-50 rounded-xl p-3 border border-slate-100">
                  <span className="bg-purple-100 text-purple-700 text-xs font-bold px-2.5 py-1 rounded-lg shrink-0 border border-purple-200">{item.day}</span>
                  <p className="text-xs text-slate-700 font-medium">{item.task}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Motivational Tip */}
        {currentRoadmap.motivationalTip && (
          <div className="bg-indigo-50 border border-indigo-200/80 rounded-2xl p-4 mb-5">
            <p className="text-indigo-950 text-xs sm:text-sm">✨ <b>Note:</b> {currentRoadmap.motivationalTip}</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <button onClick={() => router.push('/student/practice')} className="btn-primary py-3 text-sm font-bold">🧠 Practice Quiz</button>
          <button onClick={() => { setCurrentRoadmap(null); setQuizData(null) }} className="btn-secondary py-3 text-sm font-bold">🔄 Create Another Roadmap</button>
        </div>
      </div>
    </div>
  )

  // Main Roadmap Hub
  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-3xl mx-auto px-4 py-8">
        <div className="mb-6 fade-in">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-bold uppercase tracking-widest text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full border border-purple-100">
              AI Study Planner
            </span>
          </div>
          <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">🗺️ Learning Roadmaps</h1>
          <p className="text-slate-500 text-sm mt-1">AI-generated step-by-step improvement plans with curated study material</p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3 mb-4 text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Generator Card */}
        <div className="card mb-6 fade-in border border-slate-200 bg-white shadow-xs p-6">
          <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3.5 mb-4">
            <p className="text-indigo-900 text-xs sm:text-sm">💡 <b>Pro-Tip:</b> Taking a practice quiz first allows the AI to personalize your roadmap directly targeting your weak subtopics!</p>
          </div>
          
          <label className="block text-xs font-bold text-slate-700 mb-1.5">Enter a Topic or Subject Name</label>
          <input 
            type="text" 
            placeholder="e.g. Data Structures, React.js, Organic Chemistry..."
            value={manualTopic} 
            onChange={e => setManualTopic(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleGenerate()}
            className="input mb-3.5" 
          />
          <button 
            onClick={() => handleGenerate()} 
            disabled={!manualTopic}
            className="btn-purple w-full py-3.5 text-sm font-extrabold shadow-md shadow-purple-600/20 disabled:shadow-none"
          >
            🚀 Generate AI Roadmap
          </button>
        </div>

        {/* Previous Roadmaps */}
        {roadmaps.length > 0 && (
          <div className="fade-in">
            <h2 className="text-base font-bold text-slate-900 mb-3.5 flex items-center gap-2">
              <span>📚</span> Your Saved Roadmaps ({roadmaps.length})
            </h2>
            <div className="space-y-3 stagger">
              {roadmaps.map((rm) => (
                <button 
                  key={rm.id} 
                  onClick={() => setCurrentRoadmap(rm)}
                  className="w-full card-hover text-left bg-white border border-slate-200 p-4 rounded-2xl flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-lg">
                      🗺️
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-sm">{rm.title || rm.subject}</h3>
                      <p className="text-slate-500 text-xs">
                        {rm.subject} • Score: {rm.score}% • {new Date(rm.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <span className="text-slate-400 text-sm font-bold">→</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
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
