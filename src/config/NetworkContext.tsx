import React, { createContext, useContext, useState, useMemo } from 'react';

export type Network = 'testnet' | 'mainnet';

interface NetworkContextType {
  network: Network;
  setNetworkWithConfirm: (net: Network) => boolean;
  isMainnet: boolean;
  omnistonWsUrl: string;
  toncenterEndpoint: string;
  explorerBase: string;
  toncenterApiKey: string;
}

const NetworkContext = createContext<NetworkContextType | undefined>(undefined);

const VITE_NETWORK = import.meta.env.VITE_NETWORK || 'testnet';
const DEFAULT_NETWORK = (localStorage.getItem('stablesaver_network') as Network) || VITE_NETWORK || 'testnet';

export const NetworkProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [network, setNetwork] = useState<Network>(DEFAULT_NETWORK);

  const isMainnet = network === 'mainnet';

  const omnistonWsUrl = isMainnet
    ? 'wss://omni-ws.ston.fi'
    : 'wss://omni-ws-sandbox.ston.fi';

  const toncenterEndpoint = isMainnet
    ? 'https://toncenter.com/api/v2/jsonRPC'
    : 'https://testnet.toncenter.com/api/v2/jsonRPC';

  const explorerBase = isMainnet
    ? 'https://tonviewer.com'
    : 'https://testnet.tonviewer.com';

  const toncenterApiKey = import.meta.env.VITE_TONCENTER_API_KEY || '';

  const setNetworkWithConfirm = (net: Network): boolean => {
    if (net === 'mainnet' && network !== 'mainnet') {
      const ok = window.confirm("Mainnet uses real funds. Do you want to continue?");
      if (!ok) return false;
    }
    setNetwork(net);
    localStorage.setItem('stablesaver_network', net);
    return true;
  };

  const value = useMemo(() => ({
    network,
    setNetworkWithConfirm,
    isMainnet,
    omnistonWsUrl,
    toncenterEndpoint,
    explorerBase,
    toncenterApiKey
  }), [network, isMainnet, omnistonWsUrl, toncenterEndpoint, explorerBase, toncenterApiKey]);

  return <NetworkContext.Provider value={value}>{children}</NetworkContext.Provider>;
};

export const useNetwork = () => {
  const context = useContext(NetworkContext);
  if (!context) {
    throw new Error('useNetwork must be used within a NetworkProvider');
  }
  return context;
};
