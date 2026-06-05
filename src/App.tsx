import { useState, useEffect } from 'react';
import { useTonAddress } from '@tonconnect/ui-react';
import { ConnectBar } from './components/ConnectBar';
import { CreatePlan } from './components/CreatePlan';
import { PlanList } from './components/PlanList';
import { loadPlans } from './state/plans';
import type { Plan } from './state/plans';


function App() {
  const address = useTonAddress();
  const [plans, setPlans] = useState<Plan[]>([]);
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
    
    // Smooth scroll back to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 md:p-8">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Wallet connection and branding header */}
        <ConnectBar />

        {address ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            
            {/* Create new plan form (Left Column on Desktop) */}
            <div className="space-y-6">
              <CreatePlan
                onPlanCreated={handleRefresh}
                initialStrategyId={topUpStrategyId}
                initialSourceAssetSymbol={topUpSourceAssetSymbol}
              />
              
              <div className="bg-indigo-950/10 border border-indigo-950 rounded-2xl p-6 text-xs text-indigo-300 space-y-2">
                <h4 className="font-bold text-slate-200">How StableSaver Works:</h4>
                <p>
                  1. Connect your TON Wallet (Tonkeeper, etc.)
                </p>
                <p>
                  2. Choose your target stable yield strategy. Omniston will fetch real-time routes from the resolver network.
                </p>
                <p>
                  3. Approve the swap transaction. Once confirmed on-chain, your funds are directed to your chosen position.
                </p>
                <p className="text-[10px] text-slate-500">
                  Note: Omniston sandbox uses mock tokens on testnet. Simulated aspects (EVM source settlement) are clearly flagged in the interface.
                </p>
              </div>
            </div>

            {/* Savings portfolios and histories (Right Column on Desktop) */}
            <PlanList
              plans={plans}
              onRefresh={handleRefresh}
              onTopUp={handleTopUp}
              traderAddress={address}
            />

          </div>
        ) : (
          <div className="bg-slate-900/30 border border-slate-800 rounded-3xl p-12 text-center max-w-xl mx-auto space-y-6 mt-12 backdrop-blur-md">
            <div className="h-16 w-16 bg-gradient-to-tr from-indigo-500/20 to-cyan-500/20 rounded-full flex items-center justify-center mx-auto border border-indigo-500/30">
              <span className="text-3xl text-indigo-400">⚡</span>
            </div>
            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-slate-100">Connect Wallet to Start Saving</h2>
              <p className="text-slate-400 text-sm max-w-sm mx-auto">
                StableSaver uses Omniston cross-chain SDK v1beta8 to routing your deposits into stablecoin yield vaults on TON.
              </p>
            </div>
          </div>
        )}
        
        <footer className="text-center text-xs text-slate-600 pt-12 border-t border-slate-900/60">
          <div>StableSaver &copy; 2026. Built with Antigravity for STON.fi Vibe Coding Hackathon.</div>
          <div className="mt-1 text-slate-500 font-mono text-[10px]">build: 03ddf0f-instrumented-v1 @ 12:12 PM</div>
          <div className="mt-1 text-slate-700">Powered by Omniston protocol &amp; TonConnect.</div>
        </footer>
      </div>
    </div>
  );
}

export default App;
