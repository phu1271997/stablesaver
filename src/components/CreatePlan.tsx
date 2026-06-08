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
import { useEvmWallet } from '../config/EvmWalletContext';
import {
  hexToBytes,
  encodeAbiParameters,
  parseSignature,
  signatureToCompactSignature,
  serializeCompactSignature,
  keccak256,
  sha256,
  bytesToHex
} from 'viem';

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
      className={`relative rounded-2xl p-4 cursor-pointer transition-all duration-300 flex flex-col justify-between h-[132px] select-none overflow-hidden ${
        selected
          ? 'border border-indigo-400/60 bg-indigo-500/10 shadow-[0_0_30px_-8px_rgba(99,102,241,0.7)]'
          : 'border border-slate-800 bg-slate-950/40 hover:border-slate-700'
      }`}
    >
      {selected && (
        <div className="pointer-events-none absolute -top-12 -right-12 h-28 w-28 rounded-full bg-indigo-500/25 blur-2xl" />
      )}

      {/* Glowing selected check indicator */}
      {selected && (
        <div className="absolute top-2.5 right-2.5 h-5 w-5 rounded-full bg-gradient-to-tr from-indigo-500 to-cyan-400 flex items-center justify-center shadow-[0_0_12px_-2px_rgba(99,102,241,0.9)]">
          <svg viewBox="0 0 24 24" className="h-3 w-3 text-white" fill="none">
            <path d="m5 12 4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}

      <div className="relative flex justify-between items-start gap-2">
        <div className="flex items-center gap-2">
          <img
            src={strategy.targetAsset.imageUrl}
            alt={strategy.targetAsset.symbol}
            className="h-6 w-6 rounded-full border border-slate-700 bg-slate-900"
          />
          <div>
            <span className="text-xs font-semibold text-slate-100 block leading-tight">{strategy.label}</span>
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block mt-0.5">Target: {strategy.targetAsset.symbol}</span>
          </div>
        </div>
        <StatusBadge tone={isReal ? 'live' : 'simulated'} label={isReal ? 'Live Stats' : 'Simulated'} />
      </div>

      <div className="relative flex justify-between items-end pt-2 border-t border-slate-800">
        <div>
          <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Est. APY</span>
          <span className="text-sm font-black text-emerald-300 font-mono drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]">
            {loading ? '...' : `${apy.toFixed(2)}%`}
          </span>
        </div>
        <div className="text-right">
          <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block">Pool TVL</span>
          <span className="text-xs font-bold text-slate-200 font-mono">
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
  const {
    evmAddress: connectedEvmAddress,
    connectEvmWallet,
    signEvmTypedData,
    checkAndApproveErc20
  } = useEvmWallet();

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
  const [successMsg, setSuccessMsg] = useState('');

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
    setSuccessMsg('');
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
        setSuccessMsg('TON Transaction sent successfully! Your deposit is now pending confirmation on-chain.');
        alert('TON Transaction sent successfully! Your deposit is now pending confirmation on-chain.');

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
        // Cross-Chain REAL EVM order settlement
        if (!quoteEvent || quoteEvent.$case !== 'quoteUpdated') {
          throw new Error('No valid cross-chain quote available.');
        }

        const quote = quoteEvent.value;

        // 1. Ensure EVM Wallet is connected
        let evmAddr = connectedEvmAddress;
        if (!evmAddr) {
          evmAddr = await connectEvmWallet();
          if (!evmAddr) {
            throw new Error("Please connect your EVM wallet to proceed with cross-chain deposit.");
          }
        }

        // Generate HTLC secrets
        let htlcSecrets: any = undefined;
        let secretBytes: Uint8Array | undefined = undefined;

        if (quote.settlementData && quote.settlementData.$case === 'order') {
          const settlement = quote.settlementData.value;
          // Generate a 32-byte secret
          secretBytes = window.crypto.getRandomValues(new Uint8Array(32));

          const hashingFunction = settlement.htlcHashingFunction || 'HASHING_FUNCTION_KECCAK256';
          let hashHex: `0x${string}`;
          if (hashingFunction === 'HASHING_FUNCTION_SHA256') {
            hashHex = sha256(secretBytes);
          } else {
            hashHex = keccak256(secretBytes);
          }
          const hashBytes = hexToBytes(hashHex);

          htlcSecrets = {
            secretMode: {
              $case: 'provided' as const,
              value: {
                hashes: [hashBytes]
              }
            }
          };
        }

        // 2. Build EVM order payload
        const buildResponse = await omniston.evmBuildOrderPayload({
          quoteId: quote.quoteId,
          ownerSrcAddress: {
            chain: {
              $case: fromAsset.blockchain as 'base' | 'polygon' | 'ethereum',
              value: evmAddr,
            }
          },
          traderDstAddress: {
            chain: {
              $case: 'ton',
              value: walletAddress,
            }
          },
          traderDstDiscloseAddress: {
            chain: {
              $case: 'ton',
              value: walletAddress,
            }
          },
          htlcSecrets
        });

        // 3. Parse EIP-712 typed data
        const parsedTypedData = JSON.parse(buildResponse.typedData);
        const verifyingContract = parsedTypedData.domain.verifyingContract;
        const chainId = Number(parsedTypedData.domain.chainId);
        const makerAsset = parsedTypedData.message.makerAsset;

        // 4. Check allowance and Approve if it's an ERC20 token
        if (fromAsset.contractAddress && fromAsset.contractAddress.toLowerCase() !== 'native') {
          const amountBigInt = BigInt(toBaseUnits(amount, fromAsset.decimals));
          await checkAndApproveErc20(
            makerAsset,
            verifyingContract,
            amountBigInt,
            chainId
          );
        }

        // 5. Sign the typed data
        const signature = await signEvmTypedData(buildResponse.typedData, chainId);

        // 6. Format compact signature and ABI-encoded order
        const parsedSig = parseSignature(signature as `0x${string}`);
        const compactSig = signatureToCompactSignature(parsedSig);
        const compactSigSerialized = serializeCompactSignature(compactSig);
        const compactSigBytes = hexToBytes(compactSigSerialized);

        const encodedOrder = hexToBytes(
          encodeAbiParameters(
            parsedTypedData.types[parsedTypedData.primaryType],
            parsedTypedData.types[parsedTypedData.primaryType].map((field: any) => parsedTypedData.message[field.name])
          )
        );

        // 7. Register signed order
        await omniston.orderRegisterSignedOrder({
          quoteId: quote.quoteId,
          ownerSrcAddress: {
            chain: {
              $case: fromAsset.blockchain as 'base' | 'polygon' | 'ethereum',
              value: evmAddr,
            }
          },
          signedOrder: {
            order: {
              $case: 'evmV1' as const,
              value: {
                encodedOrder,
                signature: compactSigBytes,
                orderExtension: buildResponse.orderExtension,
              }
            }
          },
          serializedOrderDetails: buildResponse.serializedOrderDetails,
        });

        // 7.5 Disclose HTLC secret immediately to progress simulation
        if (secretBytes) {
          try {
            await omniston.orderDiscloseHtlcSecret({
              quoteId: quote.quoteId,
              executionIndex: 0,
              secret: secretBytes,
            });
            console.log('HTLC secret disclosed successfully');
          } catch (discloseErr) {
            console.error('Failed to disclose HTLC secret immediately:', discloseErr);
          }
        }

        // 8. Create deposit object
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
          evmAddress: evmAddr,
          sourceChain: fromAsset.blockchain as 'base' | 'polygon' | 'ethereum',
          htlcSecret: secretBytes ? bytesToHex(secretBytes) : undefined,
        };

        newPlan.deposits.push(deposit);
        const plans = loadPlans();
        savePlans([newPlan, ...plans]);
        onPlanCreated();
        setAmount('');
        setSuccessMsg('EVM Order signed and registered successfully! Your deposit is now pending confirmation.');
        alert('EVM Order signed and registered successfully! Your deposit is now pending confirmation.');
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
    <div className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-5 md:p-6 shadow-[0_8px_50px_-24px_rgba(0,0,0,0.9)] space-y-6">
      <div className="pointer-events-none absolute -top-24 -left-16 h-56 w-56 rounded-full bg-indigo-500/10 blur-3xl" />

      <div className="relative">
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          Create Savings Plan
        </h2>
        <p className="text-xs text-slate-400 mt-1 font-medium">Configure yield parameters, deposit chain, and routing quotes.</p>
      </div>

      {errorMsg && (
        <div className="relative rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-rose-300 text-xs font-semibold backdrop-blur-sm">
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div className="relative rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-emerald-300 text-xs font-semibold backdrop-blur-sm shadow-[0_0_15px_-3px_rgba(16,185,129,0.4)]">
          {successMsg}
        </div>
      )}

      {loadingAssets ? (
        <div className="relative text-center text-slate-500 py-12 text-sm font-medium animate-pulse">Loading assets and yield strategies...</div>
      ) : (
        <form onSubmit={handleSubmit} className="relative space-y-6">
          {/* Step 1: Radio Card Strategy Selection */}
          <div className="space-y-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 block">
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
            <p className="text-[11px] text-slate-400 font-medium bg-slate-950/40 p-3 rounded-xl border border-slate-800">
              {selectedStrategy.description}
            </p>
          </div>

          {/* Step 2: Separate chain selection from token dropdown */}
          <div className="space-y-4">
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 block">
                Step 2. Select Source Chain
              </span>
              <div className="flex flex-wrap gap-2">
                {(['ton', 'base', 'polygon', 'ethereum'] as const).map((chain) => (
                  <button
                    key={chain}
                    type="button"
                    onClick={() => handleChainChange(chain)}
                    className={`px-3.5 py-2 rounded-xl border text-[10px] font-bold uppercase tracking-wider transition-all duration-300 select-none ${
                      selectedChain === chain
                        ? 'bg-gradient-to-r from-indigo-500/90 to-cyan-500/90 text-white border-transparent shadow-[0_0_18px_-4px_rgba(99,102,241,0.8)]'
                        : 'bg-slate-950/50 text-slate-400 border-slate-800 hover:border-slate-600 hover:text-slate-200'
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
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Select Token
                </span>
                <div className="relative">
                  <select
                    value={fromAssetSymbol}
                    onChange={(e) => setFromAssetSymbol(e.target.value)}
                    className="w-full appearance-none bg-slate-950/60 border border-slate-800 rounded-xl p-3 pr-10 text-slate-100 focus:outline-none focus:border-indigo-500/70 focus:ring-1 focus:ring-indigo-500/40 text-sm font-semibold transition-all cursor-pointer"
                  >
                    {filteredAssets.map((asset) => (
                      <option key={`${asset.blockchain}-${asset.symbol}`} value={asset.symbol} className="bg-slate-900 text-slate-100">
                        {asset.symbol}
                      </option>
                    ))}
                  </select>
                  <svg viewBox="0 0 24 24" className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" fill="none">
                    <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>

              {/* Step 3: Deposit amount */}
              <div className="space-y-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                  Step 3. Enter Amount
                </span>
                <div className="relative">
                  <input
                    type="number"
                    step="any"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full bg-slate-950/60 border border-slate-800 rounded-xl p-3 pr-16 text-slate-100 focus:outline-none focus:border-indigo-500/70 focus:ring-1 focus:ring-indigo-500/40 font-mono text-sm transition-all"
                  />
                  <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 uppercase tracking-wider select-none pr-1">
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
            <div className="space-y-2.5 p-4 bg-indigo-500/5 border border-indigo-500/20 rounded-xl">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-300 block">
                  Step 4. Refund/Source Address on {selectedChain.toUpperCase()}
                </span>
                <span className="text-[9px] bg-amber-500/10 border border-amber-400/30 text-amber-300 px-1.5 py-0.5 rounded font-bold uppercase select-none">
                  Simulated
                </span>
              </div>
              <input
                type="text"
                placeholder="0x..."
                value={evmAddress}
                onChange={(e) => setEvmAddress(e.target.value)}
                className="w-full bg-slate-950/60 border border-slate-800 rounded-xl p-2.5 text-slate-200 font-mono text-xs focus:outline-none focus:border-indigo-500/70 focus:ring-1 focus:ring-indigo-500/40 transition-all"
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
            className={`w-full py-4 px-4 rounded-xl font-bold transition-all transform duration-150 select-none ${
              isSubmitting || !walletAddress || !amount || Number(amount) <= 0
                ? 'bg-slate-800/50 text-slate-500 border border-slate-800 cursor-not-allowed'
                : 'bg-gradient-to-r from-indigo-600 to-cyan-500 hover:from-indigo-500 hover:to-cyan-400 text-white active:scale-[0.98] shadow-[0_0_35px_-6px_rgba(99,102,241,0.75)] cursor-pointer'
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
