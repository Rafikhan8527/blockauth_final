// frontend/components/WalletConnect.tsx
import React, { useState, useEffect } from 'react';
import { useWallet } from '../WalletContext';

declare global {
  interface Window {
    ethereum?: any;
    bitkeep?: any;
    $onekey?: any;
  }
}

interface WalletInfo {
  name: string;
  icon: string;
  color: string;
  detect: () => boolean;
  getProvider: () => any;
  installUrl: string;
}

const SUPPORTED_WALLETS: WalletInfo[] = [
  {
    name: 'MetaMask',
    icon: '🦊',
    color: 'from-orange-500 to-orange-600',
    detect: () => window.ethereum?.isMetaMask === true,
    getProvider: () => window.ethereum,
    installUrl: 'https://metamask.io/download/'
  },
  {
    name: 'Rabby',
    icon: '🐰',
    color: 'from-blue-500 to-blue-600',
    detect: () => window.ethereum?.isRabby === true,
    getProvider: () => window.ethereum,
    installUrl: 'https://rabby.io/'
  },
  {
    name: 'Coinbase Wallet',
    icon: '🟦',
    color: 'from-blue-400 to-blue-500',
    detect: () => window.ethereum?.isCoinbaseWallet === true,
    getProvider: () => window.ethereum,
    installUrl: 'https://www.coinbase.com/wallet'
  },
  {
    name: 'OneKey',
    icon: '🔑',
    color: 'from-purple-500 to-purple-600',
    detect: () => !!window.$onekey?.ethereum,
    getProvider: () => window.$onekey?.ethereum || window.ethereum,
    installUrl: 'https://onekey.so/'
  },
  {
    name: 'Bitget Wallet',
    icon: '🟡',
    color: 'from-yellow-500 to-yellow-600',
    detect: () => window.bitkeep?.isBitKeep === true,
    getProvider: () => window.bitkeep || window.ethereum,
    installUrl: 'https://web3.bitget.com/'
  },
  {
    name: 'Trust Wallet',
    icon: '🔷',
    color: 'from-blue-600 to-blue-700',
    detect: () => window.ethereum?.isTrust === true,
    getProvider: () => window.ethereum,
    installUrl: 'https://trustwallet.com/'
  }
];

interface WalletConnectProps {
  required?: boolean;
  className?: string;
}

