import type { YieldStrategy } from './types';

export function getStableStrategies(isMainnet: boolean): YieldStrategy[] {
  void isMainnet;
  // Always use production addresses even on testnet/sandbox because Omniston sandbox maps them internally to active testnet pools
  const USDT_ADDRESS = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs';
  const USDC_ADDRESS = 'EQB-MPwNu18lQCWD1G1F76ycR93gNH7E5Yv8477vkd5W-qMc';

  return [
    {
      id: 'stonfi_usdt_usdc_lp',
      label: 'STON.fi USDT-USDC Stable Pool LP',
      targetAsset: {
        symbol: 'USDT',
        displayName: 'Tether USD',
        decimals: 6,
        contractAddress: USDT_ADDRESS,
        blockchain: 'ton',
        imageUrl: 'https://assets.coingecko.com/coins/images/325/large/Tether.png',
        isNative: false,
      },
      estimatedApy: 5.24,
      isSimulated: true,
      description: 'Auto-allocates deposits into the STON.fi V2 USDT-USDC pool and stakes LP tokens to earn rewards.',
    },
    {
      id: 'stonfi_usdt_stake',
      label: 'STON.fi USDT Staking',
      targetAsset: {
        symbol: 'USDT',
        displayName: 'Tether USD',
        decimals: 6,
        contractAddress: USDT_ADDRESS,
        blockchain: 'ton',
        imageUrl: 'https://assets.coingecko.com/coins/images/325/large/Tether.png',
        isNative: false,
      },
      estimatedApy: 4.85,
      isSimulated: true,
      description: 'Deposits USDT into STON.fi single-sided farming vaults to earn stable yield.',
    },
    {
      id: 'stonfi_usdc_stake',
      label: 'STON.fi USDC Staking',
      targetAsset: {
        symbol: 'USDC',
        displayName: 'USD Coin',
        decimals: 6,
        contractAddress: USDC_ADDRESS,
        blockchain: 'ton',
        imageUrl: 'https://assets.coingecko.com/coins/images/6319/large/USD_Coin_icon.png',
        isNative: false,
      },
      estimatedApy: 4.52,
      isSimulated: true,
      description: 'Deposits USDC into STON.fi single-sided farming vaults to earn stable yield.',
    },
  ];
}

export const STABLE_STRATEGIES = getStableStrategies(false);
