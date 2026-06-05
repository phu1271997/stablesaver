import { useState, useEffect } from 'react';
import { StonApiClient } from '@ston-fi/api';

export interface PoolStats {
  tvl: number;
  apy: number;
  loading: boolean;
  isReal: boolean;
}

const USDT_MAINNET = 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs';
const USDC_MAINNET = 'EQB-MPwNu18lQCWD1G1F76ycR93gNH7E5Yv8477vkd5W-qMc';

export function usePoolStats(strategyId: string, defaultApy: number, defaultTvl: number) {
  const [stats, setStats] = useState<PoolStats>({
    tvl: defaultTvl,
    apy: defaultApy,
    loading: true,
    isReal: false,
  });

  useEffect(() => {
    let active = true;

    async function loadStats() {
      try {
        const client = new StonApiClient();
        const pools = await client.getPools();

        if (!active) return;

        let matchedPool: any = null;

        if (strategyId === 'stonfi_usdt_usdc_lp') {
          // Find USDT-USDC Pool
          matchedPool = pools.find(
            (p) =>
              (p.token0Address === USDT_MAINNET && p.token1Address === USDC_MAINNET) ||
              (p.token0Address === USDC_MAINNET && p.token1Address === USDT_MAINNET)
          );
        } else if (strategyId === 'stonfi_usdt_stake') {
          // Find USDT-TON or similar high volume pool to represent yield
          matchedPool = pools.find(
            (p) =>
              (p.token0Address === USDT_MAINNET && p.token1Address !== USDC_MAINNET) ||
              (p.token1Address === USDT_MAINNET && p.token0Address !== USDC_MAINNET)
          );
        } else if (strategyId === 'stonfi_usdc_stake') {
          // Find USDC-TON or similar high volume pool
          matchedPool = pools.find(
            (p) =>
              (p.token0Address === USDC_MAINNET && p.token1Address !== USDT_MAINNET) ||
              (p.token1Address === USDC_MAINNET && p.token0Address !== USDT_MAINNET)
          );
        }

        if (matchedPool) {
          const tvl = matchedPool.lpTotalSupplyUsd ? parseFloat(matchedPool.lpTotalSupplyUsd) : defaultTvl;
          // Parse APY, if string like "0.0524" multiply by 100
          let rawApy = defaultApy;
          if (matchedPool.apy7D) {
            const parsed = parseFloat(matchedPool.apy7D);
            rawApy = parsed < 1 ? parsed * 100 : parsed;
          } else if (matchedPool.apy30D) {
            const parsed = parseFloat(matchedPool.apy30D);
            rawApy = parsed < 1 ? parsed * 100 : parsed;
          }

          setStats({
            tvl: tvl > 0 ? tvl : defaultTvl,
            apy: rawApy > 0 ? rawApy : defaultApy,
            loading: false,
            isReal: true,
          });
        } else {
          setStats({
            tvl: defaultTvl,
            apy: defaultApy,
            loading: false,
            isReal: false,
          });
        }
      } catch (err) {
        console.error('Failed to load real-time STON.fi pool stats:', err);
        if (active) {
          setStats({
            tvl: defaultTvl,
            apy: defaultApy,
            loading: false,
            isReal: false,
          });
        }
      }
    }

    loadStats();
    return () => {
      active = false;
    };
  }, [strategyId, defaultApy, defaultTvl]);

  return stats;
}
