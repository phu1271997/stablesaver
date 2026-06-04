import { TonConnectButton } from '@tonconnect/ui-react'

function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 font-sans">
      <div className="max-w-md w-full bg-slate-900/60 backdrop-blur-md border border-slate-800 rounded-2xl p-8 shadow-xl text-center space-y-6">
        <h1 className="text-4xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
          StableSaver
        </h1>
        <p className="text-slate-400 text-sm">
          Set-and-forget stablecoin savings on TON using Omniston v1beta8.
        </p>
        <div className="flex justify-center py-4">
          <TonConnectButton />
        </div>
      </div>
    </div>
  )
}

export default App
