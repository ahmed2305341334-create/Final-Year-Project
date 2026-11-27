"use client"
import { useState, useEffect } from 'react'
import Link from 'next/link'
import RoadmapProgressBar from './RoadmapProgressBar'
import YouTubePlayer from './YouTubePlayer'

export default function StudentCourseRoadmap({
  roadmap,
  progressMap = {},
  onToggleStepComplete,
  togglingStepId = null,
}) {
  const steps = roadmap?.roadmap_steps || []
  const [activeStepIndex, setActiveStepIndex] = useState(0)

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
    <div className="space-y-5">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <Link
          href="/student/course-roadmaps"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
        >
          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="19" x2="5" y1="12" y2="12" />
            <polyline points="12 19 5 12 12 5" />
          </svg>
          <span>Back to Course Roadmaps</span>
        </Link>
        {roadmap.courses?.course_name && (
          <span className="text-xs font-semibold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200">
            {roadmap.courses.course_name}
            {roadmap.courses.course_code ? ` (${roadmap.courses.course_code})` : ''}
          </span>
        )}
      </div>

      <div className="card bg-white border border-slate-200 p-6 space-y-5">
        <div>
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Course Curriculum
            </span>
            {roadmap.profiles?.name && (
              <span className="text-xs text-slate-500">
                | Instructor: <strong className="text-slate-700">{roadmap.profiles.name}</strong>
              </span>
            )}
          </div>
          <h1 className="text-2xl font-bold text-slate-900">
            {roadmap.title}
          </h1>
          {roadmap.description && (
            <p className="text-slate-600 text-sm mt-2 leading-relaxed whitespace-pre-line">
              {roadmap.description}
            </p>
          )}
        </div>

        <RoadmapProgressBar totalSteps={totalSteps} completedSteps={completedSteps} />
      </div>

      {totalSteps === 0 ? (
        <div className="card bg-white border border-slate-200 p-10 text-center">
          <h3 className="text-base font-bold text-slate-900">No lessons published in this roadmap yet</h3>
          <p className="text-xs text-slate-500 mt-1">
            The instructor has not added lessons to this roadmap yet.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 card bg-white border border-slate-200 p-4 space-y-2.5">
            <div className="flex items-center justify-between pb-2.5 border-b border-slate-200">
              <h2 className="text-sm font-bold text-slate-900">
                Curriculum ({completedSteps}/{totalSteps})
              </h2>
              <span className="text-xs text-slate-500">
                Select lesson
              </span>
            </div>

            <div className="space-y-1.5">
              {steps.map((step, index) => {
                const isCompleted = Boolean(progressMap[step.id]?.is_completed)
                const isSelected = index === activeStepIndex
                const hasVideo = Boolean(step.youtube_url && step.youtube_url.trim())

                return (
                  <button
                    key={step.id}
                    type="button"
                    onClick={() => setActiveStepIndex(index)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors duration-150 flex items-start gap-2.5 ${
                      isSelected
                        ? 'border-blue-600 bg-blue-50/70'
                        : isCompleted
                        ? 'border-slate-200 bg-slate-50 hover:bg-slate-100'
                        : 'border-slate-200 bg-white hover:bg-slate-50'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 mt-0.5 ${
                        isCompleted
                          ? 'bg-emerald-600 text-white'
                          : isSelected
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {index + 1}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-500">
                          Lesson {index + 1}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            isCompleted
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {isCompleted ? 'Completed' : 'Pending'}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 mt-0.5 truncate">
                        {step.title}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {hasVideo ? 'Video + Reading' : 'Reading Lesson'}
                      </p>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {activeStep && (
            <div className="lg:col-span-8 card bg-white border border-slate-200 p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                    Lesson {activeStepIndex + 1} of {totalSteps}
                  </span>
                  {activeStep.youtube_url && (
                    <span className="px-2.5 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                      Video Lesson
                    </span>
                  )}
                </div>

                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-md border ${
                    isActiveStepCompleted
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  {isActiveStepCompleted ? 'Completed' : 'In Progress'}
                </span>
              </div>

              <div>
                <h2 className="text-xl font-bold text-slate-900">
                  {activeStep.title}
                </h2>
                <div className="mt-3 bg-slate-50 border border-slate-200 rounded-xl p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
                    Lesson Notes
                  </h3>
                  <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {activeStep.description}
                  </p>
                </div>
              </div>

              {activeStep.youtube_url && activeStep.youtube_url.trim() && (
                <div className="space-y-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Video Lecture
                  </h3>
                  <YouTubePlayer
                    key={activeStep.id}
                    url={activeStep.youtube_url}
                    title={activeStep.title}
                  />
                </div>
              )}

              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <button
                    type="button"
                    disabled={activeStepIndex === 0}
                    onClick={() => setActiveStepIndex(prev => Math.max(0, prev - 1))}
                    className="btn-secondary text-xs px-4 py-2 disabled:opacity-40 flex-1 sm:flex-initial"
                  >
                    Previous Lesson
                  </button>
                  <button
                    type="button"
                    disabled={activeStepIndex === totalSteps - 1}
                    onClick={() => setActiveStepIndex(prev => Math.min(totalSteps - 1, prev + 1))}
                    className="btn-secondary text-xs px-4 py-2 disabled:opacity-40 flex-1 sm:flex-initial"
                  >
                    Next Lesson
                  </button>
                </div>

                <button
                  type="button"
                  disabled={togglingStepId === activeStep.id}
                  onClick={() => onToggleStepComplete(activeStep, !isActiveStepCompleted)}
                  className={`w-full sm:w-auto px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-150 ${
                    isActiveStepCompleted
                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100'
                      : 'btn-primary'
                  }`}
                >
                  {togglingStepId === activeStep.id
                    ? 'Saving...'
                    : isActiveStepCompleted
                    ? 'Completed (Mark as Incomplete)'
                    : 'Mark Lesson as Completed'}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
