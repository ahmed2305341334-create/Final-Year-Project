export default function ResultCard({ results }) {
  if (!results) return null

  const statusLabel =
    results.percentage >= 80
      ? 'Strong Performance'
      : results.percentage >= 60
      ? 'Satisfactory Progress'
      : results.percentage >= 40
      ? 'Further Practice Needed'
      : 'Review Required'

  return (
    <div className="card mb-6 border border-slate-200 bg-white p-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 mb-5 border-b border-slate-200">
        <div>
          <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 block mb-1">
            Assessment Summary
          </span>
          <h1 className="text-2xl font-bold text-slate-900">{statusLabel}</h1>
          <p className="text-slate-600 text-xs mt-1">
            <span className="font-semibold text-slate-800">{results.subtopic || results.topic}</span> | {results.difficulty} Difficulty
          </p>
        </div>

        {results.autoSubmit && (
          <div className="bg-amber-50 border border-amber-200 text-amber-800 rounded-lg px-3 py-2 text-xs font-medium">
            Submitted automatically when the timer expired
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Overall Score</p>
          <p className="text-2xl font-bold text-blue-600 mt-1">{results.percentage}%</p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Correct Answers</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {results.score}/{results.total}
          </p>
        </div>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Time Taken</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {Math.floor((results.timeTaken || results.time_taken || 0) / 60)}m {(results.timeTaken || results.time_taken || 0) % 60}s
          </p>
        </div>
      </div>

      <div className="w-full bg-slate-200 rounded-full h-2 mb-6 overflow-hidden">
        <div
          className={`h-full rounded-full ${
            results.percentage >= 70
              ? 'bg-[#2563eb]'
              : results.percentage >= 40
              ? 'bg-amber-500'
              : 'bg-red-600'
          }`}
          style={{ width: `${results.percentage}%` }}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-left">
        <div className="bg-emerald-50/50 border border-emerald-200 rounded-xl p-4">
          <h3 className="font-bold text-emerald-950 text-xs uppercase tracking-wider mb-3">
            Strong Subtopics (70% and above)
          </h3>
          {(results.strongAreas || []).length > 0 ? (
            <div className="space-y-2">
              {results.strongAreas.map((a, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center text-xs text-slate-800 bg-white rounded-lg px-3 py-2 border border-emerald-200"
                >
                  <span className="font-medium">{a.name}</span>
                  <span className="font-bold text-emerald-800">{a.percentage}%</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500">No subtopics scored 70% or higher on this attempt.</p>
          )}
        </div>

        <div className="bg-amber-50/50 border border-amber-200 rounded-xl p-4">
          <h3 className="font-bold text-amber-950 text-xs uppercase tracking-wider mb-3">
            Topics Needing Review (below 70%)
          </h3>
          {(results.weakAreas || []).length > 0 ? (
            <div className="space-y-2">
              {results.weakAreas.map((a, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center text-xs text-slate-800 bg-white rounded-lg px-3 py-2 border border-amber-200"
                >
                  <span className="font-medium">{a.name}</span>
                  <span className="font-bold text-amber-800">{a.percentage}%</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-emerald-800 font-medium">All tested subtopics scored 70% or higher.</p>
          )}
        </div>
      </div>
    </div>
  )
}
