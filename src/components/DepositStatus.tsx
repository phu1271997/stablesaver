import { useEffect, useState } from 'react';
import { useOmniston } from '@ston-fi/omniston-sdk-react';
import { updateDepositStatus } from '../state/plans';
import type { Deposit } from '../state/plans';
import { StatusBadge } from './StatusBadge';
import { getTxByBOC } from '../lib/track';
import { hexToBytes } from 'viem';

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
  const [isTrackingHash, setIsTrackingHash] = useState(false);

  // Timeout tracking states: allow 300s for resolver to execute trade
  const [lastTrackingAttempt, setLastTrackingAttempt] = useState<number>(deposit.createdAt);
  const [timeNow, setTimeNow] = useState<number>(Date.now());

  useEffect(() => {
    setInternalStatus(deposit.status);
  }, [deposit.status]);

  // Tick timer to detect timeout
  useEffect(() => {
    if (deposit.status !== 'pending') return;
    const interval = setInterval(() => {
      setTimeNow(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [deposit.status]);

  // Background disclosure retry for cross-chain HTLC secret
  useEffect(() => {
    if (deposit.status !== 'pending') return;
    if (deposit.isCrossChain && deposit.htlcSecret) {
      const disclose = async () => {
        try {
          const secretBytes = hexToBytes(deposit.htlcSecret as `0x${string}`);
          await omniston.orderDiscloseHtlcSecret({
            quoteId: deposit.quoteId,
            executionIndex: 0,
            secret: secretBytes,
          });
          console.log(`Successfully disclosed HTLC secret in background for quote ${deposit.quoteId}`);
        } catch (err) {
          console.error(`Background HTLC disclosure error for quote ${deposit.quoteId}:`, err);
        }
      };
      disclose();
    }
  }, [deposit.status, deposit.isCrossChain, deposit.htlcSecret, deposit.quoteId, omniston]);

  const isTimedOut = deposit.status === 'pending' && !deposit.isCrossChain && (timeNow - lastTrackingAttempt) > 300000;

  useEffect(() => {
    // If it's settled, failed, or timed out, do not track in background
    if (deposit.status !== 'pending' || isTimedOut) return;

    if (deposit.isCrossChain) {
      if (!deposit.evmAddress || !deposit.sourceChain) {
        setProgressMsg('Awaiting lock confirmation (simulated)...');
        return;
      }

      setProgressMsg('Awaiting EVM lock confirmation...');
      let unsubscribe = () => {};

      try {
        const stream = omniston.orderTrack({
          quoteId: deposit.quoteId,
          traderAddress: {
            chain: {
              $case: deposit.sourceChain,
              value: deposit.evmAddress,
            }
          }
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
                setProgressMsg(`Order: ${status.replace('TRADE_STATUS_', '')}`);
              }
            }
          },
          error(err: any) {
            console.error('Error tracking order:', err);
            setProgressMsg('Tracking connection error...');
          }
        });

        unsubscribe = () => subscription.unsubscribe();
      } catch (err: any) {
        console.error('Failed to setup order track:', err);
        setProgressMsg('Failed to track EVM transaction.');
      }

      return () => unsubscribe();
    }

    if (!deposit.outgoingTxHash) {
      if (deposit.txHashResolutionFailed) {
        setProgressMsg('Transaction hash resolution timeout. Check wallet history.');
        return;
      }

      // If we have exBoc and are not already tracking the hash, start tracking it!
      if (deposit.exBoc && !isTrackingHash) {
        setIsTrackingHash(true);
        setProgressMsg('Resolving transaction hash on-chain...');
        getTxByBOC(deposit.exBoc, traderAddress)
          .then((txHash) => {
            updateDepositStatus(planId, deposit.id, { outgoingTxHash: txHash, txHashResolutionFailed: false });
            onStatusUpdated();
            setIsTrackingHash(false);
          })
          .catch((err) => {
            console.error('Failed to resolve transaction hash:', err);
            updateDepositStatus(planId, deposit.id, { txHashResolutionFailed: true });
            onStatusUpdated();
            setIsTrackingHash(false);
          });
      } else if (!deposit.exBoc) {
        setProgressMsg('Broadcasting transaction to TON network...');
      }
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
  }, [
    omniston,
    deposit.status,
    deposit.quoteId,
    deposit.outgoingTxHash,
    deposit.isCrossChain,
    deposit.txHashResolutionFailed,
    deposit.exBoc,
    isTrackingHash,
    isTimedOut,
    traderAddress,
    planId,
    deposit.id,
    onStatusUpdated
  ]);

  const handleRetryTracking = () => {
    setIsTrackingHash(false);
    setLastTrackingAttempt(Date.now());
    setTimeNow(Date.now());
    updateDepositStatus(planId, deposit.id, { txHashResolutionFailed: false });
    onStatusUpdated();
  };

  const handleReTrack = () => {
    setLastTrackingAttempt(Date.now());
    setTimeNow(Date.now());
  };

  if (internalStatus === 'settled') {
    return (
      <StatusBadge
        tone={deposit.isCrossChain ? 'simulated' : 'live'}
        label={deposit.isCrossChain ? 'Settled (Simulated)' : 'Settled'}
      />
    );
  }

  if (internalStatus === 'failed') {
    return <StatusBadge tone="failed" label="Failed" />;
  }

  if (internalStatus === 'partial') {
    return <StatusBadge tone="simulated" label="Partial Fill" />;
  }

  if (deposit.txHashResolutionFailed) {
    return (
      <div className="flex flex-col items-end gap-1.5">
        <StatusBadge tone="simulated" label="Broadcasted" />
        <div className="flex gap-1.5 mt-1">
          <button
            type="button"
            onClick={handleRetryTracking}
            disabled={isTrackingHash}
            className="text-[10px] text-indigo-300 hover:text-indigo-200 font-semibold bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-400/30 transition-colors cursor-pointer select-none disabled:opacity-50"
          >
            {isTrackingHash ? 'Tracking...' : 'Retry Tracking'}
          </button>
        </div>
      </div>
    );
  }

  if (isTimedOut) {
    return (
      <div className="flex flex-col items-end gap-1.5">
        <StatusBadge tone="simulated" label="Unfulfilled (Timeout)" />
        <span className="text-[10px] text-slate-500 font-medium text-right max-w-[200px]" title="Testnet resolver did not fulfill the swap in time. Check explorer for status.">
          Testnet resolver unfulfilled.
        </span>
        <div className="flex gap-1.5 mt-1">
          <button
            type="button"
            onClick={handleReTrack}
            className="text-[10px] text-indigo-300 hover:text-indigo-200 font-semibold bg-indigo-500/10 px-2.5 py-0.5 rounded border border-indigo-400/30 transition-colors cursor-pointer select-none"
          >
            Re-track
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-1.5">
        <StatusBadge tone="pending" label="Pending" />
      </div>
      {progressMsg && (
        <span className="text-[10px] text-slate-500 font-medium truncate max-w-[200px]" title={progressMsg}>
          {progressMsg}
        </span>
      )}
    </div>
  );
}
