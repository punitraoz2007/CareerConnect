interface CompanyMarkProps {
  logo?: string;
  companyName: string;
  size?: 'sm' | 'md' | 'lg';
}

export function CompanyMark({ logo, companyName, size = 'md' }: CompanyMarkProps) {
  const dims =
    size === 'sm' ? 'h-9 w-9 text-xs' : size === 'lg' ? 'h-14 w-14 text-lg' : 'h-11 w-11 text-sm';

  const initials = companyName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (logo === 'veloce') {
    return (
      <div className={`${dims} rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4 17L12 5l8 12" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8 17l4-6 4 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  if (logo === 'meridian') {
    return (
      <div className={`${dims} rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <circle cx="12" cy="12" r="7" />
          <path d="M12 5v14M5 12h14" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (logo === 'northstar') {
    return (
      <div className={`${dims} rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5L12 3z" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  if (logo === 'finledger') {
    return (
      <div className={`${dims} rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <rect x="4" y="5" width="16" height="14" rx="2" />
          <path d="M8 10h8M8 14h5" strokeLinecap="round" />
        </svg>
      </div>
    );
  }

  if (logo === 'kestrel') {
    return (
      <div className={`${dims} rounded-lg bg-sky-700 text-white flex items-center justify-center shrink-0`}>
        <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4 18L10 6l5 8 5-8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  return (
    <div
      className={`${dims} rounded-lg border border-slate-200 bg-slate-100 text-slate-800 font-display font-bold flex items-center justify-center shrink-0`}
    >
      {initials || 'CC'}
    </div>
  );
}
