import { STABLE_STRATEGIES } from '../strategies/stableStrategies';
import type { YieldStrategy } from '../strategies/types';
import { usePoolStats } from '../hooks/usePoolStats';

interface StrategiesListProps {
  onSelectStrategy: (strategyId: string, sourceAssetSymbol: string) => void;
}

export function StrategiesList({ onSelectStrategy }: StrategiesListProps) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-indigo-650" />
          Stable Yield Markets
        </h2>
        <p className="text-sm text-slate-505 mt-1">
          Explore and invest in high-liquidity stablecoin yield strategies on STON.fi.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {STABLE_STRATEGIES.map((strat) => (
          <StrategyCard
            key={strat.id}
            strategy={strat}
            onSelect={() => onSelectStrategy(strat.id, strat.targetAsset.symbol)}
          />
        ))}
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 text-xs text-slate-600 space-y-2">
        <h4 className="font-bold text-slate-800">💡 Risk and Yield Information</h4>
        <p>
          • <strong className="font-bold text-slate-700">LP Pools (Liquidity Providing)</strong>: Yield is earned from exchange fees and liquidity mining farms. Staking LP tokens is simulated in the sandbox, meaning funds are swapped into the pool's assets but not fully locked into a smart-contract LP farming vault.
        </p>
        <p>
          • <strong className="font-bold text-slate-700">Single-Sided Staking</strong>: Depositing a single stablecoin to earn farm rewards with zero impermanent loss risk. APY and TVL metrics are fetched live from STON.fi mainnet pools.
        </p>
      </div>
    </div>
  );
}

interface StrategyCardProps {
  strategy: YieldStrategy;
  onSelect: () => void;
}

function StrategyCard({ strategy, onSelect }: StrategyCardProps) {
  // Determine default TVL values to fall back on if API fails
  const defaultTvl =
    strategy.id === 'stonfi_usdt_usdc_lp'
      ? 45200000
      : strategy.id === 'stonfi_usdt_stake'
      ? 12500000
      : 8400000;

  // Fetch live stats from hook
  const { tvl, apy, loading, isReal } = usePoolStats(strategy.id, strategy.estimatedApy, defaultTvl);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between h-[340px] shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow duration-200">
      {/* Background glow hover effect */}
      <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/30 to-cyan-50/30 opacity-0 group-hover:opacity-100 transition-opacity duration-305 pointer-events-none" />

      <div className="space-y-4">
        {/* Header (Target symbol and display name) */}
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2.5">
            <img
              src={strategy.targetAsset.imageUrl}
              alt={strategy.targetAsset.symbol}
              className="h-8 w-8 rounded-full border border-slate-200 bg-slate-50"
            />
            <div>
              <h3 className="font-bold text-slate-800 text-sm">{strategy.label}</h3>
              <span className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                Target: {strategy.targetAsset.symbol} (TON)
              </span>
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-slate-505 line-clamp-3 leading-relaxed">
          {strategy.description}
        </p>
      </div>

      <div className="space-y-5">
        {/* APY & TVL breakdown */}
        <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
          <div>
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Estimated APY</span>
            <div className="text-2xl font-black text-indigo-650 font-mono mt-0.5">
              {loading ? (
                <span className="text-xs text-slate-400 font-normal">Loading...</span>
              ) : (
                `${apy.toFixed(2)}%`
              )}
            </div>
            {strategy.isSimulated && (
              <span className="text-[8px] bg-indigo-50 border border-indigo-200 text-indigo-700 px-1 rounded inline-block mt-1 font-bold uppercase">
                Projected APY
              </span>
            )}
          </div>
          <div>
            <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Pool TVL</span>
            <div className="text-lg font-bold text-slate-800 font-mono mt-1">
              {loading ? (
                <span className="text-xs text-slate-400 font-normal">Loading...</span>
              ) : (
                `$${(tvl / 1000000).toFixed(1)}M`
              )}
            </div>
            {isReal ? (
              <span className="text-[8px] bg-emerald-50 border border-emerald-250 text-emerald-700 px-1 rounded inline-block mt-1 font-bold uppercase">
                🟢 Live STON.fi API
              </span>
            ) : (
              <span className="text-[8px] bg-slate-100 border border-slate-200 text-slate-500 px-1 rounded inline-block mt-1 font-bold uppercase">
                ⚙️ Simulated TVL
              </span>
            )}
          </div>
        </div>

        {/* Action button */}
        <button
          onClick={onSelect}
          className="w-full py-2.5 bg-slate-50 border border-slate-200 hover:border-indigo-500 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700 transition-all active:scale-[0.98]"
        >
          Select Yield Strategy
        </button>
      </div>
    </div>
  );
}