export const WalletConnect: React.FC<WalletConnectProps> = ({ 
  required = false,
  className = ''
}) => {
  const { 
    walletAddress, 
    walletType, 
    isVerified, 
    isConnecting, 
    error, 
    connectWallet, 
    disconnectWallet, 
    switchAccount 
  } = useWallet();
  
  const [showWalletList, setShowWalletList] = useState(false);
  const [installedWallets, setInstalledWallets] = useState<WalletInfo[]>([]);

  useEffect(() => {
    const detected = SUPPORTED_WALLETS.filter(wallet => wallet.detect());
    setInstalledWallets(detected);
  }, []);

  const openWalletInstall = (url: string) => {
    window.open(url, '_blank');
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {!walletAddress ? (
        <div>
          {installedWallets.length === 0 ? (
            <div className="text-center p-6 bg-slate-800/50 rounded-xl border border-slate-700">
              <p className="text-yellow-400 mb-4 flex items-center justify-center gap-2">
                <span>⚠️</span> No Web3 wallet detected
              </p>
              <div className="flex flex-wrap gap-3 justify-center">
                <button onClick={() => openWalletInstall('https://metamask.io/download/')} className="px-4 py-2 bg-orange-500/20 rounded-lg text-orange-400 text-sm hover:bg-orange-500/30 transition">🦊 Install MetaMask</button>
                <button onClick={() => openWalletInstall('https://rabby.io/')} className="px-4 py-2 bg-blue-500/20 rounded-lg text-blue-400 text-sm hover:bg-blue-500/30 transition">🐰 Install Rabby</button>
              </div>
            </div>
          ) : installedWallets.length === 1 ? (
            <button 
              onClick={() => connectWallet(installedWallets[0].getProvider(), installedWallets[0].name)} 
              disabled={isConnecting} 
              className={`w-full px-6 py-4 bg-gradient-to-r ${installedWallets[0].color} rounded-xl font-semibold flex items-center justify-center gap-3 hover:opacity-90 transition-all duration-300 disabled:opacity-50 shadow-lg`}
            >
              <span className="text-xl">{installedWallets[0].icon}</span>
              {isConnecting ? "Awaiting Signature..." : `Connect ${installedWallets[0].name}`}
            </button>
          ) : (
            <div>
              <button onClick={() => setShowWalletList(!showWalletList)} className="w-full px-6 py-4 bg-gradient-to-r from-purple-500 to-indigo-600 rounded-xl font-semibold flex items-center justify-center gap-3 hover:opacity-90 transition-all duration-300">
                <span>👛</span> Choose Wallet <span className="text-sm">{showWalletList ? '▲' : '▼'}</span>
              </button>
              {showWalletList && (
                <div className="mt-3 space-y-2 animate-fadeIn">
                  {installedWallets.map((wallet) => (
                    <button 
                      key={wallet.name} 
                      onClick={() => connectWallet(wallet.getProvider(), wallet.name)} 
                      className="w-full px-4 py-3 bg-slate-700 hover:bg-slate-600 rounded-lg flex items-center gap-3 transition-all duration-200"
                    >
                      <span className="text-xl">{wallet.icon}</span>
                      <span>{wallet.name}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          
          {isConnecting && (
            <div className="text-indigo-400 text-sm p-3 bg-indigo-500/10 rounded-lg border border-indigo-500/20 flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
              Please sign the message in your wallet to connect...
            </div>
          )}
        </div>
      ) : (
        // ✅ FIXED: Better alignment for connected state
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-green-500/10 border border-green-500/30 rounded-xl">
            <div className="flex items-center gap-3 flex-1 min-w-0">
              <div className="w-3 h-3 bg-green-400 rounded-full animate-pulse flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-green-400 text-sm font-medium truncate">
                  {walletType} Connected ✓
                </p>
                <code className="text-xs text-slate-400 block truncate">
                  {walletAddress?.substring(0, 10)}...{walletAddress?.substring(34)}
                </code>
              </div>
            </div>
            <div className="flex gap-2 flex-shrink-0">
              <button 
                onClick={switchAccount}
                disabled={isConnecting}
                className="px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 rounded-lg text-indigo-400 text-sm transition disabled:opacity-50 whitespace-nowrap"
              >
                {isConnecting ? "Switching..." : "Switch"}
              </button>
              <button 
                onClick={disconnectWallet} 
                className="px-3 py-1.5 bg-red-500/10 hover:bg-red-500/20 rounded-lg text-red-400 text-sm transition whitespace-nowrap"
              >
                Disconnect
              </button>
            </div>
          </div>
          {isVerified && walletAddress && (
            <p className="text-emerald-400 text-xs mt-1 flex items-center gap-2">
              ✓ Wallet verified: {walletAddress.substring(0, 10)}...{walletAddress.substring(34)}
            </p>
          )}
        </div>
      )}
      
      {error && (
        <div className="text-red-400 text-sm p-3 bg-red-500/10 rounded-lg border border-red-500/20">
          ❌ {error}
        </div>
      )}
      
      {required && !walletAddress && !isConnecting && (
        <div className="text-yellow-400 text-sm p-3 bg-yellow-500/10 rounded-lg border border-yellow-500/20 flex items-center gap-2">
          <span>⚠️</span> Please connect your wallet to upload files
        </div>
      )}
      
      <style>{`
        @keyframes fadeIn { from { opacity: 0; transform: translateY(-10px); } to { opacity: 1; transform: translateY(0); } }
        .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
      `}</style>
    </div>
  );
};