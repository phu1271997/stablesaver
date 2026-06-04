import { fromBaseUnits } from '../lib/units';
import type { UnifiedAsset } from '../lib/assets';

// Use standard type mapping from the SDK
interface QuotePanelProps {
  quoteEvent: any;
  loading: boolean;
  error: any;
  fromAsset?: UnifiedAsset;
  toAsset?: UnifiedAsset;
}

export function QuotePanel({ quoteEvent, loading, error, fromAsset, toAsset }: QuotePanelProps) {
  if (loading) {
    return (
      <div className="bg-slate-950/40 border border-slate-800 rounded-xl p-4 animate-pulse space-y-3">
        <div className="h-4 bg-slate-800 rounded w-1/3" />
        <div className="h-8 bg-slate-800 rounded" />
        <div className="h-4 bg-slate-800 rounded w-2/3" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-950/20 border border-rose-900/50 rounded-xl p-4 text-rose-300 text-sm">
        Failed to fetch quote: {String(error.message || error)}
      </div>
    );
  }

  if (!quoteEvent) {
    return (
      <div className="bg-slate-950/20 border border-slate-800/40 rounded-xl p-4 text-slate-500 text-sm text-center">
        Enter an amount to see live routing and rates.
      </div>
    );
  }

  const $case = quoteEvent.$case;

  if ($case === 'ack') {
    return (
      <div className="bg-slate-950/40 border border-indigo-900/30 rounded-xl p-4 text-indigo-300 text-sm flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-indigo-500 animate-ping" />
        Request acknowledged by Omniston resolvers...
      </div>
    );
  }

  if ($case === 'noQuote') {
    return (
      <div className="bg-amber-950/20 border border-amber-900/50 rounded-xl p-4 text-amber-300 text-sm">
        No direct swap path found for this pair. Try increasing the amount.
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
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-5 space-y-4">
        <div className="flex justify-between items-center text-xs text-slate-400">
          <span>BEST ROUTE (OMNISTON v1beta8)</span>
          <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded font-mono">
            LIVE QUOTE
          </span>
        </div>

        <div className="flex justify-between items-baseline">
          <div>
            <div className="text-2xl font-bold text-slate-100 font-mono">
              {askAmount} <span className="text-sm font-normal text-slate-400">{toAsset?.symbol}</span>
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Rate: 1 {fromAsset?.symbol} ≈ {rate.toFixed(4)} {toAsset?.symbol}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-slate-400">Resolver</div>
            <div className="text-sm font-medium text-indigo-400">{quote.resolverName || 'OmniResolver'}</div>
          </div>
        </div>

        {/* Route path rendering */}
        {steps.length > 0 && (
          <div className="pt-2 border-t border-slate-900">
            <div className="text-xs text-slate-400 mb-2">Routing Path:</div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-semibold text-indigo-300 font-mono">
                {fromAsset?.symbol} ({fromAsset?.blockchain.toUpperCase()})
              </span>
              {steps.map((step: any, index: number) => {
                const protocol = step.chunks?.[0]?.protocol || 'DEX';
                return (
                  <div key={index} className="flex items-center gap-2">
                    <span className="text-slate-500">→</span>
                    <span className="px-2 py-0.5 bg-slate-900 rounded border border-slate-800 text-[10px] text-slate-300">
                      {protocol}
                    </span>
                    <span className="text-slate-500">→</span>
                    <span className="font-semibold text-cyan-300 font-mono">
                      {step.outputAsset?.chain?.$case === 'ton' 
                        ? (step.outputAsset.chain.value.$case === 'native' ? 'TON' : 'Jetton')
                        : 'EVMToken'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Fees Info */}
        <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-900 text-xs text-slate-400">
          <div>
            Integrator Fee: <span className="font-mono text-slate-300">
              {fromBaseUnits(quote.integratorFeeUnits, toAsset?.decimals, 4)} {toAsset?.symbol}
            </span>
          </div>
          <div className="text-right">
            Protocol Fee: <span className="font-mono text-slate-300">
              {fromBaseUnits(quote.protocolFeeUnits, toAsset?.decimals, 4)} {toAsset?.symbol}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
