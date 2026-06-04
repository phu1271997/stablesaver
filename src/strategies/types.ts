import type { UnifiedAsset } from '../lib/assets';

export interface YieldStrategy {
  id: string;
  label: string;
  targetAsset: UnifiedAsset; // stablecoin on TON (USDT / USDC)
  estimatedApy: number;
  isSimulated: boolean;
  description: string;
}
