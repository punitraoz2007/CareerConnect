import { CheckCircle2, Clock, Eye, Star, XCircle, AlertTriangle } from 'lucide-react';

interface StatusLabelProps {
  status: string;
}

const STATUS_MAP: Record<
  string,
  { label: string; textClass: string; borderClass: string; bgClass: string; icon: typeof Clock }
> = {
  pending: {
    label: 'Pending',
    textClass: 'text-amber-700',
    borderClass: 'border-amber-200',
    bgClass: 'bg-amber-50',
    icon: Clock,
  },
  reviewing: {
    label: 'Reviewing',
    textClass: 'text-blue-700',
    borderClass: 'border-blue-200',
    bgClass: 'bg-blue-50',
    icon: Eye,
  },
  shortlisted: {
    label: 'Shortlisted',
    textClass: 'text-indigo-700',
    borderClass: 'border-indigo-200',
    bgClass: 'bg-indigo-50',
    icon: Star,
  },
  accepted: {
    label: 'Accepted',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
    bgClass: 'bg-emerald-50',
    icon: CheckCircle2,
  },
  approved: {
    label: 'Approved',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
    bgClass: 'bg-emerald-50',
    icon: CheckCircle2,
  },
  active: {
    label: 'Active',
    textClass: 'text-emerald-700',
    borderClass: 'border-emerald-200',
    bgClass: 'bg-emerald-50',
    icon: CheckCircle2,
  },
  rejected: {
    label: 'Rejected',
    textClass: 'text-rose-700',
    borderClass: 'border-rose-200',
    bgClass: 'bg-rose-50',
    icon: XCircle,
  },
  closed: {
    label: 'Closed',
    textClass: 'text-slate-600',
    borderClass: 'border-slate-200',
    bgClass: 'bg-slate-100',
    icon: XCircle,
  },
  draft: {
    label: 'Draft',
    textClass: 'text-slate-600',
    borderClass: 'border-slate-200',
    bgClass: 'bg-slate-100',
    icon: AlertTriangle,
  },
};

export function StatusLabel({ status }: StatusLabelProps) {
  const key = status.toLowerCase();
  const cfg = STATUS_MAP[key] || {
    label: status,
    textClass: 'text-slate-700',
    borderClass: 'border-slate-200',
    bgClass: 'bg-slate-50',
    icon: Clock,
  };
  const Icon = cfg.icon;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap ${cfg.bgClass} ${cfg.borderClass} ${cfg.textClass}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{cfg.label}</span>
    </span>
  );
}
