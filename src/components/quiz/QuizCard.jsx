export default function QuizCard({ question, index, total, selectedAnswer, onAnswer }) {
  const options = question.options || [];

  return (
    <div
      className={`rounded-2xl p-6 border-2 transition-all bg-white shadow-xs ${
        selectedAnswer ? 'border-indigo-500 ring-2 ring-indigo-500/10' : 'border-slate-200'
      }`}
    >
      <div className="flex items-start justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <span
            className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold transition-colors ${
              selectedAnswer 
                ? 'bg-indigo-600 text-white shadow-xs' 
                : 'bg-slate-100 text-slate-700'
            }`}
          >
            {index + 1}
          </span>
          <span className="text-xs font-semibold text-slate-500">
            Question {index + 1} of {total}
          </span>
        </div>
        {question.subtopic && (
          <span className="text-[11px] font-semibold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-full border border-slate-200/60">
            📌 {question.subtopic}
          </span>
        )}
      </div>

      <div className="mb-5">
        <p className="font-bold text-slate-900 text-base sm:text-lg leading-relaxed">
          {question.question}
        </p>
      </div>

      <div className="space-y-2.5">
        {options.map((opt, j) => {
          const isSelected = selectedAnswer === opt;
          const letter = ['A', 'B', 'C', 'D'][j];
          return (
            <button
              key={j}
              onClick={() => onAnswer(opt)}
              className={`w-full text-left px-4 py-3.5 rounded-xl border-2 transition-all text-sm flex items-center justify-between group ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 font-bold shadow-xs'
                  : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center transition-colors ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200 group-hover:text-slate-700'
                  }`}
                >
                  {letter}
                </span>
                <span className="leading-snug">{opt}</span>
              </div>
              <div
                className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                  isSelected ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300'
                }`}
              >
                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
