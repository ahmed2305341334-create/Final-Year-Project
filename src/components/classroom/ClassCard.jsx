import Link from 'next/link'

export default function ClassCard({ cls, role = 'teacher' }) {
  const studentCount = cls.enrollments?.[0]?.count || 0
  const href = role === 'teacher' ? `/teacher/classes/${cls.id}` : `/student/classes/${cls.id}`

  return (
    <Link href={href} className="card-hover block bg-white border border-slate-200 p-5 rounded-xl group">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#0f172a] text-blue-400 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="text-xs font-mono font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                {cls.class_code}
              </span>
              {role === 'teacher' && cls.class_password && (
                <span className="text-xs text-slate-500">
                  Pass: <strong className="font-mono text-slate-700">{cls.class_password}</strong>
                </span>
              )}
            </div>
            <h3 className="font-bold text-slate-900 text-base truncate group-hover:text-blue-600 transition-colors">
              {cls.class_name}
            </h3>
            {cls.description && (
              <p className="text-slate-600 text-xs mt-1 line-clamp-2">{cls.description}</p>
            )}
          </div>
        </div>
        <div className="text-right shrink-0 pl-3 border-l border-slate-100">
          <p className="text-lg font-bold text-slate-900">{studentCount}</p>
          <p className="text-[11px] font-medium text-slate-500">Students</p>
        </div>
      </div>
    </Link>
  )
}
