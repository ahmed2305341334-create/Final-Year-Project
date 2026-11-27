export default function LoadingScreen({ message = 'Loading...' }) {
  return (
    <div className="min-h-screen bg-[#f8fafc] flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center py-8 border border-slate-200 bg-white">
        <div className="w-8 h-8 border-2 border-slate-200 border-t-[#2563eb] rounded-full animate-spin mx-auto mb-3" />
        <p className="text-slate-900 font-semibold text-sm mb-1">Loading content</p>
        <p className="text-slate-500 text-xs">{message}</p>
      </div>
    </div>
  )
}
