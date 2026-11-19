export default function EmptyState({ icon = '⚪', title = 'No data found', description = 'There is nothing to show here yet.', action }) {
  return (
    <div className="text-center py-16 px-4 fade-in">
      <div className="w-16 h-16 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-3xl mx-auto mb-4 shadow-xs">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-slate-800 mb-1.5">{title}</h3>
      <p className="text-slate-500 text-xs sm:text-sm mb-6 max-w-sm mx-auto leading-relaxed">{description}</p>
      {action && (
        <button onClick={action.onClick} className="btn-primary text-xs font-semibold px-6 py-2.5">
          {action.label}
        </button>
      )}
    </div>
  );
}
