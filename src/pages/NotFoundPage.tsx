import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-24 text-center">
      <p className="font-mono-tabular text-sm font-semibold text-blue-600">Error 404</p>
      <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-slate-900">
        Page not found
      </h1>
      <p className="mt-3 text-sm sm:text-base text-slate-600">
        The page you requested does not exist or has been moved.
      </p>
      <div className="mt-7 flex items-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Go Home</span>
        </Link>
        <Link
          to="/jobs"
          className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Browse Jobs
        </Link>
      </div>
    </div>
  );
}
