export default function QuizCard({ question, index, total, selectedAnswer, onAnswer }) {
  const options = question.options || []

  return (
    <article
      className={`rounded-xl p-5 border transition-colors duration-150 bg-white shadow-xs ${
        selectedAnswer ? 'border-[#2563eb]' : 'border-slate-200'
      }`}
    >
      <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <span
            className={`shrink-0 w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold ${
              selectedAnswer ? 'bg-[#2563eb] text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {index + 1}
          </span>
          <span className="text-xs font-medium text-slate-500">
            Question {index + 1} of {total}
          </span>
        </div>
        {question.subtopic && (
          <span className="text-xs font-medium bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-md border border-blue-200">
            {question.subtopic}
          </span>
        )}
      </div>

      <div className="mb-4">
        <p className="font-semibold text-slate-900 text-base leading-relaxed">
          {question.question}
        </p>
      </div>

      <div className="space-y-2">
        {options.map((opt, j) => {
          const isSelected = selectedAnswer === opt
          const letter = ['A', 'B', 'C', 'D'][j]
          return (
            <button
              key={j}
              type="button"
              onClick={() => onAnswer(opt)}
              className={`w-full text-left px-3.5 py-3 rounded-lg border transition-colors duration-150 text-sm flex items-center justify-between ${
                isSelected
                  ? 'border-[#2563eb] bg-blue-50/70 text-slate-900 font-semibold'
                  : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center ${
                    isSelected
                      ? 'bg-[#2563eb] text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {letter}
                </span>
                <span className="leading-snug">{opt}</span>
              </div>
              <div
                className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                  isSelected ? 'border-[#2563eb] bg-[#2563eb]' : 'border-slate-300'
                }`}
              >
                {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-white" />}
              </div>
            </button>
          )
        })}
      </div>
    </article>
  )
}
