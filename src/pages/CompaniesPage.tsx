import { useState, useEffect, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ExternalLink, ArrowRight, X, Building2 } from 'lucide-react';
import { api, getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { CompanyMark } from '../components/CompanyMark';
import { formatSalaryRange } from '../components/JobCard';
import type { Company, Job } from '../types';

export function CompaniesPage() {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [industries, setIndustries] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [industry, setIndustry] = useState('All');
  const [loading, setLoading] = useState(true);

  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);
  const [companyJobs, setCompanyJobs] = useState<Job[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);

  const fetchCompanies = async (searchTerm = search, selectedInd = industry) => {
    setLoading(true);
    try {
      const res = await api.get('/companies', {
        params: {
          search: searchTerm.trim() || undefined,
          industry: selectedInd !== 'All' ? selectedInd : undefined,
          limit: 24,
        },
      });
      setCompanies(res.data.companies || []);
      setIndustries(res.data.industries || []);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Failed to load companies.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCompanies('', 'All');
    const highlightId = searchParams.get('highlight');
    if (highlightId) {
      openCompanyDetails(highlightId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCompanyDetails = async (companyId: string) => {
    setLoadingDetails(true);
    try {
      const res = await api.get(`/companies/${companyId}`);
      setSelectedCompany(res.data.company);
      setCompanyJobs(res.data.jobs || []);
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Unable to load company profile.'), 'error');
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchCompanies(search, industry);
  };

  return (
    <div>
      {/* Banner */}
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900">
                Hiring Companies
              </h1>
              <p className="mt-2.5 max-w-2xl text-base text-slate-600 leading-relaxed">
                Explore organizations actively building engineering, healthcare, robotics, and fintech teams on CareerConnect.
              </p>

              <form onSubmit={handleSubmit} className="mt-6 flex flex-col sm:flex-row gap-3">
                <div className="flex flex-1 items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 focus-within:border-blue-600 focus-within:bg-white">
                  <Search className="h-4 w-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search company name or location"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
                <select
                  value={industry}
                  onChange={(e) => {
                    setIndustry(e.target.value);
                    fetchCompanies(search, e.target.value);
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 focus:border-blue-600 focus:outline-none"
                >
                  <option value="All">All Industries</option>
                  {industries.map((ind) => (
                    <option key={ind} value={ind}>
                      {ind}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
                >
                  Search
                </button>
              </form>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 h-48 sm:h-56">
                <img
                  src="/src/assets/images/company_tech_campus_1796043973648.jpg"
                  alt="Modern architectural technology company headquarters"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Companies Grid */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white" />
            ))}
          </div>
        ) : companies.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <Building2 className="mx-auto h-8 w-8 text-slate-400" />
            <h3 className="mt-3 font-display text-lg font-semibold text-slate-900">
              No companies match your search
            </h3>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setIndustry('All');
                fetchCompanies('', 'All');
              }}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Show All Companies
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {companies.map((company) => (
              <article
                key={company._id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-all hover:border-blue-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <CompanyMark logo={company.logo} companyName={company.companyName} size="lg" />
                    <span className="font-mono-tabular text-xs font-semibold text-blue-600">
                      {company.openRoles || 0} open {(company.openRoles || 0) === 1 ? 'role' : 'roles'}
                    </span>
                  </div>
                  <h2 className="mt-4 font-display text-xl font-bold text-slate-900">
                    {company.companyName}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {company.industry} · {company.location} · {company.companySize}
                  </p>
                  <p className="mt-3 text-sm text-slate-600 line-clamp-3 leading-relaxed">
                    {company.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  {company.website ? (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
                    >
                      <span>Website</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">Verified Employer</span>
                  )}
                  <button
                    type="button"
                    onClick={() => openCompanyDetails(company._id)}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-blue-600 hover:text-blue-700"
                  >
                    <span>View Open Roles</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Company Detail Modal */}
      {(selectedCompany || loadingDetails) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-xl">
            {loadingDetails || !selectedCompany ? (
              <div className="py-12 text-center text-sm text-slate-600">Loading company...</div>
            ) : (
              <div>
                <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div className="flex items-start gap-4">
                    <CompanyMark
                      logo={selectedCompany.logo}
                      companyName={selectedCompany.companyName}
                      size="lg"
                    />
                    <div>
                      <h3 className="font-display text-xl font-bold text-slate-900">
                        {selectedCompany.companyName}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500">
                        {selectedCompany.industry} · {selectedCompany.location} ·{' '}
                        {selectedCompany.companySize}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCompany(null)}
                    className="text-slate-400 hover:text-slate-600 p-1"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <p className="mt-4 text-sm text-slate-600 leading-relaxed">
                  {selectedCompany.description}
                </p>

                <div className="mt-6">
                  <h4 className="font-display text-sm font-bold text-slate-900">
                    Active Openings ({companyJobs.length})
                  </h4>
                  {companyJobs.length === 0 ? (
                    <p className="mt-3 text-sm text-slate-500">
                      No active job openings at this moment.
                    </p>
                  ) : (
                    <div className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {companyJobs.map((job) => (
                        <Link
                          key={job._id}
                          to={`/jobs/${job._id}`}
                          className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50 transition-colors"
                        >
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{job.title}</p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {job.location} · {job.jobType} · {job.experienceLevel}
                            </p>
                          </div>
                          <span className="font-mono-tabular text-xs font-semibold text-blue-600 whitespace-nowrap">
                            {formatSalaryRange(job.salaryMin, job.salaryMax)}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
