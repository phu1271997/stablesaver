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
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-indigo-400 shadow-[0_0_8px_2px_rgba(99,102,241,0.7)]" />
          Stable Yield Markets
        </h2>
        <p className="text-sm text-slate-400 mt-1">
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

      <div className="rounded-2xl border border-slate-800 bg-slate-900/50 backdrop-blur-md p-5 text-xs text-slate-400 space-y-2">
        <h4 className="font-bold text-slate-100">💡 Risk and Yield Information</h4>
        <p>
          • <strong className="font-bold text-slate-200">LP Pools (Liquidity Providing)</strong>: Yield is earned from exchange fees and liquidity mining farms. Staking LP tokens is simulated in the sandbox, meaning funds are swapped into the pool's assets but not fully locked into a smart-contract LP farming vault.
        </p>
        <p>
          • <strong className="font-bold text-slate-200">Single-Sided Staking</strong>: Depositing a single stablecoin to earn farm rewards with zero impermanent loss risk. APY and TVL metrics are fetched live from STON.fi mainnet pools.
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
    <div className="relative rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-6 flex flex-col justify-between h-[340px] overflow-hidden group transition-all duration-300 hover:border-indigo-500/50 hover:shadow-[0_0_40px_-12px_rgba(99,102,241,0.6)]">
      {/* Background glow hover effect */}
      <div className="pointer-events-none absolute -top-20 -right-16 h-48 w-48 rounded-full bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 opacity-0 group-hover:opacity-100 blur-3xl transition-opacity duration-300" />

      <div className="relative space-y-4">
        {/* Header (Target symbol and display name) */}
        <div className="flex justify-between items-start">
          <div className="flex items-center gap-2.5">
            <img
              src={strategy.targetAsset.imageUrl}
              alt={strategy.targetAsset.symbol}
              className="h-8 w-8 rounded-full border border-slate-700 bg-slate-900"
            />
            <div>
              <h3 className="font-bold text-slate-100 text-sm">{strategy.label}</h3>
              <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold">
                Target: {strategy.targetAsset.symbol} (TON)
              </span>
            </div>
          </div>
        </div>

        {/* Description */}
        <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
          {strategy.description}
        </p>
      </div>

      <div className="relative space-y-5">
        {/* APY & TVL breakdown */}
        <div className="grid grid-cols-2 gap-4 border-t border-slate-800 pt-4">
          <div>
            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Estimated APY</span>
            <div className="text-2xl font-black text-emerald-300 font-mono mt-0.5 drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]">
              {loading ? (
                <span className="text-xs text-slate-500 font-normal">Loading...</span>
              ) : (
                `${apy.toFixed(2)}%`
              )}
            </div>
            {strategy.isSimulated && (
              <span className="text-[8px] bg-indigo-500/10 border border-indigo-400/30 text-indigo-300 px-1 rounded inline-block mt-1 font-bold uppercase">
                Projected APY
              </span>
            )}
          </div>
          <div>
            <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Pool TVL</span>
            <div className="text-lg font-bold text-slate-100 font-mono mt-1">
              {loading ? (
                <span className="text-xs text-slate-500 font-normal">Loading...</span>
              ) : (
                `$${(tvl / 1000000).toFixed(1)}M`
              )}
            </div>
            {isReal ? (
              <span className="text-[8px] bg-emerald-500/10 border border-emerald-400/30 text-emerald-300 px-1 rounded inline-block mt-1 font-bold uppercase">
                🟢 Live STON.fi API
              </span>
            ) : (
              <span className="text-[8px] bg-slate-800/60 border border-slate-700 text-slate-400 px-1 rounded inline-block mt-1 font-bold uppercase">
                ⚙️ Simulated TVL
              </span>
            )}
          </div>
        </div>

        {/* Action button */}
        <button
          onClick={onSelect}
          className="w-full py-2.5 bg-slate-950/50 border border-slate-800 hover:border-indigo-500/60 hover:bg-indigo-500/10 rounded-xl text-xs font-bold text-slate-200 transition-all active:scale-[0.98]"
        >
          Select Yield Strategy
        </button>
      </div>
    </div>
  );
}
