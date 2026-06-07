import { useEffect, useState, useMemo } from 'react';
import { useTonAddress, useTonConnectUI, CHAIN } from '@tonconnect/ui-react';
import { useRfq, useOmniston } from '@ston-fi/omniston-sdk-react';
import { fetchTonAssets, EVM_ASSETS } from '../lib/assets';
import type { UnifiedAsset } from '../lib/assets';
import { getStableStrategies } from '../strategies/stableStrategies';
import type { YieldStrategy } from '../strategies/types';
import { toBaseUnits } from '../lib/units';
import { QuotePanel } from './QuotePanel';
import { savePlans, loadPlans } from '../state/plans';
import type { Plan, Deposit } from '../state/plans';
import { getTxByBOC } from '../lib/track';
import { usePoolStats } from '../hooks/usePoolStats';
import { StatusBadge } from './StatusBadge';
import { useNetwork } from '../config/NetworkContext';

interface StrategyRadioCardProps {
  strategy: YieldStrategy;
  selected: boolean;
  onSelect: () => void;
}

function StrategyRadioCard({ strategy, selected, onSelect }: StrategyRadioCardProps) {
  const defaultTvl =
    strategy.id === 'stonfi_usdt_usdc_lp'
      ? 45200000
      : strategy.id === 'stonfi_usdt_stake'
      ? 12500000
      : 8400000;

  const { tvl, apy, loading, isReal } = usePoolStats(strategy.id, strategy.estimatedApy, defaultTvl);

  return (
    <div
      onClick={onSelect}
      className={`border rounded-2xl p-4 cursor-pointer transition-all flex flex-col justify-between h-[126px] select-none ${
        selected
          ? 'border-indigo-600 bg-indigo-50/30 ring-1 ring-indigo-600'
          : 'border-slate-200 bg-white hover:border-slate-350'
      }`}
    >
      <div className="flex justify-between items-start gap-2">
        <div className="flex items-center gap-2">
          <img
            src={strategy.targetAsset.imageUrl}
            alt={strategy.targetAsset.symbol}
            className="h-6 w-6 rounded-full border border-slate-200 bg-slate-50"
          />
          <div>
            <span className="text-xs font-semibold text-slate-800 block leading-tight">{strategy.label}</span>
            <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mt-0.5">Target: {strategy.targetAsset.symbol}</span>
          </div>
        </div>
        <StatusBadge tone={isReal ? 'live' : 'simulated'} label={isReal ? 'Live Stats' : 'Simulated'} />
      </div>

      <div className="flex justify-between items-end pt-2 border-t border-slate-100">
        <div>
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Est. APY</span>
          <span className="text-sm font-black text-indigo-650 font-mono">
            {loading ? '...' : `${apy.toFixed(2)}%`}
          </span>
        </div>
        <div className="text-right">
          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider block">Pool TVL</span>
          <span className="text-xs font-bold text-slate-700 font-mono">
            {loading ? '...' : `$${(tvl / 1000000).toFixed(1)}M`}
          </span>
        </div>
      </div>
    </div>
  );
}

interface CreatePlanProps {
  onPlanCreated: () => void;
  initialStrategyId?: string;
  initialSourceAssetSymbol?: string;
}

