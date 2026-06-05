import { useEffect, useState } from 'react';
import { useTonAddress, useTonConnectUI } from '@tonconnect/ui-react';
import { useRfq, useOmniston } from '@ston-fi/omniston-sdk-react';
import { fetchTonAssets, EVM_ASSETS } from '../lib/assets';
import type { UnifiedAsset } from '../lib/assets';
import { STABLE_STRATEGIES } from '../strategies/stableStrategies';
import { toBaseUnits } from '../lib/units';
import { QuotePanel } from './QuotePanel';
import { savePlans, loadPlans } from '../state/plans';
import type { Plan, Deposit } from '../state/plans';
import { getTxByBOC } from '../lib/track';


interface CreatePlanProps {
  onPlanCreated: () => void;
  initialStrategyId?: string;
  initialSourceAssetSymbol?: string;
}

export function CreatePlan({ onPlanCreated, initialStrategyId, initialSourceAssetSymbol }: CreatePlanProps) {
  const walletAddress = useTonAddress();
  const [tonConnect] = useTonConnectUI();
  const omniston = useOmniston();

  const [assets, setAssets] = useState<UnifiedAsset[]>([]);
  const [loadingAssets, setLoadingAssets] = useState(true);

  // Form states
  const [strategyId, setStrategyId] = useState(STABLE_STRATEGIES[0].id);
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
    if (initialSourceAssetSymbol) {
      setFromAssetSymbol(initialSourceAssetSymbol);
    }
  }, [initialSourceAssetSymbol]);


  // Fetch assets on load
  useEffect(() => {
    async function load() {
      try {
        const tonAssets = await fetchTonAssets();
        const combined = [...tonAssets, ...EVM_ASSETS];
        setAssets(combined);
        setFromAssetSymbol('TON');
      } catch (err) {
        console.error(err);
      } finally {
        setLoadingAssets(false);
      }
    }
    load();
  }, []);

  const selectedStrategy = STABLE_STRATEGIES.find((s) => s.id === strategyId) || STABLE_STRATEGIES[0];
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

        console.log("RAW SWAP TRANSACTION RESPONSE:", JSON.stringify(txResponse, null, 2));

        const hexToBase64 = (hexString: string): string => {
          const bytes = new Uint8Array(hexString.length / 2);
          for (let i = 0; i < bytes.length; i++) {
            bytes[i] = parseInt(hexString.substring(i * 2, i * 2 + 2), 16);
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
              return field.toBoc().toString('base64');
            } catch (err) {
              console.error("Failed to convert Cell to base64 BOC:", err);
            }
          }
          if (typeof field === 'string') {
            const isHex = /^[0-9a-fA-F]+$/.test(field) && field.length % 2 === 0;
            if (isHex) {
              try {
                return hexToBase64(field);
              } catch (err) {
                console.error("Failed to convert hex to base64 BOC:", err);
              }
            }
            return field;
          }
          if (field instanceof Uint8Array) {
            let binary = '';
            for (let i = 0; i < field.byteLength; i++) {
              binary += String.fromCharCode(field[i]);
            }
            return window.btoa(binary);
          }
          return String(field);
        };

        const messages = txResponse.messages.map((m) => {
          const mappedPayload = formatBocField(m.payload);
          const mappedStateInit = formatBocField(m.jettonWalletStateInit);

          console.log("Mapped message field values:", {
            targetAddress: m.targetAddress,
            sendAmount: m.sendAmount,
            rawPayload: m.payload,
            mappedPayload,
            rawStateInit: m.jettonWalletStateInit,
            mappedStateInit,
          });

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

        console.log("MAPPED MESSAGES FOR TONCONNECT:", JSON.stringify(messages, null, 2));

        const txParams = {
          validUntil: Math.floor(Date.now() / 1000) + 360, // 6 minutes from now in seconds
          messages,
        };

        console.log('TX TO WALLET:', JSON.stringify(txParams, null, 2));
        if (messages.length > 0) {
          console.log('payload typeof:', typeof messages[0].payload, 'value:', messages[0].payload);
          console.log('stateInit typeof:', typeof messages[0].stateInit, 'value:', messages[0].stateInit);
        }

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

  return (
    <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md">
      <h2 className="text-xl font-bold text-slate-100 mb-4 flex items-center gap-2">
        <span className="h-2 w-2 rounded-full bg-indigo-500" />
        Create Savings Plan
      </h2>

      {errorMsg && (
        <div className="bg-rose-950/30 border border-rose-900/50 rounded-xl p-3 text-rose-300 text-sm mb-4">
          {errorMsg}
        </div>
      )}

      {loadingAssets ? (
        <div className="text-center text-slate-400 py-6 text-sm">Loading assets and strategies...</div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Strategy / Target position */}
          <div className="space-y-1">
            <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
              1. Choose Yield Position
            </label>
            <select
              value={strategyId}
              onChange={(e) => setStrategyId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-indigo-500 text-sm"
            >
              {STABLE_STRATEGIES.map((strat) => (
                <option key={strat.id} value={strat.id}>
                  {strat.label} (~{strat.estimatedApy}% APY)
                </option>
              ))}
            </select>
            <div className="text-xs text-slate-500 mt-1 bg-slate-950/30 p-2.5 rounded-lg border border-slate-900">
              {selectedStrategy.description}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Source asset */}
            <div className="space-y-1">
              <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                2. Deposit From
              </label>
              <select
                value={fromAssetSymbol}
                onChange={(e) => setFromAssetSymbol(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-indigo-500 text-sm"
              >
                {assets.map((asset) => (
                  <option key={`${asset.blockchain}-${asset.symbol}`} value={asset.symbol}>
                    {asset.symbol} ({asset.blockchain.toUpperCase()})
                  </option>
                ))}
              </select>
            </div>

            {/* Deposit amount */}
            <div className="space-y-1">
              <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                3. Amount
              </label>
              <input
                type="number"
                step="any"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-slate-100 focus:outline-none focus:border-indigo-500 font-mono text-sm"
              />
            </div>
          </div>

          {/* User EVM address (only for cross-chain deposits) */}
          {fromAsset && fromAsset.blockchain !== 'ton' && (
            <div className="space-y-1 p-3 bg-indigo-950/20 border border-indigo-900/30 rounded-xl">
              <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider">
                4. EVM Refund/Source Address (Base/Polygon)
              </label>
              <input
                type="text"
                placeholder="0x..."
                value={evmAddress}
                onChange={(e) => setEvmAddress(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-slate-300 font-mono text-xs focus:outline-none focus:border-indigo-500"
              />
              <p className="text-[10px] text-indigo-300/80 mt-1">
                Required for routing and resolving the cross-chain order.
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
            className={`w-full py-3.5 px-4 rounded-xl font-semibold transition-all transform duration-150 ${
              isSubmitting || !walletAddress || !amount || Number(amount) <= 0
                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-600 hover:to-cyan-600 text-slate-900 font-bold active:scale-[0.98] shadow-md shadow-indigo-500/20'
            }`}
          >
            {isSubmitting
              ? 'Processing Transaction...'
              : !walletAddress
              ? 'Connect Wallet to Deposit'
              : fromAsset && fromAsset.blockchain !== 'ton'
              ? 'Deposit Cross-Chain (Quote Live, Settlement Simulated)'
              : 'Create Plan & Deposit'}
          </button>
        </form>
      )}
    </div>
  );
}
