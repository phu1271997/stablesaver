import { TonConnectButton, useTonAddress } from '@tonconnect/ui-react';

export function ConnectBar() {
  const address = useTonAddress();

  return (
    <header className="flex flex-col sm:flex-row justify-between items-center bg-slate-900/40 border border-slate-800 rounded-2xl p-6 mb-8 gap-4 backdrop-blur-md">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-indigo-500 to-cyan-400 flex items-center justify-center font-bold text-slate-900 shadow-md shadow-indigo-500/20">
          SS
        </div>
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-200 via-slate-100 to-cyan-200 bg-clip-text text-transparent">
            StableSaver
          </h1>
          <p className="text-xs text-slate-400">Set-and-forget stablecoin yield positions on TON</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {address && (
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-950/60 rounded-xl border border-slate-800 text-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-slate-400">TON Wallet:</span>
            <span className="font-mono text-slate-300">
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