export function CreatePlan({ onPlanCreated, initialStrategyId, initialSourceAssetSymbol }: CreatePlanProps) {
  const walletAddress = useTonAddress();
  const [tonConnect] = useTonConnectUI();
  const omniston = useOmniston();
  const { network, isMainnet } = useNetwork();

  const stableStrategies = useMemo(() => getStableStrategies(isMainnet), [isMainnet]);

  const [assets, setAssets] = useState<UnifiedAsset[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(true);

  // Form states
  const [strategyId, setStrategyId] = useState(stableStrategies[0].id);
  const [selectedChain, setSelectedChain] = useState<'ton' | 'base' | 'polygon' | 'ethereum'>('ton');
  const [fromAssetSymbol, setFromAssetSymbol] = useState('TON');
  const [amount, setAmount] = useState('');
  const [evmAddress, setEvmAddress] = useState('0x742d35Cc6634C0532925a3b844Bc454e4438f44e');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Sync props from parent
  useEffect(() => {
    if (initialStrategyId) {
      setStrategyId(initialStrategyId);
    }
  }, [initialStrategyId]);

  useEffect(() => {
    if (initialSourceAssetSymbol && assets.length > 0) {
      const asset = assets.find((a) => a.symbol === initialSourceAssetSymbol);
      if (asset) {
        setSelectedChain(asset.blockchain as any);
        setFromAssetSymbol(initialSourceAssetSymbol);
      }
    }
  }, [initialSourceAssetSymbol, assets]);

  // Fetch assets on load or network change
  useEffect(() => {
    async function load() {
      setLoadingAssets(true);
      try {
        const tonAssets = await fetchTonAssets(isMainnet);
        const combined = [...tonAssets, ...EVM_ASSETS];
        setAssets(combined);
        setFromAssetSymbol('TON');
        setSelectedChain('ton');
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingAssets(false);
      }
    }
    load();
  }, [isMainnet]);

  // Reset inputs when network switches
  useEffect(() => {
    setAmount('');
    setStrategyId(stableStrategies[0].id);
  }, [network, stableStrategies]);

  const selectedStrategy = stableStrategies.find((s) => s.id === strategyId) || stableStrategies[0];
  const fromAsset = assets.find((a) => a.symbol === fromAssetSymbol);

  // Set up the v1beta8 RFQ request
  const quoteEnabled =
    !!amount &&
    Number(amount) > 0 &&
    !!fromAsset &&
    !!selectedStrategy &&
    !isSubmitting;

  const inputAssetId = fromAsset
    ? fromAsset.blockchain === 'ton'
      ? {
          chain: {
            $case: 'ton' as const,
            value: fromAsset.isNative
              ? { kind: { $case: 'native' as const, value: {} } }
              : { kind: { $case: 'jetton' as const, value: fromAsset.contractAddress } },
          },
        }
      : {
          chain: {
            $case: fromAsset.blockchain as 'base' | 'polygon' | 'ethereum',
            value: { kind: { $case: 'erc20' as const, value: fromAsset.contractAddress } },
          },
        }
    : undefined;

  const outputAssetId = {
    chain: {
      $case: 'ton' as const,
      value: { kind: { $case: 'jetton' as const, value: selectedStrategy.targetAsset.contractAddress } },
    },
  };

  const { data: quoteEvent, isLoading: quoteLoading, error: quoteError } = useRfq(
    {
      inputAsset: inputAssetId as any,
      outputAsset: outputAssetId as any,
      amount: {
        $case: 'inputUnits',
        value: fromAsset ? toBaseUnits(amount, fromAsset.decimals) : '0',
      },
      settlementParams: [
        {
          params: {
            $case: 'swap',
            value: {
              maxPriceSlippagePips: 30000, // 3%
              flexibleIntegratorFee: false,
            },
          },
        },
        {
          params: {
            $case: 'order',
            value: {},
          },
        },
      ],
    },
    {
      enabled: quoteEnabled,
    }
  );

  function handleChainChange(chain: 'ton' | 'base' | 'polygon' | 'ethereum') {
    setSelectedChain(chain);
    const filtered = assets.filter((a) => a.blockchain === chain);
    if (filtered.length > 0) {
      setFromAssetSymbol(filtered[0].symbol);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!walletAddress) {
      setErrorMsg('Please connect your TON wallet first.');
      return;
    }
    if (!amount || Number(amount) <= 0) {
      setErrorMsg('Please enter a valid amount.');
      return;
    }
    if (!fromAsset) return;

    setErrorMsg('');
    setIsSubmitting(true);

    try {
      const isCrossChain = fromAsset.blockchain !== 'ton';
      const planId = 'plan_' + Math.random().toString(36).substring(2, 9);
      const newPlan: Plan = {
        id: planId,
        label: `${selectedStrategy.label} Plan`,
        targetAsset: selectedStrategy.targetAsset,
        sourceAsset: fromAsset,
        strategyId: selectedStrategy.id,
        deposits: [],
        createdAt: Date.now(),
        evmAddress: isCrossChain ? evmAddress : undefined,
      };

      if (!isCrossChain) {
        // TON-TON Swap (Real Flow)
        if (!quoteEvent || quoteEvent.$case !== 'quoteUpdated') {
          throw new Error('No valid quote available from resolvers.');
        }

        const quote = quoteEvent.value;

        // Build swap transaction on TON using tonBuildSwap SDK method
        const txResponse = await omniston.tonBuildSwap({
          quoteId: quote.quoteId,
          transferSrcAddress: {
            chain: {
              $case: 'ton',
              value: walletAddress,
            },
          },
          refundSrcAddress: {
            chain: {
              $case: 'ton',
              value: walletAddress,
            },
          },
          gasExcessAddress: {
            chain: {
              $case: 'ton',
              value: walletAddress,
            },
          },
          traderDstAddress: {
            chain: {
              $case: 'ton',
              value: walletAddress,
            },
          },
        });

        const hexToBase64 = (hexString: string): string => {
          const cleanHex = hexString.trim();
          const bytes = new Uint8Array(cleanHex.length / 2);
          for (let i = 0; i < bytes.length; i++) {
            bytes[i] = parseInt(cleanHex.substring(i * 2, i * 2 + 2), 16);
          }
          let binary = '';
          for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
          }
          return window.btoa(binary);
        };

        const formatBocField = (field: any): string | undefined => {
          if (!field) return undefined;
          
          if (typeof field.toBoc === 'function') {
            try {
              const res = field.toBoc().toString('base64');
              return res || undefined;
            } catch (err) {
              console.error("Failed to convert Cell to base64 BOC:", err);
            }
          }
          
          if (typeof field === 'string') {
            const trimmed = field.trim();
            if (!trimmed) return undefined;
            
            const lower = trimmed.toLowerCase();
            if (lower.startsWith('b5ee9c72')) {
              return hexToBase64(trimmed);
            }
            if (lower.startsWith('te6cc')) {
              return trimmed;
            }
            
            const isHex = /^[0-9a-fA-F]+$/.test(trimmed) && trimmed.length % 2 === 0;
            if (isHex) {
              try {
                return hexToBase64(trimmed);
              } catch (err) {
                console.error("Failed to convert hex to base64 BOC:", err);
              }
            }
            return trimmed;
          }
          
          if (field instanceof Uint8Array) {
            let binary = '';
            for (let i = 0; i < field.byteLength; i++) {
              binary += String.fromCharCode(field[i]);
            }
            return window.btoa(binary);
          }
          
          return String(field) || undefined;
        };

        const messages = txResponse.messages.map((m) => {
          const mappedPayload = formatBocField(m.payload);
          const mappedStateInit = formatBocField(m.jettonWalletStateInit);

          const msg: any = {
            address: m.targetAddress,
            amount: m.sendAmount,
          };
          if (mappedPayload) {
            msg.payload = mappedPayload;
          }
          if (mappedStateInit) {
            msg.stateInit = mappedStateInit;
          }
          return msg;
        });

        // Verification guard for TON wallet transaction signing
        for (let i = 0; i < messages.length; i++) {
          const msg = messages[i];
          if (msg.payload && !msg.payload.toLowerCase().startsWith('te6cc')) {
            throw new Error(`Invalid BOC, payload prefix = ${msg.payload.substring(0, 8)}`);
          }
          if (msg.stateInit && !msg.stateInit.toLowerCase().startsWith('te6cc')) {
            throw new Error(`Invalid BOC, stateInit prefix = ${msg.stateInit.substring(0, 8)}`);
          }
        }

        const txParams = {
          validUntil: Math.floor(Date.now() / 1000) + 360, // 6 minutes from now in seconds
          network: isMainnet ? CHAIN.MAINNET : CHAIN.TESTNET,
          messages,
        };

        // Broadcast to user wallet
        const res = await tonConnect.sendTransaction(txParams);

        const exBoc = res.boc;
        
        // Setup initial deposit entry
        const deposit: Deposit = {
          id: 'dep_' + Math.random().toString(36).substring(2, 9),
          quoteId: quote.quoteId,
          amountIn: toBaseUnits(amount, fromAsset.decimals),
          status: 'pending',
          createdAt: Date.now(),
          isCrossChain: false,
          exBoc,
          amountOut: quote.outputUnits,
          network: isMainnet ? 'mainnet' : 'testnet',
        };

        newPlan.deposits.push(deposit);
        const plans = loadPlans();
        savePlans([newPlan, ...plans]);
        onPlanCreated();
        setAmount('');

        // Resolve transaction hash asynchronously
        getTxByBOC(exBoc, walletAddress)
          .then((txHash) => {
            const currentPlans = loadPlans();
            const updated = currentPlans.map((p) => {
              if (p.id === planId) {
                return {
                  ...p,
                  deposits: p.deposits.map((d) =>
                    d.id === deposit.id ? { ...d, outgoingTxHash: txHash } : d
                  ),
                };
              }
              return p;
            });
            savePlans(updated);
            onPlanCreated();
          })
          .catch((err) => {
            console.error('Error resolving BOC to TX hash:', err);
            const currentPlans = loadPlans();
            const updated = currentPlans.map((p) => {
              if (p.id === planId) {
                return {
                  ...p,
                  deposits: p.deposits.map((d) =>
                    d.id === deposit.id ? { ...d, txHashResolutionFailed: true } : d
                  ),
                };
              }
              return p;
            });
            savePlans(updated);
            onPlanCreated();
          });

      } else {
        // Cross-Chain simulated settlement
        if (!quoteEvent || quoteEvent.$case !== 'quoteUpdated') {
          throw new Error('No valid cross-chain quote available.');
        }

        const quote = quoteEvent.value;
        const depositId = 'dep_' + Math.random().toString(36).substring(2, 9);
        const deposit: Deposit = {
          id: depositId,
          quoteId: quote.quoteId,
          amountIn: toBaseUnits(amount, fromAsset.decimals),
          status: 'pending',
          createdAt: Date.now(),
          isCrossChain: true,
          amountOut: quote.outputUnits,
          network: isMainnet ? 'mainnet' : 'testnet',
        };

        newPlan.deposits.push(deposit);
        const plans = loadPlans();
        savePlans([newPlan, ...plans]);
        onPlanCreated();
        setAmount('');

        // Simulate HTLC execution steps
        setTimeout(() => {
          const currentPlans = loadPlans();
          const updated = currentPlans.map((p) => {
            if (p.id === planId) {
              return {
                ...p,
                deposits: p.deposits.map((d) =>
                  d.id === depositId ? { ...d, status: 'settled' as const } : d
                ),
              };
            }
            return p;
          });
          savePlans(updated);
          onPlanCreated();
        }, 8000);
      }
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Transaction failed or rejected.');
    } finally {
      setIsSubmitting(false);
    }
  }

  const filteredAssets = assets.filter((a) => a.blockchain === selectedChain);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-800 flex items-center gap-2">
          Create Savings Plan
        </h2>
        <p className="text-xs text-slate-500 mt-1 font-medium">Configure yield parameters, deposit chain, and routing quotes.</p>
      </div>

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      {loadingAssets ? (
        <div className="text-center text-slate-400 py-12 text-sm font-medium animate-pulse">Loading assets and yield strategies...</div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Radio Card Strategy Selection */}
          <div className="space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
              Step 1. Choose Yield Position
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {stableStrategies.map((strat) => (
                <StrategyRadioCard
                  key={strat.id}
                  strategy={strat}
                  selected={strategyId === strat.id}
                  onSelect={() => setStrategyId(strat.id)}
                />
              ))}
            </div>
            <p className="text-[11px] text-slate-500 font-medium bg-slate-50 p-3 rounded-xl border border-slate-200">
              {selectedStrategy.description}
            </p>
          </div>

          {/* Step 2: Separate chain selection from token dropdown */}
          <div className="space-y-4">
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                Step 2. Select Source Chain
              </span>
              <div className="flex flex-wrap gap-2">
                {(['ton', 'base', 'polygon', 'ethereum'] as const).map((chain) => (
                  <button
                    key={chain}
                    type="button"
                    onClick={() => handleChainChange(chain)}
                    className={`px-3.5 py-1.5 rounded-xl border text-[10px] font-bold uppercase tracking-wider transition-all select-none ${
                      selectedChain === chain
                        ? 'bg-slate-800 text-white border-slate-800'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-350'
                    }`}
                  >
                    {chain === 'ton' ? 'TON Network' : chain === 'base' ? 'Base' : chain === 'polygon' ? 'Polygon' : 'Ethereum'}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Token Dropdown */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Select Token
                </span>
                <select
                  value={fromAssetSymbol}
                  onChange={(e) => setFromAssetSymbol(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-800 focus:outline-none focus:border-indigo-650 text-sm font-semibold"
                >
                  {filteredAssets.map((asset) => (
                    <option key={`${asset.blockchain}-${asset.symbol}`} value={asset.symbol}>
                      {asset.symbol}
                    </option>
                  ))}
                </select>
              </div>

              {/* Step 3: Deposit amount */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                  Step 3. Enter Amount
                </span>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-slate-850 focus:outline-none focus:border-indigo-650 font-mono text-sm"
                  />
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 uppercase tracking-wider select-none pr-1">
                    {fromAssetSymbol}
                  </div>
                </div>
              </div>
            </div>

            {/* Status indicator bar */}
            <div>
              {selectedChain === 'ton' ? (
                <StatusBadge
                  tone="live"
                  label={isMainnet ? "Live on TON (mainnet transaction)" : "Live on TON (actual transaction on testnet)"}
                  className="w-full justify-center py-2"
                />
              ) : (
                <StatusBadge
                  tone="simulated"
                  label="Cross-chain · quote live, simulated EVM settlement"
                  className="w-full justify-center py-2"
                />
              )}
            </div>
          </div>

          {/* Step 4: EVM refund address inline (conditional) */}
          {fromAsset && fromAsset.blockchain !== 'ton' && (
            <div className="space-y-2.5 p-4 bg-indigo-50/20 border border-indigo-100 rounded-xl">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-755 block">
                  Step 4. Refund/Source Address on {selectedChain.toUpperCase()}
                </span>
                <span className="text-[9px] bg-amber-50 border border-amber-200 text-amber-705 px-1.5 py-0.5 rounded font-bold uppercase select-none">
                  Simulated
                </span>
              </div>
              <input
                type="text"
                placeholder="0x..."
                value={evmAddress}
                onChange={(e) => setEvmAddress(e.target.value)}
                className="w-full bg-white border border-slate-200 rounded-xl p-2.5 text-slate-700 font-mono text-xs focus:outline-none focus:border-indigo-650"
              />
              <p className="text-[10px] text-slate-500 font-medium">
                Required for processing mock cross-chain settlement refunds.
              </p>
            </div>
          )}

          {/* Quote display section */}
          <QuotePanel
            quoteEvent={quoteEvent}
            loading={quoteLoading}
            error={quoteError}
            fromAsset={fromAsset}
            toAsset={selectedStrategy.targetAsset}
          />

          {/* Submission button */}
          <button
            type="submit"
            disabled={isSubmitting || !walletAddress || !amount || Number(amount) <= 0}
            className={`w-full py-3.5 px-4 rounded-xl font-bold transition-all transform duration-150 select-none ${
              isSubmitting || !walletAddress || !amount || Number(amount) <= 0
                ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-700 hover:to-cyan-600 text-white active:scale-[0.98] shadow-sm shadow-indigo-600/10 cursor-pointer'
            }`}
          >
            {isSubmitting
              ? 'Processing Transaction...'
              : !walletAddress
              ? 'Connect Wallet to Deposit'
              : fromAsset && fromAsset.blockchain !== 'ton'
              ? 'Deposit Cross-Chain (Simulated Settlement)'
              : 'Create Plan & Deposit'}
          </button>
        </form>
      )}
    </div>
  );
}
