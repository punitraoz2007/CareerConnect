import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  Briefcase,
  Users,
  Building2,
  Download,
  Trash2,
  Edit3,
  Eye,
  AlertTriangle,
  X,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { DashboardLayout, type SidebarNavItem } from '../../layouts/DashboardLayout';
import { StatusLabel } from '../../components/StatusLabel';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { CompanyMark } from '../../components/CompanyMark';
import { api, getApiErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { Job, Application, Company, ApplicationStatus, User } from '../../types';

const EMPLOYER_NAV: SidebarNavItem[] = [
  { label: 'Overview', to: '/dashboard/employer', icon: LayoutDashboard, end: true },
  { label: 'Post New Job', to: '/dashboard/employer/post-job', icon: PlusCircle },
  { label: 'Manage Jobs', to: '/dashboard/employer/jobs', icon: Briefcase },
  { label: 'Applicants', to: '/dashboard/employer/applicants', icon: Users },
  { label: 'Company Profile', to: '/dashboard/employer/company', icon: Building2 },
];

const CATEGORIES = [
  'Software Engineering',
  'Design & UX',
  'Data & Analytics',
  'Product Management',
  'Cybersecurity',
  'Marketing & Growth',
  'Sales & Operations',
  'Finance & Accounting',
];

function JobFormView({
  onSaved,
  hasCompany,
  isApproved,
}: {
  onSaved: () => void;
  hasCompany: boolean;
  isApproved: boolean;
}) {
  const { jobId } = useParams<{ jobId: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const isEdit = Boolean(jobId);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [jobType, setJobType] = useState('Full-Time');
  const [experienceLevel, setExperienceLevel] = useState('Mid');
  const [location, setLocation] = useState('');
  const [salaryMin, setSalaryMin] = useState('80000');
  const [salaryMax, setSalaryMax] = useState('120000');
  const [status, setStatus] = useState('active');
  const [description, setDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [requirements, setRequirements] = useState('');
  const [skills, setSkills] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!jobId) return;
    api
      .get(`/jobs/${jobId}`)
      .then((res) => {
        const j: Job = res.data.job;
        setTitle(j.title);
        setCategory(j.category);
        setJobType(j.jobType);
        setExperienceLevel(j.experienceLevel);
        setLocation(j.location);
        setSalaryMin(String(j.salaryMin));
        setSalaryMax(String(j.salaryMax));
        setStatus(j.status);
        setDescription(j.description);
        setResponsibilities((j.responsibilities || []).join('\n'));
        setRequirements((j.requirements || []).join('\n'));
        setSkills((j.skills || []).join(', '));
      })
      .catch((err) => showToast(getApiErrorMessage(err), 'error'));
  }, [jobId, showToast]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        title,
        category,
        jobType,
        experienceLevel,
        location,
        salaryMin: Number(salaryMin),
        salaryMax: Number(salaryMax),
        status,
        description,
        responsibilities: responsibilities
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        requirements: requirements
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        skills: skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (isEdit && jobId) {
        await api.put(`/jobs/${jobId}`, payload);
        showToast('Job listing updated.', 'success');
      } else {
        await api.post('/jobs', payload);
        showToast('New job listing published!', 'success');
      }
      onSaved();
      navigate('/dashboard/employer/jobs');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to save job listing.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isApproved && !isEdit) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Employer Approval Required
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          Your employer account is currently pending administrator verification. Once approved, you can publish live job listings immediately.
        </p>
      </div>
    );
  }

  if (!hasCompany && !isEdit) {
    return (
      <div className="rounded-xl border border-blue-200 bg-blue-50 p-6">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Complete Your Company Profile First
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          Job listings must be linked to a company profile.
        </p>
        <Link
          to="/dashboard/employer/company"
          className="mt-4 inline-block rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
        >
          Set Up Company Profile
        </Link>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 max-w-3xl">
      <h2 className="font-display text-xl font-bold text-slate-900">
        {isEdit ? 'Edit Job Listing' : 'Post a New Job'}
      </h2>
      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">Job Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Senior Backend Engineer"
            className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Job Type</label>
            <select
              value={jobType}
              onChange={(e) => setJobType(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="Full-Time">Full-Time</option>
              <option value="Part-Time">Part-Time</option>
              <option value="Contract">Contract</option>
              <option value="Remote">Remote</option>
              <option value="Internship">Internship</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Experience</label>
            <select
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="Entry">Entry</option>
              <option value="Mid">Mid</option>
              <option value="Senior">Senior</option>
              <option value="Lead">Lead</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Location</label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Austin, TX or Remote"
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Min Salary ($/yr)
            </label>
            <input
              type="number"
              required
              min={0}
              value={salaryMin}
              onChange={(e) => setSalaryMin(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 font-mono-tabular text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Max Salary ($/yr)
            </label>
            <input
              type="number"
              required
              min={0}
              value={salaryMax}
              onChange={(e) => setSalaryMax(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 font-mono-tabular text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
        </div>

        {isEdit && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full sm:w-48 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="active">Active</option>
              <option value="closed">Closed</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Role Description
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the mission, team structure, and day-to-day impact..."
            className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Responsibilities (one per line)
          </label>
          <textarea
            rows={3}
            value={responsibilities}
            onChange={(e) => setResponsibilities(e.target.value)}
            placeholder="Design scalable Node.js APIs&#10;Collaborate with product designers"
            className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Requirements (one per line)
          </label>
          <textarea
            rows={3}
            value={requirements}
            onChange={(e) => setRequirements(e.target.value)}
            placeholder="3+ years experience in TypeScript and React&#10;Familiarity with MongoDB indexing"
            className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1.5">
            Skills (comma-separated)
          </label>
          <input
            type="text"
            value={skills}
            onChange={(e) => setSkills(e.target.value)}
            placeholder="TypeScript, React, Node.js, MongoDB"
            className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? 'Saving...' : isEdit ? 'Update Job' : 'Publish Job'}
          </button>
          <Link
            to="/dashboard/employer/jobs"
            className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

export function EmployerDashboard() {
  const { user, company, setCompany } = useAuth();
  const { showToast } = useToast();

  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterJobId, setFilterJobId] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedApplicant, setSelectedApplicant] = useState<Application | null>(null);
  const [deleteJobTarget, setDeleteJobTarget] = useState<Job | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Company form state
  const [companyName, setCompanyName] = useState(company?.companyName || '');
  const [industry, setIndustry] = useState(company?.industry || '');
  const [companyLocation, setCompanyLocation] = useState(company?.location || '');
  const [companySize, setCompanySize] = useState(company?.companySize || '51-200 employees');
  const [website, setWebsite] = useState(company?.website || '');
  const [companyDesc, setCompanyDesc] = useState(company?.description || '');
  const [savingCompany, setSavingCompany] = useState(false);

  const loadEmployerData = useCallback(async () => {
    setLoading(true);
    try {
      const [jobsRes, appsRes, compRes] = await Promise.all([
        api.get('/jobs/employer/my-jobs'),
        api.get('/applications/employer'),
        api.get('/companies/employer/me'),
      ]);
      setJobs(jobsRes.data.jobs || []);
      setApplications(appsRes.data.applications || []);
      const c: Company | null = compRes.data.company || null;
      setCompany(c);
      if (c) {
        setCompanyName(c.companyName);
        setIndustry(c.industry);
        setCompanyLocation(c.location);
        setCompanySize(c.companySize);
        setWebsite(c.website);
        setCompanyDesc(c.description);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load employer workspace.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [setCompany, showToast]);

  useEffect(() => {
    loadEmployerData();
  }, [loadEmployerData]);

  const handleDeleteJob = async () => {
    if (!deleteJobTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/jobs/${deleteJobTarget._id}`);
      showToast('Job listing deleted.', 'success');
      setDeleteJobTarget(null);
      loadEmployerData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleStatusChange = async (applicationId: string, status: ApplicationStatus) => {
    try {
      await api.put(`/applications/${applicationId}/status`, { status });
      showToast(`Application updated to ${status}.`, 'success');
      loadEmployerData();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleDownloadResume = async (app: Application) => {
    try {
      const res = await api.get(`/applications/${app._id}/resume`, {
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = app.resumeOriginalName || 'candidate-resume.pdf';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to download resume PDF.'), 'error');
    }
  };

  const handleSaveCompany = async (e: FormEvent) => {
    e.preventDefault();
    setSavingCompany(true);
    try {
      const payload = {
        companyName,
        industry,
        location: companyLocation,
        companySize,
        website,
        description: companyDesc,
      };
      if (company) {
        const res = await api.put(`/companies/${company._id}`, payload);
        setCompany(res.data.company);
        showToast('Company profile updated.', 'success');
      } else {
        const res = await api.post('/companies', payload);
        setCompany(res.data.company);
        showToast('Company profile created!', 'success');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSavingCompany(false);
    }
  };

  const activeJobsCount = jobs.filter((j) => j.status === 'active').length;
  const pendingAppsCount = applications.filter((a) => a.status === 'pending').length;

  const pipelineChartData = [
    { stage: 'Pending', count: applications.filter((a) => a.status === 'pending').length },
    { stage: 'Reviewing', count: applications.filter((a) => a.status === 'reviewing').length },
    { stage: 'Shortlisted', count: applications.filter((a) => a.status === 'shortlisted').length },
    { stage: 'Accepted', count: applications.filter((a) => a.status === 'accepted').length },
    { stage: 'Rejected', count: applications.filter((a) => a.status === 'rejected').length },
  ];

  const filteredApplications = applications.filter((a) => {
    if (filterJobId !== 'all' && a.jobId?._id !== filterJobId) return false;
    if (filterStatus !== 'all' && a.status !== filterStatus) return false;
    return true;
  });

  return (
    <DashboardLayout
      title={company?.companyName || 'Employer Workspace'}
      breadcrumb="Employer Console"
      navItems={EMPLOYER_NAV}
      headerAction={
        <Link
          to="/dashboard/employer/post-job"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 whitespace-nowrap"
        >
          <PlusCircle className="h-4 w-4" />
          <span>Post New Job</span>
        </Link>
      }
    >
      {user && !user.isApproved && (
        <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <AlertTriangle className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Employer Verification Status: {user.approvalStatus.toUpperCase()}
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              An administrator must approve your employer account before you can publish new job listings.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      ) : (
        <Routes>
          <Route
            index
            element={
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <CompanyMark
                      logo={company?.logo}
                      companyName={company?.companyName || user?.name || 'Company'}
                      size="lg"
                    />
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        Welcome back, {user?.name}
                      </h2>
                      <p className="text-sm text-slate-600">
                        {company
                          ? `${company.companyName} · ${company.industry} · ${company.location}`
                          : 'Set up your company profile to attract qualified candidates.'}
                      </p>
                    </div>
                  </div>
                  <Link
                    to="/dashboard/employer/company"
                    className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap"
                  >
                    {company ? 'Edit Company Profile' : 'Create Company Profile'}
                  </Link>
                </div>

                {/* KPIs */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Total Jobs Posted</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-slate-900">
                      {jobs.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Active Jobs</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-emerald-600">
                      {activeJobsCount}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Total Applicants</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-blue-600">
                      {applications.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Pending Review</p>
                    <p className="mt-2 font-mono-tabular text-2xl font-bold text-amber-600">
                      {pendingAppsCount}
                    </p>
                  </div>
                </div>

                {/* Recruitment Chart */}
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Recruitment Pipeline Analytics
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Candidate distribution across application stages
                  </p>
                  <div className="mt-4 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={pipelineChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="stage" tick={{ fontSize: 12 }} stroke="#64748b" />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} stroke="#64748b" />
                        <Tooltip />
                        <Bar dataKey="count" name="Candidates" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Recent Applications */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Recent Applications
                    </h3>
                    <Link
                      to="/dashboard/employer/applicants"
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700"
                    >
                      View all applicants
                    </Link>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                        <tr>
                          <th className="px-6 py-3">Candidate</th>
                          <th className="px-6 py-3">Job</th>
                          <th className="px-6 py-3">Status</th>
                          <th className="px-6 py-3">Applied</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {applications.length === 0 ? (
                          <tr>
                            <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                              No applications received yet.
                            </td>
                          </tr>
                        ) : (
                          applications.slice(0, 5).map((app) => (
                            <tr key={app._id} className="hover:bg-slate-50/70">
                              <td className="px-6 py-3">
                                <p className="font-medium text-slate-900">
                                  {app.jobSeekerId?.name}
                                </p>
                                <p className="text-xs text-slate-500">{app.jobSeekerId?.email}</p>
                              </td>
                              <td className="px-6 py-3 text-slate-700">{app.jobId?.title}</td>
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
              </div>
            }
          />

          <Route
            path="post-job"
            element={
              <JobFormView
                onSaved={loadEmployerData}
                hasCompany={Boolean(company)}
                isApproved={Boolean(user?.isApproved)}
              />
            }
          />

          <Route
            path="edit-job/:jobId"
            element={
              <JobFormView
                onSaved={loadEmployerData}
                hasCompany={Boolean(company)}
                isApproved={Boolean(user?.isApproved)}
              />
            }
          />

          <Route
            path="jobs"
            element={
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Manage Job Listings
                  </h2>
                  <Link
                    to="/dashboard/employer/post-job"
                    className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
                  >
                    + Post New Job
                  </Link>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                      <tr>
                        <th className="px-6 py-3">Job Title</th>
                        <th className="px-6 py-3">Type</th>
                        <th className="px-6 py-3">Applicants</th>
                        <th className="px-6 py-3">Status</th>
                        <th className="px-6 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {jobs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                            You haven&apos;t posted any job listings yet.
                          </td>
                        </tr>
                      ) : (
                        jobs.map((job) => (
                          <tr key={job._id} className="hover:bg-slate-50/70">
                            <td className="px-6 py-3.5">
                              <p className="font-semibold text-slate-900">{job.title}</p>
                              <p className="text-xs text-slate-500">
                                {job.location} · {job.category}
                              </p>
                            </td>
                            <td className="px-6 py-3.5 text-slate-700">{job.jobType}</td>
                            <td className="px-6 py-3.5 font-mono-tabular text-slate-800">
                              {job.totalApplicants ?? 0}
                            </td>
                            <td className="px-6 py-3.5">
                              <StatusLabel status={job.status} />
                            </td>
                            <td className="px-6 py-3.5 text-right">
                              <div className="inline-flex items-center gap-2">
                                <Link
                                  to={`/dashboard/employer/edit-job/${job._id}`}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                  <span>Edit</span>
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => setDeleteJobTarget(job)}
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
            }
          />

          <Route
            path="applicants"
            element={
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row gap-3 rounded-xl border border-slate-200 bg-white p-4">
                  <select
                    value={filterJobId}
                    onChange={(e) => setFilterJobId(e.target.value)}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800"
                  >
                    <option value="all">All Posted Jobs</option>
                    {jobs.map((j) => (
                      <option key={j._id} value={j._id}>
                        {j.title}
                      </option>
                    ))}
                  </select>
                  <select
                    value={filterStatus}
                    onChange={(e) => setFilterStatus(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800"
                  >
                    <option value="all">All Statuses</option>
                    <option value="pending">Pending</option>
                    <option value="reviewing">Reviewing</option>
                    <option value="shortlisted">Shortlisted</option>
                    <option value="accepted">Accepted</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
                        <tr>
                          <th className="px-6 py-3">Applicant</th>
                          <th className="px-6 py-3">Role</th>
                          <th className="px-6 py-3">Resume</th>
                          <th className="px-6 py-3">Status</th>
                          <th className="px-6 py-3 text-right">Manage</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredApplications.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-6 py-10 text-center text-slate-500">
                              No applicants match the selected filters.
                            </td>
                          </tr>
                        ) : (
                          filteredApplications.map((app) => (
                            <tr key={app._id} className="hover:bg-slate-50/70">
                              <td className="px-6 py-3.5">
                                <p className="font-semibold text-slate-900">
                                  {app.jobSeekerId?.name}
                                </p>
                                <p className="text-xs text-slate-500">{app.jobSeekerId?.email}</p>
                              </td>
                              <td className="px-6 py-3.5 text-slate-700">{app.jobId?.title}</td>
                              <td className="px-6 py-3.5">
                                <button
                                  type="button"
                                  onClick={() => handleDownloadResume(app)}
                                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>Download PDF</span>
                                </button>
                              </td>
                              <td className="px-6 py-3.5">
                                <select
                                  value={app.status}
                                  onChange={(e) =>
                                    handleStatusChange(app._id, e.target.value as ApplicationStatus)
                                  }
                                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                                >
                                  <option value="pending">Pending</option>
                                  <option value="reviewing">Reviewing</option>
                                  <option value="shortlisted">Shortlisted</option>
                                  <option value="accepted">Accepted</option>
                                  <option value="rejected">Rejected</option>
                                </select>
                              </td>
                              <td className="px-6 py-3.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => setSelectedApplicant(app)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  <span>Profile</span>
                                </button>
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

          <Route
            path="company"
            element={
              <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 max-w-3xl">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {company ? 'Edit Company Profile' : 'Create Company Profile'}
                </h2>
                <form onSubmit={handleSaveCompany} className="mt-6 space-y-5">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Company Name
                      </label>
                      <input
                        type="text"
                        required
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Industry
                      </label>
                      <input
                        type="text"
                        required
                        value={industry}
                        onChange={(e) => setIndustry(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Location
                      </label>
                      <input
                        type="text"
                        required
                        value={companyLocation}
                        onChange={(e) => setCompanyLocation(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1.5">
                        Company Size
                      </label>
                      <select
                        value={companySize}
                        onChange={(e) => setCompanySize(e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      >
                        <option value="1-10 employees">1-10 employees</option>
                        <option value="11-50 employees">11-50 employees</option>
                        <option value="51-200 employees">51-200 employees</option>
                        <option value="201-500 employees">201-500 employees</option>
                        <option value="501-1000 employees">501-1000 employees</option>
                        <option value="1000+ employees">1000+ employees</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Website URL
                    </label>
                    <input
                      type="url"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      placeholder="https://company.com"
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">
                      Company Description
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={companyDesc}
                      onChange={(e) => setCompanyDesc(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={savingCompany}
                    className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {savingCompany ? 'Saving...' : 'Save Company Profile'}
                  </button>
                </form>
              </div>
            }
          />
        </Routes>
      )}

      {/* Applicant Profile Drawer Modal */}
      {selectedApplicant && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {(selectedApplicant.jobSeekerId as User)?.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {(selectedApplicant.jobSeekerId as User)?.headline ||
                    (selectedApplicant.jobSeekerId as User)?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApplicant(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500">Email:</span>{' '}
                  <span className="font-medium text-slate-900">
                    {(selectedApplicant.jobSeekerId as User)?.email}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Phone:</span>{' '}
                  <span className="font-medium text-slate-900">
                    {(selectedApplicant.jobSeekerId as User)?.phone || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Location:</span>{' '}
                  <span className="font-medium text-slate-900">
                    {(selectedApplicant.jobSeekerId as User)?.location || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Status:</span>{' '}
                  <StatusLabel status={selectedApplicant.status} />
                </div>
              </div>

              {(selectedApplicant.jobSeekerId as User)?.skills?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-slate-500">Skills</p>
                  <p className="mt-1 text-slate-800">
                    {(selectedApplicant.jobSeekerId as User).skills.join(' · ')}
                  </p>
                </div>
              )}

              {(selectedApplicant.jobSeekerId as User)?.experienceSummary && (
                <div>
                  <p className="text-xs font-semibold text-slate-500">Experience Summary</p>
                  <p className="mt-1 text-slate-700 leading-relaxed">
                    {(selectedApplicant.jobSeekerId as User).experienceSummary}
                  </p>
                </div>
              )}

              {selectedApplicant.coverLetter && (
                <div>
                  <p className="text-xs font-semibold text-slate-500">Cover Letter</p>
                  <p className="mt-1 rounded-lg bg-slate-50 p-3 text-slate-700 leading-relaxed">
                    {selectedApplicant.coverLetter}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleDownloadResume(selectedApplicant)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Resume PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedApplicant(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteJobTarget)}
        title="Delete Job Listing"
        description={`Are you sure you want to delete "${deleteJobTarget?.title}"? All linked applications will also be removed.`}
        confirmLabel="Delete Job"
        loading={deleting}
        onConfirm={handleDeleteJob}
        onCancel={() => setDeleteJobTarget(null)}
      />
    </DashboardLayout>
  );
}
