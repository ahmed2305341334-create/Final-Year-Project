import Link from 'next/link'

export default function HistoryCard({ attempt }) {
  if (!attempt) return null

  const typeLabel =
    attempt.quiz_type === 'classroom'
      ? 'Classroom Exam'
      : attempt.quiz_type === 'course'
      ? 'Course Quiz'
      : 'Topic Practice'

  return (
    <Link
      href={`/student/result/${attempt.id}`}
      className="flex items-center justify-between bg-white border border-slate-200 rounded-lg px-4 py-3 hover:border-slate-300 transition-colors duration-150"
    >
      <div>
        <p className="text-sm font-semibold text-slate-900">
          {attempt.subtopic || attempt.topic || attempt.field || 'Quiz Attempt'}
        </p>
        <p className="text-xs text-slate-500 mt-0.5">
          {attempt.difficulty} | {typeLabel}
          {attempt.submitted_at && ` | ${new Date(attempt.submitted_at).toLocaleDateString()}`}
        </p>
      </div>
      <div className="text-right">
        <span
          className={`text-base font-bold ${
            attempt.percentage >= 70
              ? 'text-emerald-700'
              : attempt.percentage >= 40
              ? 'text-amber-700'
              : 'text-red-700'
          }`}
        >
          {Math.round(attempt.percentage)}%
        </span>
        <p className="text-xs text-slate-500">{attempt.score}/{attempt.total} correct</p>
      </div>
    </Link>
  )
}
