import { useTonAddress, useTonConnectUI } from '@tonconnect/ui-react';
import { useNetwork } from '../config/NetworkContext';
import { useEvmWallet } from '../config/EvmWalletContext';

export function ConnectBar() {
  const address = useTonAddress();
  const [tonConnectUI] = useTonConnectUI();
  const { network, setNetworkWithConfirm } = useNetwork();
  const { evmAddress, connectEvmWallet, disconnectEvmWallet } = useEvmWallet();

  return (
    <header className="relative sticky top-3 z-40 flex flex-col sm:flex-row justify-between items-center gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-xl px-5 py-4 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.8)]">
      {/* Subtle top hairline glow */}
      <div className="pointer-events-none absolute inset-x-6 -top-px h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent" />

      <div className="flex items-center gap-3.5">
        {/* Glowing gradient emblem */}
        <div className="relative h-12 w-12 shrink-0">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-indigo-500/30 to-cyan-400/30 blur-md opacity-60" />
          <div className="relative h-12 w-12 rounded-2xl bg-slate-900 border border-slate-800/80 flex items-center justify-center shadow-[0_0_22px_-4px_rgba(99,102,241,0.5)] overflow-hidden">
            <img src="/logo.svg" alt="StableSaver Logo" className="h-9 w-9 object-contain" />
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black tracking-tight bg-gradient-to-r from-indigo-300 via-sky-200 to-cyan-300 bg-clip-text text-transparent">
              StableSaver
            </h1>
          </div>
          <p className="text-xs text-slate-400 font-medium">Set-and-forget stablecoin yield positions on TON</p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap justify-center">
        {/* Network Segmented Toggler */}
        <div className="flex bg-slate-950/70 border border-slate-800 rounded-xl p-1 select-none shrink-0">
          <button
            type="button"
            onClick={() => setNetworkWithConfirm('testnet')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
              network === 'testnet'
                ? 'bg-gradient-to-r from-indigo-500/90 to-cyan-500/90 text-white shadow-[0_0_16px_-4px_rgba(99,102,241,0.8)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Testnet
          </button>
          <button
            type="button"
            onClick={() => setNetworkWithConfirm('mainnet')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
              network === 'mainnet'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-[0_0_16px_-4px_rgba(245,158,11,0.85)]'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Mainnet
          </button>
        </div>

        {/* TON Wallet Button */}
        {address ? (
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-950/60 rounded-xl border border-slate-800 text-xs shrink-0">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_2px_rgba(16,185,129,0.7)]" />
            <span className="text-slate-500 font-medium hidden md:inline">TON:</span>
            <span className="font-mono text-slate-200 font-semibold">
              {address.slice(0, 6)}...{address.slice(-4)}
            </span>
            <button 
              onClick={() => tonConnectUI.disconnect()}
              className="text-slate-500 hover:text-rose-400 transition-colors ml-1 font-bold cursor-pointer"
              title="Disconnect TON"
            >
              ✕
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => tonConnectUI.openModal()}
            className="px-3 py-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider hover:bg-emerald-500/20 transition-all cursor-pointer shrink-0 animate-[pulse_2s_infinite]"
          >
            Connect TON
          </button>
        )}

        {/* EVM Wallet Button */}
        {evmAddress ? (
          <div className="flex items-center gap-2 px-3 py-2 bg-slate-950/60 rounded-xl border border-slate-800 text-xs shrink-0">
            <span className="h-2 w-2 rounded-full bg-indigo-400 shadow-[0_0_8px_2px_rgba(99,102,241,0.7)]" />
            <span className="text-slate-500 font-medium hidden md:inline">EVM:</span>
            <span className="font-mono text-slate-200 font-semibold">
              {evmAddress.slice(0, 6)}...{evmAddress.slice(-4)}
            </span>
            <button 
              onClick={disconnectEvmWallet}
              className="text-slate-500 hover:text-rose-400 transition-colors ml-1 font-bold cursor-pointer"
              title="Disconnect EVM"
            >
              ✕
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={connectEvmWallet}
            className="px-3 py-2 rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-[10px] font-extrabold uppercase tracking-wider hover:bg-indigo-500/20 transition-all cursor-pointer shrink-0"
          >
            Connect EVM
          </button>
        )}
      </div>
    </header>
  );
}
