export default function TopicSelector({ topics, selectedTopic, onSelect }) {
  return (
    <div className="card mb-5 fade-in border border-slate-200 shadow-xs">
      <div className="flex items-center gap-2 mb-1">
        <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center justify-center">1</span>
        <h2 className="text-base font-bold text-slate-900">Select Subject</h2>
      </div>
      <p className="text-slate-500 text-xs mb-4 ml-8">Choose your subject area to get started</p>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {topics.map((t) => {
          const isSelected = selectedTopic?.id === t.id;
          return (
            <button
              key={t.id}
              onClick={() => onSelect(t)}
              className={`p-3.5 rounded-xl text-xs font-semibold text-left border-2 transition-all flex items-center gap-2.5 ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-50/80 text-indigo-900 shadow-xs ring-2 ring-indigo-600/10'
                  : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50/80'
              }`}
            >
              <span className="text-xl shrink-0">{t.icon || '📚'}</span>
              <span className="truncate">{t.topic_name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
