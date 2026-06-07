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
      <div className="bg-slate-50 border border-slate-250 rounded-xl p-4 animate-pulse space-y-3">
        <div className="h-4 bg-slate-200 rounded w-1/4" />
        <div className="h-8 bg-slate-200 rounded w-1/2" />
        <div className="h-4 bg-slate-200 rounded w-1/3" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-rose-700 text-xs font-semibold">
        Failed to fetch quote: {String(error.message || error)}
      </div>
    );
  }

  if (!quoteEvent) {
    return (
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-slate-500 text-xs font-semibold text-center select-none">
        Enter amount to see live routing and rates.
      </div>
    );
  }

  const $case = quoteEvent.$case;

  if ($case === 'ack') {
    return (
      <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4 text-indigo-700 text-xs font-semibold flex items-center gap-2 select-none">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-ping" />
        Awaiting resolver quote...
      </div>
    );
  }

  if ($case === 'noQuote') {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-amber-800 text-xs font-semibold select-none">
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
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 md:p-5 space-y-4">
        
        {/* Header line: status and resolver info */}
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-1.5 px-2 py-0.5 bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-full text-[9px] font-bold select-none">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span>Live Quote</span>
          </div>
          <div className="text-right">
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Resolver</span>
            <span className="text-[11px] font-bold text-indigo-600 font-mono">{quote.resolverName || 'OmniResolver'}</span>
          </div>
        </div>

        {/* Amount highlights */}
        <div>
          <span className="text-xs text-slate-500 font-medium">You receive ≈</span>
          <div className="text-3xl font-bold text-slate-800 font-mono tracking-tight tabular-nums mt-0.5">
            {askAmount} <span className="text-base font-medium text-slate-400">{toAsset?.symbol}</span>
          </div>
          <div className="text-xs text-slate-500 font-medium mt-1">
            Rate: 1 {fromAsset?.symbol} ≈ {rate.toFixed(4)} {toAsset?.symbol}
          </div>
        </div>

        {/* Details expansion */}
        <div className="pt-2 border-t border-slate-200">
          <button
            type="button"
            onClick={() => setShowDetails(!showDetails)}
            className="text-xs text-indigo-650 hover:text-indigo-750 font-bold flex items-center gap-1 focus:outline-none select-none cursor-pointer"
          >
            <span>{showDetails ? 'Hide Details' : 'Show Details'}</span>
            <span className="text-[10px] transform transition-transform duration-200" style={{ transform: showDetails ? 'rotate(180deg)' : 'rotate(0deg)' }}>▼</span>
          </button>

          {showDetails && (
            <div className="mt-3.5 space-y-3.5 pt-3.5 border-t border-slate-200/60 text-xs text-slate-550 transition-all">
              
              {/* Path steps as chips */}
              {steps.length > 0 && (
                <div className="space-y-1.5">
                  <span className="text-[9px] text-slate-450 font-bold uppercase tracking-wider block">Routing Path</span>
                  <div className="flex flex-wrap items-center gap-1.5 font-mono">
                    <span className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-700">
                      {fromAsset?.symbol}
                    </span>
                    {steps.map((step: any, index: number) => {
                      const protocol = step.chunks?.[0]?.protocol || 'DEX';
                      const outputSymbol = step.outputAsset?.chain?.$case === 'ton' 
                        ? (step.outputAsset.chain.value.$case === 'native' ? 'TON' : 'Jetton')
                        : 'EVMToken';
                      return (
                        <div key={index} className="flex items-center gap-1.5">
                          <span className="text-slate-300 font-bold select-none">→</span>
                          <span className="px-2 py-0.5 bg-indigo-50 border border-indigo-100 rounded text-[10px] font-bold text-indigo-700">
                            {protocol}
                          </span>
                          <span className="text-slate-300 font-bold select-none">→</span>
                          <span className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[10px] font-bold text-slate-700">
                            {outputSymbol === 'Jetton' ? toAsset?.symbol : outputSymbol}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Fees breakdown */}
              <div className="grid grid-cols-2 gap-2 text-xs border-t border-slate-200/60 pt-3 font-medium">
                <div>
                  Integrator Fee:{' '}
                  <span className="font-mono text-slate-700 font-bold tabular-nums">
                    {fromBaseUnits(quote.integratorFeeUnits, toAsset?.decimals, 4)} {toAsset?.symbol}
                  </span>
                </div>
                <div className="text-right">
                  Protocol Fee:{' '}
                  <span className="font-mono text-slate-700 font-bold tabular-nums">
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
