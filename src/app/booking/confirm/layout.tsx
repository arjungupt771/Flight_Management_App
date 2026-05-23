import { Suspense } from 'react';
import ConfirmPage from './page';

export default function ConfirmPageWrapper() {
  return (
    <Suspense
      fallback={
        <div className="max-w-2xl mx-auto px-4 py-20 text-center">
          <div className="w-8 h-8 rounded-full border-2 border-blue-500 border-t-transparent animate-spin mx-auto mb-4" />
          <p className="text-slate-400 text-sm">Loading your booking…</p>
        </div>
      }
    >
      <ConfirmPage />
    </Suspense>
  );
}
