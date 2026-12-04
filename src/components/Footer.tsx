import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-1">
            <Link to="/" className="font-display text-lg font-bold text-slate-900">
              CareerConnect
            </Link>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Structured recruitment software connecting vetted employers and ambitious professionals across engineering, design, product, and operations.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Platform</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/jobs" className="hover:text-blue-600 transition-colors">
                  Browse Open Roles
                </Link>
              </li>
              <li>
                <Link to="/companies" className="hover:text-blue-600 transition-colors">
                  Hiring Companies
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-blue-600 transition-colors">
                  Create Account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Company</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/about" className="hover:text-blue-600 transition-colors">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-blue-600 transition-colors">
                  Contact Support
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-blue-600 transition-colors">
                  Member Sign In
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-900">Workspaces</h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>
                <Link to="/dashboard/seeker" className="hover:text-blue-600 transition-colors">
                  Job Seeker Portal
                </Link>
              </li>
              <li>
                <Link to="/dashboard/employer" className="hover:text-blue-600 transition-colors">
                  Employer Console
                </Link>
              </li>
              <li>
                <Link to="/dashboard/admin" className="hover:text-blue-600 transition-colors">
                  Admin Console
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-100 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} CareerConnect Online Job Portal. All rights reserved.</p>
          <p>Web Development 3 Capstone Project</p>
        </div>
      </div>
    </footer>
  );
}
