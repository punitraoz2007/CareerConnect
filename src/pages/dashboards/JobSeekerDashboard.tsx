import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import {
  LayoutDashboard,
  UserRound,
  FileCheck,
  Bookmark,
  Upload,
  Download,
  Trash2,
  ExternalLink,
  FileText,
} from 'lucide-react';
import { DashboardLayout, type SidebarNavItem } from '../../layouts/DashboardLayout';
import { StatusLabel } from '../../components/StatusLabel';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { JobCard } from '../../components/JobCard';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { Application, Job, SavedJobItem, User } from '../../types';

const SEEKER_NAV: SidebarNavItem[] = [
  { label: 'Overview', to: '/dashboard/seeker', icon: LayoutDashboard, end: true },
  { label: 'My Profile & Resume', to: '/dashboard/seeker/profile', icon: UserRound },
  { label: 'My Applications', to: '/dashboard/seeker/applications', icon: FileCheck },
  { label: 'Saved Jobs', to: '/dashboard/seeker/saved', icon: Bookmark },
];

function calculateProfileCompletion(user: User | null): number {
  if (!user) return 0;
  const checks = [
    Boolean(user.name),
    Boolean(user.phone),
    Boolean(user.headline),
    Boolean(user.location),
    Boolean(user.bio),
    Boolean(user.skills && user.skills.length > 0),
    Boolean(user.experienceSummary),
    Boolean(user.resumeUrl),
  ];
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

export function JobSeekerDashboard() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [applications, setApplications] = useState<Application[]>([]);
  const [savedJobs, setSavedJobs] = useState<SavedJobItem[]>([]);
  const [recommendedJobs, setRecommendedJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  // Profile form state
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [location, setLocation] = useState(user?.location || '');
  const [headline, setHeadline] = useState(user?.headline || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [skills, setSkills] = useState((user?.skills || []).join(', '));
  const [experienceSummary, setExperienceSummary] = useState(user?.experienceSummary || '');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [withdrawTarget, setWithdrawTarget] = useState<Application | null>(null);
  const [withdrawing, setWithdrawing] = useState(false);

  const loadSeekerData = useCallback(async () => {
    setLoading(true);
    try {
      const [appsRes, savedRes, jobsRes] = await Promise.all([
        api.get('/applications/my-applications'),
        api.get('/saved-jobs'),
        api.get('/jobs', { params: { limit: 4 } }),
      ]);
      setApplications(appsRes.data.applications || []);
      setSavedJobs(savedRes.data.savedJobs || []);
      setRecommendedJobs(jobsRes.data.jobs || []);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load dashboard data.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadSeekerData();
  }, [loadSeekerData]);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setPhone(user.phone || '');
    setLocation(user.location || '');
    setHeadline(user.headline || '');
    setBio(user.bio || '');
    setSkills((user.skills || []).join(', '));
    setExperienceSummary(user.experienceSummary || '');
  }, [user]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('phone', phone);
      formData.append('location', location);
      formData.append('headline', headline);
      formData.append('bio', bio);
      formData.append('skills', skills);
      formData.append('experienceSummary', experienceSummary);
      if (resumeFile) {
        formData.append('resume', resumeFile);
      }

      const res = await api.put('/users/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setUser(res.data.user);
      setResumeFile(null);
      showToast('Profile and resume saved.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to update profile.'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleDownloadMyResume = async () => {
    try {
      const res = await api.get('/users/profile/resume', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = user?.resumeName || 'my-resume.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to download resume.'), 'error');
    }
  };

  const handleWithdrawApplication = async () => {
    if (!withdrawTarget) return;
    setWithdrawing(true);
    try {
      await api.delete(`/applications/${withdrawTarget._id}`);
      showToast('Application withdrawn.', 'info');
      setWithdrawTarget(null);
      loadSeekerData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setWithdrawing(false);
    }
  };

  const handleUnsaveJob = async (jobId: string) => {
    try {
      await api.delete(`/saved-jobs/${jobId}`);
      setSavedJobs((prev) => prev.filter((item) => item.jobId._id !== jobId));
      showToast('Removed from saved jobs.', 'info');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const completionPct = calculateProfileCompletion(user);
  const pendingCount = applications.filter(
    (a) => a.status === 'pending' || a.status === 'reviewing' || a.status === 'shortlisted'
  ).length;
  const acceptedCount = applications.filter((a) => a.status === 'accepted').length;
  const rejectedCount = applications.filter((a) => a.status === 'rejected').length;

  return (
    <DashboardLayout
      title={`Welcome, ${user?.name || 'Candidate'}`}
      breadcrumb="Job Seeker Workspace"
      navItems={SEEKER_NAV}
      headerAction={
        <Link
          to="/jobs"
          className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
        >
          Browse Jobs
        </Link>
      }
    >
      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <Routes>
          <Route
            index
            element={
              <div className="space-y-6">
                {/* Profile Completion Banner */}
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Profile Completion
                      </h2>
                      <p className="mt-0.5 text-sm text-slate-600">
                        {completionPct === 100
                          ? 'Your profile and PDF resume are complete and ready for employers.'
                          : 'Complete your headline, skills, and PDF resume to stand out to recruiters.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="font-mono-tabular text-lg font-bold text-blue-600">
                        {completionPct}%
                      </span>
                      <Link
                        to="/dashboard/seeker/profile"
                        className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                      >
                        Update Profile
                      </Link>
                    </div>
                  </div>
                  <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${completionPct}%` }}
                    />
                  </div>
                </div>

                {/* KPIs */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Total Applications</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
                      {applications.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Active / Pending</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-amber-600">
                      {pendingCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Accepted</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-emerald-600">
                      {acceptedCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Rejected</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-rose-600">
                      {rejectedCount}
                    </p>
                  </div>
                </div>

                {/* Recent Applications */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Recent Applications
                    </h3>
                    <Link
                      to="/dashboard/seeker/applications"
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      View all
                    </Link>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                        <tr>
                          <th className="px-6 py-3">Role</th>
                          <th className="px-6 py-3">Company</th>
                          <th className="px-6 py-3">Status</th>
                          <th className="px-6 py-3">Applied</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {applications.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                              You haven&apos;t applied to any roles yet.{' '}
                              <Link to="/jobs" className="text-blue-600 font-semibold">
                                Browse jobs
                              </Link>
                            </td>
                          </tr>
                        ) : (
                          applications.slice(0, 5).map((app) => (
                            <tr key={app._id} className="hover:bg-slate-50/70">
                              <td className="px-6 py-3 font-medium text-slate-900">
                                {app.jobId ? (
                                  <Link
                                    to={`/jobs/${app.jobId._id}`}
                                    className="hover:text-blue-600"
                                  >
                                    {app.jobId.title}
                                  </Link>
                                ) : (
                                  'Listing Closed'
                                )}
                              </td>
                              <td className="px-6 py-3 text-slate-600">
                                {app.jobId?.companyId?.companyName || '—'}
                              </td>
                              <td className="px-6 py-3">
                                <StatusLabel status={app.status} />
                              </td>
                              <td className="px-6 py-3 font-mono-tabular text-xs text-slate-500">
                                {new Date(app.appliedAt).toLocaleDateString()}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Recommended Jobs */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Recommended Openings
                    </h3>
                    <Link to="/jobs" className="text-xs font-semibold text-blue-600">
                      See all jobs
                    </Link>
                  </div>
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {recommendedJobs.map((job) => (
                      <JobCard key={job._id} job={job} />
                    ))}
                  </div>
                </div>
              </div>
            }
          />

          {/* My Profile & Resume Management */}
          <Route
            path="profile"
            element={
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 max-w-3xl">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  My Profile &amp; Resume
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  Keep your candidate details and PDF resume current for faster applications.
                </p>

                <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Phone Number
                      </label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Professional Headline
                      </label>
                      <input
                        type="text"
                        value={headline}
                        onChange={(e) => setHeadline(e.target.value)}
                        placeholder="Full-Stack Developer (React, Node.js)"
                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Location
                      </label>
                      <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        placeholder="San Francisco, CA"
                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Skills (comma-separated)
                    </label>
                    <input
                      type="text"
                      value={skills}
                      onChange={(e) => setSkills(e.target.value)}
                      placeholder="React, TypeScript, Node.js, MongoDB"
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Experience Summary
                    </label>
                    <input
                      type="text"
                      value={experienceSummary}
                      onChange={(e) => setExperienceSummary(e.target.value)}
                      placeholder="3+ years building full-stack SaaS applications"
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Bio</label>
                    <textarea
                      rows={3}
                      value={bio}
                      onChange={(e) => setBio(e.target.value)}
                      placeholder="Brief summary of your career background..."
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  {/* Resume PDF Management */}
                  <div className="border-t border-slate-100 pt-5">
                    <label className="block text-sm font-medium text-slate-700 mb-2">
                      Resume Management (PDF Only, Max 5MB)
                    </label>
                    {user?.resumeUrl && (
                      <div className="mb-3 flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="h-4 w-4 text-blue-600 shrink-0" />
                          <span className="text-sm font-medium text-slate-800 truncate">
                            {user.resumeName || 'profile-resume.pdf'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleDownloadMyResume}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700 shrink-0"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download</span>
                        </button>
                      </div>
                    )}

                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center hover:border-blue-500 transition-colors">
                      <Upload className="h-5 w-5 text-slate-400" />
                      <span className="mt-2 text-sm font-medium text-slate-700">
                        {resumeFile
                          ? `Selected: ${resumeFile.name}`
                          : user?.resumeUrl
                            ? 'Upload new PDF to replace current resume'
                            : 'Upload PDF resume'}
                      </span>
                      <input
                        type="file"
                        accept="application/pdf,.pdf"
                        onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {savingProfile ? 'Saving...' : 'Save Profile & Resume'}
                  </button>
                </form>
              </div>
            }
          />

          {/* My Applications */}
          <Route
            path="applications"
            element={
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="border-b border-slate-200 px-6 py-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    My Job Applications
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                      <tr>
                        <th className="px-6 py-3">Position</th>
                        <th className="px-6 py-3">Company</th>
                        <th className="px-6 py-3">Applied Date</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {applications.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                            No applications submitted yet.
                          </td>
                        </tr>
                      ) : (
                        applications.map((app) => (
                          <tr key={app._id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5">
                              {app.jobId ? (
                                <Link
                                  to={`/jobs/${app.jobId._id}`}
                                  className="font-semibold text-slate-900 hover:text-blue-600 inline-flex items-center gap-1"
                                >
                                  <span>{app.jobId.title}</span>
                                  <ExternalLink className="h-3.5 w-3.5 text-slate-400" />
                                </Link>
                              ) : (
                                <span className="text-slate-500">Removed Listing</span>
                              )}
                            </td>
                            <td className="px-6 py-3.5 text-slate-700">
                              {app.jobId?.companyId?.companyName || '—'}
                            </td>
                            <td className="px-6 py-3.5 font-mono-tabular text-xs text-slate-500">
                              {new Date(app.appliedAt).toLocaleDateString()}
                            </td>
                            <td className="px-6 py-3.5">
                              <StatusLabel status={app.status} />
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <button
                                type="button"
                                onClick={() => setWithdrawTarget(app)}
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Withdraw</span>
                              </button>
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

          {/* Saved Jobs */}
          <Route
            path="saved"
            element={
              <div className="space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900">Saved Jobs</h2>
                {savedJobs.length === 0 ? (
                  <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                    <Bookmark className="mx-auto h-8 w-8 text-slate-400" />
                    <p className="mt-3 text-sm text-slate-600">
                      You have no bookmarked jobs yet.
                    </p>
                    <Link
                      to="/jobs"
                      className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                    >
                      Explore Jobs
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {savedJobs.map((item) => (
                      <JobCard
                        key={item._id}
                        job={item.jobId}
                        isSaved={true}
                        onToggleSave={handleUnsaveJob}
                      />
                    ))}
                  </div>
                )}
              </div>
            }
          />
        </Routes>
      )}

      <ConfirmDialog
        open={Boolean(withdrawTarget)}
        title="Withdraw Application"
        description={`Withdraw your application for "${withdrawTarget?.jobId?.title || 'this role'}"? You can apply again later if the role remains active.`}
        confirmLabel="Withdraw Application"
        loading={withdrawing}
        onConfirm={handleWithdrawApplication}
        onCancel={() => setWithdrawTarget(null)}
      />
    </DashboardLayout>
  );
}
