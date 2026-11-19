"use client"
import { useState, useEffect } from 'react'
import Link from 'next/link'
import RoadmapProgressBar from './RoadmapProgressBar'
import YouTubePlayer from './YouTubePlayer'

/**
 * Reusable Student Course Roadmap detail view component.
 * Displays roadmap header, course metadata, live progress bar, ordered learning steps,
 * embedded YouTube video player inside the lesson card, and per-step completion toggling.
 */
export default function StudentCourseRoadmap({
  roadmap,
  progressMap = {},
  onToggleStepComplete,
  togglingStepId = null,
}) {
  const steps = roadmap?.roadmap_steps || []
  const [activeStepIndex, setActiveStepIndex] = useState(0)

  // Default to the first incomplete step when roadmap loads
  useEffect(() => {
    if (!steps.length) return
    const firstIncompleteIdx = steps.findIndex(s => !progressMap[s.id]?.is_completed)
    setActiveStepIndex(firstIncompleteIdx >= 0 ? firstIncompleteIdx : 0)
  }, [roadmap?.id])

  if (!roadmap) return null

  const totalSteps = steps.length
  const completedSteps = steps.filter(s => Boolean(progressMap[s.id]?.is_completed)).length
  const activeStep = steps[activeStepIndex] || null
  const isActiveStepCompleted = activeStep ? Boolean(progressMap[activeStep.id]?.is_completed) : false

  return (
    <div className="space-y-6">
      {/* Top Back Link */}
      <div className="flex items-center justify-between">
        <Link
          href="/student/course-roadmaps"
          className="text-xs font-bold text-slate-500 hover:text-indigo-600 transition-colors inline-flex items-center gap-1.5"
        >
          ← Back to Course Learning Roadmaps
        </Link>
        {roadmap.courses?.course_name && (
          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
            {roadmap.courses.icon || '🎓'} {roadmap.courses.course_name}
            {roadmap.courses.course_code ? ` • ${roadmap.courses.course_code}` : ''}
          </span>
        )}
      </div>

      {/* Roadmap Overview & Progress Card */}
      <div className="card bg-white border border-slate-200 shadow-xs p-6 sm:p-8 space-y-5 fade-in">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1.5">
            <span className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-600 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-100">
              Instructor Course Roadmap
            </span>
            {roadmap.profiles?.name && (
              <span className="text-xs text-slate-500 font-medium">
                👩‍🏫 Created by <b className="text-slate-700">{roadmap.profiles.name}</b>
              </span>
            )}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {roadmap.title}
          </h1>
          {roadmap.description && (
            <p className="text-slate-600 text-xs sm:text-sm mt-2 leading-relaxed whitespace-pre-line">
              {roadmap.description}
            </p>
          )}
        </div>

        {/* Live Progress Bar */}
        <RoadmapProgressBar totalSteps={totalSteps} completedSteps={completedSteps} />
      </div>

      {totalSteps === 0 ? (
        <div className="card bg-white border border-slate-200 p-12 text-center">
          <p className="text-3xl mb-2">📭</p>
          <h3 className="text-base font-bold text-slate-900">No steps in this roadmap yet</h3>
          <p className="text-xs text-slate-500 mt-1">
            The instructor has not added lessons to this roadmap yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Ordered Learning Steps List */}
          <div className="lg:col-span-5 card bg-white border border-slate-200 shadow-xs p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
              <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <span>📋</span> Learning Steps ({completedSteps}/{totalSteps})
              </h2>
              <span className="text-[11px] font-semibold text-slate-400">
                Click a step to open
              </span>
            </div>

            <div className="space-y-2">
              {steps.map((step, index) => {
                const isCompleted = Boolean(progressMap[step.id]?.is_completed)
                const isSelected = index === activeStepIndex
                const hasVideo = Boolean(step.youtube_url && step.youtube_url.trim())

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveStepIndex(index)}
                    className={`w-full text-left p-3.5 rounded-2xl border-2 transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'border-indigo-600 bg-indigo-50/70 shadow-2xs ring-2 ring-indigo-600/10'
                        : isCompleted
                        ? 'border-emerald-200 bg-emerald-50/30 hover:bg-emerald-50/60'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    {/* Step Status Circle */}
                    <div
                      className={`w-8 h-8 rounded-xl text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5 ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : isSelected
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isCompleted ? '✓' : index + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                          Step {index + 1}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isCompleted
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-50 text-amber-700 border border-amber-200/70'
                          }`}
                        >
                          {isCompleted ? 'Completed' : 'Pending'}
                        </span>
                      </div>
                      <p
                        className={`text-xs sm:text-sm font-bold mt-0.5 truncate ${
                          isSelected ? 'text-indigo-950' : 'text-slate-900'
                        }`}
                      >
                        {step.title}
                      </p>
                      <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                        {hasVideo ? (
                          <span className="text-indigo-600 font-semibold">▶️ Video Lesson</span>
                        ) : (
                          <span>📄 Reading Lesson</span>
                        )}
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Right Column: Active Step Lesson & Embedded Video Player */}
          {activeStep && (
            <div className="lg:col-span-7 card bg-white border border-slate-200 shadow-xs p-5 sm:p-7 space-y-5 fade-in">
              {/* Step Header */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-xs font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-100">
                    Step {activeStepIndex + 1} of {totalSteps}
                  </span>
                  {activeStep.youtube_url && (
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-100">
                      🎬 Includes Video Lesson
                    </span>
                  )}
                </div>

                <span
                  className={`text-xs font-extrabold px-3 py-1 rounded-full border ${
                    isActiveStepCompleted
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {isActiveStepCompleted ? '✅ Completed' : '⏳ Pending'}
                </span>
              </div>

              {/* Step Title & Description */}
              <div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-snug">
                  {activeStep.title}
                </h2>
                <div className="mt-3 bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4 sm:p-5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-400 mb-2">
                    📖 Lesson Overview & Instructions
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {activeStep.description}
                  </p>
                </div>
              </div>

              {/* Embedded YouTube Player (Rendered ONLY if teacher provided a YouTube URL) */}
              {activeStep.youtube_url && activeStep.youtube_url.trim() && (
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                    <span>▶️</span> Watch Lesson Video
                  </h3>
                  <YouTubePlayer
                    key={activeStep.id}
                    url={activeStep.youtube_url}
                    title={activeStep.title}
                  />
                </div>
              )}

              {/* Completion Toggle & Step Navigation Bar */}
              <div className="pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    disabled={activeStepIndex === 0}
                    onClick={() => setActiveStepIndex(prev => Math.max(0, prev - 1))}
                    className="btn-secondary text-xs px-4 py-2.5 font-bold disabled:opacity-40 flex-1 sm:flex-initial"
                  >
                    ← Previous Step
                  </button>
                  <button
                    type="button"
                    disabled={activeStepIndex === totalSteps - 1}
                    onClick={() => setActiveStepIndex(prev => Math.min(totalSteps - 1, prev + 1))}
                    className="btn-secondary text-xs px-4 py-2.5 font-bold disabled:opacity-40 flex-1 sm:flex-initial"
                  >
                    Next Step →
                  </button>
                </div>

                <button
                  type="button"
                  disabled={togglingStepId === activeStep.id}
                  onClick={() => onToggleStepComplete(activeStep, !isActiveStepCompleted)}
                  className={`w-full sm:w-auto px-6 py-3 rounded-xl text-xs sm:text-sm font-extrabold transition-all shadow-sm ${
                    isActiveStepCompleted
                      ? 'bg-emerald-50 text-emerald-800 border-2 border-emerald-300 hover:bg-emerald-100'
                      : 'btn-success shadow-md shadow-emerald-600/20'
                  }`}
                >
                  {togglingStepId === activeStep.id
                    ? 'Saving Progress...'
                    : isActiveStepCompleted
                    ? '✓ Completed (Click to Mark Incomplete)'
                    : '✅ Mark Step as Completed'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
