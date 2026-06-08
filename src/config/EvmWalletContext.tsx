import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { createPublicClient, custom, encodeFunctionData } from 'viem';
import { mainnet, base, polygon, sepolia, baseSepolia, polygonAmoy } from 'viem/chains';

declare global {
  interface Window {
    ethereum?: any;
  }
}

interface EvmWalletContextType {
  evmAddress: string | null;
  isEvmConnected: boolean;
  connectEvmWallet: () => Promise<string | null>;
  disconnectEvmWallet: () => void;
  signEvmTypedData: (typedDataStr: string, chainId: number) => Promise<string>;
  checkAndApproveErc20: (tokenAddress: string, spenderAddress: string, amount: bigint, chainId: number) => Promise<void>;
}

const EvmWalletContext = createContext<EvmWalletContextType | undefined>(undefined);

const getChain = (chainId: number) => {
  switch (chainId) {
    case 1: return mainnet;
    case 8453: return base;
    case 137: return polygon;
    case 11155111: return sepolia;
    case 84532: return baseSepolia;
    case 80002: return polygonAmoy;
    default: return mainnet;
  }
};

export const EvmWalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [evmAddress, setEvmAddress] = useState<string | null>(
    localStorage.getItem('stablesaver_evm_address')
  );

  // Check if wallet is connected in background (e.g. if already authorized)
  useEffect(() => {
    const checkConnection = async () => {
      if (window.ethereum && evmAddress) {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' }) as string[];
          if (accounts.length > 0) {
            setEvmAddress(accounts[0]);
            localStorage.setItem('stablesaver_evm_address', accounts[0]);
          } else {
            setEvmAddress(null);
            localStorage.removeItem('stablesaver_evm_address');
          }
        } catch (err) {
          console.error("Failed to check EVM wallet connection status:", err);
        }
      }
    };
    checkConnection();
  }, [evmAddress]);

  // Listen for account changes inside the EVM wallet browser extension
  useEffect(() => {
    if (window.ethereum) {
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length > 0) {
          setEvmAddress(accounts[0]);
          localStorage.setItem('stablesaver_evm_address', accounts[0]);
        } else {
          setEvmAddress(null);
          localStorage.removeItem('stablesaver_evm_address');
        }
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      return () => {
        if (window.ethereum.removeListener) {
          window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        }
      };
    }
  }, []);

  const connectEvmWallet = useCallback(async (): Promise<string | null> => {
    if (!window.ethereum) {
      throw new Error('EVM Wallet not found. Please install MetaMask or another EVM wallet.');
    }
    try {
      const accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      }) as string[];
      
      if (accounts.length > 0) {
        setEvmAddress(accounts[0]);
        localStorage.setItem('stablesaver_evm_address', accounts[0]);
        return accounts[0];
      }
      return null;
    } catch (err: any) {
      console.error("EVM connection error:", err);
      throw new Error(err.message || "Failed to connect EVM wallet.");
    }
  }, []);

  const disconnectEvmWallet = useCallback(() => {
    setEvmAddress(null);
    localStorage.removeItem('stablesaver_evm_address');
  }, []);

  const switchChain = async (chainId: number) => {
    if (!window.ethereum) return;
    const currentChainId = await window.ethereum.request({ method: 'eth_chainId' });
    const targetChainIdHex = '0x' + chainId.toString(16);
    if (currentChainId.toLowerCase() !== targetChainIdHex.toLowerCase()) {
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: targetChainIdHex }],
        });
      } catch (switchError: any) {
        // This error code indicates that the chain has not been added to MetaMask.
        if (switchError.code === 4902) {
          const chain = getChain(chainId);
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: targetChainIdHex,
                chainName: chain.name,
                rpcUrls: chain.rpcUrls.default.http,
                nativeCurrency: chain.nativeCurrency,
                blockExplorerUrls: chain.blockExplorers?.default.url ? [chain.blockExplorers.default.url] : [],
              },
            ],
          });
        } else {
          throw switchError;
        }
      }
    }
  };

  const signEvmTypedData = useCallback(async (typedDataStr: string, chainId: number): Promise<string> => {
    if (!window.ethereum || !evmAddress) {
      throw new Error('Wallet not connected.');
    }
    
    // Switch chain first
    await switchChain(chainId);

    const signature = await window.ethereum.request({
      method: 'eth_signTypedData_v4',
      params: [evmAddress, typedDataStr],
    }) as string;

    return signature;
  }, [evmAddress]);

  const checkAndApproveErc20 = useCallback(async (
    tokenAddress: string,
    spenderAddress: string,
    amount: bigint,
    chainId: number
  ) => {
    if (!window.ethereum || !evmAddress) {
      throw new Error('Wallet not connected.');
    }

    await switchChain(chainId);

    const chain = getChain(chainId);
    const publicClient = createPublicClient({
      chain,
      transport: custom(window.ethereum)
    });

    // Check allowance
    const allowance = await publicClient.readContract({
      address: tokenAddress as `0x${string}`,
      abi: [
        {
          name: 'allowance',
          type: 'function',
          stateMutability: 'view',
          inputs: [
            { name: 'owner', type: 'address' },
            { name: 'spender', type: 'address' }
          ],
          outputs: [{ name: '', type: 'uint256' }]
        }
      ],
      functionName: 'allowance',
      args: [evmAddress as `0x${string}`, spenderAddress as `0x${string}`]
    }) as bigint;

    if (allowance < amount) {
      const data = encodeFunctionData({
        abi: [
          {
            name: 'approve',
            type: 'function',
            stateMutability: 'nonpayable',
            inputs: [
              { name: 'spender', type: 'address' },
              { name: 'amount', type: 'uint256' }
            ],
            outputs: [{ name: '', type: 'bool' }]
          }
        ],
        functionName: 'approve',
        args: [spenderAddress as `0x${string}`, amount]
      });

      const hash = await window.ethereum.request({
        method: 'eth_sendTransaction',
        params: [
          {
            from: evmAddress,
            to: tokenAddress,
            data,
          }
        ]
      }) as `0x${string}`;

      await publicClient.waitForTransactionReceipt({ hash });
    }
  }, [evmAddress]);

  const value = React.useMemo(() => ({
    evmAddress,
    isEvmConnected: !!evmAddress,
    connectEvmWallet,
    disconnectEvmWallet,
    signEvmTypedData,
    checkAndApproveErc20
  }), [evmAddress, connectEvmWallet, disconnectEvmWallet, signEvmTypedData, checkAndApproveErc20]);

  return <EvmWalletContext.Provider value={value}>{children}</EvmWalletContext.Provider>;
};

export const useEvmWallet = () => {
  const context = useContext(EvmWalletContext);
  if (!context) {
    throw new Error('useEvmWallet must be used within an EvmWalletProvider');
  }
  return context;
};
