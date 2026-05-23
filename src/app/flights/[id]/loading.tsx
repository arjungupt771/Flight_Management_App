export default function FlightLoading() {
  return (
    <div className="max-w-5xl mx-auto px-4 py-8 animate-pulse">
      <div className="h-4 w-28 bg-slate-800 rounded mb-6" />

      {/* Flight summary skeleton */}
      <div className="card p-6 mb-6">
        <div className="flex gap-2 mb-4">
          <div className="h-7 w-20 bg-slate-800 rounded-lg" />
          <div className="h-7 w-32 bg-slate-800 rounded-lg" />
        </div>
        <div className="flex items-center gap-4">
          <div>
            <div className="h-9 w-20 bg-slate-800 rounded mb-1" />
            <div className="h-4 w-10 bg-slate-800 rounded mb-1" />
            <div className="h-3 w-32 bg-slate-800 rounded" />
          </div>
          <div className="flex-1 h-px bg-slate-800" />
          <div className="text-right">
            <div className="h-9 w-20 bg-slate-800 rounded mb-1 ml-auto" />
            <div className="h-4 w-10 bg-slate-800 rounded mb-1 ml-auto" />
            <div className="h-3 w-32 bg-slate-800 rounded ml-auto" />
          </div>
        </div>
      </div>

      {/* Seat map skeleton */}
      <div className="card p-6">
        <div className="flex justify-between mb-6">
          <div className="h-6 w-36 bg-slate-800 rounded" />
          <div className="flex gap-3">
            <div className="h-5 w-20 bg-slate-800 rounded" />
            <div className="h-5 w-20 bg-slate-800 rounded" />
            <div className="h-5 w-20 bg-slate-800 rounded" />
          </div>
        </div>
        <div className="space-y-2 max-w-sm mx-auto">
          {Array.from({ length: 10 }).map((_, r) => (
            <div key={r} className="flex gap-1">
              <div className="w-8 h-8 bg-slate-800 rounded" />
              {Array.from({ length: 6 }).map((_, c) => (
                <div
                  key={c}
                  className={`flex-1 h-8 bg-slate-800 rounded ${c === 2 ? 'mr-4' : ''}`}
                />
              ))}
              <div className="w-8 h-8 bg-slate-800 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
