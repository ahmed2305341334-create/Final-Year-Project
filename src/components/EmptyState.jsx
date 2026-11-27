export default function EmptyState({
  title = 'No records found',
  description = 'There are no items to display right now.',
  action,
}) {
  return (
    <div className="text-center py-14 px-4 bg-white border border-slate-200 rounded-xl shadow-xs">
      <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600 mx-auto mb-3.5">
        <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
        </svg>
      </div>
      <h3 className="text-base font-bold text-slate-900 mb-1">{title}</h3>
      <p className="text-slate-600 text-sm mb-5 max-w-sm mx-auto leading-relaxed">{description}</p>
      {action && (
        <button type="button" onClick={action.onClick} className="btn-primary text-xs px-5 py-2.5">
          {action.label}
        </button>
      )}
    </div>
  )
}
