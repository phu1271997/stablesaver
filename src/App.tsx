import { useState, useEffect } from 'react';
import { useTonAddress } from '@tonconnect/ui-react';
import { ConnectBar } from './components/ConnectBar';
import { Dashboard } from './components/Dashboard';
import { CreatePlan } from './components/CreatePlan';
import { StrategiesList } from './components/StrategiesList';
import { ActivityHistory } from './components/ActivityHistory';
import { HowItWorks } from './components/HowItWorks';
import { loadPlans } from './state/plans';
import type { Plan } from './state/plans';

type Tab = 'dashboard' | 'deposit' | 'strategies' | 'activity' | 'how-it-works';

function App() {
  const address = useTonAddress();
  const [plans, setPlans] = useState<Plan[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>('dashboard');
  const [topUpStrategyId, setTopUpStrategyId] = useState<string | undefined>();
  const [topUpSourceAssetSymbol, setTopUpSourceAssetSymbol] = useState<string | undefined>();

  // Fetch plans from storage on mount
  useEffect(() => {
    setPlans(loadPlans());
  }, []);

  function handleRefresh() {
    setPlans(loadPlans());
  }

  function handleTopUp(strategyId: string, sourceAssetSymbol: string) {
    setTopUpStrategyId(strategyId);
    setTopUpSourceAssetSymbol(sourceAssetSymbol);
    setActiveTab('deposit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleSelectStrategy(strategyId: string, sourceAssetSymbol: string) {
    setTopUpStrategyId(strategyId);
    setTopUpSourceAssetSymbol(sourceAssetSymbol);
    setActiveTab('deposit');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // Helper to render connection prompt if wallet is missing
  const renderConnectionPrompt = (title: string, desc: string) => (
    <div className="bg-slate-900/30 border border-slate-800 rounded-3xl p-12 text-center max-w-xl mx-auto space-y-6 mt-6 backdrop-blur-md">
      <div className="h-16 w-16 bg-gradient-to-tr from-indigo-500/20 to-cyan-500/20 rounded-full flex items-center justify-center mx-auto border border-indigo-500/30">
        <span className="text-3xl text-indigo-400">⚡</span>
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-extrabold text-slate-100">{title}</h2>
        <p className="text-slate-400 text-sm max-w-sm mx-auto">
          {desc}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Wallet connection header */}
        <ConnectBar />

        {/* Tab Navigation Menu */}
        <div className="border-b border-slate-800">
          <nav className="flex gap-2 overflow-x-auto pb-px scrollbar-none">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
                activeTab === 'dashboard'
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              📊 Dashboard
            </button>
            <button
              onClick={() => setActiveTab('deposit')}
              className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
                activeTab === 'deposit'
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              📥 Deposit / Save
            </button>
            <button
              onClick={() => setActiveTab('strategies')}
              className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
                activeTab === 'strategies'
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              ⚙️ Yield Strategies
            </button>
            <button
              onClick={() => setActiveTab('activity')}
              className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
                activeTab === 'activity'
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              🕒 Activity Ledger
            </button>
            <button
              onClick={() => setActiveTab('how-it-works')}
              className={`pb-3 px-4 text-xs sm:text-sm font-bold border-b-2 transition-all whitespace-nowrap ${
                activeTab === 'how-it-works'
                  ? 'border-indigo-500 text-indigo-400'
                  : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              📖 How it Works
            </button>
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
                <div className="bg-indigo-950/10 border border-indigo-950/40 rounded-2xl p-6 text-xs text-indigo-300 space-y-3">
                  <h4 className="font-bold text-slate-200 uppercase tracking-wider text-[10px]">How to Deposit:</h4>
                  <p>
                    1. **Choose Strategy**: Select your target yield strategy (e.g. USDT-USDC Stable Pool LP).
                  </p>
                  <p>
                    2. **Enter Amount**: Provide amount in source asset. Omniston fetches real-time routing quotes.
                  </p>
                  <p>
                    3. **Approve Transaction**: Click "Create Plan & Deposit" to prompt your TON wallet. Approve the signing request.
                  </p>
                  <div className="border-t border-indigo-950/80 pt-3">
                    <span className="text-[10px] text-amber-500 font-semibold block uppercase">⚠️ Sandbox Limits:</span>
                    <p className="text-[10px] text-slate-500 leading-normal mt-1">
                      Cross-chain deposits (Base/Polygon) query live RFQ quotes, but settlement is simulated. Native TON swaps are fully executed on testnet.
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

          {activeTab === 'strategies' && (
            <StrategiesList onSelectStrategy={handleSelectStrategy} />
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
        
        <footer className="text-center text-xs text-slate-650 pt-12 border-t border-slate-900/60">
          <div>StableSaver &copy; 2026. Built with Antigravity for STON.fi Vibe Coding Hackathon.</div>
          <div className="mt-1 text-slate-500 font-mono text-[10px]">build: v1.0.1-fixed-payload @ 13:45 PM</div>
          <div className="mt-1 text-slate-700">Powered by Omniston protocol &amp; TonConnect.</div>
        </footer>
      </div>
    </div>
  );
}

// Wrapper to prevent name collisions
function HowWorksTab() {
  return <HowItWorks />;
}

export default App;
