interface StatusBadgeProps {
  tone: 'live' | 'simulated' | 'projected' | 'failed' | 'pending';
  label: string;
  className?: string;
}

export function StatusBadge({ tone, label, className = '' }: StatusBadgeProps) {
  const configs = {
    live: {
      bg: 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300 shadow-[0_0_18px_-6px_rgba(16,185,129,0.55)]',
      dot: 'bg-emerald-400 shadow-[0_0_8px_2px_rgba(16,185,129,0.7)] animate-glow text-emerald-400',
    },
    simulated: {
      bg: 'bg-amber-500/10 border-amber-400/30 text-amber-300 shadow-[0_0_18px_-6px_rgba(245,158,11,0.5)]',
      dot: 'bg-amber-400 shadow-[0_0_8px_2px_rgba(245,158,11,0.6)] text-amber-400',
    },
    projected: {
      bg: 'bg-slate-500/10 border-slate-600/40 text-slate-300',
      dot: 'bg-slate-400 text-slate-400',
    },
    failed: {
      bg: 'bg-rose-500/10 border-rose-400/30 text-rose-300 shadow-[0_0_18px_-6px_rgba(244,63,94,0.5)]',
      dot: 'bg-rose-400 shadow-[0_0_8px_2px_rgba(244,63,94,0.6)] text-rose-400',
    },
    pending: {
      bg: 'bg-indigo-500/10 border-indigo-400/30 text-indigo-300 animate-pulse shadow-[0_0_18px_-6px_rgba(99,102,241,0.55)]',
      dot: 'bg-indigo-400 animate-ping text-indigo-400',
    },
  };

  const current = configs[tone] || configs.projected;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border backdrop-blur-sm ${current.bg} ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full shrink-0 ${current.dot}`} />
      <span className="tracking-tight">{label}</span>
    </span>
  );
}
