// frontend/src/context/WalletContext.tsx
import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { ethers } from 'ethers';
import { useAuth } from './AuthContext';

declare global {
  interface Window {
    ethereum?: any;
  }
}

interface WalletContextType {
  walletAddress: string | null;
  walletType: string | null;
  isVerified: boolean;
  isConnecting: boolean;
  error: string | null;
  connectWallet: (provider: any, walletName: string) => Promise<void>;
  disconnectWallet: () => void;
  switchAccount: () => Promise<void>;
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [walletType, setWalletType] = useState<string | null>(null);
  const [isVerified, setIsVerified] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Track previous user ID to detect user switches
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  const disconnectWallet = useCallback(() => {
    setWalletAddress(null);
    setWalletType(null);
    setIsVerified(false);
    localStorage.removeItem('wallet_address');
    localStorage.removeItem('wallet_type');
    localStorage.removeItem('wallet_verified');
    localStorage.removeItem('wallet_user_id');
  }, []);

  // ✅ Auto-disconnect wallet when user signs out or a different user logs in
  useEffect(() => {
    const currentUserId = user?.id ?? null;

    // Skip the very first render (undefined → initial value)
    if (prevUserIdRef.current === undefined) {
      prevUserIdRef.current = currentUserId;
      return;
    }

    // User signed out
    if (!currentUserId && prevUserIdRef.current) {
      console.log('🔌 User signed out — disconnecting wallet');
      disconnectWallet();
    }

    // Different user logged in
    if (currentUserId && prevUserIdRef.current && currentUserId !== prevUserIdRef.current) {
      console.log('🔌 Different user logged in — disconnecting previous wallet');
      disconnectWallet();
    }

    prevUserIdRef.current = currentUserId;
  }, [user, disconnectWallet]);

  // Load saved connection from localStorage on app start — but ONLY if it belongs to the current user
  useEffect(() => {
    if (!user) return; // Don't restore wallet if no user is logged in

    const savedAddress = localStorage.getItem('wallet_address');
    const savedType = localStorage.getItem('wallet_type');
    const savedVerified = localStorage.getItem('wallet_verified');
    const savedUserId = localStorage.getItem('wallet_user_id');

    // Only restore if the saved wallet belongs to the current user
    if (savedAddress && savedType && savedVerified === 'true' && savedUserId === user.id) {
      setWalletAddress(savedAddress);
      setWalletType(savedType);
      setIsVerified(true);
    } else if (savedAddress && savedUserId !== user.id) {
      // Stale wallet from a different user — clean it up
      disconnectWallet();
    }
  }, [user, disconnectWallet]);

  // Save to localStorage whenever connection changes (include user ID)
  useEffect(() => {
    if (walletAddress && isVerified && user) {
      localStorage.setItem('wallet_address', walletAddress);
      localStorage.setItem('wallet_type', walletType || '');
      localStorage.setItem('wallet_verified', 'true');
      localStorage.setItem('wallet_user_id', user.id); // ✅ Scope to user
    }
  }, [walletAddress, walletType, isVerified, user]);

  // Listen for account changes in MetaMask
  useEffect(() => {
    if (!window.ethereum) return;

    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length === 0) {
        disconnectWallet();
      } else if (walletAddress && accounts[0] !== walletAddress) {
        setWalletAddress(accounts[0]);
      }
    };

    window.ethereum.on('accountsChanged', handleAccountsChanged);
    return () => window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
  }, [walletAddress, disconnectWallet]);

  const verifyWallet = async (address: string, walletName: string, provider: any): Promise<boolean> => {
    const ethersProvider = new ethers.BrowserProvider(provider);
    const signer = await ethersProvider.getSigner();
    const message = `Sign this message to verify ownership of wallet ${address} for BlockAuth at ${Date.now()}`;
    const signature = await signer.signMessage(message);

    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3001';
    const token = localStorage.getItem('auth_token');

    const response = await fetch(`${apiUrl}/api/wallet/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({ address, signature, message, walletType: walletName })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Verification failed");
    return true;
  };

  const connectWallet = useCallback(async (provider: any, walletName: string) => {
    setIsConnecting(true);
    setError(null);

    try {
      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      const address = accounts[0];

      await verifyWallet(address, walletName, provider);

      setWalletAddress(address);
      setWalletType(walletName);
      setIsVerified(true);
    } catch (err: any) {
      setError(err.message || "Failed to connect");
    } finally {
      setIsConnecting(false);
    }
  }, []);

  const switchAccount = useCallback(async () => {
    if (!window.ethereum) return;
    setIsConnecting(true);
    try {
      await window.ethereum.request({
        method: 'wallet_requestPermissions',
        params: [{ eth_accounts: {} }]
      });
      const provider = new ethers.BrowserProvider(window.ethereum);
      const accounts = await provider.listAccounts();
      if (accounts.length > 0) {
        const newAddress = accounts[0].address;
        await verifyWallet(newAddress, walletType || 'MetaMask', window.ethereum);
        setWalletAddress(newAddress);
        setIsVerified(true);
      }
    } catch (err: any) {
      setError(err.message || "Failed to switch account");
    } finally {
      setIsConnecting(false);
    }
  }, [walletType]);

  return (
    <WalletContext.Provider value={{
      walletAddress,
      walletType,
      isVerified,
      isConnecting,
      error,
      connectWallet,
      disconnectWallet,
      switchAccount
    }}>
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
};