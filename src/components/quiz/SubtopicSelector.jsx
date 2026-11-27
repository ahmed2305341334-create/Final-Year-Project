export default function SubtopicSelector({ selectedTopic, selectedSubtopic, onSelect }) {
  if (!selectedTopic) return null

  const subtopics = selectedTopic.subtopics || []

  return (
    <div className="card mb-5 border border-slate-200 bg-white">
      <div className="flex items-center gap-2.5 mb-1">
        <span className="w-6 h-6 rounded-md bg-[#0f172a] text-white text-xs font-bold flex items-center justify-center">
          2
        </span>
        <h2 className="text-base font-bold text-slate-900">Select Subtopic</h2>
      </div>
      <p className="text-slate-600 text-xs mb-4 ml-8">
        Concept area under <span className="font-semibold text-slate-800">{selectedTopic.topic_name}</span>
      </p>

      {subtopics.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {subtopics.map(s => {
            const isSelected = selectedSubtopic === s.subtopic_name
            return (
              <button
                key={s.id || s.subtopic_name}
                type="button"
                onClick={() => onSelect(s.subtopic_name)}
                className={`p-3 rounded-lg text-xs font-medium text-left border transition-colors duration-150 truncate ${
                  isSelected
                    ? 'border-[#2563eb] bg-blue-50 text-blue-950 font-semibold'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                }`}
              >
                {s.subtopic_name}
              </button>
            )
          })}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-slate-500">No subtopics listed. Practice the full subject area below:</p>
          <button
            type="button"
            onClick={() => onSelect(`General ${selectedTopic.topic_name}`)}
            className={`px-4 py-2.5 rounded-lg text-xs font-semibold border transition-colors duration-150 ${
              selectedSubtopic === `General ${selectedTopic.topic_name}`
                ? 'border-[#2563eb] bg-blue-50 text-blue-950'
                : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
            }`}
          >
            General {selectedTopic.topic_name} (All Concepts)
          </button>
        </div>
      )}
    </div>
  )
}
