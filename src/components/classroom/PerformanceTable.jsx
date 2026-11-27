import { formatDate } from '@/lib/utils'
import Link from 'next/link'

export default function PerformanceTable({ attempts }) {
  if (!attempts || attempts.length === 0) {
    return <p className="text-slate-500 text-sm text-center py-8">No results recorded yet.</p>
  }

  return (
    <div className="overflow-x-auto bg-white border border-slate-200 rounded-lg">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 text-xs font-semibold">
            <th className="py-3 px-4">Student</th>
            <th className="py-3 px-4">Score</th>
            <th className="py-3 px-4">Percentage</th>
            <th className="py-3 px-4">Submitted</th>
            <th className="py-3 px-4 text-right">Action</th>
          </tr>
        </thead>
        <tbody className="text-sm divide-y divide-slate-200">
          {attempts.map(att => (
            <tr key={att.id} className="hover:bg-slate-50 transition-colors duration-150">
              <td className="py-3.5 px-4">
                <div className="font-semibold text-slate-900">{att.profiles?.name || 'Unknown'}</div>
                <div className="text-xs text-slate-500">{att.profiles?.email}</div>
              </td>
              <td className="py-3.5 px-4 font-mono text-slate-800">
                {att.score}/{att.total}
              </td>
              <td className="py-3.5 px-4">
                <div className="flex items-center gap-2">
                  <span
                    className={`font-semibold ${
                      att.percentage >= 70 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {att.percentage}%
                  </span>
                  <div className="w-16 bg-slate-200 h-1.5 rounded-full hidden sm:block">
                    <div
                      className={`h-1.5 rounded-full ${
                        att.percentage >= 70 ? 'bg-[#2563eb]' : 'bg-amber-500'
                      }`}
                      style={{ width: `${att.percentage}%` }}
                    />
                  </div>
                </div>
              </td>
              <td className="py-3.5 px-4 text-slate-600 text-xs">{formatDate(att.submitted_at)}</td>
              <td className="py-3.5 px-4 text-right">
                <Link
                  href={`/teacher/classes/${att.quiz_id}/quiz/${att.quiz_id}/student/${att.student_id}`}
                  className="text-xs text-[#2563eb] hover:underline font-semibold"
                >
                  View details
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
