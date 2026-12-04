import { useState, useEffect, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldAlert, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api, getApiErrorMessage } from '../services/api';

export function LoginPage() {
  const { user, login, setupAdmin, getDashboardPath } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // First-run admin claim state
  const [adminExists, setAdminExists] = useState(true);
  const [showAdminSetup, setShowAdminSetup] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [claimingAdmin, setClaimingAdmin] = useState(false);

  useEffect(() => {
    if (user) {
      navigate(getDashboardPath(user.role), { replace: true });
    }
  }, [user, navigate, getDashboardPath]);

  useEffect(() => {
    api
      .get('/auth/admin-status')
      .then((res) => setAdminExists(Boolean(res.data.adminExists)))
      .catch(() => setAdminExists(true));
  }, []);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const signedInUser = await login(email.trim(), password);
      showToast(`Welcome back, ${signedInUser.name}!`, 'success');
      navigate(getDashboardPath(signedInUser.role), { replace: true });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Invalid email or password.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSetup = async (e: FormEvent) => {
    e.preventDefault();
    setClaimingAdmin(true);
    try {
      const admin = await setupAdmin(adminName.trim(), adminEmail.trim(), adminPassword);
      showToast('Administrator account claimed and signed in.', 'success');
      navigate(getDashboardPath(admin.role), { replace: true });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to create administrator account.'), 'error');
    } finally {
      setClaimingAdmin(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Sign in to CareerConnect
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Access your Job Seeker, Employer, or Admin workspace.
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-sm font-medium text-slate-700">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-blue-600 hover:text-blue-700"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          New to CareerConnect?{' '}
          <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-700">
            Create an account
          </Link>
        </p>
      </div>

      {/* First-Run Admin Claim Panel when no Admin exists yet */}
      {!adminExists && (
        <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="flex-1">
              <h2 className="font-display text-sm font-bold text-slate-900">
                First-Run Administrator Setup
              </h2>
              <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                No administrator account exists yet. Claim the initial Admin account securely to approve employers and manage platform data.
              </p>

              {!showAdminSetup ? (
                <button
                  type="button"
                  onClick={() => setShowAdminSetup(true)}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Claim First Admin Account</span>
                </button>
              ) : (
                <form onSubmit={handleAdminSetup} className="mt-4 space-y-3">
                  <input
                    type="text"
                    required
                    value={adminName}
                    onChange={(e) => setAdminName(e.target.value)}
                    placeholder="Admin Full Name"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@careerconnect.local"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Choose strong password (min 6 chars)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="submit"
                      disabled={claimingAdmin}
                      className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      {claimingAdmin ? 'Creating...' : 'Create & Sign In as Admin'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAdminSetup(false)}
                      className="text-xs font-medium text-slate-600 hover:text-slate-900 px-2 py-2"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
