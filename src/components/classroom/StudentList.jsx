import { formatDate } from '@/lib/utils'

export default function StudentList({ students, onRemove }) {
  if (!students || students.length === 0) {
    return (
      <div className="text-center py-10 bg-white rounded-lg border border-slate-200">
        <p className="text-slate-500 text-sm">No students enrolled yet.</p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-slate-200 bg-white border border-slate-200 rounded-lg">
      {students.map(s => (
        <div key={s.id} className="flex items-center justify-between p-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-800 text-xs font-bold">
              {s.profiles?.name?.[0]?.toUpperCase() || '?'}
            </div>
            <div>
              <p className="font-semibold text-sm text-slate-900">{s.profiles?.name || 'Student'}</p>
              <p className="text-xs text-slate-500">{s.profiles?.email}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-[11px] text-slate-400">Enrolled</p>
              <p className="text-xs font-medium text-slate-600">{formatDate(s.enrolled_at)}</p>
            </div>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(s.id)}
                className="text-xs font-medium text-red-700 hover:bg-red-50 px-2.5 py-1 rounded border border-red-200 transition-colors duration-150"
                title="Remove student"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
