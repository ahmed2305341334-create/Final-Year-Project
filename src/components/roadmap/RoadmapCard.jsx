export default function RoadmapCard({ roadmap, onClick }) {
  if (!roadmap) return null

  return (
    <div
      onClick={onClick}
      className="card-hover cursor-pointer border border-slate-200 bg-white group"
    >
      <div className="flex items-start justify-between mb-3 gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
            </svg>
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-base group-hover:text-blue-600 transition-colors">
              {roadmap.title || 'Study Plan'}
            </h3>
            <p className="text-slate-500 text-xs mt-0.5">
              <span className="font-semibold text-slate-700">{roadmap.subject}</span> | {roadmap.field}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <span
            className={`text-base font-bold ${
              roadmap.score >= 70
                ? 'text-emerald-700'
                : roadmap.score >= 40
                ? 'text-amber-700'
                : 'text-red-700'
            }`}
          >
            {Math.round(roadmap.score || 0)}%
          </span>
          <p className="text-[11px] text-slate-500">Quiz Score</p>
        </div>
      </div>
      {roadmap.summary && (
        <p className="text-slate-600 text-xs leading-relaxed mb-3 line-clamp-2">{roadmap.summary}</p>
      )}
      <div className="flex items-center justify-between text-xs text-slate-500 pt-2.5 border-t border-slate-200">
        <span>Created {new Date(roadmap.created_at).toLocaleDateString()}</span>
        {roadmap.phases && <span className="font-semibold text-blue-600">{roadmap.phases.length} Phases</span>}
      </div>
    </div>
  )
}
