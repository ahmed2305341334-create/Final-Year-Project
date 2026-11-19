export default function SubtopicSelector({ selectedTopic, selectedSubtopic, onSelect }) {
  if (!selectedTopic) return null;

  const subtopics = selectedTopic.subtopics || [];

  return (
    <div className="card mb-5 fade-in border border-slate-200 shadow-xs">
      <div className="flex items-center gap-2 mb-1">
        <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center">2</span>
        <h2 className="text-base font-bold text-slate-900">Select Subtopic</h2>
      </div>
      <p className="text-slate-500 text-xs mb-4 ml-8">
        Topic area within <span className="font-semibold text-slate-700">{selectedTopic.topic_name}</span>
      </p>
      
      {subtopics.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {subtopics.map((s) => {
            const isSelected = selectedSubtopic === s.subtopic_name;
            return (
              <button
                key={s.id || s.subtopic_name}
                onClick={() => onSelect(s.subtopic_name)}
                className={`p-3 rounded-xl text-xs font-semibold text-center border-2 transition-all truncate ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-900 shadow-xs ring-2 ring-emerald-600/10 font-bold'
                    : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
                }`}
              >
                {s.subtopic_name}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-slate-400 italic">No predefined subtopics. Click below to practice the whole subject:</p>
          <button
            onClick={() => onSelect(`General ${selectedTopic.topic_name}`)}
            className={`px-4 py-3 rounded-xl text-xs font-bold border-2 transition-all ${
              selectedSubtopic === `General ${selectedTopic.topic_name}`
                ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-2 ring-emerald-600/10'
                : 'border-slate-200 hover:border-emerald-300 text-slate-700 bg-white'
            }`}
          >
            🎯 General {selectedTopic.topic_name} (All Concepts)
          </button>
        </div>
      )}
    </div>
  );
}
