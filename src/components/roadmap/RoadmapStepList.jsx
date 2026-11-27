"use client"
import { useState } from 'react'
import YouTubePlayer from './YouTubePlayer'
import RoadmapStepForm from './RoadmapStepForm'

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
      <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
        <p className="text-sm font-bold text-slate-800">No learning steps added yet</p>
        <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
          Use the form below to add ordered lessons and optional embedded YouTube videos.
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
              submitLabel="Update Step"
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
            className="bg-white border border-slate-200 rounded-lg p-4 transition-colors duration-150 hover:border-slate-300"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="w-7 h-7 rounded bg-slate-100 border border-slate-200 text-slate-800 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                  {index + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-semibold text-slate-500">
                      Lesson {index + 1}
                    </span>
                    {step.youtube_url ? (
                      <span className="text-[11px] font-medium text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Video Attached
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded">
                        Reading Lesson
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm sm:text-base mt-0.5">
                    {step.title}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 whitespace-pre-line leading-relaxed">
                    {step.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap shrink-0 self-end sm:self-start">
                <button
                  type="button"
                  disabled={index === 0 || reordering}
                  onClick={() => onMoveStep(index, -1)}
                  title="Move step up"
                  className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  Up
                </button>
                <button
                  type="button"
                  disabled={index === steps.length - 1 || reordering}
                  onClick={() => onMoveStep(index, 1)}
                  title="Move step down"
                  className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold disabled:opacity-35 disabled:cursor-not-allowed"
                >
                  Down
                </button>

                {step.youtube_url && (
                  <button
                    type="button"
                    onClick={() => toggleVideoPreview(stepKey)}
                    className="text-xs px-2.5 py-1 rounded bg-emerald-50 text-emerald-800 hover:bg-emerald-100 font-medium border border-emerald-200"
                  >
                    {showVideo ? 'Hide Video' : 'Preview Video'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setEditingStepId(stepKey)}
                  className="text-xs px-2.5 py-1 rounded bg-white text-slate-700 hover:bg-slate-50 font-medium border border-slate-300"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteStep(step, index)}
                  className="text-xs px-2.5 py-1 rounded bg-red-50 text-red-700 hover:bg-red-100 font-medium border border-red-200"
                >
                  Delete
                </button>
              </div>
            </div>

            {step.youtube_url && showVideo && (
              <div className="mt-4 pt-3.5 border-t border-slate-200">
                <YouTubePlayer url={step.youtube_url} title={step.title} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
