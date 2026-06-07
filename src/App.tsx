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
    <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center max-w-xl mx-auto space-y-6 mt-6 shadow-sm">
      <div className="h-16 w-16 bg-gradient-to-tr from-indigo-50 to-cyan-50 rounded-full flex items-center justify-center mx-auto border border-indigo-100">
        <span className="text-3xl text-indigo-600">⚡</span>
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-extrabold text-slate-800">{title}</h2>
        <p className="text-slate-500 text-sm max-w-sm mx-auto leading-relaxed">
          {desc}
        </p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-6 sm:py-8">
      <div className="max-w-6xl mx-auto px-4 md:px-6 space-y-6">
        
        {/* Wallet connection header */}
        <ConnectBar />

        {/* Wallet Network Mismatch Warning Banner */}
        {walletChainMismatch && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex flex-col sm:flex-row justify-between items-center gap-3 text-rose-700 text-xs font-semibold shadow-sm animate-pulse">
            <div className="flex items-center gap-2">
              <span className="text-base">⚠️</span>
              <span>
                Ví đang ở {walletNetworkName}, app đang chọn {appNetworkName} — hãy đổi mạng ví hoặc connect lại ví đúng mạng.
              </span>
            </div>
            <button
              onClick={() => tonConnectUI.disconnect()}
              className="px-3.5 py-1.5 bg-rose-600 hover:bg-rose-750 text-white rounded-xl font-bold transition-all cursor-pointer select-none text-[10px] uppercase tracking-wider whitespace-nowrap active:scale-[0.98] shadow-sm shadow-rose-600/10"
            >
              Disconnect Wallet
            </button>
          </div>
        )}

        {/* Tab Navigation Menu */}
        <div className="border-b border-slate-200">
          <nav className="flex justify-between items-center pb-px">
            <div className="flex gap-6 overflow-x-auto scrollbar-none">
              <button
                onClick={() => setActiveTab('dashboard')}
                className={`pb-3 px-1 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'dashboard'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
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
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Save
              </button>
              <button
                onClick={() => setActiveTab('activity')}
                className={`pb-3 px-1 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                  activeTab === 'activity'
                    ? 'border-indigo-600 text-indigo-600'
                    : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                Activity
              </button>
            </div>
            
            <div>
              <button
                onClick={() => setActiveTab('how-it-works')}
                className={`text-xs font-semibold hover:text-slate-850 transition-colors whitespace-nowrap ${
                  activeTab === 'how-it-works'
                    ? 'text-indigo-600'
                    : 'text-slate-500'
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
                <div className="bg-indigo-50/50 border border-indigo-100/80 rounded-2xl p-6 text-xs text-indigo-700 space-y-3 shadow-sm sticky top-6">
                  <h4 className="font-bold text-slate-800 uppercase tracking-wider text-[10px]">How to Deposit:</h4>
                  <p>
                    1. <strong className="font-bold text-slate-800">Choose Strategy</strong>: Select your target yield strategy (e.g. USDT-USDC Stable Pool LP).
                  </p>
                  <p>
                    2. <strong className="font-bold text-slate-800">Enter Amount</strong>: Provide amount in source asset. Omniston fetches real-time routing quotes.
                  </p>
                  <p>
                    3. <strong className="font-bold text-slate-800">Approve Transaction</strong>: Click "Create Plan & Deposit" to prompt your TON wallet. Approve the signing request.
                  </p>
                  <div className="border-t border-indigo-100 pt-3">
                    <span className="text-[10px] text-amber-600 font-semibold block uppercase">⚠️ Sandbox Limits:</span>
                    <p className="text-[10px] text-slate-500 leading-normal mt-1">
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
        
        <footer className="text-center text-xs text-slate-500 pt-12 border-t border-slate-200">
          <div>StableSaver &copy; 2026. Built with Antigravity for STON.fi Vibe Coding Hackathon.</div>
          <div className="mt-1 text-slate-400 font-mono text-[10px]">build: v1.0.3-redesign @ 14:45 PM</div>
          <div className="mt-1 text-slate-505">Powered by Omniston protocol &amp; TonConnect.</div>
        </footer>
      </div>
    </div>
  );
}

function HowWorksTab() {
  return <HowItWorks />;
}

export default App;
