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
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-12 text-center space-y-4 shadow-sm">
        <div className="h-14 w-14 rounded-full bg-white border border-slate-200 flex items-center justify-center mx-auto shadow-sm">
          <span className="text-2xl text-slate-500">💰</span>
        </div>
        <div className="space-y-1">
          <h3 className="text-lg font-bold text-slate-800">No active savings plans</h3>
          <p className="text-sm text-slate-505 max-w-sm mx-auto leading-relaxed">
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
        <div className="bg-white border border-indigo-150 rounded-2xl p-6 shadow-sm space-y-2">
          <div className="text-xs text-indigo-650 font-bold uppercase tracking-wider">
            USDT Saved Balance
          </div>
          <div className="text-3xl font-black text-slate-800 font-mono">
            {(liveSavedUsdt + simulatedSavedUsdt).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="text-lg font-medium text-slate-500 ml-2">USDT</span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-505 pt-2 border-t border-slate-100">
            <div>
              🟢 Live: <span className="font-mono text-slate-700 font-bold">{liveSavedUsdt.toFixed(2)}</span>
            </div>
            <div className="text-right">
              ⚙️ Simulated: <span className="font-mono text-slate-700 font-bold">{simulatedSavedUsdt.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* USDC Savings Card */}
        <div className="bg-white border border-cyan-150 rounded-2xl p-6 shadow-sm space-y-2">
          <div className="text-xs text-cyan-650 font-bold uppercase tracking-wider">
            USDC Saved Balance
          </div>
          <div className="text-3xl font-black text-slate-800 font-mono">
            {(liveSavedUsdc + simulatedSavedUsdc).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="text-lg font-medium text-slate-500 ml-2">USDC</span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-505 pt-2 border-t border-slate-100">
            <div>
              🟢 Live: <span className="font-mono text-slate-700 font-bold">{liveSavedUsdc.toFixed(2)}</span>
            </div>
            <div className="text-right">
              ⚙️ Simulated: <span className="font-mono text-slate-700 font-bold">{simulatedSavedUsdc.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Plans List */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-800 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-cyan-600 animate-pulse" />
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
            <div key={plan.id} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4 hover:shadow-md transition-shadow duration-200">
              <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h4 className="font-bold text-slate-800 text-lg">{plan.label}</h4>
                    {isPlanCrossChain && (
                      <span className="px-2 py-0.5 text-[9px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded">
                        Simulated Yield Strategy
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-505 mt-1 font-medium">
                    Source: <span className="text-slate-700 font-bold">{plan.sourceAsset.symbol} ({plan.sourceAsset.blockchain.toUpperCase()})</span>
                    {plan.evmAddress && (
                      <span className="ml-2 text-indigo-600 font-mono text-[11px]" title={plan.evmAddress}>
                        (Wallet: {plan.evmAddress.slice(0, 6)}...{plan.evmAddress.slice(-4)})
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">SAVED BALANCE</div>
                    <div className="text-xl font-black text-slate-800 font-mono">
                      {(planTotalLive + planTotalSimulated).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                      <span className="text-xs font-medium text-slate-500">{plan.targetAsset.symbol}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => onTopUp(plan.strategyId, plan.sourceAsset.symbol)}
                    className="px-4 py-2 bg-slate-50 border border-slate-200 hover:border-indigo-500 hover:bg-slate-100 rounded-xl text-xs font-bold text-slate-700 transition-all active:scale-[0.97]"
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
                  <div className="text-xs text-slate-450 italic py-2">No deposits recorded yet.</div>
                ) : (
                  <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                    {plan.deposits.map((dep) => (
                      <div key={dep.id} className="flex justify-between items-center bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs gap-3">
                        <div className="space-y-1">
                          <div className="font-mono text-slate-800 font-bold flex items-center gap-1.5">
                            {parseFloat(fromBaseUnits(dep.amountIn, plan.sourceAsset.decimals, 4)).toLocaleString()}{' '}
                            {plan.sourceAsset.symbol}
                            {dep.isCrossChain && (
                              <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.2 rounded border border-indigo-150">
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
                            <span className="px-1.5 py-0.2 text-[8px] font-extrabold bg-amber-50 text-amber-705 border border-amber-200 rounded uppercase tracking-wider">
                              Mainnet
                            </span>
                          ) : (
                            <span className="px-1.5 py-0.2 text-[8px] font-extrabold bg-slate-50 text-slate-600 border border-slate-200 rounded uppercase tracking-wider">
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
                              className="text-[10px] text-indigo-600 hover:underline font-mono font-bold"
                            >
                              Tx: {dep.outgoingTxHash.slice(0, 6)}...{dep.outgoingTxHash.slice(-4)}
                            </a>
                          ) : (
                            <span className="text-[10px] text-slate-450 font-mono italic">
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
