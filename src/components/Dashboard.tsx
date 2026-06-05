import { fromBaseUnits } from '../lib/units';
import type { Plan } from '../state/plans';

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
        .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);
      return acc + settledSum;
    }, 0);

  const simulatedSavedUsdt = plans
    .filter((p) => p.targetAsset.symbol === 'USDT')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && d.isCrossChain)
        .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);
      return acc + settledSum;
    }, 0);

  const liveSavedUsdc = plans
    .filter((p) => p.targetAsset.symbol === 'USDC')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && !d.isCrossChain)
        .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);
      return acc + settledSum;
    }, 0);

  const simulatedSavedUsdc = plans
    .filter((p) => p.targetAsset.symbol === 'USDC')
    .reduce((acc, plan) => {
      const settledSum = plan.deposits
        .filter((d) => d.status === 'settled' && d.isCrossChain)
        .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);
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
  
  // SVG Donut properties
  const radius = 50;
  const stroke = 12;
  const normalizedRadius = radius - stroke * 2;
  const circumference = normalizedRadius * 2 * Math.PI;
  const usdtStrokeOffset = circumference - (usdtPct / 100) * circumference;
  const usdcStrokeOffset = circumference - (usdcPct / 100) * circumference;

  // Chart 2: SVG Line Chart (Projected Growth Over Time - Simulated/Illustrative)
  // Generates 7 data points modeling growth over 6 months based on average APY (~5%)
  const months = ['Now', 'Month 1', 'Month 2', 'Month 3', 'Month 4', 'Month 5', 'Month 6'];
  const avgApy = 0.05; // 5% average
  const chartPoints = months.map((_, index) => {
    const timeFactor = index / 12; // fractional years
    const growthMultiplier = Math.exp(avgApy * timeFactor);
    const baseValue = grandTotal > 0 ? grandTotal : 100; // fallback to 100 if balance is 0
    return Math.round(baseValue * growthMultiplier * 100) / 100;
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
    <div className="space-y-8">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Grand Total Card */}
        <div className="relative overflow-hidden bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-2 col-span-1 md:col-span-3">
          <div className="absolute top-0 right-0 h-40 w-40 bg-indigo-500/5 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
          <div className="absolute bottom-0 left-0 h-40 w-40 bg-cyan-500/5 rounded-full blur-3xl -ml-10 -mb-10 pointer-events-none" />
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div>
              <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Saver Balance</span>
              <div className="text-4xl font-extrabold text-slate-100 font-mono tracking-tight mt-1">
                ${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                <span className="text-sm font-normal text-slate-500 ml-2">USD Equivalent</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 pt-2 sm:pt-0">
              <div className="px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl">
                <div className="text-[9px] text-emerald-400 font-semibold uppercase tracking-wider">🟢 Live TON Balance</div>
                <div className="text-sm font-bold text-slate-200 font-mono">${totalLive.toFixed(2)}</div>
              </div>
              <div className="px-3 py-1.5 bg-indigo-500/10 border border-indigo-500/20 rounded-xl">
                <div className="text-[9px] text-indigo-400 font-semibold uppercase tracking-wider">⚙️ Simulated EVM</div>
                <div className="text-sm font-bold text-slate-200 font-mono">${totalSimulated.toFixed(2)}</div>
              </div>
            </div>
          </div>
        </div>

        {/* USDT Breakout Card */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs text-indigo-400 font-semibold uppercase tracking-wider">USDT Allocation</span>
            <span className="text-xs font-mono bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full">
              {usdtPct.toFixed(0)}%
            </span>
          </div>
          <div className="text-2xl font-extrabold text-slate-100 font-mono">
            {totalUSDT.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="text-xs font-normal text-slate-500 ml-1.5">USDT</span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-400 border-t border-slate-800/60 pt-2.5">
            <div>
              🟢 Live: <span className="font-mono text-slate-200 font-semibold">{liveSavedUsdt.toFixed(2)}</span>
            </div>
            <div className="text-right">
              ⚙️ Simulated: <span className="font-mono text-slate-200 font-semibold">{simulatedSavedUsdt.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* USDC Breakout Card */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs text-cyan-400 font-semibold uppercase tracking-wider">USDC Allocation</span>
            <span className="text-xs font-mono bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded-full">
              {usdcPct.toFixed(0)}%
            </span>
          </div>
          <div className="text-2xl font-extrabold text-slate-100 font-mono">
            {totalUSDC.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            <span className="text-xs font-normal text-slate-500 ml-1.5">USDC</span>
          </div>
          <div className="grid grid-cols-2 gap-1 text-[10px] text-slate-400 border-t border-slate-800/60 pt-2.5">
            <div>
              🟢 Live: <span className="font-mono text-slate-200 font-semibold">{liveSavedUsdc.toFixed(2)}</span>
            </div>
            <div className="text-right">
              ⚙️ Simulated: <span className="font-mono text-slate-200 font-semibold">{simulatedSavedUsdc.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Active Plans Count Card */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md flex flex-col justify-between">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">Active Plans</span>
          <div className="flex justify-between items-end mt-4">
            <div className="text-4xl font-extrabold text-slate-100 font-mono">{plans.length}</div>
            <button
              onClick={onNavigateToDeposit}
              className="px-3 py-1.5 bg-gradient-to-r from-indigo-500 to-cyan-500 hover:from-indigo-600 hover:to-cyan-600 text-slate-950 font-bold rounded-lg text-xs transition-all active:scale-[0.96]"
            >
              + Create Plan
            </button>
          </div>
        </div>
      </div>

      {/* Visual Charts section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Allocation Donut Chart */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-6 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Portfolio Asset Allocation</h3>
            <p className="text-xs text-slate-400 mt-1">Breakdown of stablecoin savings assets</p>
          </div>

          <div className="relative flex items-center justify-center py-4">
            <svg width="160" height="160" viewBox="0 0 160 160" className="transform -rotate-90">
              {/* Background circle */}
              <circle
                cx="80"
                cy="80"
                r={normalizedRadius}
                fill="transparent"
                stroke="#1e293b"
                strokeWidth={stroke}
              />
              
              {/* USDT Arc */}
              <circle
                cx="80"
                cy="80"
                r={normalizedRadius}
                fill="transparent"
                stroke="#6366f1"
                strokeWidth={stroke}
                strokeDasharray={circumference + ' ' + circumference}
                style={{ strokeDashoffset: usdtStrokeOffset }}
                strokeLinecap="round"
                className="transition-all duration-500 ease-out"
              />

              {/* USDC Arc */}
              <circle
                cx="80"
                cy="80"
                r={normalizedRadius}
                fill="transparent"
                stroke="#06b6d4"
                strokeWidth={stroke}
                strokeDasharray={circumference + ' ' + circumference}
                style={{ 
                  strokeDashoffset: usdcStrokeOffset,
                  transform: `rotate(${(usdtPct / 100) * 360}deg)`,
                  transformOrigin: '80px 80px'
                }}
                strokeLinecap="round"
                className="transition-all duration-500 ease-out"
              />
            </svg>

            {/* Inner Center Text */}
            <div className="absolute text-center">
              <span className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider block">USDT Ratio</span>
              <span className="text-xl font-bold font-mono text-slate-200">{usdtPct.toFixed(0)}%</span>
            </div>
          </div>

          {/* Legends */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-md bg-indigo-500" />
              <div>
                <div className="font-semibold text-slate-200">USDT</div>
                <div className="text-[10px] text-slate-400 font-mono">${totalUSDT.toFixed(0)}</div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-md bg-cyan-500" />
              <div>
                <div className="font-semibold text-slate-200">USDC</div>
                <div className="text-[10px] text-slate-400 font-mono">${totalUSDC.toFixed(0)}</div>
              </div>
            </div>
          </div>
        </div>

        {/* Growth projection chart (Line Chart) */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-4 col-span-1 lg:col-span-2 flex flex-col justify-between">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                Projected Growth Trend
                <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 border border-indigo-500/20 rounded font-normal lowercase">
                  illustrative
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">6-Month Savings projection at ~5.00% avg APY</p>
            </div>
            
            {/* Visual badge */}
            <span className="px-2 py-1 text-[9px] bg-slate-950/80 border border-slate-800 text-amber-500 font-semibold uppercase rounded-lg">
              ⚠️ Simulated Yield
            </span>
          </div>

          {/* SVG Line Chart */}
          <div className="relative pt-2">
            {/* Projected label overlay on the chart itself */}
            <div className="absolute top-2 left-6 bg-slate-950/80 border border-slate-800 px-2 py-1 rounded text-[9px] text-slate-400 font-semibold pointer-events-none z-10 font-mono">
              PROJECTED / ILLUSTRATIVE GROWTH ONLY (Yield Staking is Simulated)
            </div>

            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto">
              <defs>
                <linearGradient id="chart-glow" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity="0.00" />
                </linearGradient>
              </defs>

              {/* Horizontal grid lines */}
              {[0, 0.5, 1].map((r, i) => {
                const y = paddingY + r * chartHeight;
                const val = maxVal - r * valRange;
                return (
                  <g key={i} className="opacity-20">
                    <line x1={paddingX} y1={y} x2={width - paddingX} y2={y} stroke="#64748b" strokeWidth="1" strokeDasharray="4 4" />
                    <text x={paddingX - 8} y={y + 3} fill="#94a3b8" fontSize="9" textAnchor="end" className="font-mono">
                      ${Math.round(val)}
                    </text>
                  </g>
                );
              })}

              {/* Area under the line */}
              {areaPath && <path d={areaPath} fill="url(#chart-glow)" />}

              {/* Main Line path */}
              {linePath && <path d={linePath} fill="none" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}

              {/* Data point dots and values */}
              {coordinates.map((c, idx) => (
                <g key={idx} className="group">
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r="4"
                    fill="#06b6d4"
                    stroke="#020617"
                    strokeWidth="2"
                  />
                  {/* Tooltip on hover (always visible for endpoints, or standard display) */}
                  <text
                    x={c.x}
                    y={c.y - 10}
                    fill="#f8fafc"
                    fontSize="8"
                    fontWeight="bold"
                    textAnchor="middle"
                    className="font-mono opacity-80"
                  >
                    ${c.val.toFixed(0)}
                  </text>
                </g>
              ))}

              {/* X Axis Labels */}
              {coordinates.map((c, idx) => (
                <text
                  key={idx}
                  x={c.x}
                  y={height - paddingY + 15}
                  fill="#64748b"
                  fontSize="8"
                  textAnchor="middle"
                  className="font-semibold"
                >
                  {months[idx]}
                </text>
              ))}
            </svg>
          </div>
        </div>
      </div>

      {/* Plan list overview */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Active Savings Portfolios Overview</h3>
        {plans.length === 0 ? (
          <div className="bg-slate-900/10 border border-slate-900 rounded-2xl p-8 text-center text-slate-500 text-xs">
            No savings plans active. Use the tab navigation or click "+ Create Plan" above to allocate your first stable saving position.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {plans.map((plan) => {
              const planTotalLive = plan.deposits
                .filter((d) => d.status === 'settled' && !d.isCrossChain)
                .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);

              const planTotalSimulated = plan.deposits
                .filter((d) => d.status === 'settled' && d.isCrossChain)
                .reduce((sum, d) => sum + parseFloat(fromBaseUnits(d.amountIn, plan.sourceAsset.decimals, 4)), 0);

              const isCrossChain = plan.sourceAsset.blockchain !== 'ton';

              return (
                <div key={plan.id} className="bg-slate-900/30 border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-slate-200 text-sm truncate max-w-[200px]">{plan.label}</h4>
                      <span className="text-[10px] text-slate-400 font-mono block mt-1">
                        {plan.sourceAsset.symbol} ({plan.sourceAsset.blockchain.toUpperCase()}) → {plan.targetAsset.symbol} (TON)
                      </span>
                    </div>
                    {isCrossChain ? (
                      <span className="px-2 py-0.5 text-[8px] font-bold text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 rounded">
                        Simulated EVM
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 text-[8px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 rounded">
                        Live TON
                      </span>
                    )}
                  </div>
                  <div className="flex justify-between items-end">
                    <div>
                      <span className="text-[9px] text-slate-500 font-semibold uppercase tracking-wider block">SAVED AMOUNT</span>
                      <span className="text-xl font-bold font-mono text-slate-200">
                        {(planTotalLive + planTotalSimulated).toFixed(2)}{' '}
                        <span className="text-xs font-normal text-slate-500">{plan.targetAsset.symbol}</span>
                      </span>
                    </div>
                    <button
                      onClick={() => onTopUp(plan.strategyId, plan.sourceAsset.symbol)}
                      className="px-3 py-1.5 bg-slate-950 border border-slate-800 hover:border-indigo-500 text-[10px] font-bold text-slate-350 rounded-lg transition-all"
                    >
                      Top Up
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
