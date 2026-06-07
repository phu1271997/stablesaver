import { TonConnectButton, useTonAddress } from '@tonconnect/ui-react';
import { useNetwork } from '../config/NetworkContext';

export function ConnectBar() {
  const address = useTonAddress();
  const { network, setNetworkWithConfirm } = useNetwork();

  return (
    <header className="relative sticky top-3 z-40 flex flex-col sm:flex-row justify-between items-center gap-4 rounded-2xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-xl px-5 py-4 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.8)]">
      {/* Subtle top hairline glow */}
      <div className="pointer-events-none absolute inset-x-6 -top-px h-px bg-gradient-to-r from-transparent via-indigo-400/50 to-transparent" />

      <div className="flex items-center gap-3.5">
        {/* Glowing gradient emblem (inline SVG) */}
        <div className="relative h-12 w-12 shrink-0">
          <div className="absolute inset-0 rounded-2xl bg-gradient-to-tr from-indigo-500 to-cyan-400 blur-md opacity-60" />
          <div className="relative h-12 w-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-cyan-400 flex items-center justify-center shadow-[0_0_22px_-4px_rgba(99,102,241,0.8)]">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none">
              <path
                d="M12 2.5 4 6.5v6c0 4.4 3.2 7.6 8 9 4.8-1.4 8-4.6 8-9v-6L12 2.5Z"
                fill="rgba(255,255,255,0.12)"
                stroke="#ffffff"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <path
                d="M14.4 9.1c-.5-.7-1.4-1.1-2.6-1.1-1.6 0-2.7.8-2.7 2 0 1.1.9 1.6 2.6 1.9 1.7.3 2.7.8 2.7 2 0 1.3-1.2 2.1-2.8 2.1-1.3 0-2.3-.4-2.9-1.2"
                stroke="#ffffff"
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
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

        {address && (
          <div className="hidden md:flex items-center gap-2 px-3 py-2 bg-slate-950/60 rounded-xl border border-slate-800 text-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_2px_rgba(16,185,129,0.7)] animate-glow text-emerald-400" />
            <span className="text-slate-500 font-medium">TON Wallet:</span>
            <span className="font-mono text-slate-200 font-semibold">
              {address.slice(0, 6)}...{address.slice(-6)}
            </span>
          </div>
        )}
        <div className="ton-connect-custom">
          <TonConnectButton />
        </div>
      </div>
    </header>
  );
}
