import { useState, useEffect, useCallback } from 'react';
import { Routes, Route } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  ShieldCheck,
  Briefcase,
  FileText,
  Trash2,
  Check,
  X,
  Flag,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { DashboardLayout, type SidebarNavItem } from '../../layouts/DashboardLayout';
import { StatusLabel } from '../../components/StatusLabel';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { api, getApiErrorMessage } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { User, Job, Application } from '../../types';

const ADMIN_NAV: SidebarNavItem[] = [
  { label: 'Overview', to: '/dashboard/admin', icon: LayoutDashboard, end: true },
  { label: 'Employer Approvals', to: '/dashboard/admin/approvals', icon: ShieldCheck },
  { label: 'Manage Users', to: '/dashboard/admin/users', icon: Users },
  { label: 'Manage Jobs', to: '/dashboard/admin/jobs', icon: Briefcase },
  { label: 'Applications', to: '/dashboard/admin/applications', icon: FileText },
];

interface AdminDashboardData {
  stats: {
    totalUsers: number;
    totalEmployers: number;
    totalJobSeekers: number;
    totalJobs: number;
    totalApplications: number;
    pendingEmployersCount: number;
    reportedJobsCount: number;
  };
  registrationAnalytics: Array<{ month: string; jobseekers: number; employers: number }>;
  jobAnalytics: Array<{ month: string; jobs: number }>;
  recentUsers: User[];
  recentJobs: Job[];
}

