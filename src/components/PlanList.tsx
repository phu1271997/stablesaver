import { fromBaseUnits } from '../lib/units';
import type { Plan } from '../state/plans';
import { DepositStatus } from './DepositStatus';
import { useNetwork } from '../config/NetworkContext';

interface PlanListProps {
  plans: Plan[];
  onRefresh: () => void;
  onTopUp: (strategyId: string, sourceAssetSymbol: string) => void;
  traderAddress: string;
}

export function PlanList({ plans, onRefresh, onTopUp, traderAddress }: PlanListProps) {
  const { network: currentNetwork } = useNetwork();

  const getExplorerUrl = (depNetwork?: 'mainnet' | 'testnet') => {
    const net = depNetwork || currentNetwork;
    return net === 'mainnet' ? 'https://tonviewer.com' : 'https://testnet.tonviewer.com';
  };

  // Calculate Live vs Simulated totals
  const liveSavedUsdt = plans
    .filter((p) => p.targetAsset.symbol === 'USDT')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && !d.isCrossChain)
        .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);
      return acc + settledSum;
    }, 0);

  const simulatedSavedUsdt = plans
    .filter((p) => p.targetAsset.symbol === 'USDT')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && d.isCrossChain)
        .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);
      return acc + settledSum;
    }, 0);

  const liveSavedUsdc = plans
    .filter((p) => p.targetAsset.symbol === 'USDC')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && !d.isCrossChain)
        .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);
      return acc + settledSum;
    }, 0);

  const simulatedSavedUsdc = plans
    .filter((p) => p.targetAsset.symbol === 'USDC')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && d.isCrossChain)
        .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);
      return acc + settledSum;
    }, 0);

  if (plans.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center space-y-4">
        <div className="h-14 w-14 rounded-full bg-slate-950/60 border border-slate-800 flex items-center justify-center mx-auto">
          <span className="text-2xl text-slate-400">💰</span>
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-100">No active savings plans</h3>
          <p className="text-sm text-slate-400 max-w-sm mx-auto leading-relaxed">
            Create your first plan above. Your stablecoins will be automatically routed to the highest yielding STON.fi pools.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Portfolio overview cards - split live vs simulated */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* USDT Savings Card */}
        <div className="relative overflow-hidden rounded-2xl border border-indigo-500/30 bg-slate-900/60 backdrop-blur-md p-6 space-y-2 shadow-[0_0_30px_-16px_rgba(99,102,241,0.7)]">
          <div className="pointer-events-none absolute -top-16 -right-12 h-36 w-36 rounded-full bg-indigo-500/15 blur-3xl" />
          <div className="relative text-xs text-indigo-300 font-bold uppercase tracking-wider">
            USDT Saved Balance
          </div>
          <div className="relative text-3xl font-black text-slate-100 font-mono">
            {(liveSavedUsdt + simulatedSavedUsdt).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="text-lg font-medium text-slate-500 ml-2">USDT</span>
          </div>
          <div className="relative grid grid-cols-2 gap-1 text-[10px] text-slate-400 pt-2 border-t border-slate-800">
            <div>
              🟢 Live: <span className="font-mono text-emerald-300 font-bold">{liveSavedUsdt.toFixed(2)}</span>
            </div>
            <div className="text-right">
              ⚙️ Simulated: <span className="font-mono text-amber-300 font-bold">{simulatedSavedUsdt.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* USDC Savings Card */}
        <div className="relative overflow-hidden rounded-2xl border border-cyan-500/30 bg-slate-900/60 backdrop-blur-md p-6 space-y-2 shadow-[0_0_30px_-16px_rgba(34,211,238,0.7)]">
          <div className="pointer-events-none absolute -top-16 -right-12 h-36 w-36 rounded-full bg-cyan-500/15 blur-3xl" />
          <div className="relative text-xs text-cyan-300 font-bold uppercase tracking-wider">
            USDC Saved Balance
          </div>
          <div className="relative text-3xl font-black text-slate-100 font-mono">
            {(liveSavedUsdc + simulatedSavedUsdc).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="text-lg font-medium text-slate-500 ml-2">USDC</span>
          </div>
          <div className="relative grid grid-cols-2 gap-1 text-[10px] text-slate-400 pt-2 border-t border-slate-800">
            <div>
              🟢 Live: <span className="font-mono text-emerald-300 font-bold">{liveSavedUsdc.toFixed(2)}</span>
            </div>
            <div className="text-right">
              ⚙️ Simulated: <span className="font-mono text-amber-300 font-bold">{simulatedSavedUsdc.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Plans List */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_2px_rgba(34,211,238,0.7)] animate-glow text-cyan-400" />
          Active Savings Portfolios
        </h3>

        {plans.map((plan) => {
          const planTotalLive = plan.deposits
            .filter((d) => d.status === 'settled' && !d.isCrossChain)
            .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);

          const planTotalSimulated = plan.deposits
            .filter((d) => d.status === 'settled' && d.isCrossChain)
            .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);

          const isPlanCrossChain = plan.sourceAsset.blockchain !== 'ton';

          return (
            <div key={plan.id} className="rounded-2xl border border-slate-800/80 bg-slate-900/50 backdrop-blur-md p-6 space-y-4 transition-all duration-300 hover:border-indigo-500/40">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-100 text-lg">{plan.label}</h4>
                    {isPlanCrossChain && (
                      <span className="px-2 py-0.5 text-[9px] font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-400/30 rounded">
                        Simulated Yield Strategy
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-1 font-medium">
                    Source: <span className="text-slate-200 font-bold">{plan.sourceAsset.symbol} ({plan.sourceAsset.blockchain.toUpperCase()})</span>
                    {plan.evmAddress && (
                      <span className="ml-2 text-cyan-300 font-mono text-[11px]" title={plan.evmAddress}>
                        (Wallet: {plan.evmAddress.slice(0, 6)}...{plan.evmAddress.slice(-4)})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">SAVED BALANCE</div>
                    <div className="text-xl font-black text-slate-100 font-mono">
                      {(planTotalLive + planTotalSimulated).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                      <span className="text-xs font-medium text-slate-500">{plan.targetAsset.symbol}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => onTopUp(plan.strategyId, plan.sourceAsset.symbol)}
                    className="px-4 py-2 bg-slate-950/50 border border-slate-800 hover:border-indigo-500/60 hover:bg-indigo-500/10 rounded-xl text-xs font-bold text-slate-200 transition-all active:scale-[0.97]"
                  >
                    Top Up
                  </button>
                </div>
              </div>

              {/* Deposit History */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                  Deposit Transactions
                </div>
                {plan.deposits.length === 0 ? (
                  <div className="text-xs text-slate-500 italic py-2">No deposits recorded yet.</div>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1 scrollbar-thin">
                    {plan.deposits.map((dep) => (
                      <div key={dep.id} className="flex justify-between items-center bg-slate-950/40 border border-slate-800 rounded-xl p-3 text-xs gap-3">
                        <div className="space-y-1">
                          <div className="font-mono text-slate-100 font-bold flex items-center gap-1.5">
                            {parseFloat(fromBaseUnits(dep.amountIn, plan.sourceAsset.decimals, 4)).toLocaleString()}{' '}
                            {plan.sourceAsset.symbol}
                            {dep.isCrossChain && (
                              <span className="text-[9px] font-bold text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded border border-indigo-400/30">
                                Simulated
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 font-medium">
                            {new Date(dep.createdAt).toLocaleString()}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          {(dep.network || currentNetwork) === 'mainnet' ? (
                            <span className="px-1.5 py-0.5 text-[8px] font-extrabold bg-amber-500/10 text-amber-300 border border-amber-400/30 rounded uppercase tracking-wider">
                              Mainnet
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.5 text-[8px] font-extrabold bg-slate-950/60 text-slate-400 border border-slate-800 rounded uppercase tracking-wider">
                              Testnet
                            </span>
                          )}
                          {dep.isCrossChain ? (
                            <span className="text-[10px] text-slate-500 font-mono italic">
                              Simulated Settlement (EVM)
                            </span>
                          ) : dep.outgoingTxHash ? (
                            <a
                              href={`${getExplorerUrl(dep.network)}/transaction/${dep.outgoingTxHash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-cyan-300 hover:text-cyan-200 hover:underline font-mono font-bold"
                            >
                              Tx: {dep.outgoingTxHash.slice(0, 6)}...{dep.outgoingTxHash.slice(-4)}
                            </a>
                          ) : (
                            <span className="text-[10px] text-slate-500 font-mono italic">
                              Awaiting Tx Hash...
                            </span>
                          )}
                          <DepositStatus
                            planId={plan.id}
                            deposit={dep}
                            traderAddress={traderAddress}
                            onStatusUpdated={onRefresh}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
