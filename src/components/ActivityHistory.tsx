import { fromBaseUnits } from '../lib/units';
import type { Plan, Deposit } from '../state/plans';
import { DepositStatus } from './DepositStatus';
import { useNetwork } from '../config/NetworkContext';

interface ActivityHistoryProps {
  plans: Plan[];
  onRefresh: () => void;
  traderAddress: string;
}

interface FlattenedDeposit {
  planId: string;
  planLabel: string;
  sourceSymbol: string;
  sourceBlockchain: string;
  sourceDecimals: number;
  targetSymbol: string;
  deposit: Deposit;
}

export function ActivityHistory({ plans, onRefresh, traderAddress }: ActivityHistoryProps) {
  const { network: currentNetwork } = useNetwork();

  const getExplorerUrl = (depNetwork?: 'mainnet' | 'testnet') => {
    const net = depNetwork || currentNetwork;
    return net === 'mainnet' ? 'https://tonviewer.com' : 'https://testnet.tonviewer.com';
  };

  // Extract and flatten deposits across all plans
  const deposits: FlattenedDeposit[] = plans.flatMap((plan) =>
    plan.deposits.map((dep) => ({
      planId: plan.id,
      planLabel: plan.label,
      sourceSymbol: plan.sourceAsset.symbol,
      sourceBlockchain: plan.sourceAsset.blockchain,
      sourceDecimals: plan.sourceAsset.decimals,
      targetSymbol: plan.targetAsset.symbol,
      deposit: dep,
    }))
  );

  // Sort by newest first
  deposits.sort((a, b) => b.deposit.createdAt - a.deposit.createdAt);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-cyan-600" />
          Deposit & Transaction Activity
        </h2>
        <p className="text-sm text-slate-505 mt-1">
          Monitor the status and blockchain routes of all your savings deposits.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        {deposits.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs italic">
            No deposits or savings history recorded yet.
          </div>
        ) : (
          <div>
            {/* Desktop Table view (hidden on small screens) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-4 px-6">Date & Time</th>
                    <th className="py-4 px-6">Savings Portfolio</th>
                    <th className="py-4 px-6">Source Asset</th>
                    <th className="py-4 px-6 text-right">Amount Deposited</th>
                    <th className="py-4 px-6 pl-8">On-Chain Tx</th>
                    <th className="py-4 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {deposits.map(({ planId, planLabel, sourceSymbol, sourceBlockchain, sourceDecimals, deposit }) => (
                    <tr key={deposit.id} className="hover:bg-slate-50/50 transition-colors">
                      {/* Date */}
                      <td className="py-4 px-6 text-slate-500 whitespace-nowrap">
                        {new Date(deposit.createdAt).toLocaleString()}
                      </td>
                      
                      {/* Plan */}
                      <td className="py-4 px-6 text-slate-700 font-bold">
                        {planLabel}
                      </td>
                      
                      {/* Source Asset */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className="text-slate-800 font-extrabold">{sourceSymbol}</span>
                        <span className="text-[10px] text-slate-650 font-bold uppercase tracking-wide ml-1.5 px-1.5 py-0.5 bg-slate-50 border border-slate-200 rounded">
                          {sourceBlockchain}
                        </span>
                      </td>
                      
                      {/* Amount */}
                      <td className="py-4 px-6 text-right text-slate-800 font-mono font-bold whitespace-nowrap tabular-nums">
                        {parseFloat(fromBaseUnits(deposit.amountIn, sourceDecimals, 4)).toLocaleString()}{' '}
                        <span className="text-[10px] text-slate-400 font-normal">{sourceSymbol}</span>
                      </td>
                      
                      {/* Tx Hash */}
                      <td className="py-4 px-6 pl-8 whitespace-nowrap">
                        <div className="flex flex-col gap-1">
                          <div>
                            {(deposit.network || currentNetwork) === 'mainnet' ? (
                              <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200 rounded uppercase tracking-wider">
                                Mainnet
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-slate-50 text-slate-600 border border-slate-200 rounded uppercase tracking-wider">
                                Testnet
                              </span>
                            )}
                          </div>
                          {deposit.isCrossChain ? (
                            <span className="text-[10px] text-slate-500 font-mono italic">
                              Simulated Settlement (EVM)
                            </span>
                          ) : deposit.outgoingTxHash ? (
                            <a
                              href={`${getExplorerUrl(deposit.network)}/transaction/${deposit.outgoingTxHash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-indigo-600 hover:underline font-mono font-bold"
                            >
                              Tx: {deposit.outgoingTxHash.slice(0, 6)}...{deposit.outgoingTxHash.slice(-4)}
                            </a>
                          ) : deposit.txHashResolutionFailed ? (
                            <a
                              href={`${getExplorerUrl(deposit.network)}/${traderAddress}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] text-amber-600 hover:underline font-mono font-bold flex flex-col leading-tight"
                            >
                              <span>Broadcast on-chain</span>
                              <span className="text-[9px] text-slate-400 font-normal">(View in explorer)</span>
                            </a>
                          ) : (
                            <span className="text-[10px] text-slate-400 font-mono italic">
                              Awaiting Tx Hash...
                            </span>
                          )}
                        </div>
                      </td>
                      
                      {/* Status */}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="flex justify-end">
                          <DepositStatus
                            planId={planId}
                            deposit={deposit}
                            traderAddress={traderAddress}
                            onStatusUpdated={onRefresh}
                          />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stack view (hidden on medium/large screens) */}
            <div className="block md:hidden divide-y divide-slate-100">
              {deposits.map(({ planId, planLabel, sourceSymbol, sourceBlockchain, sourceDecimals, deposit }) => (
                <div key={deposit.id} className="p-4 space-y-3 hover:bg-slate-50/20">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h4 className="font-bold text-slate-800 text-sm leading-snug">{planLabel}</h4>
                      <span className="text-[10px] text-slate-500 font-medium">{new Date(deposit.createdAt).toLocaleString()}</span>
                    </div>
                    <DepositStatus
                      planId={planId}
                      deposit={deposit}
                      traderAddress={traderAddress}
                      onStatusUpdated={onRefresh}
                    />
                  </div>
                  
                  <div className="flex justify-between items-end text-xs pt-1">
                    <div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Deposited</span>
                      <span className="font-mono font-bold text-slate-800 tabular-nums">
                        {parseFloat(fromBaseUnits(deposit.amountIn, sourceDecimals, 4)).toLocaleString()}{' '}
                        <span className="text-[10px] text-slate-500 font-normal">{sourceSymbol}</span>
                      </span>
                      <span className="text-[9px] text-slate-600 font-bold uppercase ml-1.5 px-1.5 py-0.2 bg-slate-50 border border-slate-200 rounded">
                        {sourceBlockchain}
                      </span>
                    </div>
                    <div className="text-right space-y-1">
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Transaction</span>
                      <div className="flex items-center justify-end gap-1.5">
                        {(deposit.network || currentNetwork) === 'mainnet' ? (
                          <span className="px-1 py-0.2 text-[8px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200 rounded uppercase tracking-wider">
                            Mainnet
                          </span>
                        ) : (
                          <span className="px-1 py-0.2 text-[8px] font-extrabold bg-slate-50 text-slate-600 border border-slate-200 rounded uppercase tracking-wider">
                            Testnet
                          </span>
                        )}
                        {deposit.isCrossChain ? (
                          <span className="text-[10px] text-slate-500 font-mono italic">Simulated (EVM)</span>
                        ) : deposit.outgoingTxHash ? (
                          <a
                            href={`${getExplorerUrl(deposit.network)}/transaction/${deposit.outgoingTxHash}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] text-indigo-600 hover:underline font-mono font-bold"
                          >
                            {deposit.outgoingTxHash.slice(0, 6)}...{deposit.outgoingTxHash.slice(-4)}
                          </a>
                        ) : deposit.txHashResolutionFailed ? (
                          <a
                            href={`${getExplorerUrl(deposit.network)}/${traderAddress}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[10px] text-amber-600 hover:underline font-mono font-bold block text-right"
                          >
                            Broadcast on-chain
                          </a>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-mono italic">Awaiting hash...</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
