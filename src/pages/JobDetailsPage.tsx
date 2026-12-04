import { useState, useEffect, type FormEvent } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Flag,
  CheckCircle2,
  Upload,
  FileText,
  ExternalLink,
  X,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { CompanyMark } from '../components/CompanyMark';
import { StatusLabel } from '../components/StatusLabel';
import { formatSalaryRange, formatRelativeDate } from '../components/JobCard';
import type { Job } from '../types';

export function JobDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [hasApplied, setHasApplied] = useState(false);

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [reporting, setReporting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadDetails() {
      setLoading(true);
      try {
        const res = await api.get(`/jobs/${id}`);
        if (!active) return;
        setJob(res.data.job);

        if (user?.role === 'jobseeker') {
          const [savedRes, appsRes] = await Promise.all([
            api.get('/saved-jobs'),
            api.get('/applications/my-applications'),
          ]);
          if (!active) return;
          const savedMatch = (savedRes.data.savedJobs || []).some(
            (s: { jobId: { _id: string } }) => s.jobId._id === id
          );
          const appliedMatch = (appsRes.data.applications || []).some(
            (a: { jobId: { _id: string } | null }) => a.jobId?._id === id
          );
          setIsSaved(savedMatch);
          setHasApplied(appliedMatch);
        }
      } catch (err) {
        showToast(getApiErrorMessage(err, 'Job listing not found.'), 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (id) loadDetails();
    return () => {
      active = false;
    };
  }, [id, user, showToast]);

  const handleToggleSave = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'jobseeker') {
      showToast('Only Job Seekers can bookmark jobs.', 'info');
      return;
    }
    try {
      if (isSaved) {
        await api.delete(`/saved-jobs/${id}`);
        setIsSaved(false);
        showToast('Removed from saved jobs.', 'info');
      } else {
        await api.post(`/saved-jobs/${id}`);
        setIsSaved(true);
        showToast('Job saved to your bookmarks.', 'success');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleOpenApply = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'jobseeker') {
      showToast('Please sign in with a Job Seeker account to apply.', 'info');
      return;
    }
    setApplyModalOpen(true);
  };

  const handleApplySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!id) return;
    if (!resumeFile && !user?.resumeUrl) {
      showToast('Please attach a PDF resume to submit your application.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('jobId', id);
      formData.append('coverLetter', coverLetter);
      if (resumeFile) {
        formData.append('resume', resumeFile);
      }

      await api.post('/applications', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      setHasApplied(true);
      setApplyModalOpen(false);
      showToast('Your application has been submitted!', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to submit application.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!id || reportReason.trim().length < 5) {
      showToast('Please describe the issue (at least 5 characters).', 'error');
      return;
    }
    setReporting(true);
    try {
      await api.post(`/jobs/${id}/report`, { reason: reportReason.trim() });
      setReportModalOpen(false);
      setReportReason('');
      showToast('Listing reported for administrator review.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setReporting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-96 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    );
  }

  if (!job) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold text-slate-900">Job Listing Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">
          This position may have been closed or removed.
        </p>
        <Link
          to="/jobs"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Browse Jobs</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/jobs"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-blue-600 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to all jobs</span>
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Main Job Specification */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-4">
                <CompanyMark
                  logo={job.companyId?.logo}
                  companyName={job.companyId?.companyName || 'Company'}
                  size="lg"
                />
                <div>
                  <p className="text-sm font-semibold text-blue-600">
                    {job.companyId?.companyName}
                  </p>
                  <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    {job.title}
                  </h1>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-slate-500">
                    <span>{job.location}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.jobType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.experienceLevel} Level</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>Posted {formatRelativeDate(job.createdAt)}</span>
                  </div>
                </div>
              </div>
              <StatusLabel status={job.status} />
            </div>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 border-y border-slate-100 py-5">
              <div>
                <p className="text-xs font-medium text-slate-500">Annual Compensation</p>
                <p className="mt-1 font-mono-tabular text-base font-bold text-slate-900">
                  {formatSalaryRange(job.salaryMin, job.salaryMax)}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Employment Type</p>
                <p className="mt-1 text-base font-semibold text-slate-900">{job.jobType}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Experience Required</p>
                <p className="mt-1 text-base font-semibold text-slate-900">
                  {job.experienceLevel}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-7">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">Role Overview</h2>
                <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed whitespace-pre-line">
                  {job.description}
                </p>
              </div>

              {job.responsibilities && job.responsibilities.length > 0 && (
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Key Responsibilities
                  </h2>
                  <ul className="mt-3 space-y-2.5 text-sm sm:text-base text-slate-600">
                    {job.responsibilities.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 rounded-full bg-blue-600 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {job.requirements && job.requirements.length > 0 && (
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">Requirements</h2>
                  <ul className="mt-3 space-y-2.5 text-sm sm:text-base text-slate-600">
                    {job.requirements.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-2 h-1.5 w-1.5 rounded-full bg-slate-400 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {job.skills && job.skills.length > 0 && (
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900">Core Skills</h2>
                  <p className="mt-2.5 text-sm text-slate-700 font-medium leading-relaxed">
                    {job.skills.join('  ·  ')}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Action & Company Sidebar */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <h2 className="font-display text-base font-bold text-slate-900">Apply for this role</h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {job.applicantCount !== undefined
                ? `${job.applicantCount} candidate${job.applicantCount === 1 ? '' : 's'} have applied so far.`
                : 'Submit your PDF resume and optional cover letter.'}
            </p>

            <div className="mt-5 space-y-3">
              {hasApplied ? (
                <div className="flex items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Application Submitted</span>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={job.status !== 'active'}
                  onClick={handleOpenApply}
                  className="w-full rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {job.status === 'active' ? 'Apply Now' : 'Applications Closed'}
                </button>
              )}

              <button
                type="button"
                onClick={handleToggleSave}
                className={`flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors ${
                  isSaved
                    ? 'border-blue-200 bg-blue-50 text-blue-700'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
                <span>{isSaved ? 'Saved' : 'Save Job'}</span>
              </button>

              {user && (
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors"
                >
                  <Flag className="h-3.5 w-3.5" />
                  <span>Report this listing</span>
                </button>
              )}
            </div>
          </div>

          {job.companyId && (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-base font-bold text-slate-900">
                About {job.companyId.companyName}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {job.companyId.industry} · {job.companyId.companySize}
              </p>
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                {job.companyId.description}
              </p>
              {job.companyId.website && (
                <a
                  href={job.companyId.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700"
                >
                  <span>Visit Company Website</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Apply Now Modal */}
      {applyModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Apply to {job.title}
                </h3>
                <p className="text-xs text-slate-500">{job.companyId?.companyName}</p>
              </div>
              <button
                type="button"
                onClick={() => setApplyModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleApplySubmit} className="mt-5 space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  PDF Resume
                </label>
                {user?.resumeUrl && !resumeFile && (
                  <div className="mb-3 flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="h-4 w-4 shrink-0" />
                      <span className="truncate">
                        Using profile resume: <strong>{user.resumeName || 'resume.pdf'}</strong>
                      </span>
                    </div>
                  </div>
                )}

                <label className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-5 text-center hover:border-blue-500 transition-colors">
                  <Upload className="h-5 w-5 text-slate-400" />
                  <span className="mt-2 text-sm font-medium text-slate-700">
                    {resumeFile
                      ? resumeFile.name
                      : user?.resumeUrl
                        ? 'Or upload a different PDF resume (optional)'
                        : 'Upload PDF resume (max 5MB)'}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => setResumeFile(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Cover Letter (Optional)
                </label>
                <textarea
                  rows={4}
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                  placeholder="Share briefly why your background fits this role..."
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setApplyModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                Report Job Listing
              </h3>
              <button
                type="button"
                onClick={() => setReportModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleReportSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Reason for reporting
                </label>
                <textarea
                  rows={3}
                  required
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value)}
                  placeholder="Describe inaccurate details, spam, or policy concern..."
                  className="w-full rounded-lg border border-slate-200 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reporting}
                  className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {reporting ? 'Sending...' : 'Submit Report'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
