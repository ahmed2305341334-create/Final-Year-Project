"use client"

/**
 * Reusable Confirmation Dialog Modal matching the Light EdTech theme.
 */
export default function ConfirmModal({
  isOpen,
  title = 'Confirm Deletion',
  message = 'Are you sure you want to delete this record? This action cannot be undone.',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  variant = 'danger',
  loading = false,
  onConfirm,
  onCancel,
}) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs fade-in">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-xl max-w-md w-full p-6">
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 border ${
            variant === 'danger'
              ? 'bg-rose-50 border-rose-100 text-rose-600'
              : 'bg-amber-50 border-amber-100 text-amber-600'
          }`}>
            {variant === 'danger' ? '⚠️' : '❓'}
          </div>
          <div className="flex-1">
            <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
            <p className="text-xs sm:text-sm text-slate-500 mt-1 leading-relaxed">{message}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 mt-6 pt-4 border-t border-slate-100">
          <button
            type="button"
            disabled={loading}
            onClick={onCancel}
            className="btn-secondary text-xs px-4 py-2 font-bold"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={onConfirm}
            className={`${variant === 'danger' ? 'btn-danger' : 'btn-primary'} text-xs px-5 py-2 font-bold`}
          >
            {loading ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

