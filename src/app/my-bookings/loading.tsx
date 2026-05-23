export default function MyBookingsLoading() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="h-8 w-40 bg-slate-800 rounded mb-2" />
          <div className="h-4 w-24 bg-slate-800 rounded" />
        </div>
      </div>

      {/* Booking card skeletons */}
      {[1, 2, 3].map((i) => (
        <div key={i} className="card p-5 mb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              {/* Badge + PNR row */}
              <div className="flex items-center gap-2 mb-3">
                <div className="h-5 w-20 bg-slate-800 rounded-full" />
                <div className="h-5 w-14 bg-slate-800 rounded" />
                <div className="h-5 w-24 bg-slate-800 rounded" />
              </div>
              {/* Route */}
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
              {/* Meta row */}
              <div className="flex gap-3 mt-2">
                <div className="h-3 w-28 bg-slate-800 rounded" />
                <div className="h-3 w-20 bg-slate-800 rounded" />
              </div>
            </div>
            {/* Buttons */}
            <div className="flex flex-col gap-2 shrink-0">
              <div className="h-8 w-28 bg-slate-800 rounded-xl" />
              <div className="h-8 w-28 bg-slate-800 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
