"use client"
import { getRoadmapCompletionPercentage } from '@/services/courseRoadmapService'

/**
 * Reusable progress bar & stats display for a Student Course Roadmap.
 * Displays Total Steps, Completed Steps, Pending Steps, and Progress Percentage:
 * Progress Percentage = (Completed Steps / Total Steps) * 100
 */
export default function RoadmapProgressBar({
  totalSteps = 0,
  completedSteps = 0,
  compact = false,
}) {
  const total = Number(totalSteps) || 0
  const completed = Math.min(total, Number(completedSteps) || 0)
  const pending = Math.max(0, total - completed)
  const percentage = getRoadmapCompletionPercentage(total, completed)

  const barColor =
    percentage === 100
      ? 'bg-emerald-500'
      : percentage >= 50
      ? 'bg-indigo-600'
      : percentage > 0
      ? 'bg-amber-500'
      : 'bg-slate-300'

  if (compact) {
    return (
      <div className="w-full">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-slate-600">
            {completed}/{total} steps completed
          </span>
          <span
            className={`font-extrabold ${
              percentage === 100
                ? 'text-emerald-600'
                : percentage > 0
                ? 'text-indigo-600'
                : 'text-slate-400'
            }`}
          >
            {percentage}%
          </span>
        </div>
        <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden border border-slate-200/70">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="bg-slate-50/90 border border-slate-200/80 rounded-2xl p-4 sm:p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div>
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 block">
            Your Learning Progress
          </span>
          <h3 className="text-sm sm:text-base font-extrabold text-slate-900 mt-0.5">
            {percentage === 100 && total > 0
              ? '🎉 Roadmap Completed! Great work!'
              : percentage > 0
              ? `Keep going — you have completed ${completed} of ${total} steps`
              : 'Start your first step below to track your progress'}
          </h3>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-center">
          <span
            className={`text-2xl sm:text-3xl font-extrabold ${
              percentage === 100
                ? 'text-emerald-600'
                : percentage > 0
                ? 'text-indigo-600'
                : 'text-slate-400'
            }`}
          >
            {percentage}%
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-white rounded-full h-3 overflow-hidden border border-slate-200 p-0.5 mb-3.5">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      {/* Metrics Pills */}
      <div className="grid grid-cols-3 gap-2.5 text-center">
        <div className="bg-white border border-slate-200/80 rounded-xl py-2 px-3">
          <p className="text-base sm:text-lg font-extrabold text-slate-900">{total}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Total Steps
          </p>
        </div>
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-xl py-2 px-3">
          <p className="text-base sm:text-lg font-extrabold text-emerald-600">{completed}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
            Completed
          </p>
        </div>
        <div className="bg-amber-50/70 border border-amber-200/80 rounded-xl py-2 px-3">
          <p className="text-base sm:text-lg font-extrabold text-amber-600">{pending}</p>
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
            Pending
          </p>
        </div>
      </div>
    </div>
  )
}
