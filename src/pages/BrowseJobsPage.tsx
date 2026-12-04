import { useState, useEffect, useCallback, type FormEvent } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, MapPin, SlidersHorizontal, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { JobCard } from '../components/JobCard';
import type { Job, Pagination } from '../types';

const JOB_TYPES = ['All', 'Full-Time', 'Part-Time', 'Contract', 'Remote', 'Internship'];
const EXPERIENCE_LEVELS = ['All', 'Entry', 'Mid', 'Senior', 'Lead'];
const SALARY_THRESHOLDS = [
  { label: 'Any Salary', value: '' },
  { label: '$60,000+', value: '60000' },
  { label: '$100,000+', value: '100000' },
  { label: '$140,000+', value: '140000' },
  { label: '$170,000+', value: '170000' },
];

export function BrowseJobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [keyword, setKeyword] = useState(searchParams.get('keyword') || '');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [jobType, setJobType] = useState(searchParams.get('jobType') || 'All');
  const [experienceLevel, setExperienceLevel] = useState(searchParams.get('experienceLevel') || 'All');
  const [salaryMin, setSalaryMin] = useState(searchParams.get('salaryMin') || '');
  const [sort, setSort] = useState(searchParams.get('sort') || 'latest');
  const [page, setPage] = useState(Number(searchParams.get('page')) || 1);

  const [jobs, setJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<Array<{ name: string; count: number }>>([]);
  const [pagination, setPagination] = useState<Pagination>({ total: 0, page: 1, pages: 1 });
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingId, setSavingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchJobs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/jobs', {
        params: {
          keyword: keyword.trim() || undefined,
          location: location.trim() || undefined,
          category: category !== 'All' ? category : undefined,
          jobType: jobType !== 'All' ? jobType : undefined,
          experienceLevel: experienceLevel !== 'All' ? experienceLevel : undefined,
          salaryMin: salaryMin || undefined,
          sort,
          page,
          limit: 9,
        },
      });
      setJobs(res.data.jobs || []);
      setCategories(res.data.categories || []);
      setPagination(res.data.pagination || { total: 0, page: 1, pages: 1 });
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load job listings.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [keyword, location, category, jobType, experienceLevel, salaryMin, sort, page, showToast]);

  useEffect(() => {
    fetchJobs();
  }, [fetchJobs]);

  useEffect(() => {
    if (user?.role !== 'jobseeker') return;
    api
      .get('/saved-jobs')
      .then((res) => {
        const ids = new Set<string>(
          (res.data.savedJobs || []).map((item: { jobId: { _id: string } }) => item.jobId._id)
        );
        setSavedIds(ids);
      })
      .catch(() => {});
  }, [user]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    const next = new URLSearchParams();
    if (keyword.trim()) next.set('keyword', keyword.trim());
    if (location.trim()) next.set('location', location.trim());
    if (category !== 'All') next.set('category', category);
    if (jobType !== 'All') next.set('jobType', jobType);
    if (experienceLevel !== 'All') next.set('experienceLevel', experienceLevel);
    if (salaryMin) next.set('salaryMin', salaryMin);
    if (sort !== 'latest') next.set('sort', sort);
    setSearchParams(next);
  };

  const resetFilters = () => {
    setKeyword('');
    setLocation('');
    setCategory('All');
    setJobType('All');
    setExperienceLevel('All');
    setSalaryMin('');
    setSort('latest');
    setPage(1);
    setSearchParams({});
  };

  const handleToggleSave = async (jobId: string) => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'jobseeker') {
      showToast('Only Job Seeker accounts can bookmark jobs.', 'info');
      return;
    }
    setSavingId(jobId);
    try {
      if (savedIds.has(jobId)) {
        await api.delete(`/saved-jobs/${jobId}`);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(jobId);
          return next;
        });
        showToast('Job removed from saved list.', 'info');
      } else {
        await api.post(`/saved-jobs/${jobId}`);
        setSavedIds((prev) => new Set(prev).add(jobId));
        showToast('Job saved to your bookmarks.', 'success');
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Browse Open Jobs</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Filter active positions by role, skills, location, compensation, and seniority.
          </p>
        </div>
        <p className="font-mono-tabular text-sm font-medium text-slate-600">
          {pagination.total} {pagination.total === 1 ? 'position' : 'positions'} found
        </p>
      </div>

      {/* Filter Toolbar */}
      <form
        onSubmit={handleSearchSubmit}
        className="mt-6 rounded-xl border border-slate-200 bg-white p-5 space-y-4"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="md:col-span-5 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-blue-600 focus-within:bg-white">
            <Search className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Search job title, skills, or company"
              className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="md:col-span-4 flex items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-blue-600 focus-within:bg-white">
            <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Location or Remote"
              className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3 flex items-center gap-2">
            <button
              type="submit"
              className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              Apply Search
            </button>
            <button
              type="button"
              onClick={resetFilters}
              title="Reset all filters"
              className="rounded-lg border border-slate-200 p-2.5 text-slate-600 hover:bg-slate-50 transition-colors"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5 pt-2 border-t border-slate-100">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name} ({c.count})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Job Type</label>
            <select
              value={jobType}
              onChange={(e) => {
                setJobType(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {JOB_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type === 'All' ? 'All Job Types' : type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Experience</label>
            <select
              value={experienceLevel}
              onChange={(e) => {
                setExperienceLevel(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {EXPERIENCE_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl === 'All' ? 'All Levels' : lvl}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Minimum Salary</label>
            <select
              value={salaryMin}
              onChange={(e) => {
                setSalaryMin(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              {SALARY_THRESHOLDS.map((s) => (
                <option key={s.label} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1">Sort By</label>
            <select
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="latest">Latest Posted</option>
              <option value="salary_desc">Highest Salary</option>
              <option value="salary_asc">Lowest Salary</option>
            </select>
          </div>
        </div>
      </form>

      {/* Results Grid */}
      {loading ? (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div
              key={n}
              className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white p-6"
            />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-12 text-center">
          <SlidersHorizontal className="mx-auto h-8 w-8 text-slate-400" />
          <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
            No matching jobs found
          </h3>
          <p className="mt-1 text-sm text-slate-600">
            Try broadening your keyword, location, or salary filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 transition-colors"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {jobs.map((job) => (
              <JobCard
                key={job._id}
                job={job}
                isSaved={savedIds.has(job._id)}
                onToggleSave={handleToggleSave}
                savingId={savingId}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination.pages > 1 && (
            <div className="mt-10 flex items-center justify-between border-t border-slate-200 pt-6">
              <p className="font-mono-tabular text-sm text-slate-600">
                Page {pagination.page} of {pagination.pages}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={page >= pagination.pages}
                  onClick={() => setPage((p) => Math.min(pagination.pages, p + 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
