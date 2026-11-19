import { formatTime } from '@/lib/utils';

export default function Timer({ timeLeft }) {
  const isUrgent = timeLeft < 120; // less than 2 mins
  const isWarning = timeLeft < 300; // less than 5 mins

  return (
    <div
      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full font-mono text-sm font-bold border transition-colors shadow-xs ${
        isUrgent
          ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
          : isWarning
          ? 'bg-amber-50 text-amber-700 border-amber-200'
          : 'bg-indigo-50 text-indigo-700 border-indigo-200/80'
      }`}
    >
      <span className="text-base">{isUrgent ? '⚡' : '⏱️'}</span>
      <span>{formatTime(timeLeft)}</span>
    </div>
  );
}
