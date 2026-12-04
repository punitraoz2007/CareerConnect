import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { api } from '../services/api';

export function AboutPage() {
  const [stats, setStats] = useState({ activeJobs: 0, totalCompanies: 0, totalSeekers: 0 });

  useEffect(() => {
    api
      .get('/stats/public')
      .then((res) => setStats(res.data.stats || { activeJobs: 0, totalCompanies: 0, totalSeekers: 0 }))
      .catch(() => {});
  }, []);

  return (
    <div>
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="text-sm font-semibold text-blue-600">About CareerConnect</p>
              <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
                Clarity and accountability across every hiring step.
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                CareerConnect was engineered to replace opaque job boards with structured hiring workflows. Employers verify their organizations through administrator approval, publish transparent compensation bands, and review candidate resumes in one dedicated workspace.
              </p>

              <div className="mt-8 grid grid-cols-3 gap-6 border-t border-slate-100 pt-6">
                <div>
                  <p className="font-mono-tabular text-2xl font-bold text-slate-900">
                    {stats.activeJobs}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Live Roles</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-2xl font-bold text-slate-900">
                    {stats.totalCompanies}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Verified Companies</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-2xl font-bold text-slate-900">
                    {stats.totalSeekers}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Job Seekers</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/about_team_collaboration_1796043973351.jpg"
                  alt="CareerConnect hiring and product leadership team"
                  referrerPolicy="no-referrer"
                  className="h-80 w-full object-cover sm:h-96"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="font-display text-2xl font-bold text-slate-900">
          Built on Three Platform Principles
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-lg font-bold text-slate-900">
              01. Role-Based Governance
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Separate dedicated consoles for Job Seekers, Employers, and Platform Administrators ensure every action is verified and scoped.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-lg font-bold text-slate-900">
              02. Verified PDF Credentials
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Server-side file validation guarantees clean PDF resumes with strict ownership checks on downloads.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h3 className="font-display text-lg font-bold text-slate-900">
              03. Real-Time Pipeline Tracking
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Candidates never sit in the dark—every status update from an employer reflects immediately in the Job Seeker dashboard.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            to="/jobs"
            className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            Browse Open Roles
          </Link>
          <Link
            to="/contact"
            className="rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
          >
            Contact Our Team
          </Link>
        </div>
      </section>
    </div>
  );
}
