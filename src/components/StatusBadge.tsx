interface StatusBadgeProps {
  tone: 'live' | 'simulated' | 'projected' | 'failed' | 'pending';
  label: string;
  className?: string;
}

export function StatusBadge({ tone, label, className = '' }: StatusBadgeProps) {
  const configs = {
    live: {
      bg: 'bg-emerald-50/80 border-emerald-100 text-emerald-700',
      dot: 'bg-emerald-500',
    },
    simulated: {
      bg: 'bg-amber-50/80 border-amber-100 text-amber-700',
      dot: 'bg-amber-500',
    },
    projected: {
      bg: 'bg-slate-50 border-slate-100 text-slate-600',
      dot: 'bg-slate-400',
    },
    failed: {
      bg: 'bg-rose-50 border-rose-100 text-rose-700',
      dot: 'bg-rose-500',
    },
    pending: {
      bg: 'bg-indigo-50 border-indigo-100 text-indigo-700 animate-pulse',
      dot: 'bg-indigo-500 animate-ping',
    },
  };

  const current = configs[tone] || configs.projected;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${current.bg} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${current.dot}`} />
      <span>{label}</span>
    </span>
  );
}
