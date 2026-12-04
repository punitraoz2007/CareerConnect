import { Link } from 'react-router-dom';
import { Bookmark, ArrowUpRight } from 'lucide-react';
import { CompanyMark } from './CompanyMark';
import type { Job } from '../types';

interface JobCardProps {
  job: Job;
  isSaved?: boolean;
  onToggleSave?: (jobId: string) => void;
  savingId?: string | null;
}

export function formatSalaryRange(min: number, max: number): string {
  const fmt = (val: number) => {
    if (val >= 1000) {
      return `$${Math.round(val / 1000)}k`;
    }
    return `$${val}`;
  };
  return `${fmt(min)} – ${fmt(max)} / yr`;
}

export function formatRelativeDate(dateStr: string): string {
  const diffMs = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (days <= 0) return 'Today';
  if (days === 1) return '1d ago';
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

export function JobCard({ job, isSaved = false, onToggleSave, savingId }: JobCardProps) {
  const companyName = job.companyId?.companyName || 'Hiring Company';

  return (
    <article className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all duration-150 hover:border-blue-300 hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <CompanyMark logo={job.companyId?.logo} companyName={companyName} size="md" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-600 truncate">{companyName}</p>
              <Link
                to={`/jobs/${job._id}`}
                className="mt-0.5 block text-lg font-semibold text-slate-900 group-hover:text-blue-600 transition-colors leading-snug"
              >
                {job.title}
              </Link>
            </div>
          </div>

          {onToggleSave && (
            <button
              type="button"
              disabled={savingId === job._id}
              onClick={() => onToggleSave(job._id)}
              aria-label={isSaved ? 'Remove from saved jobs' : 'Save job'}
              className={`rounded-lg border p-2 transition-colors shrink-0 ${
                isSaved
                  ? 'border-blue-200 bg-blue-50 text-blue-600'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-800'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>

        {/* Unboxed clean metadata with typographic separators */}
        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
          <span>{job.location}</span>
          <span aria-hidden="true">·</span>
          <span>{job.jobType}</span>
          <span aria-hidden="true">·</span>
          <span>{job.experienceLevel}</span>
          <span aria-hidden="true">·</span>
          <span>{job.category}</span>
        </div>

        <p className="mt-3 text-sm text-slate-600 line-clamp-2 leading-relaxed">
          {job.description}
        </p>

        {job.skills && job.skills.length > 0 && (
          <p className="mt-3 text-xs text-slate-500 truncate">
            {job.skills.slice(0, 4).join('  /  ')}
          </p>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
        <div>
          <span className="font-mono-tabular text-sm font-semibold text-slate-900">
            {formatSalaryRange(job.salaryMin, job.salaryMax)}
          </span>
          <span className="ml-2 text-xs text-slate-400">
            {formatRelativeDate(job.createdAt)}
          </span>
        </div>
        <Link
          to={`/jobs/${job._id}`}
          className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap shrink-0"
        >
          <span>View Role</span>
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}
