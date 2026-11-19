import { DIFFICULTY_LEVELS } from '@/constants/difficultyLevels';

export default function DifficultySelector({ difficulty, onSelect }) {
  const getColors = (level, isSelected) => {
    if (level === 'Easy') {
      return isSelected 
        ? 'border-emerald-500 bg-emerald-50/80 text-emerald-950 ring-2 ring-emerald-500/20' 
        : 'border-slate-200 hover:border-emerald-200 text-slate-700 hover:bg-emerald-50/30';
    }
    if (level === 'Medium') {
      return isSelected 
        ? 'border-amber-500 bg-amber-50/80 text-amber-950 ring-2 ring-amber-500/20' 
        : 'border-slate-200 hover:border-amber-200 text-slate-700 hover:bg-amber-50/30';
    }
    return isSelected 
      ? 'border-rose-500 bg-rose-50/80 text-rose-950 ring-2 ring-rose-500/20' 
      : 'border-slate-200 hover:border-rose-200 text-slate-700 hover:bg-rose-50/30';
  };

  return (
    <div className="card mb-5 fade-in border border-slate-200 shadow-xs">
      <div className="flex items-center gap-2 mb-1">
        <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-700 text-xs font-bold flex items-center justify-center">3</span>
        <h2 className="text-base font-bold text-slate-900">Select Difficulty</h2>
      </div>
      <p className="text-slate-500 text-xs mb-4 ml-8">Choose your challenge level</p>

      <div className="grid grid-cols-3 gap-3">
        {DIFFICULTY_LEVELS.map((d) => {
          const isSelected = difficulty === d.level;
          return (
            <button
              key={d.level}
              onClick={() => onSelect(d.level)}
              className={`p-4 rounded-xl text-center border-2 transition-all bg-white ${getColors(d.level, isSelected)}`}
            >
              <div className="text-2xl mb-1">{d.icon}</div>
              <div className="font-bold text-sm text-slate-900">{d.level}</div>
              <div className="text-[11px] text-slate-500 mt-0.5">{d.desc}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
