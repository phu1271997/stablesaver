import { useState } from 'react';
import { fromBaseUnits } from '../lib/units';
import type { UnifiedAsset } from '../lib/assets';

interface QuotePanelProps {
  quoteEvent: any;
  loading: boolean;
  error: any;
  fromAsset?: UnifiedAsset;
  toAsset?: UnifiedAsset;
}

export function QuotePanel({ quoteEvent, loading, error, fromAsset, toAsset }: QuotePanelProps) {
  const [showDetails, setShowDetails] = useState(false);

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-slate-950/40 p-4 animate-pulse space-y-3">
        <div className="h-4 bg-slate-800 rounded w-1/4" />
        <div className="h-8 bg-slate-800 rounded w-1/2" />
        <div className="h-4 bg-slate-800 rounded w-1/3" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-rose-300 text-xs font-semibold backdrop-blur-sm">
        Failed to fetch quote: {String(error.message || error)}
      </div>
    );
  }

  if (!quoteEvent) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/30 p-4 text-slate-500 text-xs font-semibold text-center select-none">
        Enter amount to see live routing and rates.
      </div>
    );
  }

  const $case = quoteEvent.$case;

  if ($case === 'ack') {
    return (
      <div className="rounded-2xl border border-indigo-500/30 bg-indigo-500/10 p-4 text-indigo-200 text-xs font-semibold flex items-center gap-2 select-none backdrop-blur-sm">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-ping" />
        Awaiting resolver quote...
      </div>
    );
  }

  if ($case === 'noQuote') {
    return (
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-amber-200 text-xs font-semibold select-none backdrop-blur-sm">
        No swap path found. Try increasing the amount.
      </div>
    );
  }

  if ($case === 'quoteUpdated') {
    const quote = quoteEvent.value;
    const askAmount = fromBaseUnits(quote.outputUnits, toAsset?.decimals, 4);
    const rate = (parseFloat(quote.outputUnits) / 10 ** (toAsset?.decimals ?? 9)) /
                 (parseFloat(quote.inputUnits) / 10 ** (fromAsset?.decimals ?? 6));

    // Parse route steps if available
    const steps = quote.settlementData?.value?.routes?.[0]?.steps || [];

    return (
      <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/50 backdrop-blur-md p-4 md:p-5 space-y-5 shadow-[0_8px_40px_-20px_rgba(0,0,0,0.9)]">
        <div className="pointer-events-none absolute -top-20 right-0 h-44 w-44 rounded-full bg-cyan-500/10 blur-3xl" />

        {/* Header line: status and resolver info */}
        <div className="relative flex justify-between items-center">
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 rounded-full text-[9px] font-bold select-none shadow-[0_0_16px_-6px_rgba(16,185,129,0.6)]">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_2px_rgba(16,185,129,0.7)] animate-glow text-emerald-400" />
            <span className="uppercase tracking-wider">Live Quote</span>
          </div>
          <div className="text-right">
            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Resolver</span>
            <span className="text-[11px] font-bold text-cyan-300 font-mono">{quote.resolverName || 'OmniResolver'}</span>
          </div>
        </div>

        {/* Visual transaction pathway: [source] -> [DEX] -> [target] */}
        <div className="relative flex items-center justify-between gap-2">
          {/* Source asset pill */}
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-400/30 bg-indigo-500/10">
              <span className="h-2 w-2 rounded-full bg-indigo-400 shadow-[0_0_6px_2px_rgba(99,102,241,0.6)]" />
              <span className="font-mono font-bold text-sm text-slate-100">{fromAsset?.symbol}</span>
            </div>
            <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Source</span>
          </div>

          {/* Flow arrow + protocol badge */}
          <div className="flex-1 flex flex-col items-center gap-1 px-1">
            <span className="text-[9px] font-bold uppercase tracking-wider text-cyan-300/80">
              {steps?.[0]?.chunks?.[0]?.protocol || 'STON.fi'}
            </span>
            <div className="relative w-full flex items-center">
              <span className="h-px flex-1 bg-gradient-to-r from-indigo-400/60 to-cyan-400/60" />
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 -ml-1 text-cyan-300" fill="none">
                <path d="M5 12h13m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </div>
            <span className="text-[8px] text-slate-500 font-medium">Omniston RFQ route</span>
          </div>

          {/* Target asset pill */}
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-cyan-400/30 bg-cyan-500/10">
              <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_6px_2px_rgba(34,211,238,0.6)]" />
              <span className="font-mono font-bold text-sm text-slate-100">{toAsset?.symbol}</span>
            </div>
            <span className="text-[8px] text-slate-500 font-bold uppercase tracking-widest">Target</span>
          </div>
        </div>

        {/* Amount highlights */}
        <div className="relative rounded-xl border border-slate-800 bg-slate-900/40 p-4">
          <span className="text-xs text-slate-400 font-medium">You receive ≈</span>
          <div className="text-3xl font-bold font-mono tracking-tight tabular-nums mt-0.5 bg-gradient-to-r from-emerald-300 to-cyan-300 bg-clip-text text-transparent">
            {askAmount} <span className="text-base font-medium text-slate-500">{toAsset?.symbol}</span>
          </div>
          <div className="text-xs text-slate-400 font-medium mt-1">
            Rate: 1 {fromAsset?.symbol} ≈ <span className="font-mono text-slate-200">{rate.toFixed(4)}</span> {toAsset?.symbol}
          </div>
        </div>

        {/* Details expansion */}
        <div className="relative pt-1">
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="text-xs text-cyan-300 hover:text-cyan-200 font-bold flex items-center gap-1 focus:outline-none select-none cursor-pointer transition-colors"
          >
            <span>{showDetails ? 'Hide Details' : 'Show Details'}</span>
            <span className="text-[10px] transform transition-transform duration-200" style={{ transform: showDetails ? 'rotate(180deg)' : 'rotate(0deg)' }}>▼</span>
          </button>

          {showDetails && (
            <div className="mt-3.5 space-y-3.5 pt-3.5 border-t border-slate-800 text-xs text-slate-400 transition-all">

              {/* Path steps as chips */}
              {steps.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Routing Path</span>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono">
                    <span className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-[10px] font-bold text-slate-200">
                      {fromAsset?.symbol}
                    </span>
                    {steps.map((step: any, index: number) => {
                      const protocol = step.chunks?.[0]?.protocol || 'DEX';
                      const outputSymbol = step.outputAsset?.chain?.$case === 'ton'
                        ? (step.outputAsset.chain.value.$case === 'native' ? 'TON' : 'Jetton')
                        : 'EVMToken';
                      return (
                        <div key={index} className="flex items-center gap-1.5">
                          <span className="text-cyan-400/70 font-bold select-none">→</span>
                          <span className="px-2 py-0.5 bg-indigo-500/10 border border-indigo-400/30 rounded text-[10px] font-bold text-indigo-300">
                            {protocol}
                          </span>
                          <span className="text-cyan-400/70 font-bold select-none">→</span>
                          <span className="px-2 py-0.5 bg-slate-900 border border-slate-700 rounded text-[10px] font-bold text-slate-200">
                            {outputSymbol === 'Jetton' ? toAsset?.symbol : outputSymbol}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Fees breakdown */}
              <div className="grid grid-cols-2 gap-3 text-xs border-t border-slate-800 pt-3 font-medium">
                <div className="rounded-lg bg-slate-900/50 border border-slate-800 px-3 py-2">
                  <span className="block text-[9px] text-slate-500 uppercase tracking-wider font-bold">Integrator Fee</span>
                  <span className="font-mono text-slate-200 font-bold tabular-nums">
                    {fromBaseUnits(quote.integratorFeeUnits, toAsset?.decimals, 4)} {toAsset?.symbol}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-900/50 border border-slate-800 px-3 py-2 text-right">
                  <span className="block text-[9px] text-slate-500 uppercase tracking-wider font-bold">Protocol Fee</span>
                  <span className="font-mono text-slate-200 font-bold tabular-nums">
                    {fromBaseUnits(quote.protocolFeeUnits, toAsset?.decimals, 4)} {toAsset?.symbol}
                  </span>
                </div>
              </div>

            </div>
          )}
        </div>

      </div>
    );
  }

  return null;
}
