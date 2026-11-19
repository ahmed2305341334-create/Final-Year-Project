export default function LoadingScreen({ message = 'Loading...' }) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="card max-w-sm w-full text-center py-10 shadow-lg border border-slate-200/80 fade-in">
        <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-slate-800 font-semibold text-base mb-1">Please wait</p>
        <p className="text-slate-500 text-xs">{message}</p>
      </div>
    </div>
  );
}
