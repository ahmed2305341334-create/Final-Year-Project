import { formatTime } from '@/lib/utils'

export default function Timer({ timeLeft }) {
  const isUrgent = timeLeft < 120
  const isWarning = timeLeft < 300

  return (
    <div
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-md font-mono text-xs font-semibold border ${
        isUrgent
          ? 'bg-red-50 text-red-700 border-red-200'
          : isWarning
          ? 'bg-amber-50 text-amber-800 border-amber-200'
          : 'bg-slate-100 text-slate-800 border-slate-200'
      }`}
    >
      <span className="text-[11px] uppercase font-sans font-medium text-slate-500">Time</span>
      <span>{formatTime(timeLeft)}</span>
    </div>
  )
}
