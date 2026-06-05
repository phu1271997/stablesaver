export function HowItWorks() {
  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
          How StableSaver Works
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          Technical architecture, routing protocols, and sandbox mechanics of the cross-chain saver.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Core Architecture */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-4">
          <div className="h-10 w-10 bg-indigo-500/10 border border-indigo-500/30 rounded-xl flex items-center justify-center text-lg">
            ⛓️
          </div>
          <h3 className="text-base font-bold text-slate-200">1. Omniston v1beta8 RFQ Quoting</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            StableSaver integrates STON.fi's **Omniston SDK v1beta8** to execute decentralized token swaps. When you specify a deposit amount, the app requests a real-time quote from the Omniston resolver network over a WebSocket stream (`wss://omni-ws-sandbox.ston.fi`). Resolvers submit competitive quotes for routing your source tokens (e.g. TON) into target stablecoins (USDT/USDC).
          </p>
        </div>

        {/* Multi-DEX Routing */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-4">
          <div className="h-10 w-10 bg-cyan-500/10 border border-cyan-500/30 rounded-xl flex items-center justify-center text-lg">
            ⚡
          </div>
          <h3 className="text-base font-bold text-slate-200">2. Multi-DEX Aggregation</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            The Omniston protocol aggregates liquidity across major decentralized exchanges on the TON blockchain, including **STON.fi V1**, **STON.fi V2**, and **DeDust**. This ensures your savings deposits are executed at the absolute best rate on the network, minimizing slippage and maximizing yield efficiency.
          </p>
        </div>

        {/* Live vs Simulated Deposits */}
        <div className="bg-slate-900/40 border border-slate-800 rounded-2xl p-6 backdrop-blur-md space-y-4 col-span-1 md:col-span-2">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center justify-center text-lg">
              🛡️
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-200">Sandbox Environment & Honesty Disclosures</h3>
              <span className="text-[10px] text-amber-500 font-semibold uppercase tracking-wider">
                Simulated vs Live Ledger Features
              </span>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl space-y-2">
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">🟢 Live TON Transactions</span>
              <p className="text-xs text-slate-400 leading-relaxed">
                Depositing TON-native assets (e.g. TON) triggers a real on-chain transaction message mapped to TonConnect. Approving it broadcasts the trade, and the app tracks the returned BOC to produce a real explorer link on **testnet.tonviewer.com**.
              </p>
            </div>
            
            <div className="p-4 bg-slate-950/50 border border-slate-800 rounded-xl space-y-2">
              <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">⚙️ Simulated EVM Transactions</span>
              <p className="text-xs text-slate-400 leading-relaxed">
                Depositing EVM assets (e.g. USDC on Base or Polygon) queries the real Omniston RFQ quote to calculate exchange rates. However, the EVM on-chain settlement is fully simulated since EVM-to-TON cross-chain routing is locked in sandbox. No fake hashes or explorer links are generated.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-indigo-950/10 border border-indigo-950 rounded-2xl p-6 space-y-3">
        <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Stablecoin Saving Strategies</h4>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-slate-400">
          <div>
            <div className="font-bold text-slate-300 mb-1">STON.fi V2 USDT-USDC LP</div>
            Provides liquidity to the V2 Stable Pool. Receives LP fees plus additional yield farming incentives.
          </div>
          <div>
            <div className="font-bold text-slate-300 mb-1">STON.fi V2 TON-USDT Pool</div>
            Balances volatility by earning swap fees on high-frequency trading pairs.
          </div>
          <div>
            <div className="font-bold text-slate-300 mb-1">Single-Sided Stable Staking</div>
            Simpler, low-friction savings that direct swap output into stable accounts with zero impermanent loss risk.
          </div>
        </div>
      </div>
    </div>
  );
}
