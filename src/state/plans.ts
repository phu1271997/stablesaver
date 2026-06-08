import type { UnifiedAsset } from '../lib/assets';

export interface Deposit {
  id: string;
  quoteId: string;
  amountIn: string;              // base units
  outgoingTxHash?: string;
  status: 'pending' | 'settled' | 'partial' | 'failed';
  createdAt: number;
  isCrossChain: boolean;
  txHashResolutionFailed?: boolean;
  exBoc?: string;                // Base64 signed BOC from TonConnect for tracking
  amountOut?: string;            // target stablecoin amount in base units
  network?: 'mainnet' | 'testnet'; // active network when deposited
  evmAddress?: string;           // EVM address used for cross-chain swaps
  sourceChain?: 'base' | 'polygon' | 'ethereum'; // EVM source chain
  htlcSecret?: string;           // hex-encoded HTLC secret
}

export interface Plan {
  id: string;
  label: string;                 // e.g. "My USDT Savings"
  targetAsset: UnifiedAsset;     // Target stablecoin on TON (USDT/USDC)
  sourceAsset: UnifiedAsset;     // What the user deposits from (can be EVM)
  strategyId: string;
  deposits: Deposit[];
  createdAt: number;
  evmAddress?: string;           // Optional user-specified EVM source address
}

const STORAGE_KEY = 'stablesaver:plans';

// Retrieve plans from localStorage
export function loadPlans(): Plan[] {
  try {
    const serialized = localStorage.getItem(STORAGE_KEY);
    if (!serialized) return [];
    return JSON.parse(serialized);
  } catch (err) {
    console.error('Failed to load plans from storage:', err);
    return [];
  }
}

// Save plans to localStorage
export function savePlans(plans: Plan[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
  } catch (err) {
    console.error('Failed to save plans to storage:', err);
  }
}

// Add a deposit to an existing plan
export function addDepositToPlan(planId: string, deposit: Deposit): Plan[] {
  const plans = loadPlans();
  const updated = plans.map((plan) => {
    if (plan.id === planId) {
      return {
        ...plan,
        deposits: [deposit, ...plan.deposits],
      };
    }
    return plan;
  });
  savePlans(updated);
  return updated;
}

// Update the status of a specific deposit
export function updateDepositStatus(
  planId: string,
  depositId: string,
  updates: Partial<Deposit>
): Plan[] {
  const plans = loadPlans();
  const updated = plans.map((plan) => {
    if (plan.id === planId) {
      return {
        ...plan,
        deposits: plan.deposits.map((dep) => {
          if (dep.id === depositId) {
            return { ...dep, ...updates };
          }
          return dep;
        }),
      };
    }
    return plan;
  });
  savePlans(updated);
  return updated;
}