export function AdminDashboard() {
  const { showToast } = useToast();
  const [dashboardData, setDashboardData] = useState<AdminDashboardData | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [onlyReportedJobs, setOnlyReportedJobs] = useState(false);

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    type: 'user' | 'job';
    id: string;
    label: string;
  }>({ open: false, type: 'user', id: '', label: '' });
  const [deleting, setDeleting] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, usersRes, jobsRes, appsRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/users'),
        api.get('/admin/jobs'),
        api.get('/admin/applications'),
      ]);
      setDashboardData(dashRes.data);
      setUsers(usersRes.data.users || []);
      setJobs(jobsRes.data.jobs || []);
      setApplications(appsRes.data.applications || []);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load admin analytics.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleApproval = async (employerId: string, approvalStatus: 'approved' | 'rejected') => {
    try {
      await api.put(`/admin/users/${employerId}/approval`, { approvalStatus });
      showToast(`Employer marked as ${approvalStatus}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      if (confirmState.type === 'user') {
        await api.delete(`/users/${confirmState.id}`);
        showToast('User account deleted.', 'success');
      } else {
        await api.delete(`/admin/jobs/${confirmState.id}`);
        showToast('Job listing removed.', 'success');
      }
      setConfirmState({ open: false, type: 'user', id: '', label: '' });
      loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleToggleJobStatus = async (job: Job) => {
    const nextStatus = job.status === 'active' ? 'closed' : 'active';
    try {
      await api.put(`/jobs/${job._id}`, { status: nextStatus });
      showToast(`Job status updated to ${nextStatus}.`, 'success');
      loadAll();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const filteredUsers = users.filter((u) => {
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
    if (userSearch.trim()) {
      const q = userSearch.toLowerCase();
      return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    }
    return true;
  });

  const employers = users.filter((u) => u.role === 'employer');
  const filteredJobs = onlyReportedJobs
    ? jobs.filter((j) => (j.reports?.length || 0) > 0)
    : jobs;

  return (
    <DashboardLayout
      title="Platform Administration"
      breadcrumb="Admin Console / Overview"
      navItems={ADMIN_NAV}
    >
      {loading && !dashboardData ? (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-xl border border-slate-200 bg-white" />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-xl border border-slate-200 bg-white" />
        </div>
      ) : (
        <Routes>
          <Route
            index
            element={
              <div className="space-y-6">
                {/* 5 KPI Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Total Users</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
                      {dashboardData?.stats.totalUsers ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Total Employers</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
                      {dashboardData?.stats.totalEmployers ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Total Job Seekers</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
                      {dashboardData?.stats.totalJobSeekers ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Total Jobs</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-blue-600">
                      {dashboardData?.stats.totalJobs ?? 0}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Total Applications</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
                      {dashboardData?.stats.totalApplications ?? 0}
                    </p>
                  </div>
                </div>

                {/* Analytics Charts */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Registration Analytics
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Monthly Job Seeker and Employer sign-ups
                    </p>
                    <div className="mt-4 h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dashboardData?.registrationAnalytics || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748b" />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748b" />
                          <Tooltip />
                          <Legend />
                          <Bar dataKey="jobseekers" name="Job Seekers" fill="#2563EB" radius={[4, 4, 0, 0]} />
                          <Bar dataKey="employers" name="Employers" fill="#0f172a" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Job Posting Analytics
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Monthly active roles published across the platform
                    </p>
                    <div className="mt-4 h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dashboardData?.jobAnalytics || []}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                          <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#64748b" />
                          <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748b" />
                          <Tooltip />
                          <Bar dataKey="jobs" name="Jobs Posted" fill="#2563EB" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Recent Users & Recent Jobs Tables */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <div className="border-b border-slate-200 px-6 py-4">
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Recent Users
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                          <tr>
                            <th className="px-5 py-3">Name</th>
                            <th className="px-5 py-3">Role</th>
                            <th className="px-5 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(dashboardData?.recentUsers || []).map((u) => (
                            <tr key={u._id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-3">
                                <p className="font-medium text-slate-900">{u.name}</p>
                                <p className="text-xs text-slate-500">{u.email}</p>
                              </td>
                              <td className="px-5 py-3 capitalize text-slate-700">{u.role}</td>
                              <td className="px-5 py-3">
                                <StatusLabel status={u.approvalStatus} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                    <div className="border-b border-slate-200 px-6 py-4">
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Recent Job Listings
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm">
                        <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                          <tr>
                            <th className="px-5 py-3">Title</th>
                            <th className="px-5 py-3">Company</th>
                            <th className="px-5 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {(dashboardData?.recentJobs || []).map((j) => (
                            <tr key={j._id} className="hover:bg-slate-50/70">
                              <td className="px-5 py-3">
                                <p className="font-medium text-slate-900">{j.title}</p>
                                <p className="text-xs text-slate-500">{j.location}</p>
                              </td>
                              <td className="px-5 py-3 text-slate-700">
                                {j.companyId?.companyName || '—'}
                              </td>
                              <td className="px-5 py-3">
                                <StatusLabel status={j.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            }
          />

          {/* Employer Approvals */}
          <Route
            path="approvals"
            element={
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-6 py-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Employer Account Approvals
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Review registered employers before allowing them to publish roles.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                      <tr>
                        <th className="px-6 py-3">Employer</th>
                        <th className="px-6 py-3">Location</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {employers.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-6 py-10 text-center text-slate-500">
                            No employer accounts registered yet.
                          </td>
                        </tr>
                      ) : (
                        employers.map((emp) => (
                          <tr key={emp._id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5">
                              <p className="font-semibold text-slate-900">{emp.name}</p>
                              <p className="text-xs text-slate-500">{emp.email}</p>
                            </td>
                            <td className="px-6 py-3.5 text-slate-600">{emp.location || '—'}</td>
                            <td className="px-6 py-3.5">
                              <StatusLabel status={emp.approvalStatus} />
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2">
                                {emp.approvalStatus !== 'approved' && (
                                  <button
                                    type="button"
                                    onClick={() => handleApproval(emp._id, 'approved')}
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                                  >
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Approve</span>
                                  </button>
                                )}
                                {emp.approvalStatus !== 'rejected' && (
                                  <button
                                    type="button"
                                    onClick={() => handleApproval(emp._id, 'rejected')}
                                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                                  >
                                    <X className="h-3.5 w-3.5" />
                                    <span>Reject</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            }
          />

          {/* Manage Users */}
          <Route
            path="users"
            element={
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-3 rounded-xl border border-slate-200 bg-white p-4">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search user name or email..."
                    className="flex-1 rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
                  >
                    <option value="all">All Roles</option>
                    <option value="jobseeker">Job Seekers</option>
                    <option value="employer">Employers</option>
                    <option value="admin">Admins</option>
                  </select>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                        <tr>
                          <th className="px-6 py-3">User</th>
                          <th className="px-6 py-3">Role</th>
                          <th className="px-6 py-3">Status</th>
                          <th className="px-6 py-3">Joined</th>
                          <th className="px-6 py-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredUsers.map((u) => (
                          <tr key={u._id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5">
                              <p className="font-semibold text-slate-900">{u.name}</p>
                              <p className="text-xs text-slate-500">{u.email}</p>
                            </td>
                            <td className="px-6 py-3.5 capitalize text-slate-700">{u.role}</td>
                            <td className="px-6 py-3.5">
                              <StatusLabel status={u.approvalStatus} />
                            </td>
                            <td className="px-6 py-3.5 font-mono-tabular text-xs text-slate-500">
                              {new Date(u.createdAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              {u.role !== 'admin' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmState({
                                      open: true,
                                      type: 'user',
                                      id: u._id,
                                      label: u.name,
                                    })
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                  <span>Delete</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            }
          />

          {/* Manage Jobs & Reported Jobs */}
          <Route
            path="jobs"
            element={
              <div className="space-y-4">
                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4">
                  <div>
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Job Listings & Moderation
                    </h2>
                    <p className="text-xs text-slate-500">
                      View, toggle availability, or remove flagged postings.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlyReportedJobs((prev) => !prev)}
                    className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      onlyReportedJobs
                        ? 'border-rose-200 bg-rose-50 text-rose-700'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Flag className="h-3.5 w-3.5" />
                    <span>
                      {onlyReportedJobs
                        ? 'Showing Reported Only'
                        : `Reported Jobs (${jobs.filter((j) => (j.reports?.length || 0) > 0).length})`}
                    </span>
                  </button>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                        <tr>
                          <th className="px-6 py-3">Job Title</th>
                          <th className="px-6 py-3">Company</th>
                          <th className="px-6 py-3">Status</th>
                          <th className="px-6 py-3">Reports</th>
                          <th className="px-6 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredJobs.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                              No job listings match this filter.
                            </td>
                          </tr>
                        ) : (
                          filteredJobs.map((job) => (
                            <tr key={job._id} className="hover:bg-slate-50/70">
                              <td className="px-6 py-3.5">
                                <p className="font-semibold text-slate-900">{job.title}</p>
                                <p className="text-xs text-slate-500">
                                  {job.location} · {job.category}
                                </p>
                              </td>
                              <td className="px-6 py-3.5 text-slate-700">
                                {job.companyId?.companyName || '—'}
                              </td>
                              <td className="px-6 py-3.5">
                                <StatusLabel status={job.status} />
                              </td>
                              <td className="px-6 py-3.5 font-mono-tabular text-xs text-slate-700">
                                {job.reports?.length ? (
                                  <span className="text-rose-600 font-semibold">
                                    {job.reports.length} flagged
                                  </span>
                                ) : (
                                  '0'
                                )}
                              </td>
                              <td className="px-6 py-3.5 text-right">
                                <div className="inline-flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleToggleJobStatus(job)}
                                    className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                  >
                                    {job.status === 'active' ? 'Close' : 'Reopen'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmState({
                                        open: true,
                                        type: 'job',
                                        id: job._id,
                                        label: job.title,
                                      })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            }
          />

          {/* Applications Monitor */}
          <Route
            path="applications"
            element={
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-6 py-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Platform Applications
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                      <tr>
                        <th className="px-6 py-3">Applicant</th>
                        <th className="px-6 py-3">Role</th>
                        <th className="px-6 py-3">Company</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3">Applied</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {applications.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                            No applications recorded yet.
                          </td>
                        </tr>
                      ) : (
                        applications.map((app) => (
                          <tr key={app._id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5">
                              <p className="font-semibold text-slate-900">
                                {app.jobSeekerId?.name || 'Candidate'}
                              </p>
                              <p className="text-xs text-slate-500">{app.jobSeekerId?.email}</p>
                            </td>
                            <td className="px-6 py-3.5 text-slate-800">{app.jobId?.title || '—'}</td>
                            <td className="px-6 py-3.5 text-slate-600">
                              {app.jobId?.companyId?.companyName || '—'}
                            </td>
                            <td className="px-6 py-3.5">
                              <StatusLabel status={app.status} />
                            </td>
                            <td className="px-6 py-3.5 font-mono-tabular text-xs text-slate-500">
                              {new Date(app.appliedAt).toLocaleDateString()}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            }
          />
        </Routes>
      )}

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.type === 'user' ? 'Delete User Account' : 'Delete Job Listing'}
        description={`Are you sure you want to permanently delete "${confirmState.label}"? This action cannot be undone.`}
        confirmLabel="Delete Permanently"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setConfirmState({ open: false, type: 'user', id: '', label: '' })}
      />
    </DashboardLayout>
  );
}
