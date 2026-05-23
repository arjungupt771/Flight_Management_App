import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="text-center max-w-sm">
        <div className="text-7xl font-mono font-bold text-slate-800 mb-2">404</div>
        <h1 className="text-2xl font-bold mb-2">Page not found</h1>
        <p className="text-slate-400 mb-8">
          This page doesn&apos;t exist or has been moved.
        </p>
        <Link href="/" className="btn-primary">
          Back to Search
        </Link>
      </div>
    </div>
  );
}
