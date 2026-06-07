import { useState, useEffect } from 'react';
import { fromBaseUnits } from '../lib/units';
import type { Plan } from '../state/plans';
import { StatusBadge } from './StatusBadge';

interface DashboardProps {
  plans: Plan[];
  onTopUp: (strategyId: string, sourceAssetSymbol: string) => void;
  onNavigateToDeposit: () => void;
}

export function Dashboard({ plans, onTopUp, onNavigateToDeposit }: DashboardProps) {
  // Calculate Live vs Simulated totals
  const liveSavedUsdt = plans
    .filter((p) => p.targetAsset.symbol === 'USDT')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && !d.isCrossChain)
        .reduce((sum, d) => {
          const amount = d.amountOut
            ? parseFloat(fromBaseUnits(d.amountOut, plan.targetAsset.decimals, 4))
            : parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4));
          return sum + amount;
        }, 0);
      return acc + settledSum;
    }, 0);

  const simulatedSavedUsdt = plans
    .filter((p) => p.targetAsset.symbol === 'USDT')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && d.isCrossChain)
        .reduce((sum, d) => {
          const amount = d.amountOut
            ? parseFloat(fromBaseUnits(d.amountOut, plan.targetAsset.decimals, 4))
            : parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4));
          return sum + amount;
        }, 0);
      return acc + settledSum;
    }, 0);

  const liveSavedUsdc = plans
    .filter((p) => p.targetAsset.symbol === 'USDC')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && !d.isCrossChain)
        .reduce((sum, d) => {
          const amount = d.amountOut
            ? parseFloat(fromBaseUnits(d.amountOut, plan.targetAsset.decimals, 4))
            : parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4));
          return sum + amount;
        }, 0);
      return acc + settledSum;
    }, 0);

  const simulatedSavedUsdc = plans
    .filter((p) => p.targetAsset.symbol === 'USDC')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && d.isCrossChain)
        .reduce((sum, d) => {
          const amount = d.amountOut
            ? parseFloat(fromBaseUnits(d.amountOut, plan.targetAsset.decimals, 4))
            : parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4));
          return sum + amount;
        }, 0);
      return acc + settledSum;
    }, 0);

  const totalUSDT = liveSavedUsdt + simulatedSavedUsdt;
  const totalUSDC = liveSavedUsdc + simulatedSavedUsdc;
  const totalLive = liveSavedUsdt + liveSavedUsdc;
  const totalSimulated = simulatedSavedUsdt + simulatedSavedUsdc;
  const grandTotal = totalUSDT + totalUSDC;

  // Chart 1: Donut Chart Calculations (Asset Allocation)
  const usdtPct = grandTotal > 0 ? (totalUSDT / grandTotal) * 100 : 50;
  const usdcPct = grandTotal > 0 ? (totalUSDC / grandTotal) * 100 : 50;

  // Segmented Bar ratios
  const liveRatio = grandTotal > 0 ? (totalLive / grandTotal) * 100 : 50;
  const simulatedRatio = grandTotal > 0 ? (totalSimulated / grandTotal) * 100 : 50;

  // Interactive Growth Trend state
  const [principalInput, setPrincipalInput] = useState<string>('');
  const [apyInput, setApyInput] = useState<string>('5.50');

  useEffect(() => {
    if (principalInput === '') {
      if (grandTotal > 0) {
        setPrincipalInput(grandTotal.toFixed(2));
      } else {
        setPrincipalInput('1000.00');
      }
    }
  }, [grandTotal, principalInput]);

  const principal = parseFloat(principalInput) || 0;
  const apy = parseFloat(apyInput) || 0;

  // Chart 2: SVG Line Chart (1-Year Projected Compounding Growth)
  const months = ['Now', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8', 'M9', 'M10', 'M11', 'M12'];
  const chartPoints = months.map((_, index) => {
    const monthlyRate = (apy / 100) / 12;
    const value = principal * Math.pow(1 + monthlyRate, index);
    return Math.round(value * 100) / 100;
  });

  // Calculate coordinates for SVG Path
  const width = 500;
  const height = 180;
  const paddingX = 40;
  const paddingY = 30;
  const chartWidth = width - paddingX * 2;
  const chartHeight = height - paddingY * 2;

  const minVal = Math.min(...chartPoints) * 0.99;
  const maxVal = Math.max(...chartPoints) * 1.01;
  const valRange = maxVal - minVal || 1;

  const coordinates = chartPoints.map((val, idx) => {
    const x = paddingX + (idx / (chartPoints.length - 1)) * chartWidth;
    const y = height - paddingY - ((val - minVal) / valRange) * chartHeight;
    return { x, y, val };
  });

  // Build the SVG path string
  let linePath = '';
  let areaPath = '';
  if (coordinates.length > 0) {
    linePath = `M ${coordinates[0].x} ${coordinates[0].y} ` +
      coordinates.slice(1).map(c => `L ${c.x} ${c.y}`).join(' ');

    areaPath = `${linePath} L ${coordinates[coordinates.length - 1].x} ${height - paddingY} L ${coordinates[0].x} ${height - paddingY} Z`;
  }

  return (
    <div className="space-y-6">

      {/* Hero row: 2 columns */}
      <div className="relative overflow-hidden grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-6 shadow-[0_8px_50px_-24px_rgba(0,0,0,0.9)]">
        <div className="pointer-events-none absolute -top-24 -left-20 h-64 w-64 rounded-full bg-indigo-500/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 h-56 w-56 rounded-full bg-cyan-500/10 blur-3xl" />

        {/* Left column: Total Balance, plans count, and ratio bar */}
        <div className="relative lg:col-span-7 space-y-5">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-slate-500 block">Total Saver Balance</span>
            <div className="text-4xl md:text-5xl font-bold tracking-tight font-mono mt-1.5 tabular-nums bg-gradient-to-r from-white via-slate-100 to-slate-300 bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(99,102,241,0.35)]">
              ${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>

            <div className="text-xs text-slate-400 mt-2 flex items-center gap-2 font-medium">
              <span>{plans.length} active saving plan{plans.length !== 1 ? 's' : ''}</span>
              <span className="text-slate-600">•</span>
              <button
                onClick={onNavigateToDeposit}
                className="text-cyan-300 hover:text-cyan-200 font-bold text-xs transition-colors"
              >
                + New Plan
              </button>
            </div>
          </div>

          {/* Segmented Ratio Bar */}
          <div className="space-y-2.5 max-w-md">
            <div className="h-2 w-full bg-slate-800/80 rounded-full overflow-hidden flex">
              <div className="bg-gradient-to-r from-emerald-500 to-emerald-400 h-full transition-all duration-500 shadow-[0_0_12px_0_rgba(16,185,129,0.6)]" style={{ width: `${liveRatio}%` }} />
              <div className="bg-gradient-to-r from-amber-500 to-amber-400 h-full transition-all duration-500" style={{ width: `${simulatedRatio}%` }} />
            </div>
            <div className="flex flex-wrap gap-2">
              <StatusBadge
                tone="live"
                label={`Live on TON: $${totalLive.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              />
              <StatusBadge
                tone="simulated"
                label={`Simulated EVM: $${totalSimulated.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
              />
            </div>
          </div>
        </div>

        {/* Right column: Donut Allocation and Legend */}
        <div className="relative lg:col-span-5 flex flex-row items-center justify-center lg:justify-end gap-8 border-t lg:border-t-0 lg:border-l border-slate-800 pt-6 lg:pt-0 lg:pl-8">

          {/* Donut SVG */}
          <div className="relative flex items-center justify-center group">
            <svg width="132" height="132" viewBox="0 0 100 100" className="transform -rotate-90 transition-transform duration-500 group-hover:scale-105">
              <defs>
                <filter id="donut-glow" x="-50%" y="-50%" width="200%" height="200%">
                  <feGaussianBlur stdDeviation="1.4" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <circle cx="50" cy="50" r="38" fill="transparent" stroke="#1e293b" strokeWidth="8" />
              <circle
                cx="50" cy="50" r="38" fill="transparent" stroke="#6366f1" strokeWidth="8"
                strokeDasharray={2 * Math.PI * 38}
                strokeDashoffset={2 * Math.PI * 38 - (usdtPct / 100) * 2 * Math.PI * 38}
                strokeLinecap="round" className="transition-all duration-500" filter="url(#donut-glow)"
              />
              <circle
                cx="50" cy="50" r="38" fill="transparent" stroke="#22d3ee" strokeWidth="8"
                strokeDasharray={2 * Math.PI * 38}
                strokeDashoffset={2 * Math.PI * 38 - (usdcPct / 100) * 2 * Math.PI * 38}
                style={{ transform: `rotate(${(usdtPct / 100) * 360}deg)`, transformOrigin: '50px 50px' }}
                strokeLinecap="round" className="transition-all duration-500" filter="url(#donut-glow)"
              />
            </svg>
            <div className="absolute text-center select-none pointer-events-none">
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block leading-tight">USDT Ratio</span>
              <span className="text-lg font-bold text-slate-100 font-mono leading-none">{usdtPct.toFixed(0)}%</span>
            </div>
          </div>

          {/* Allocation Legend */}
          <div className="space-y-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <span className="h-5 w-5 rounded-full bg-indigo-500/15 border border-indigo-400/40 flex items-center justify-center mt-0.5 shrink-0">
                <span className="h-2 w-2 rounded-full bg-indigo-400 shadow-[0_0_6px_2px_rgba(99,102,241,0.7)]" />
              </span>
              <div>
                <span className="font-bold text-slate-200">USDT ({usdtPct.toFixed(0)}%)</span>
                <div className="text-[10px] text-slate-400 font-mono font-medium mt-0.5 tabular-nums">
                  ${totalUSDT.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <span className="h-5 w-5 rounded-full bg-cyan-500/15 border border-cyan-400/40 flex items-center justify-center mt-0.5 shrink-0">
                <span className="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_6px_2px_rgba(34,211,238,0.7)]" />
              </span>
              <div>
                <span className="font-bold text-slate-200">USDC ({usdcPct.toFixed(0)}%)</span>
                <div className="text-[10px] text-slate-400 font-mono font-medium mt-0.5 tabular-nums">
                  ${totalUSDC.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Growth projected chart */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-6 shadow-[0_8px_50px_-24px_rgba(0,0,0,0.9)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-slate-800">
          <div>
            <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex flex-wrap items-center gap-2">
              Projected Growth Trend
              <StatusBadge tone="projected" label="1-Year Interactive" />
            </h3>
            <p className="text-xs text-slate-500 mt-1">12-Month savings compound growth projection</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-sans">Principal:</span>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  placeholder="0.00"
                  value={principalInput}
                  onChange={(e) => setPrincipalInput(e.target.value)}
                  className="bg-slate-950/60 border border-slate-800 rounded-lg py-1.5 px-2 pr-6 text-slate-100 focus:outline-none focus:border-indigo-500/70 focus:ring-1 focus:ring-indigo-500/40 font-mono text-[11px] w-28 transition-all"
                />
                <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-500 font-mono select-none">$</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 font-sans">APY:</span>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  placeholder="5.50"
                  value={apyInput}
                  onChange={(e) => setApyInput(e.target.value)}
                  className="bg-slate-950/60 border border-slate-800 rounded-lg py-1.5 px-2 pr-5 text-slate-100 focus:outline-none focus:border-indigo-500/70 focus:ring-1 focus:ring-indigo-500/40 font-mono text-[11px] w-20 transition-all"
                />
                <span className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[9px] font-bold text-slate-500 font-mono select-none">%</span>
              </div>
            </div>
          </div>
        </div>

        {/* SVG Line Chart */}
        <div className="relative pt-2">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
            <defs>
              <linearGradient id="chart-glow" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.35" />
                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.00" />
              </linearGradient>
              <linearGradient id="chart-line" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
              <filter id="line-glow" x="-20%" y="-50%" width="140%" height="200%">
                <feGaussianBlur stdDeviation="2.2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Horizontal grid lines */}
            {[0, 0.5, 1].map((r, i) => {
              const y = paddingY + r * chartHeight;
              const val = maxVal - r * valRange;
              return (
                <g key={i} className="opacity-70">
                  <line x1={paddingX} y1={y} x2={width - paddingX} y2={y} stroke="#1e293b" strokeWidth="1" strokeDasharray="4 4" />
                  <text x={paddingX - 8} y={y + 3} fill="#64748b" fontSize="9" textAnchor="end" className="font-mono font-medium tabular-nums">
                    ${Math.round(val)}
                  </text>
                </g>
              );
            })}

            {/* Area under the line */}
            {areaPath && <path d={areaPath} fill="url(#chart-glow)" />}

            {/* Main Line path */}
            {linePath && <path d={linePath} fill="none" stroke="url(#chart-line)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" filter="url(#line-glow)" />}

            {/* Data point dots and values */}
            {coordinates.map((c, idx) => {
              const showVal = idx === 0 || idx === 6 || idx === 12;
              return (
                <g key={idx}>
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={showVal ? "3.5" : "2"}
                    fill={showVal ? "#818cf8" : "#22d3ee"}
                    stroke="#0a0c12"
                    strokeWidth={showVal ? "1.5" : "1"}
                  />
                  {showVal && (
                    <text
                      x={c.x}
                      y={c.y - 10}
                      fill="#a5b4fc"
                      fontSize="8"
                      fontWeight="bold"
                      textAnchor="middle"
                      className="font-mono opacity-90 tabular-nums"
                    >
                      ${c.val.toFixed(0)}
                    </text>
                  )}
                </g>
              );
            })}

            {/* X Axis Labels */}
            {coordinates.map((c, idx) => {
              const showLabel = idx === 0 || idx === 3 || idx === 6 || idx === 9 || idx === 12;
              if (!showLabel) return null;
              return (
                <text
                  key={idx}
                  x={c.x}
                  y={height - paddingY + 16}
                  fill="#64748b"
                  fontSize="9"
                  textAnchor="middle"
                  className="font-bold"
                >
                  {months[idx]}
                </text>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Plan list overview */}
      <div className="space-y-3.5">
        <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider">Active Savings Portfolios</h3>
        {plans.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-12 text-center text-slate-500 text-xs">
            No savings plans active. Click "+ New Plan" above to allocate your first stable saving position.
          </div>
        ) : (
          <div className="rounded-2xl border border-slate-800/80 bg-slate-900/50 backdrop-blur-md overflow-hidden shadow-[0_8px_40px_-24px_rgba(0,0,0,0.9)]">
            <div className="divide-y divide-slate-800/70">
              {plans.map((plan) => {
                const planTotalLive = plan.deposits
                  .filter((d) => d.status === 'settled' && !d.isCrossChain)
                  .reduce((sum, d) => {
                    const amount = d.amountOut
                      ? parseFloat(fromBaseUnits(d.amountOut, plan.targetAsset.decimals, 4))
                      : parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4));
                    return sum + amount;
                  }, 0);

                const planTotalSimulated = plan.deposits
                  .filter((d) => d.status === 'settled' && d.isCrossChain)
                  .reduce((sum, d) => {
                    const amount = d.amountOut
                      ? parseFloat(fromBaseUnits(d.amountOut, plan.targetAsset.decimals, 4))
                      : parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4));
                    return sum + amount;
                  }, 0);

                const isCrossChain = plan.sourceAsset.blockchain !== 'ton';

                return (
                  <div key={plan.id} className="p-4 sm:p-5 flex flex-col sm:flex-row justify-between sm:items-center gap-4 hover:bg-indigo-500/[0.04] transition-colors">
                    <div className="space-y-2">
                      <div className="flex items-center gap-3">
                        <h4 className="font-semibold text-slate-100 text-sm">{plan.label}</h4>
                        <StatusBadge
                          tone={isCrossChain ? 'simulated' : 'live'}
                          label={isCrossChain ? 'Simulated EVM' : 'Live on TON'}
                        />
                      </div>
                      {/* Routing pathway with graphical arrow flow */}
                      <div className="flex items-center gap-2 text-[11px]">
                        <span className="px-2 py-0.5 rounded-md border border-indigo-400/30 bg-indigo-500/10 font-mono font-bold text-indigo-300">
                          {plan.sourceAsset.symbol}
                          <span className="text-slate-500 font-normal ml-1">{plan.sourceAsset.blockchain.toUpperCase()}</span>
                        </span>
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-cyan-400/80 shrink-0" fill="none">
                          <path d="M5 12h13m0 0-5-5m5 5-5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                        <span className="px-2 py-0.5 rounded-md border border-cyan-400/30 bg-cyan-500/10 font-mono font-bold text-cyan-300">
                          {plan.targetAsset.symbol}
                          <span className="text-slate-500 font-normal ml-1">TON</span>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-6">
                      <div className="text-left sm:text-right">
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">Saved Balance</span>
                        <span className="text-base font-semibold font-mono text-slate-100 tabular-nums">
                          {(planTotalLive + planTotalSimulated).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
                          <span className="text-xs font-normal text-slate-500">{plan.targetAsset.symbol}</span>
                        </span>
                      </div>
                      <button
                        onClick={() => onTopUp(plan.strategyId, plan.sourceAsset.symbol)}
                        className="px-3.5 py-2 bg-slate-950/50 border border-slate-800 hover:border-indigo-500/60 hover:bg-indigo-500/10 text-xs font-semibold text-slate-200 rounded-xl transition-all active:scale-[0.97]"
                      >
                        Top Up
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

    </div>
  );
}
