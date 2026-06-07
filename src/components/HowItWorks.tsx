import { StatusBadge } from './StatusBadge';
import { useNetwork } from '../config/NetworkContext';

export function HowItWorks() {
  const { omnistonWsUrl, explorerBase } = useNetwork();
  const explorerDomain = new URL(explorerBase).hostname;
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-indigo-650 animate-pulse" />
          How StableSaver Works
        </h2>
        <p className="text-sm text-slate-505 mt-1">
          Technical architecture, routing protocols, and sandbox mechanics of the cross-chain saver.
        </p>

        {/* Project Mechanism Flow Diagram */}
        <div className="mt-6 bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-3">
          <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider block">
            StableSaver & Omniston Integration Workflow
          </span>
          <div className="overflow-x-auto scrollbar-none">
            <svg viewBox="0 0 800 240" className="w-full min-w-[700px] h-auto bg-slate-50/50 border border-slate-100 rounded-xl p-4">
              {/* Defs for markers */}
              <defs>
                <marker id="arrow" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#64748b" />
                </marker>
              </defs>

              {/* Node 1: User / StableSaver */}
              <rect x="20" y="75" width="150" height="90" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
              <circle cx="95" cy="100" r="16" fill="#eff6ff" />
              <text x="95" y="105" textAnchor="middle" fontSize="14">👤</text>
              <text x="95" y="130" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#1e293b">1. USER DEPOSIT</text>
              <text x="95" y="147" textAnchor="middle" fontSize="8" fill="#64748b">Enters amount (TON/EVM)</text>

              {/* Connector Line 1 */}
              <path d="M 170 120 L 220 120" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 3" markerEnd="url(#arrow)" />

              {/* Node 2: Omniston RFQ */}
              <rect x="230" y="75" width="150" height="90" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
              <circle cx="305" cy="100" r="16" fill="#ecfeff" />
              <text x="305" y="105" textAnchor="middle" fontSize="14">⚡</text>
              <text x="305" y="130" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0891b2">2. OMNISTON RFQ</text>
              <text x="305" y="147" textAnchor="middle" fontSize="8" fill="#64748b">Queries WebSocket Quote</text>

              {/* Connector Line 2 */}
              <path d="M 380 120 L 430 120" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 3" markerEnd="url(#arrow)" />

              {/* Node 3: Wallet Sign */}
              <rect x="440" y="75" width="150" height="90" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
              <circle cx="515" cy="100" r="16" fill="#f0fdf4" />
              <text x="515" y="105" textAnchor="middle" fontSize="14">✍️</text>
              <text x="515" y="130" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#10b981">3. WALLET SIGN</text>
              <text x="515" y="147" textAnchor="middle" fontSize="8" fill="#64748b">Approves via TonConnect</text>

              {/* Connector Line 3 */}
              <path d="M 590 120 L 640 120" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="3 3" markerEnd="url(#arrow)" />

              {/* Node 4: DEX Execution */}
              <rect x="650" y="30" width="130" height="75" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
              <circle cx="715" cy="50" r="12" fill="#f5f3ff" />
              <text x="715" y="54" textAnchor="middle" fontSize="10">💱</text>
              <text x="715" y="75" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#4f46e5">4. DEX SWAP</text>
              <text x="715" y="87" textAnchor="middle" fontSize="7.5" fill="#64748b">STON.fi V1/V2 / DeDust</text>

              {/* Branch arrow down */}
              <path d="M 715 105 L 715 125" stroke="#94a3b8" strokeWidth="1.5" markerEnd="url(#arrow)" />

              {/* Node 5: Yield Vault */}
              <rect x="650" y="135" width="130" height="75" rx="12" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.5" />
              <circle cx="715" cy="155" r="12" fill="#fff7ed" />
              <text x="715" y="159" textAnchor="middle" fontSize="10">🏦</text>
              <text x="715" y="180" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#d97706">5. YIELD POOL</text>
              <text x="715" y="192" textAnchor="middle" fontSize="7.5" fill="#64748b">Allocates to LP Vaults</text>
            </svg>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Core Architecture */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="h-10 w-10 bg-indigo-50 border border-indigo-150 rounded-xl flex items-center justify-center text-lg">
            ⛓️
          </div>
          <h3 className="text-base font-bold text-slate-800">1. Omniston v1beta8 RFQ Quoting</h3>
          <p className="text-xs text-slate-505 leading-relaxed">
            StableSaver integrates STON.fi's <strong className="font-bold text-slate-700">Omniston SDK v1beta8</strong> to execute decentralized token swaps. When you specify a deposit amount, the app requests a real-time quote from the Omniston resolver network over a WebSocket stream (<code className="bg-slate-50 px-1 py-0.5 rounded text-indigo-650 font-mono text-[10px]">{omnistonWsUrl}</code>). Resolvers submit competitive quotes for routing your source tokens (e.g. TON) into target stablecoins (USDT/USDC).
          </p>
        </div>

        {/* Multi-DEX Routing */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
          <div className="h-10 w-10 bg-cyan-50 border border-cyan-150 rounded-xl flex items-center justify-center text-lg">
            ⚡
          </div>
          <h3 className="text-base font-bold text-slate-800">2. Multi-DEX Aggregation</h3>
          <p className="text-xs text-slate-505 leading-relaxed">
            The Omniston protocol aggregates liquidity across major decentralized exchanges on the TON blockchain, including <strong className="font-bold text-slate-700">STON.fi V1</strong>, <strong className="font-bold text-slate-700">STON.fi V2</strong>, and <strong className="font-bold text-slate-700">DeDust</strong>. This ensures your savings deposits are executed at the absolute best rate on the network, minimizing slippage and maximizing yield efficiency.
          </p>
        </div>

        {/* Live vs Simulated Deposits */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4 col-span-1 md:col-span-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-amber-50 border border-amber-250 rounded-xl flex items-center justify-center text-lg">
              🛡️
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-800">Sandbox Environment & Honesty Disclosures</h3>
              <span className="text-[10px] text-amber-705 font-bold uppercase tracking-wider">
                Simulated vs Live Ledger Features
              </span>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3.5">
              <StatusBadge tone="live" label="Live TON Transactions" />
              <p className="text-xs text-slate-505 leading-relaxed">
                Depositing TON-native assets (e.g. TON) triggers a real on-chain transaction message mapped to TonConnect. Approving it broadcasts the trade, and the app tracks the returned BOC to produce a real explorer link on <strong className="font-bold text-slate-700">{explorerDomain}</strong>.
              </p>
            </div>
            
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3.5">
              <StatusBadge tone="simulated" label="Simulated EVM Transactions" />
              <p className="text-xs text-slate-505 leading-relaxed">
                Depositing EVM assets (e.g. USDC on Base or Polygon) queries the real Omniston RFQ quote to calculate exchange rates. However, the EVM on-chain settlement is fully simulated since EVM-to-TON cross-chain routing is locked in sandbox. No fake hashes or explorer links are generated.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-indigo-50/50 border border-indigo-100 rounded-2xl p-6 space-y-3 shadow-sm">
        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Stablecoin Saving Strategies</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-505">
          <div>
            <div className="font-bold text-indigo-755 mb-1">STON.fi V2 USDT-USDC LP</div>
            Provides liquidity to the V2 Stable Pool. Receives LP fees plus additional yield farming incentives.
          </div>
          <div>
            <div className="font-bold text-indigo-755 mb-1">STON.fi V2 TON-USDT Pool</div>
            Balances volatility by earning swap fees on high-frequency trading pairs.
          </div>
          <div>
            <div className="font-bold text-indigo-755 mb-1">Single-Sided Stable Staking</div>
            Simpler, low-friction savings that direct swap output into stable accounts with zero impermanent loss risk.
          </div>
        </div>
      </div>
    </div>
  );
}
