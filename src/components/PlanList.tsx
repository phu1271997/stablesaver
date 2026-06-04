import { fromBaseUnits } from '../lib/units';
import type { Plan } from '../state/plans';
import { DepositStatus } from './DepositStatus';
import { OMNISTON_WS_URL } from '../config/env';

interface PlanListProps {
  plans: Plan[];
  onRefresh: () => void;
  onTopUp: (strategyId: string, sourceAssetSymbol: string) => void;
  traderAddress: string;
}

export function PlanList({ plans, onRefresh, onTopUp, traderAddress }: PlanListProps) {
  const isTestnet = OMNISTON_WS_URL.includes('sandbox');
  const explorerUrl = isTestnet ? 'https://testnet.tonviewer.com' : 'https://tonviewer.com';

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
      <div className="bg-slate-900/20 border border-slate-800/60 rounded-2xl p-12 text-center space-y-4 backdrop-blur-md">
        <div className="h-14 w-14 rounded-full bg-slate-850 border border-slate-800 flex items-center justify-center mx-auto">
          <span className="text-2xl text-slate-500">💰</span>
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-semibold text-slate-200">No active savings plans</h3>
          <p className="text-sm text-slate-400 max-w-sm mx-auto">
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
        <div className="bg-gradient-to-br from-indigo-950/40 to-slate-900/40 border border-indigo-900/30 rounded-2xl p-6 backdrop-blur-md space-y-2">
          <div className="text-xs text-indigo-400 font-semibold uppercase tracking-wider">
            USDT Saved Balance
          </div>
          <div className="text-3xl font-extrabold text-slate-100 font-mono">
            {(liveSavedUsdt + simulatedSavedUsdt).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="text-lg font-normal text-slate-400 ml-2">USDT</span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-400 pt-2 border-t border-slate-800/50">
            <div>
              🟢 Live: <span className="font-mono text-slate-200 font-semibold">{liveSavedUsdt.toFixed(2)}</span>
            </div>
            <div className="text-right">
              ⚙️ Simulated: <span className="font-mono text-slate-200 font-semibold">{simulatedSavedUsdt.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* USDC Savings Card */}
        <div className="bg-gradient-to-br from-cyan-950/40 to-slate-900/40 border border-cyan-900/30 rounded-2xl p-6 backdrop-blur-md space-y-2">
          <div className="text-xs text-cyan-400 font-semibold uppercase tracking-wider">
            USDC Saved Balance
          </div>
          <div className="text-3xl font-extrabold text-slate-100 font-mono">
            {(liveSavedUsdc + simulatedSavedUsdc).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="text-lg font-normal text-slate-400 ml-2">USDC</span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-400 pt-2 border-t border-slate-800/50">
            <div>
              🟢 Live: <span className="font-mono text-slate-200 font-semibold">{liveSavedUsdc.toFixed(2)}</span>
            </div>
            <div className="text-right">
              ⚙️ Simulated: <span className="font-mono text-slate-200 font-semibold">{simulatedSavedUsdc.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Plans List */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-cyan-400" />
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
            <div key={plan.id} className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-4">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-slate-800/80 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-100 text-lg">{plan.label}</h4>
                    {isPlanCrossChain && (
                      <span className="px-2 py-0.5 text-[9px] font-semibold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 rounded">
                        Simulated Yield Strategy
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-1">
                    Source: <span className="text-slate-300 font-semibold">{plan.sourceAsset.symbol} ({plan.sourceAsset.blockchain.toUpperCase()})</span>
                    {plan.evmAddress && (
                      <span className="ml-2 text-indigo-400 font-mono text-[11px]" title={plan.evmAddress}>
                        (Wallet: {plan.evmAddress.slice(0, 6)}...{plan.evmAddress.slice(-4)})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider">SAVED BALANCE</div>
                    <div className="text-xl font-bold text-slate-100 font-mono">
                      {(planTotalLive + planTotalSimulated).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                      <span className="text-xs font-normal text-slate-400">{plan.targetAsset.symbol}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => onTopUp(plan.strategyId, plan.sourceAsset.symbol)}
                    className="px-4 py-2 bg-slate-950 border border-slate-800 hover:border-indigo-500 rounded-xl text-xs font-semibold text-slate-200 transition-all active:scale-[0.97]"
                  >
                    Top Up
                  </button>
                </div>
              </div>

              {/* Deposit History */}
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Deposit Transactions
                </div>
                {plan.deposits.length === 0 ? (
                  <div className="text-xs text-slate-500 italic py-2">No deposits recorded yet.</div>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {plan.deposits.map((dep) => (
                      <div key={dep.id} className="flex justify-between items-center bg-slate-950/40 border border-slate-800/40 rounded-xl p-3 text-xs gap-3">
                        <div className="space-y-1">
                          <div className="font-mono text-slate-200 font-bold flex items-center gap-1.5">
                            {parseFloat(fromBaseUnits(dep.amountIn, plan.sourceAsset.decimals, 4)).toLocaleString()}{' '}
                            {plan.sourceAsset.symbol}
                            {dep.isCrossChain && (
                              <span className="text-[9px] font-semibold text-indigo-400 bg-indigo-500/10 px-1.5 py-0.2 rounded">
                                Simulated
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {new Date(dep.createdAt).toLocaleString()}
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          {dep.isCrossChain ? (
                            <span className="text-[10px] text-slate-500 font-mono italic">
                              Simulated Settlement (EVM)
                            </span>
                          ) : dep.outgoingTxHash ? (
                            <a
                              href={`${explorerUrl}/transaction/${dep.outgoingTxHash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-indigo-400 hover:underline font-mono"
                            >
                              Tx: {dep.outgoingTxHash.slice(0, 6)}...{dep.outgoingTxHash.slice(-4)}
                            </a>
                          ) : (
                            <span className="text-[10px] text-slate-600 font-mono italic">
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
