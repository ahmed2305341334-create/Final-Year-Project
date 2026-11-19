/**
 * QuizReview component to display questions with answers and explanations in Light EdTech theme.
 */
export default function QuizReview({ questions, answers }) {
  return (
    <div className="card mb-6 border border-slate-200 shadow-xs">
      <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <span>📋</span> Question Review & Explanations
        </h2>
        <span className="text-xs text-slate-500 font-medium">
          {questions.length} questions
        </span>
      </div>

      <div className="space-y-4">
        {questions.map((q, i) => {
          const userAns = answers[i];
          const actualAns = q.answer || q.correct_answer;
          const isCorrect = userAns === actualAns;

          return (
            <div
              key={i}
              className={`rounded-2xl p-4 sm:p-5 border transition-all ${
                !userAns
                  ? 'border-slate-200 bg-slate-50/50'
                  : isCorrect
                  ? 'border-emerald-200 bg-emerald-50/30'
                  : 'border-rose-200 bg-rose-50/30'
              }`}
            >
              {/* Question Header */}
              <div className="flex items-start gap-2.5 mb-3">
                <span className="text-base shrink-0 mt-0.5">
                  {!userAns ? '⚪' : isCorrect ? '✅' : '❌'}
                </span>
                <div>
                  <p className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                    {i + 1}. {q.question || q.question_text}
                  </p>
                  {q.subtopic && (
                    <span className="text-[11px] text-slate-500 font-medium mt-1 inline-block">
                      📌 {q.subtopic}
                    </span>
                  )}
                </div>
              </div>

              {/* Options */}
              <div className="space-y-2 mb-3 sm:ml-7 ml-0">
                {q.options?.map((opt, j) => {
                  const isUserSelection = opt === userAns;
                  const isActualCorrect = opt === actualAns;
                  const letter = ['A', 'B', 'C', 'D'][j];

                  let optClass = 'bg-white text-slate-700 border-slate-200';
                  if (isActualCorrect) {
                    optClass = 'bg-emerald-100/70 text-emerald-950 font-bold border-emerald-300 ring-1 ring-emerald-400/30';
                  } else if (isUserSelection && !isCorrect) {
                    optClass = 'bg-rose-100/70 text-rose-950 font-semibold border-rose-300';
                  }

                  return (
                    <div
                      key={j}
                      className={`text-xs px-3.5 py-2.5 rounded-xl border flex items-center justify-between ${optClass}`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-500">{letter}.</span>
                        <span>{opt}</span>
                      </div>
                      <div className="text-[11px] font-bold">
                        {isActualCorrect && <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">✓ Correct Answer</span>}
                        {isUserSelection && !isCorrect && <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded-full">✗ Your Answer</span>}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Explanation Box */}
              {q.explanation && (
                <div className="sm:ml-7 ml-0 bg-amber-50/80 rounded-xl p-3.5 text-xs text-amber-950 border-l-4 border-amber-500">
                  <div className="font-bold text-amber-800 mb-0.5 flex items-center gap-1.5">
                    <span>💡</span> Explanation
                  </div>
                  <p className="leading-relaxed text-amber-900">{q.explanation}</p>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
