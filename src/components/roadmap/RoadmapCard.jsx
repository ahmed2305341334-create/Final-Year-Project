export default function RoadmapCard({ roadmap, onClick }) {
  if (!roadmap) return null

  return (
    <div
      onClick={onClick}
      className="card-hover cursor-pointer border border-slate-200 shadow-xs hover:border-purple-200"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-100 flex items-center justify-center text-lg shrink-0">
            🗺️
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm sm:text-base">{roadmap.title || 'Learning Roadmap'}</h3>
            <p className="text-slate-500 text-xs mt-0.5">
              <span className="font-semibold text-slate-700">{roadmap.subject}</span> • {roadmap.field}
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <span className={`text-base font-extrabold ${
            roadmap.score >= 70 ? 'text-emerald-600' :
            roadmap.score >= 40 ? 'text-amber-600' : 'text-rose-600'
          }`}>
            {Math.round(roadmap.score || 0)}%
          </span>
          <p className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">quiz score</p>
        </div>
      </div>
      {roadmap.summary && (
        <p className="text-slate-600 text-xs sm:text-sm leading-relaxed mb-3 line-clamp-2">{roadmap.summary}</p>
      )}
      <div className="flex items-center gap-3 text-[11px] text-slate-500 font-medium pt-2 border-t border-slate-100">
        <span>📅 {new Date(roadmap.created_at).toLocaleDateString()}</span>
        {roadmap.phases && <span>• 🎯 {roadmap.phases.length} Phases</span>}
      </div>
    </div>
  )
}
