import { StonApiClient, AssetTag } from '@ston-fi/api';

export type Blockchain = 'ton' | 'base' | 'polygon' | 'ethereum';

export interface UnifiedAsset {
  symbol: string;
  displayName: string;
  decimals: number;
  contractAddress: string;
  blockchain: Blockchain;
  imageUrl?: string;
  isNative: boolean;
}

// Static list of EVM assets for cross-chain routing
export const EVM_ASSETS: UnifiedAsset[] = [
  {
    symbol: 'USDC (Base)',
    displayName: 'USD Coin on Base',
    decimals: 6,
    contractAddress: '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913',
    blockchain: 'base',
    imageUrl: 'https://assets.coingecko.com/coins/images/6319/large/USD_Coin_icon.png',
    isNative: false,
  },
  {
    symbol: 'USDC (Polygon)',
    displayName: 'USD Coin on Polygon',
    decimals: 6,
    contractAddress: '0x2791Bca1f2de4661ED88A30C99A7a9449Aa84174',
    blockchain: 'polygon',
    imageUrl: 'https://assets.coingecko.com/coins/images/6319/large/USD_Coin_icon.png',
    isNative: false,
  },
  {
    symbol: 'USDT (Polygon)',
    displayName: 'Tether USD on Polygon',
    decimals: 6,
    contractAddress: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F',
    blockchain: 'polygon',
    imageUrl: 'https://assets.coingecko.com/coins/images/325/large/Tether.png',
    isNative: false,
  },
  {
    symbol: 'USDC (Ethereum)',
    displayName: 'USD Coin on Ethereum',
    decimals: 6,
    contractAddress: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48',
    blockchain: 'ethereum',
    imageUrl: 'https://assets.coingecko.com/coins/images/6319/large/USD_Coin_icon.png',
    isNative: false,
  },
  {
    symbol: 'USDT (Ethereum)',
    displayName: 'Tether USD on Ethereum',
    decimals: 6,
    contractAddress: '0xdAC17F958D2ee523a2206206994597C13D831ec7',
    blockchain: 'ethereum',
    imageUrl: 'https://assets.coingecko.com/coins/images/325/large/Tether.png',
    isNative: false,
  },
];

// Helper to query high-liquidity assets on TON
export async function fetchTonAssets(isMainnet: boolean): Promise<UnifiedAsset[]> {
  const usdtAddress = isMainnet
    ? 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs'
    : 'kQD0GKBM8ZbryVk2aESmzfU6b9b_8era_IkvBSELujFZPsyy';

  const usdcAddress = isMainnet
    ? 'EQB-MPwNu18lQCWD1G1F76ycR93gNH7E5Yv8477vkd5W-qMc'
    : 'kQD0GKBM8ZbryVk2aESmzfU6b9b_8era_IkvBSELujFZPsyy'; // testnet uses USDT/same mock token for sandbox swap

  try {
    const client = new StonApiClient();
    const condition = [
      AssetTag.LiquidityVeryHigh,
      AssetTag.LiquidityHigh,
      AssetTag.LiquidityMedium,
    ].join(' | ');

    const assetList = await client.queryAssets({ condition });
    
    const mapped: UnifiedAsset[] = assetList.map((asset) => {
      const isTonNative = asset.kind === 'Ton';
      let contractAddress = asset.contractAddress;

      // Map mainnet stable contract addresses to testnet versions if on testnet
      if (!isMainnet) {
        if (contractAddress === 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs') {
          contractAddress = usdtAddress;
        } else if (contractAddress === 'EQB-MPwNu18lQCWD1G1F76ycR93gNH7E5Yv8477vkd5W-qMc') {
          contractAddress = usdcAddress;
        }
      }

      return {
        symbol: asset.meta?.symbol || (isTonNative ? 'TON' : 'Unknown'),
        displayName: asset.meta?.displayName || (isTonNative ? 'Toncoin' : 'Unknown Asset'),
        decimals: asset.meta?.decimals ?? 9,
        contractAddress,
        blockchain: 'ton',
        imageUrl: asset.meta?.imageUrl,
        isNative: isTonNative,
      };
    });

    // Make sure TON Native is in the list, if not already fetched
    const hasTon = mapped.some((a) => a.isNative);
    if (!hasTon) {
      mapped.unshift({
        symbol: 'TON',
        displayName: 'Toncoin',
        decimals: 9,
        contractAddress: 'ton', // placeholder for native
        blockchain: 'ton',
        imageUrl: 'https://assets.coingecko.com/coins/images/17980/large/ton_token_logo.png',
        isNative: true,
      });
    }

    return mapped;
  } catch (err) {
    console.error('Failed to fetch TON assets:', err);
    // Fallback static TON list if api is down
    return [
      {
        symbol: 'TON',
        displayName: 'Toncoin',
        decimals: 9,
        contractAddress: 'ton',
        blockchain: 'ton',
        imageUrl: 'https://assets.coingecko.com/coins/images/17980/large/ton_token_logo.png',
        isNative: true,
      },
      {
        symbol: 'USDT',
        displayName: 'Tether USD',
        decimals: 6,
        contractAddress: usdtAddress,
        blockchain: 'ton',
        imageUrl: 'https://assets.coingecko.com/coins/images/325/large/Tether.png',
        isNative: false,
      },
      {
        symbol: 'USDC',
        displayName: 'USD Coin',
        decimals: 6,
        contractAddress: usdcAddress,
        blockchain: 'ton',
        imageUrl: 'https://assets.coingecko.com/coins/images/6319/large/USD_Coin_icon.png',
        isNative: false,
      },
    ];
  }
}
