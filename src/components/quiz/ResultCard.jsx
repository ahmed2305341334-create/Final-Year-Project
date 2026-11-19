/**
 * ResultCard component to show the final score and topic breakdown in Light EdTech theme.
 */
export default function ResultCard({ results }) {
  if (!results) return null;

  return (
    <div className="card mb-6 text-center fade-in border border-slate-200 shadow-sm p-8">
      <div className="w-20 h-20 rounded-3xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-4xl mx-auto mb-4 shadow-xs">
        {results.percentage >= 80 ? '🏆' : results.percentage >= 60 ? '🌟' : results.percentage >= 40 ? '📚' : '💪'}
      </div>
      
      <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mb-1">
        {results.percentage >= 80 
          ? 'Outstanding Performance!' 
          : results.percentage >= 60 
          ? 'Great Job!' 
          : results.percentage >= 40 
          ? 'Keep Practicing!' 
          : 'Room for Improvement'}
      </h1>
      
      <p className="text-slate-500 text-xs sm:text-sm mb-5 font-medium">
        <span className="font-bold text-slate-700">{results.subtopic || results.topic}</span> • {results.difficulty} Difficulty
      </p>

      {results.autoSubmit && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-xl px-4 py-2 text-xs font-semibold mb-5 inline-flex items-center gap-1.5">
          ⏱️ Auto-submitted — quiz timer reached zero
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        <div className="bg-emerald-50/60 border border-emerald-100/80 rounded-2xl p-4">
          <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600">{results.percentage}%</p>
          <p className="text-xs font-semibold text-emerald-700/80 mt-1 uppercase tracking-wider">Score</p>
        </div>
        <div className="bg-indigo-50/60 border border-indigo-100/80 rounded-2xl p-4">
          <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{results.score}/{results.total}</p>
          <p className="text-xs font-semibold text-indigo-700/80 mt-1 uppercase tracking-wider">Correct</p>
        </div>
        <div className="bg-purple-50/60 border border-purple-100/80 rounded-2xl p-4">
          <p className="text-2xl sm:text-3xl font-extrabold text-purple-600">
            {Math.floor((results.timeTaken || results.time_taken || 0) / 60)}m {(results.timeTaken || results.time_taken || 0) % 60}s
          </p>
          <p className="text-xs font-semibold text-purple-700/80 mt-1 uppercase tracking-wider">Time Taken</p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-slate-100 rounded-full h-3 mb-6 overflow-hidden p-0.5 border border-slate-200/60">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            results.percentage >= 70 ? 'bg-emerald-500' : results.percentage >= 40 ? 'bg-amber-500' : 'bg-rose-500'
          }`}
          style={{ width: `${results.percentage}%` }}
        />
      </div>

      {/* Areas Breakdown */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
        {/* Strong Areas */}
        <div className="bg-emerald-50/50 border border-emerald-200/80 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-base">💪</span>
            <h3 className="font-bold text-emerald-900 text-sm">Strong Areas</h3>
          </div>
          {(results.strongAreas || []).length > 0 ? (
            <div className="space-y-2">
              {results.strongAreas.map((a, i) => (
                <div key={i} className="flex justify-between items-center text-xs text-emerald-800 bg-white/80 rounded-lg px-3 py-1.5 border border-emerald-100">
                  <span className="font-medium">{a.name}</span>
                  <span className="font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">{a.percentage}%</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 italic">Keep practicing to identify strong areas!</p>
          )}
        </div>

        {/* Weak Areas */}
        <div className="bg-rose-50/50 border border-rose-200/80 rounded-2xl p-4">
          <div className="flex items-center gap-2 mb-3">
            <span className="text-base">📉</span>
            <h3 className="font-bold text-rose-900 text-sm">Weak Areas (To Improve)</h3>
          </div>
          {(results.weakAreas || []).length > 0 ? (
            <div className="space-y-2">
              {results.weakAreas.map((a, i) => (
                <div key={i} className="flex justify-between items-center text-xs text-rose-800 bg-white/80 rounded-lg px-3 py-1.5 border border-rose-100">
                  <span className="font-medium">{a.name}</span>
                  <span className="font-bold bg-rose-100 text-rose-800 px-2 py-0.5 rounded-full">{a.percentage}%</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-emerald-700 font-medium">🎉 Great! No weak areas identified.</p>
          )}
        </div>
      </div>
    </div>
  );
}
