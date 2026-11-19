"use client"
import { useState } from 'react'
import YouTubePlayer from './YouTubePlayer'
import RoadmapStepForm from './RoadmapStepForm'

/**
 * Displays the ordered list of learning steps inside the Teacher Roadmap Builder.
 * Supports step reordering (Move Up / Move Down), inline editing, embedded video preview, and step deletion.
 */
export default function RoadmapStepList({
  steps = [],
  onUpdateStep,
  onDeleteStep,
  onMoveStep,
  reordering = false,
  savingStepId = null,
}) {
  const [editingStepId, setEditingStepId] = useState(null)
  const [expandedVideoIds, setExpandedVideoIds] = useState({})

  function toggleVideoPreview(stepId) {
    setExpandedVideoIds(prev => ({
      ...prev,
      [stepId]: !prev[stepId],
    }))
  }

  if (!steps || steps.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center">
        <div className="w-12 h-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-2xl mx-auto mb-2.5">
          📑
        </div>
        <p className="text-sm font-bold text-slate-800">No learning steps added yet</p>
        <p className="text-xs text-slate-500 mt-0.5 max-w-md mx-auto">
          Click <b>&ldquo;+ Add Learning Step&rdquo;</b> below to create ordered lessons with optional embedded YouTube videos.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {steps.map((step, index) => {
        const stepKey = step.id || `draft-step-${index}`
        const isEditing = editingStepId === stepKey
        const showVideo = Boolean(expandedVideoIds[stepKey])

        if (isEditing) {
          return (
            <RoadmapStepForm
              key={stepKey}
              initialStep={step}
              stepNumber={index + 1}
              saving={savingStepId === stepKey}
              submitLabel="✓ Update Step"
              onCancel={() => setEditingStepId(null)}
              onSave={async updatedFields => {
                await onUpdateStep(step, index, updatedFields)
                setEditingStepId(null)
              }}
            />
          )
        }

        return (
          <div
            key={stepKey}
            className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-2xs transition-all hover:border-slate-300"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              {/* Step Number + Content */}
              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-full border border-indigo-100">
                      Step {index + 1}
                    </span>
                    {step.youtube_url ? (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        🎬 Embedded Video Attached
                      </span>
                    ) : (
                      <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full">
                        📄 Text Lesson
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm sm:text-base mt-1">
                    {step.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 whitespace-pre-line leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>

              {/* Step Controls: Reorder Up/Down, Preview Video, Edit, Delete */}
              <div className="flex items-center gap-1.5 flex-wrap shrink-0 self-end sm:self-start">
                <button
                  type="button"
                  disabled={index === 0 || reordering}
                  onClick={() => onMoveStep(index, -1)}
                  title="Move Step Up"
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  ↑
                </button>
                <button
                  type="button"
                  disabled={index === steps.length - 1 || reordering}
                  onClick={() => onMoveStep(index, 1)}
                  title="Move Step Down"
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-extrabold disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center"
                >
                  ↓
                </button>

                {step.youtube_url && (
                  <button
                    type="button"
                    onClick={() => toggleVideoPreview(stepKey)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-bold border border-emerald-200 transition-all"
                  >
                    {showVideo ? 'Hide Video' : '▶️ Preview Video'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setEditingStepId(stepKey)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 font-bold border border-indigo-200 transition-all"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteStep(step, index)}
                  className="text-xs px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold border border-rose-200 transition-all"
                >
                  Delete
                </button>
              </div>
            </div>

            {/* Embedded Video Preview */}
            {step.youtube_url && showVideo && (
              <div className="mt-4 pt-3.5 border-t border-slate-100 fade-in">
                <YouTubePlayer url={step.youtube_url} title={step.title} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
