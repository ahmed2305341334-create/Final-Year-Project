export default function QuizReview({ questions, answers }) {
  return (
    <div className="card mb-6 border border-slate-200 bg-white">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-200">
        <h2 className="text-base font-bold text-slate-900">
          Question Review and Answer Key
        </h2>
        <span className="text-xs text-slate-500 font-medium">
          {questions.length} questions
        </span>
      </div>

      <div className="space-y-4">
        {questions.map((q, i) => {
          const userAns = answers[i]
          const actualAns = q.answer || q.correct_answer
          const isCorrect = userAns === actualAns

          return (
            <div
              key={i}
              className={`rounded-lg p-4 border ${
                !userAns
                  ? 'border-slate-200 bg-slate-50'
                  : isCorrect
                  ? 'border-emerald-200 bg-emerald-50/20'
                  : 'border-red-200 bg-red-50/20'
              }`}
            >
              <div className="flex items-start justify-between gap-3 mb-3">
                <div>
                  <p className="font-semibold text-sm text-slate-900 leading-snug">
                    {i + 1}. {q.question || q.question_text}
                  </p>
                  {q.subtopic && (
                    <span className="text-xs text-slate-500 font-medium mt-1 inline-block">
                      Topic: {q.subtopic}
                    </span>
                  )}
                </div>
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded border shrink-0 ${
                    !userAns
                      ? 'bg-slate-100 text-slate-600 border-slate-200'
                      : isCorrect
                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      : 'bg-red-50 text-red-800 border-red-200'
                  }`}
                >
                  {!userAns ? 'Unanswered' : isCorrect ? 'Correct' : 'Incorrect'}
                </span>
              </div>

              <div className="space-y-1.5 mb-3">
                {q.options?.map((opt, j) => {
                  const isUserSelection = opt === userAns
                  const isActualCorrect = opt === actualAns
                  const letter = ['A', 'B', 'C', 'D'][j]

                  let optClass = 'bg-white text-slate-700 border-slate-200'
                  if (isActualCorrect) {
                    optClass = 'bg-emerald-50 text-emerald-950 font-semibold border-emerald-300'
                  } else if (isUserSelection && !isCorrect) {
                    optClass = 'bg-red-50 text-red-950 font-medium border-red-300'
                  }

                  return (
                    <div
                      key={j}
                      className={`text-xs px-3 py-2 rounded border flex items-center justify-between ${optClass}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-500">{letter}.</span>
                        <span>{opt}</span>
                      </div>
                      <div className="text-[11px] font-semibold">
                        {isActualCorrect && <span className="text-emerald-800">Correct Answer</span>}
                        {isUserSelection && !isCorrect && <span className="text-red-800">Your Selection</span>}
                      </div>
                    </div>
                  )
                })}
              </div>

              {q.explanation && (
                <div className="bg-slate-50 rounded p-3 text-xs text-slate-700 border border-slate-200">
                  <span className="font-semibold text-slate-900 block mb-0.5">Explanation:</span>
                  <p className="leading-relaxed">{q.explanation}</p>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
