import { fromBaseUnits } from '../lib/units';
import type { Plan, Deposit } from '../state/plans';
import { DepositStatus } from './DepositStatus';
import { OMNISTON_WS_URL } from '../config/env';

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
  const isTestnet = OMNISTON_WS_URL.includes('sandbox');
  const explorerUrl = isTestnet ? 'https://testnet.tonviewer.com' : 'https://tonviewer.com';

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
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-cyan-400" />
          Deposit & Transaction Activity
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Monitor the status and blockchain routes of all your savings deposits.
        </p>
      </div>

      <div className="bg-slate-900/40 border border-slate-800 rounded-2xl overflow-hidden backdrop-blur-md">
        {deposits.length === 0 ? (
          <div className="text-center py-12 text-slate-500 text-xs italic">
            No deposits or savings history recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/40 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                  <th className="py-4 px-6">Date & Time</th>
                  <th className="py-4 px-6">Savings Portfolio</th>
                  <th className="py-4 px-6">Source Asset</th>
                  <th className="py-4 px-6">Amount Deposited</th>
                  <th className="py-4 px-6">On-Chain Tx</th>
                  <th className="py-4 px-6 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {deposits.map(({ planId, planLabel, sourceSymbol, sourceBlockchain, sourceDecimals, deposit }) => (
                  <tr key={deposit.id} className="hover:bg-slate-800/10 transition-colors">
                    {/* Date */}
                    <td className="py-4 px-6 text-slate-400 whitespace-nowrap">
                      {new Date(deposit.createdAt).toLocaleString()}
                    </td>
                    
                    {/* Plan */}
                    <td className="py-4 px-6 text-slate-200 font-medium">
                      {planLabel}
                    </td>
                    
                    {/* Source Asset */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className="text-slate-350 font-bold">{sourceSymbol}</span>
                      <span className="text-[10px] text-slate-500 font-semibold uppercase tracking-wide ml-1.5 px-1.5 py-0.5 bg-slate-950/40 border border-slate-800 rounded">
                        {sourceBlockchain}
                      </span>
                    </td>
                    
                    {/* Amount */}
                    <td className="py-4 px-6 text-slate-200 font-mono font-bold whitespace-nowrap">
                      {parseFloat(fromBaseUnits(deposit.amountIn, sourceDecimals, 4)).toLocaleString()}{' '}
                      <span className="text-[10px] text-slate-500 font-normal">{sourceSymbol}</span>
                    </td>
                    
                    {/* Tx Hash */}
                    <td className="py-4 px-6 whitespace-nowrap">
                      {deposit.isCrossChain ? (
                        <span className="text-[10px] text-slate-500 font-mono italic">
                          Simulated Settlement (EVM)
                        </span>
                      ) : deposit.outgoingTxHash ? (
                        <a
                          href={`${explorerUrl}/transaction/${deposit.outgoingTxHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] text-indigo-400 hover:underline font-mono"
                        >
                          Tx: {deposit.outgoingTxHash.slice(0, 6)}...{deposit.outgoingTxHash.slice(-4)}
                        </a>
                      ) : (
                        <span className="text-[10px] text-slate-600 font-mono italic">
                          Awaiting Tx Hash...
                        </span>
                      )}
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
        )}
      </div>
    </div>
  );
}
