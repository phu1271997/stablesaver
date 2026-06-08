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

  // Reusable "View on Chain" external link button
  const ExternalLink = ({ href, label, tone = 'indigo' }: { href: string; label: string; tone?: 'indigo' | 'amber' }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold rounded-md px-2 py-1 border transition-all ${
        tone === 'amber'
          ? 'text-amber-300 border-amber-400/30 bg-amber-500/10 hover:bg-amber-500/20'
          : 'text-cyan-300 border-cyan-400/30 bg-cyan-500/10 hover:bg-cyan-500/20'
      }`}
    >
      <span>{label}</span>
      <svg viewBox="0 0 24 24" className="h-3 w-3" fill="none">
        <path d="M14 5h5v5m0-5L9 15M10 5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2v-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_8px_2px_rgba(34,211,238,0.7)]" />
          Deposit & Transaction Activity
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Monitor the status and blockchain routes of all your savings deposits.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 backdrop-blur-md overflow-hidden shadow-[0_8px_40px_-24px_rgba(0,0,0,0.9)]">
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
                  <tr className="bg-slate-950/50 border-b border-slate-800 text-slate-500 font-semibold uppercase tracking-wider text-[10px]">
                    <th className="py-4 px-6">Date & Time</th>
                    <th className="py-4 px-6">Savings Portfolio</th>
                    <th className="py-4 px-6">Source Asset</th>
                    <th className="py-4 px-6 text-right">Amount Deposited</th>
                    <th className="py-4 px-6 pl-8">On-Chain Tx</th>
                    <th className="py-4 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {deposits.map(({ planId, planLabel, sourceSymbol, sourceBlockchain, sourceDecimals, deposit }) => (
                    <tr key={deposit.id} className="hover:bg-indigo-500/[0.04] transition-colors">
                      {/* Date */}
                      <td className="py-4 px-6 text-slate-400 whitespace-nowrap">
                        {new Date(deposit.createdAt).toLocaleString()}
                      </td>

                      {/* Plan */}
                      <td className="py-4 px-6 text-slate-100 font-bold">
                        {planLabel}
                      </td>

                      {/* Source Asset */}
                      <td className="py-4 px-6 whitespace-nowrap">
                        <span className="text-slate-100 font-extrabold">{sourceSymbol}</span>
                        <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wide ml-1.5 px-1.5 py-0.5 bg-slate-950/60 border border-slate-800 rounded">
                          {sourceBlockchain}
                        </span>
                      </td>

                      {/* Amount */}
                      <td className="py-4 px-6 text-right text-slate-100 font-mono font-bold whitespace-nowrap tabular-nums">
                        {parseFloat(fromBaseUnits(deposit.amountIn, sourceDecimals, 4)).toLocaleString()}{' '}
                        <span className="text-[10px] text-slate-500 font-normal">{sourceSymbol}</span>
                      </td>

                      {/* Tx Hash */}
                      <td className="py-4 px-6 pl-8 whitespace-nowrap">
                        <div className="flex flex-col gap-1.5 items-start">
                          <div>
                            {(deposit.network || currentNetwork) === 'mainnet' ? (
                              <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-amber-500/10 text-amber-300 border border-amber-400/30 rounded uppercase tracking-wider">
                                Mainnet
                              </span>
                            ) : (
                              <span className="px-1.5 py-0.5 text-[9px] font-extrabold bg-slate-950/60 text-slate-400 border border-slate-800 rounded uppercase tracking-wider">
                                Testnet
                              </span>
                            )}
                          </div>
                          {deposit.isCrossChain ? (
                            <span className="text-[10px] text-indigo-300 font-mono font-bold bg-indigo-500/10 px-2 py-0.5 border border-indigo-400/20 rounded">
                              {deposit.evmAddress 
                                ? `EVM Order · Registered (${sourceBlockchain.toUpperCase()})`
                                : 'Simulated Settlement (EVM)'}
                            </span>
                          ) : deposit.outgoingTxHash ? (
                            <ExternalLink
                              href={`${getExplorerUrl(deposit.network)}/transaction/${deposit.outgoingTxHash}`}
                              label={`View on Chain · ${deposit.outgoingTxHash.slice(0, 6)}...${deposit.outgoingTxHash.slice(-4)}`}
                            />
                          ) : deposit.txHashResolutionFailed ? (
                            <ExternalLink
                              href={`${getExplorerUrl(deposit.network)}/${traderAddress}`}
                              label="Broadcast · View in explorer"
                              tone="amber"
                            />
                          ) : (
                            <span className="text-[10px] text-slate-500 font-mono italic">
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
            <div className="block md:hidden divide-y divide-slate-800/60">
              {deposits.map(({ planId, planLabel, sourceSymbol, sourceBlockchain, sourceDecimals, deposit }) => (
                <div key={deposit.id} className="p-4 space-y-3 hover:bg-indigo-500/[0.04] transition-colors">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <h4 className="font-bold text-slate-100 text-sm leading-snug">{planLabel}</h4>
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
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Deposited</span>
                      <span className="font-mono font-bold text-slate-100 tabular-nums">
                        {parseFloat(fromBaseUnits(deposit.amountIn, sourceDecimals, 4)).toLocaleString()}{' '}
                        <span className="text-[10px] text-slate-500 font-normal">{sourceSymbol}</span>
                      </span>
                      <span className="text-[9px] text-slate-400 font-bold uppercase ml-1.5 px-1.5 py-0.5 bg-slate-950/60 border border-slate-800 rounded">
                        {sourceBlockchain}
                      </span>
                    </div>
                    <div className="text-right space-y-1.5">
                      <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Transaction</span>
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {(deposit.network || currentNetwork) === 'mainnet' ? (
                          <span className="px-1 py-0.5 text-[8px] font-extrabold bg-amber-500/10 text-amber-300 border border-amber-400/30 rounded uppercase tracking-wider">
                            Mainnet
                          </span>
                        ) : (
                          <span className="px-1 py-0.5 text-[8px] font-extrabold bg-slate-950/60 text-slate-400 border border-slate-800 rounded uppercase tracking-wider">
                            Testnet
                          </span>
                        )}
                        {deposit.isCrossChain ? (
                          <span className="text-[10px] text-indigo-300 font-mono font-bold bg-indigo-500/10 px-2 py-0.5 border border-indigo-400/20 rounded">
                            {deposit.evmAddress ? `EVM Order (${sourceBlockchain.toUpperCase()})` : 'Simulated (EVM)'}
                          </span>
                        ) : deposit.outgoingTxHash ? (
                          <ExternalLink
                            href={`${getExplorerUrl(deposit.network)}/transaction/${deposit.outgoingTxHash}`}
                            label={`${deposit.outgoingTxHash.slice(0, 6)}...${deposit.outgoingTxHash.slice(-4)}`}
                          />
                        ) : deposit.txHashResolutionFailed ? (
                          <ExternalLink
                            href={`${getExplorerUrl(deposit.network)}/${traderAddress}`}
                            label="Broadcast on-chain"
                            tone="amber"
                          />
                        ) : (
                          <span className="text-[10px] text-slate-500 font-mono italic">Awaiting hash...</span>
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
