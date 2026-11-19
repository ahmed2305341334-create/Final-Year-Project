import Link from 'next/link';

export default function ClassCard({ cls, role = 'teacher' }) {
  const studentCount = cls.enrollments?.[0]?.count || 0;
  const href = role === 'teacher' ? `/teacher/classes/${cls.id}` : `/student/classes/${cls.id}`;

  return (
    <Link href={href} className="card-hover block bg-white border border-slate-200 p-5 rounded-2xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-purple-50 border border-purple-100 flex items-center justify-center text-2xl shrink-0 shadow-xs">
            🏫
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">{cls.class_name}</h3>
            <p className="text-slate-500 text-xs mt-0.5">
              Code: <span className="font-mono font-bold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100">{cls.class_code}</span>
              {role === 'teacher' && cls.class_password && (
                <span className="text-slate-400 ml-1.5">🔑 {cls.class_password}</span>
              )}
            </p>
            {cls.description && <p className="text-slate-400 text-xs mt-1 line-clamp-1">{cls.description}</p>}
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-lg font-extrabold text-purple-600">{studentCount}</p>
          <p className="text-[10px] uppercase font-bold tracking-wider text-slate-400">students</p>
        </div>
      </div>
    </Link>
  );
}
