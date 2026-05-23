export default function BookingLoading() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 animate-pulse">
      <div className="h-8 w-52 bg-slate-800 rounded mb-2" />
      <div className="h-4 w-64 bg-slate-800 rounded mb-8" />

      {/* Flight summary */}
      <div className="card p-4 mb-6 flex items-center gap-4">
        <div className="h-8 w-20 bg-slate-800 rounded-lg" />
        <div className="flex-1">
          <div className="h-5 w-40 bg-slate-800 rounded mb-1" />
          <div className="h-4 w-32 bg-slate-800 rounded" />
        </div>
        <div>
          <div className="h-4 w-20 bg-slate-800 rounded mb-1 ml-auto" />
          <div className="h-6 w-24 bg-slate-800 rounded ml-auto" />
        </div>
      </div>

      {/* Form skeleton */}
      <div className="card p-6 space-y-5">
        {[1, 2, 3].map((i) => (
          <div key={i}>
            <div className="h-4 w-36 bg-slate-800 rounded mb-1.5" />
            <div className="h-10 w-full bg-slate-800 rounded-xl" />
          </div>
        ))}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="h-4 w-24 bg-slate-800 rounded mb-1.5" />
            <div className="h-10 w-full bg-slate-800 rounded-xl" />
          </div>
          <div>
            <div className="h-4 w-24 bg-slate-800 rounded mb-1.5" />
            <div className="h-10 w-full bg-slate-800 rounded-xl" />
          </div>
        </div>
        <div className="h-12 w-full bg-slate-800 rounded-xl" />
      </div>
    </div>
  );
}
