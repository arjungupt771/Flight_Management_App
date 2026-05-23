export default function SearchLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8 animate-pulse">
      {/* Header skeleton */}
      <div className="mb-8">
        <div className="h-4 w-48 bg-slate-800 rounded mb-3" />
        <div className="h-8 w-72 bg-slate-800 rounded mb-2" />
        <div className="h-4 w-24 bg-slate-800 rounded" />
      </div>

      {/* Card skeletons */}
      {[1, 2, 3].map((i) => (
        <div key={i} className="card p-5 mb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <div className="flex gap-2 mb-3">
                <div className="h-6 w-20 bg-slate-800 rounded-lg" />
                <div className="h-6 w-28 bg-slate-800 rounded-lg" />
              </div>
              <div className="flex items-center gap-4">
                <div>
                  <div className="h-7 w-16 bg-slate-800 rounded mb-1" />
                  <div className="h-4 w-10 bg-slate-800 rounded" />
                </div>
                <div className="flex-1 h-px bg-slate-800" />
                <div className="text-right">
                  <div className="h-7 w-16 bg-slate-800 rounded mb-1 ml-auto" />
                  <div className="h-4 w-10 bg-slate-800 rounded ml-auto" />
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="h-4 w-16 bg-slate-800 rounded mb-1 ml-auto" />
              <div className="h-7 w-20 bg-slate-800 rounded mb-3 ml-auto" />
              <div className="h-8 w-20 bg-slate-800 rounded ml-auto" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
