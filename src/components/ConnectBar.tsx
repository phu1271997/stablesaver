import { TonConnectButton, useTonAddress } from '@tonconnect/ui-react';
import { useNetwork } from '../config/NetworkContext';

export function ConnectBar() {
  const address = useTonAddress();
  const { network, setNetworkWithConfirm } = useNetwork();

  return (
    <header className="flex flex-col sm:flex-row justify-between items-center bg-white border border-slate-200 rounded-2xl p-6 mb-8 gap-4 shadow-sm">
      <div className="flex items-center gap-3">
        <img
          src="/logo.svg"
          alt="StableSaver Logo"
          className="h-12 w-12 rounded-xl object-contain shadow-sm border border-slate-100"
        />
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black bg-gradient-to-r from-indigo-600 via-slate-800 to-cyan-600 bg-clip-text text-transparent">
              StableSaver
            </h1>
          </div>
          <p className="text-xs text-slate-500 font-medium">Set-and-forget stablecoin yield positions on TON</p>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap justify-center">
        {/* Network Segmented Toggler */}
        <div className="flex bg-slate-100 border border-slate-200 rounded-xl p-0.5 select-none shrink-0">
          <button
            type="button"
            onClick={() => setNetworkWithConfirm('testnet')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
              network === 'testnet'
                ? 'bg-white text-slate-705 shadow-sm border border-slate-200/50'
                : 'text-slate-500 hover:text-slate-700 border border-transparent'
            }`}
          >
            Testnet
          </button>
          <button
            type="button"
            onClick={() => setNetworkWithConfirm('mainnet')}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-extrabold uppercase tracking-wider transition-all cursor-pointer ${
              network === 'mainnet'
                ? 'bg-amber-500 text-white shadow-sm border border-amber-600/30'
                : 'text-slate-500 hover:text-slate-700 border border-transparent'
            }`}
          >
            Mainnet
          </button>
        </div>

        {address && (
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-200 text-xs">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-slate-500 font-medium">TON Wallet:</span>
            <span className="font-mono text-slate-700 font-semibold">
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
