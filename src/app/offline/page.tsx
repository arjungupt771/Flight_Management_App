export default function OfflinePage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="text-6xl mb-6">✈️</div>
        <h1 className="text-2xl font-bold mb-2">You&apos;re offline</h1>
        <p className="text-slate-400 mb-6">
          No internet connection. Your previously viewed bookings are still accessible below.
        </p>
        <a href="/my-bookings" className="btn-primary">
          View Cached Bookings
        </a>
      </div>
    </div>
  );
}
