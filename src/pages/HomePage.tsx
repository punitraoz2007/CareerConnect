import { useState, useEffect, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  MapPin,
  ArrowRight,
  Code2,
  Palette,
  BarChart3,
  ShieldCheck,
  Briefcase,
  Building2,
  FileCheck2,
  CheckCircle2,
} from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { JobCard } from '../components/JobCard';
import { CompanyMark } from '../components/CompanyMark';
import type { Job, Company } from '../types';

const CATEGORY_ICONS: Record<string, typeof Code2> = {
  'Software Engineering': Code2,
  'Design & UX': Palette,
  'Data & Analytics': BarChart3,
  Cybersecurity: ShieldCheck,
  'Product Management': Briefcase,
};

export function HomePage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [featuredJobs, setFeaturedJobs] = useState<Job[]>([]);
  const [categories, setCategories] = useState<Array<{ name: string; count: number }>>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [publicStats, setPublicStats] = useState({ activeJobs: 0, totalCompanies: 0, totalSeekers: 0 });
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [savingId, setSavingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function loadHomeData() {
      try {
        const [jobsRes, companiesRes, statsRes] = await Promise.all([
          api.get('/jobs', { params: { featured: true, limit: 6 } }),
          api.get('/companies', { params: { limit: 4 } }),
          api.get('/stats/public'),
        ]);
        if (!active) return;
        setFeaturedJobs(jobsRes.data.jobs || []);
        setCategories(jobsRes.data.categories || []);
        setCompanies(companiesRes.data.companies || []);
        setPublicStats(statsRes.data.stats || { activeJobs: 0, totalCompanies: 0, totalSeekers: 0 });

        if (user?.role === 'jobseeker') {
          const savedRes = await api.get('/saved-jobs');
          if (active) {
            const ids = new Set<string>(
              (savedRes.data.savedJobs || []).map((item: { jobId: { _id: string } }) => item.jobId._id)
            );
            setSavedIds(ids);
          }
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadHomeData();
    return () => {
      active = false;
    };
  }, [user]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('keyword', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/jobs${params.toString() ? `?${params.toString()}` : ''}`);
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
        showToast('Removed from saved jobs.', 'info');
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
    <div>
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="text-sm font-semibold text-blue-600">
                Verified Employers · Transparent Compensation
              </p>
              <h1
                className="mt-3 font-display font-bold tracking-tight text-slate-900 leading-[1.12]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Find Your Dream Job. Build Your Future.
              </h1>
              <p className="mt-5 max-w-2xl text-base sm:text-lg text-slate-600 leading-relaxed">
                Explore curated roles from vetted engineering, product, healthcare, and fintech teams. Upload your resume once, apply with clarity, and track every stage of your application.
              </p>

              {/* Job Search Bar */}
              <form
                onSubmit={handleSearch}
                className="mt-8 flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:flex-row sm:items-center"
              >
                <div className="flex flex-1 items-center gap-2.5 rounded-lg bg-white px-3.5 py-2.5 border border-slate-200 focus-within:border-blue-600">
                  <Search className="h-4 w-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    placeholder="Job title, skill, or company"
                    aria-label="Job title, skill, or company"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <div className="flex flex-1 items-center gap-2.5 rounded-lg bg-white px-3.5 py-2.5 border border-slate-200 focus-within:border-blue-600">
                  <MapPin className="h-4 w-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City, state, or Remote"
                    aria-label="Location"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
                >
                  Search Jobs
                </button>
              </form>

              {/* Verifiable Metrics Strip */}
              <div className="mt-8 grid grid-cols-3 gap-6 border-t border-slate-100 pt-6 max-w-lg">
                <div>
                  <p className="font-mono-tabular text-2xl font-bold text-slate-900">
                    {publicStats.activeJobs}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">Active Open Roles</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-2xl font-bold text-slate-900">
                    {publicStats.totalCompanies}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">Hiring Companies</p>
                </div>
                <div>
                  <p className="font-mono-tabular text-2xl font-bold text-slate-900">
                    {publicStats.totalSeekers}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">Registered Talent</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-72 sm:h-96 lg:h-full w-full overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-100 to-blue-50">
                <img
                  src="/src/assets/images/hero_career_workspace_1796043973461.jpg"
                  alt="Software engineers collaborating in a bright modern technology office"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Popular Job Categories */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Popular Job Categories
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600">
              Explore active openings organized by discipline.
            </p>
          </div>
          <Link
            to="/jobs"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            <span>Browse all roles</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.slice(0, 8).map((cat) => {
            const Icon = CATEGORY_ICONS[cat.name] || Briefcase;
            return (
              <Link
                key={cat.name}
                to={`/jobs?category=${encodeURIComponent(cat.name)}`}
                className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-blue-300 hover:shadow-sm"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">{cat.name}</h3>
                    <p className="mt-0.5 font-mono-tabular text-xs text-slate-500">
                      {cat.count} {cat.count === 1 ? 'open role' : 'open roles'}
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-blue-600 shrink-0" />
              </Link>
            );
          })}
        </div>
      </section>

      {/* Featured Jobs */}
      <section className="border-y border-slate-200 bg-white py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Featured Opportunities
              </h2>
              <p className="mt-1.5 text-sm sm:text-base text-slate-600">
                High-impact roles actively reviewing candidates this week.
              </p>
            </div>
            <Link
              to="/jobs"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
            >
              <span>View all openings</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {loading ? (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-64 animate-pulse rounded-xl border border-slate-200 bg-slate-50 p-6"
                />
              ))}
            </div>
          ) : featuredJobs.length === 0 ? (
            <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-10 text-center">
              <p className="text-sm text-slate-600">No featured jobs available at the moment.</p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {featuredJobs.map((job) => (
                <JobCard
                  key={job._id}
                  job={job}
                  isSaved={savedIds.has(job._id)}
                  onToggleSave={handleToggleSave}
                  savingId={savingId}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Top Companies */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              Top Hiring Companies
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600">
              Verified organizations growing engineering, design, and operations teams.
            </p>
          </div>
          <Link
            to="/companies"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 whitespace-nowrap"
          >
            <span>Explore company directory</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {companies.map((company) => (
            <Link
              key={company._id}
              to={`/companies?highlight=${company._id}`}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all hover:border-blue-300 hover:shadow-md"
            >
              <div>
                <CompanyMark logo={company.logo} companyName={company.companyName} size="lg" />
                <h3 className="mt-4 font-display text-lg font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {company.companyName}
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  {company.industry} · {company.location}
                </p>
                <p className="mt-3 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                  {company.description}
                </p>
              </div>
              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-blue-600">
                <span className="font-mono-tabular">
                  {company.openRoles || 0} open {(company.openRoles || 0) === 1 ? 'role' : 'roles'}
                </span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Why Choose CareerConnect */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                <img
                  src="/src/assets/images/about_team_collaboration_1796043973351.jpg"
                  alt="Hiring managers and product leaders reviewing candidate portfolios"
                  referrerPolicy="no-referrer"
                  className="h-80 w-full object-cover sm:h-96"
                />
              </div>
            </div>

            <div className="lg:col-span-7">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                Why Choose CareerConnect
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Built around transparent hiring pipelines, verified employer accounts, and clutter-free workflows for both candidates and recruiters.
              </p>

              <div className="mt-8 space-y-6">
                <div className="border-b border-slate-100 pb-5">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    01. Administrator-Vetted Employers
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    Every employer account passes an explicit administrator approval check before publishing job listings, protecting job seekers from spam and unverified postings.
                  </p>
                </div>
                <div className="border-b border-slate-100 pb-5">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    02. Direct PDF Resume Management
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    Upload your PDF resume once to your Job Seeker profile or attach role-specific documents on application, with duplicate-application protection built in.
                  </p>
                </div>
                <div>
                  <h3 className="font-display text-base font-bold text-slate-900">
                    03. Live Application Status Visibility
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                    Track real-time hiring decisions—from Pending and Reviewing through Shortlisted, Accepted, or Rejected—directly inside your personal dashboard.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            How CareerConnect Works
          </h2>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Three straightforward steps from registration to offer.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
              1. Create Profile & Resume
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Register as a Job Seeker or Employer, complete your profile or company page, and upload your PDF resume.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Building2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
              2. Search, Filter & Apply
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Filter active roles by salary, experience level, category, and location. Bookmark roles or apply in seconds.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold text-slate-900">
              3. Review & Track Decisions
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Hiring managers review resumes and update candidate statuses in real time while seekers monitor progress.
            </p>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-slate-900 px-6 py-12 sm:px-12 sm:py-16 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white">
              Ready to take the next step in your career or hire top talent?
            </h2>
            <p className="mt-3 text-base text-slate-300 leading-relaxed">
              Create your CareerConnect account in under a minute and start browsing open roles or managing candidates.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/register"
              className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap"
            >
              Get Started Free
            </Link>
            <Link
              to="/jobs"
              className="rounded-lg border border-slate-700 bg-slate-800 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-700 transition-colors whitespace-nowrap"
            >
              Browse Open Jobs
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
