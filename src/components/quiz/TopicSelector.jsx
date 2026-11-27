export default function TopicSelector({ topics, selectedTopic, onSelect }) {
  return (
    <div className="card mb-5 border border-slate-200 bg-white">
      <div className="flex items-center gap-2.5 mb-1">
        <span className="w-6 h-6 rounded-md bg-[#0f172a] text-white text-xs font-bold flex items-center justify-center">
          1
        </span>
        <h2 className="text-base font-bold text-slate-900">Select Subject</h2>
      </div>
      <p className="text-slate-600 text-xs mb-4 ml-8">Choose a subject category to begin</p>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {topics.map(t => {
          const isSelected = selectedTopic?.id === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => onSelect(t)}
              className={`p-3 rounded-lg text-xs font-medium text-left border transition-colors duration-150 flex items-center justify-between ${
                isSelected
                  ? 'border-[#2563eb] bg-blue-50 text-blue-950 font-semibold'
                  : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
              }`}
            >
              <span className="truncate">{t.topic_name}</span>
              <span className="text-[11px] text-slate-400 ml-2 shrink-0">
                {(t.subtopics || []).length}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
