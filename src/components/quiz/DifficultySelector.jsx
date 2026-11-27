import { DIFFICULTY_LEVELS } from '@/constants/difficultyLevels'

export default function DifficultySelector({ difficulty, onSelect }) {
  return (
    <div className="card mb-5 border border-slate-200 bg-white">
      <div className="flex items-center gap-2.5 mb-1">
        <span className="w-6 h-6 rounded-md bg-[#0f172a] text-white text-xs font-bold flex items-center justify-center">
          3
        </span>
        <h2 className="text-base font-bold text-slate-900">Select Difficulty</h2>
      </div>
      <p className="text-slate-600 text-xs mb-4 ml-8">Choose the question complexity level</p>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {DIFFICULTY_LEVELS.map(d => {
          const isSelected = difficulty === d.level
          return (
            <button
              key={d.level}
              type="button"
              onClick={() => onSelect(d.level)}
              className={`p-3.5 rounded-lg text-left border transition-colors duration-150 ${
                isSelected
                  ? 'border-[#2563eb] bg-blue-50/70 text-slate-900'
                  : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-bold text-sm text-slate-900">{d.level}</span>
                <span className="text-[11px] font-medium text-blue-600">{d.icon}</span>
              </div>
              <div className="text-xs text-slate-600">{d.desc}</div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
