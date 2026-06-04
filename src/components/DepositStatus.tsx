import { useEffect, useState } from 'react';
import { useOmniston } from '@ston-fi/omniston-sdk-react';
import { updateDepositStatus } from '../state/plans';
import type { Deposit } from '../state/plans';

interface DepositStatusProps {
  planId: string;
  deposit: Deposit;
  traderAddress: string;
  onStatusUpdated: () => void;
}

export function DepositStatus({ planId, deposit, traderAddress, onStatusUpdated }: DepositStatusProps) {
  const omniston = useOmniston();
  const [internalStatus, setInternalStatus] = useState<string>(deposit.status);
  const [progressMsg, setProgressMsg] = useState<string>('');

  useEffect(() => {
    setInternalStatus(deposit.status);
  }, [deposit.status]);

  useEffect(() => {
    // If it's settled or failed, no need to track
    if (deposit.status !== 'pending') return;

    if (deposit.isCrossChain) {
      // Simulated EVM cross-chain deposit
      setProgressMsg('Awaiting lock confirmation on Base/Polygon (simulated HTLC)...');
      return;
    }

    if (!deposit.outgoingTxHash) {
      setProgressMsg('Broadcasting transaction to TON network...');
      return;
    }

    setProgressMsg('Awaiting on-chain indexer confirmation...');
    let unsubscribe = () => {};

    // Real-time TON tracking using swapTrack (returns Observable synchronously in v1beta8)
    try {
      const stream = omniston.swapTrack({
        quoteId: deposit.quoteId,
        traderAddress: {
          chain: {
            $case: 'ton',
            value: traderAddress,
          },
        },
        outgoingTxQuery: deposit.outgoingTxHash,
      });

      const subscription = stream.subscribe({
        next(event: any) {
          if (event?.$case === 'progress') {
            const status = event.value.status;
            if (status === 'TRADE_STATUS_FULLY_FILLED') {
              updateDepositStatus(planId, deposit.id, { status: 'settled' });
              setInternalStatus('settled');
              onStatusUpdated();
            } else if (status === 'TRADE_STATUS_FAILED' || status === 'TRADE_STATUS_CANCELLED') {
              updateDepositStatus(planId, deposit.id, { status: 'failed' });
              setInternalStatus('failed');
              onStatusUpdated();
            } else if (status === 'TRADE_STATUS_PARTIALLY_FILLED') {
              updateDepositStatus(planId, deposit.id, { status: 'partial' });
              setInternalStatus('partial');
              onStatusUpdated();
            } else {
              setProgressMsg(`Swap in progress: ${status.replace('TRADE_STATUS_', '')}`);
            }
          } else if (event?.$case === 'awaitingTransfer') {
            setProgressMsg('Awaiting transfer transaction...');
          }
        },
        error(err: any) {
          console.error('Error tracking swap:', err);
          setProgressMsg('Tracking connection error. Retrying...');
        },
      });

      unsubscribe = () => subscription.unsubscribe();
    } catch (err: any) {
      console.error('Failed to setup swap track:', err);
      setProgressMsg('Failed to track transaction.');
    }

    return () => unsubscribe();
  }, [omniston, deposit.status, deposit.quoteId, deposit.outgoingTxHash, deposit.isCrossChain, traderAddress, planId, deposit.id, onStatusUpdated]);

  if (internalStatus === 'settled') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        {deposit.isCrossChain ? 'Settled (Simulated)' : 'Settled'}
      </span>
    );
  }


  if (internalStatus === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
        <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
        Failed
      </span>
    );
  }

  if (internalStatus === 'partial') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
        Partial Fill
      </span>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 animate-pulse">
        <span className="h-1.5 w-1.5 rounded-full bg-indigo-400 animate-ping" />
        Pending
      </span>
      {progressMsg && (
        <span className="text-[10px] text-slate-500 font-normal truncate max-w-[200px]" title={progressMsg}>
          {progressMsg}
        </span>
      )}
    </div>
  );
}
