"use client"
import { getRoadmapCompletionPercentage } from '@/services/courseRoadmapService'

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
      ? 'bg-emerald-600'
      : percentage > 0
      ? 'bg-[#2563eb]'
      : 'bg-slate-300'

  if (compact) {
    return (
      <div className="w-full">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-medium text-slate-600">
            {completed} of {total} lessons completed
          </span>
          <span className="font-bold text-slate-900">{percentage}%</span>
        </div>
        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${barColor}`}
            style={{ width: `${percentage}%` }}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 block">
            Course Progress
          </span>
          <h3 className="text-sm font-bold text-slate-900 mt-0.5">
            {percentage === 100 && total > 0
              ? 'All lessons completed'
              : percentage > 0
              ? `${completed} of ${total} lessons completed`
              : 'Select a lesson below to begin tracking your progress'}
          </h3>
        </div>
        <span className="text-2xl font-bold text-slate-900">{percentage}%</span>
      </div>

      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden mb-3.5">
        <div
          className={`h-full rounded-full transition-all duration-300 ${barColor}`}
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-left">
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <p className="text-[11px] font-medium text-slate-500">Total Lessons</p>
          <p className="text-base font-bold text-slate-900">{total}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <p className="text-[11px] font-medium text-slate-500">Completed</p>
          <p className="text-base font-bold text-blue-600">{completed}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-2.5">
          <p className="text-[11px] font-medium text-slate-500">Remaining</p>
          <p className="text-base font-bold text-slate-700">{pending}</p>
        </div>
      </div>
    </div>
  )
}
