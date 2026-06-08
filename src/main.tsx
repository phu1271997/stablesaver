import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { TonConnectUIProvider } from '@tonconnect/ui-react'
import { NetworkProvider } from './config/NetworkContext'
import { EvmWalletProvider } from './config/EvmWalletContext'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TonConnectUIProvider manifestUrl={`${window.location.origin}/tonconnect-manifest.json`}>
      <NetworkProvider>
        <EvmWalletProvider>
          <App />
        </EvmWalletProvider>
      </NetworkProvider>
    </TonConnectUIProvider>
  </StrictMode>,
)
