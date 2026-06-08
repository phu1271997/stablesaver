import { useState, useEffect, useMemo } from 'react';
import { useTonAddress, useTonWallet, useTonConnectUI } from '@tonconnect/ui-react';
import { OmnistonProvider, Omniston } from '@ston-fi/omniston-sdk-react';
import { ConnectBar } from './components/ConnectBar';
import { Dashboard } from './components/Dashboard';
import { CreatePlan } from './components/CreatePlan';
import { ActivityHistory } from './components/ActivityHistory';
import { HowItWorks } from './components/HowItWorks';
import { loadPlans, savePlans } from './state/plans';
import type { Plan } from './state/plans';
import { useNetwork } from './config/NetworkContext';

type Tab = 'dashboard' | 'deposit' | 'activity' | 'how-it-works';

function App() {
  const { omnistonWsUrl } = useNetwork();

  // Re-create the Omniston client instance dynamically when WebSocket URL changes
  const omnistonInstance = useMemo(() => {
    return new Omniston({
      apiUrl: omnistonWsUrl,
    });
  }, [omnistonWsUrl]);

  return (
    <OmnistonProvider omniston={omnistonInstance}>
      <AppContent />
    </OmnistonProvider>
  );
}

function AppContent() {
  const address = useTonAddress();
  const wallet = useTonWallet();
  const [tonConnectUI] = useTonConnectUI();
  const { network, isMainnet } = useNetwork();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [topUpStrategyId, setTopUpStrategyId] = useState<string | undefined>();
  const [topUpSourceAssetSymbol, setTopUpSourceAssetSymbol] = useState<string | undefined>();

  // Detect network mismatch between wallet and app context
  const walletChain = wallet?.account?.chain;
  const isWalletMainnet = walletChain === '-239'; // CHAIN.MAINNET
  const isWalletTestnet = walletChain === '-3'; // CHAIN.TESTNET

  const walletChainMismatch = wallet && (
    (isMainnet && !isWalletMainnet) ||
    (!isMainnet && !isWalletTestnet)
  );

  const walletNetworkName = walletChain === '-239' ? 'Mainnet' : 'Testnet';
  const appNetworkName = isMainnet ? 'Mainnet' : 'Testnet';

  // Fetch plans from storage on mount and clean up mock TON test deposits
  useEffect(() => {
    const currentPlans = loadPlans();

    // Clean up specific test deposits: 0.1 TON deposits that are settled but have no tx hash
    let needsSave = false;
    const cleanedPlans = currentPlans.map((plan) => {
      const filteredDeposits = plan.deposits.filter((dep) => {
        const isMatch = plan.sourceAsset.symbol === 'TON' &&
                        dep.amountIn === '100000000' &&
                        dep.status === 'settled' &&
                        !dep.outgoingTxHash;
        if (isMatch) {
          needsSave = true;
          return false;
        }
        return true;
      });
      return {
        ...plan,
        deposits: filteredDeposits,
      };
    }).filter(plan => plan.deposits.length > 0 || plan.createdAt > Date.now() - 60000);

    if (needsSave) {
      savePlans(cleanedPlans);
      setPlans(cleanedPlans);
    } else {
      setPlans(currentPlans);
    }
  }, []);

  // Watch network state to trigger state resets/refetches
  useEffect(() => {
    setPlans(loadPlans());
    setTopUpStrategyId(undefined);
    setTopUpSourceAssetSymbol(undefined);
  }, [network]);

  function handleRefresh() {
    setPlans(loadPlans());
  }

  function handleTopUp(strategyId: string, sourceAssetSymbol: string) {
    setTopUpStrategyId(strategyId);
    setTopUpSourceAssetSymbol(sourceAssetSymbol);
    setActiveTab('deposit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const renderConnectionPrompt = (title: string, desc: string) => (
    <div className="relative overflow-hidden rounded-3xl border border-slate-800/80 bg-slate-900/60 backdrop-blur-md p-12 text-center max-w-xl mx-auto space-y-6 mt-6 shadow-[0_8px_50px_-20px_rgba(0,0,0,0.9)]">
      <div className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-48 rounded-full bg-indigo-500/20 blur-3xl" />
      <div className="relative h-16 w-16 rounded-2xl bg-gradient-to-tr from-indigo-500/20 to-cyan-400/20 border border-indigo-400/30 flex items-center justify-center mx-auto shadow-[0_0_30px_-8px_rgba(99,102,241,0.6)]">
        <span className="text-3xl bg-gradient-to-tr from-indigo-300 to-cyan-300 bg-clip-text text-transparent">⚡</span>
      </div>
      <div className="relative space-y-2">
        <h2 className="text-2xl font-extrabold text-slate-100">{title}</h2>
        <p className="text-slate-400 text-sm max-w-sm mx-auto leading-relaxed">
          {desc}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen text-slate-200 py-5 sm:py-7">
      <div className="max-w-6xl mx-auto px-4 md:px-6 space-y-6">

        {/* Wallet connection header */}
        <ConnectBar />

        {/* Wallet Network Mismatch Warning Banner */}
        {walletChainMismatch && (
          <div className="relative overflow-hidden rounded-2xl border border-rose-500/40 bg-rose-500/10 backdrop-blur-md p-4 flex flex-col sm:flex-row justify-between items-center gap-3 text-rose-200 text-xs font-semibold shadow-[0_0_30px_-12px_rgba(244,63,94,0.7)]">
            <div className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-rose-400 to-rose-600" />
            <div className="flex items-center gap-2.5 pl-1.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-500/20 border border-rose-400/40 text-sm shrink-0">⚠️</span>
              <span className="leading-relaxed">
                Wallet is connected to {walletNetworkName}, app is set to {appNetworkName} — please switch network in your wallet or reconnect.
              </span>
            </div>
            <button
              onClick={() => tonConnectUI.disconnect()}
              className="px-3.5 py-2 bg-rose-500 hover:bg-rose-400 text-white rounded-xl font-bold transition-all cursor-pointer select-none text-[10px] uppercase tracking-wider whitespace-nowrap active:scale-[0.98] shadow-[0_0_18px_-4px_rgba(244,63,94,0.8)]"
            >
              Disconnect Wallet
            </button>
          </div>
        )}

        {/* Tab Navigation Menu */}
        <div className="border-b border-slate-800/80">
          <nav className="flex justify-between items-center pb-px">
            <div className="flex gap-6 overflow-x-auto scrollbar-none">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`pb-3 px-1 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'dashboard'
                    ? 'border-indigo-400 text-slate-100'
                    : 'border-transparent text-slate-500 hover:text-slate-200'
                }`}
              >
                Dashboard
              </button>
              <button
                onClick={() => {
                  setTopUpStrategyId(undefined);
                  setTopUpSourceAssetSymbol(undefined);
                  setActiveTab('deposit');
                }}
                className={`pb-3 px-1 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'deposit'
                    ? 'border-indigo-400 text-slate-100'
                    : 'border-transparent text-slate-500 hover:text-slate-200'
                }`}
              >
                Save
              </button>
              <button
                onClick={() => setActiveTab('activity')}
                className={`pb-3 px-1 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'activity'
                    ? 'border-indigo-400 text-slate-100'
                    : 'border-transparent text-slate-500 hover:text-slate-200'
                }`}
              >
                Activity
              </button>
            </div>

            <div>
              <button
                onClick={() => setActiveTab('how-it-works')}
                className={`text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'how-it-works'
                    ? 'text-cyan-300'
                    : 'text-slate-500 hover:text-slate-300'
                }`}
              >
                How it Works
              </button>
            </div>
          </nav>
        </div>

        {/* Tab Contents */}
        <div className="pt-2">
          {activeTab === 'dashboard' && (
            address ? (
              <Dashboard
                plans={plans}
                onTopUp={handleTopUp}
                onNavigateToDeposit={() => setActiveTab('deposit')}
              />
            ) : (
              renderConnectionPrompt(
                'Connect Wallet to view Dashboard',
                'StableSaver uses Omniston cross-chain SDK v1beta8 to aggregate stablecoin yield vaults on TON. Connect your wallet to view allocations.'
              )
            )
          )}

          {activeTab === 'deposit' && (
            address ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
                <div className="md:col-span-2">
                  <CreatePlan
                    onPlanCreated={handleRefresh}
                    initialStrategyId={topUpStrategyId}
                    initialSourceAssetSymbol={topUpSourceAssetSymbol}
                  />
                </div>
                <div className="relative overflow-hidden rounded-2xl border border-indigo-500/20 bg-slate-900/60 backdrop-blur-md p-6 text-xs text-slate-300 space-y-3 shadow-[0_8px_40px_-20px_rgba(0,0,0,0.9)] sticky top-24">
                  <div className="pointer-events-none absolute -top-16 -right-10 h-40 w-40 rounded-full bg-indigo-500/15 blur-3xl" />
                  <h4 className="relative font-bold text-slate-100 uppercase tracking-wider text-[10px]">How to Deposit:</h4>
                  <p className="relative">
                    1. <strong className="font-bold text-indigo-300">Choose Strategy</strong>: Select your target yield strategy (e.g. USDT-USDC Stable Pool LP).
                  </p>
                  <p className="relative">
                    2. <strong className="font-bold text-indigo-300">Enter Amount</strong>: Provide amount in source asset. Omniston fetches real-time routing quotes.
                  </p>
                  <p className="relative">
                    3. <strong className="font-bold text-indigo-300">Approve Transaction</strong>: Click "Create Plan & Deposit" to prompt your TON wallet. Approve the signing request.
                  </p>
                  <div className="relative border-t border-slate-800 pt-3">
                    <span className="text-[10px] text-amber-300 font-semibold block uppercase tracking-wider">⚠️ Sandbox Limits:</span>
                    <p className="text-[10px] text-slate-400 leading-normal mt-1">
                      Cross-chain deposits (Base/Polygon) query live RFQ quotes, but settlement is simulated. Native TON swaps are fully executed live on {isMainnet ? 'mainnet' : 'testnet'}.
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              renderConnectionPrompt(
                'Connect Wallet to Deposit',
                'Connect your TON wallet to choose strategies, get real quotes, and deposit funds.'
              )
            )
          )}

          {activeTab === 'activity' && (
            address ? (
              <ActivityHistory
                plans={plans}
                onRefresh={handleRefresh}
                traderAddress={address}
              />
            ) : (
              renderConnectionPrompt(
                'Connect Wallet to view Activity',
                'Connect your TON wallet to view your deposit history and transaction tracking logs.'
              )
            )
          )}

          {activeTab === 'how-it-works' && (
            <HowWorksTab />
          )}
        </div>

        <footer className="text-center text-xs text-slate-500 pt-12 border-t border-slate-800/80">
          <div>StableSaver &copy; 2026. Built with Antigravity for STON.fi Vibe Coding Hackathon.</div>
          <div className="mt-1 text-slate-600 font-mono text-[10px]">build: v1.0.3-redesign @ 14:45 PM</div>
          <div className="mt-1 text-slate-600">Powered by Omniston protocol &amp; TonConnect.</div>
        </footer>
      </div>
    </div>
  );
}

function HowWorksTab() {
  return <HowItWorks />;
}

export default App;
