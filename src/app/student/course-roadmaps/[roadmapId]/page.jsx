"use client"
import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import Navbar from '@/components/Navbar'
import StudentCourseRoadmap from '@/components/roadmap/StudentCourseRoadmap'
import {
  getCourseRoadmapById,
  getStudentRoadmapProgress,
  updateStepProgress,
} from '@/services/courseRoadmapService'

function StudentCourseRoadmapDetailContent() {
  const { roadmapId } = useParams()
  const { user } = useAuth()

  const [roadmap, setRoadmap] = useState(null)
  const [progressMap, setProgressMap] = useState({})
  const [loading, setLoading] = useState(true)
  const [togglingStepId, setTogglingStepId] = useState(null)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')

  useEffect(() => {
    if (!roadmapId || !user?.id) return
    async function loadRoadmapAndProgress() {
      setLoading(true)
      setError('')
      try {
        const rm = await getCourseRoadmapById(roadmapId)
        if (!rm || !rm.is_published) {
          setRoadmap(null)
          setLoading(false)
          return
        }
        setRoadmap(rm)

        const stepIds = (rm.roadmap_steps || []).map(s => s.id)
        const progress = await getStudentRoadmapProgress(user.id, stepIds)
        setProgressMap(progress || {})
      } catch (err) {
        setError(err.message || 'Failed to load roadmap details.')
      } finally {
        setLoading(false)
      }
    }
    loadRoadmapAndProgress()
  }, [roadmapId, user])

  async function handleToggleStepComplete(step, targetCompleted) {
    if (!user?.id || !step?.id) return
    setTogglingStepId(step.id)
    setError('')
    try {
      const updatedRow = await updateStepProgress({
        studentId: user.id,
        stepId: step.id,
        isCompleted: targetCompleted,
      })

      setProgressMap(prev => ({
        ...prev,
        [step.id]: updatedRow,
      }))

      setToast(
        targetCompleted
          ? `✅ "${step.title}" marked as completed!`
          : `↩️ "${step.title}" marked as pending.`
      )
      setTimeout(() => setToast(''), 3500)
    } catch (err) {
      setError(err.message || 'Failed to update step completion status.')
    } finally {
      setTogglingStepId(null)
    }
  }

  return (
    <div className="page-container min-h-screen">
      <Navbar />
      <div className="max-w-5xl mx-auto px-4 py-8">
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl p-3.5 mb-5 text-xs font-bold flex items-center justify-between fade-in">
            <span>⚠️ {error}</span>
            <button onClick={() => setError('')} className="ml-3">
              ✕
            </button>
          </div>
        )}

        {toast && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-3.5 mb-5 text-xs font-bold flex items-center justify-between fade-in">
            <span>{toast}</span>
            <button onClick={() => setToast('')} className="ml-3">
              ✕
            </button>
          </div>
        )}

        {loading ? (
          <div className="card bg-white border border-slate-200 p-20 text-center">
            <div className="w-10 h-10 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-400 text-xs">Loading course roadmap & your progress...</p>
          </div>
        ) : !roadmap ? (
          <div className="card bg-white border border-slate-200 p-16 text-center max-w-lg mx-auto">
            <p className="text-4xl mb-3">🔒</p>
            <h2 className="text-lg font-extrabold text-slate-900 mb-1">
              Roadmap Unavailable
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              This course roadmap does not exist or has not been published by the instructor yet.
            </p>
            <Link
              href="/student/course-roadmaps"
              className="btn-primary text-xs px-6 py-2.5 font-bold"
            >
              ← Back to Course Learning Roadmaps
            </Link>
          </div>
        ) : (
          <StudentCourseRoadmap
            roadmap={roadmap}
            progressMap={progressMap}
            onToggleStepComplete={handleToggleStepComplete}
            togglingStepId={togglingStepId}
          />
        )}
      </div>
    </div>
  )
}

export default function StudentCourseRoadmapDetailPage() {
  return (
    <ProtectedRoute role="student">
      <StudentCourseRoadmapDetailContent />
    </ProtectedRoute>
  )
}
