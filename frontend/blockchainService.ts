// frontend/blockchainService.ts
import { ethers } from 'ethers';

// ============================================
// CONTRACT CONFIGURATION
// ============================================
const CONTRACT_ADDRESS = "0x407B153F70ea0F631383cB6D39aB140f7FCBA0F4";
const RPC_URL = "https://ethereum-sepolia.publicnode.com";

// ============================================
// CONTRACT ABI (only what we need)
// ============================================
const CONTRACT_ABI = [
  "function verifyFile(bytes32 fileHash) view returns (bool isRegistered, address owner, uint256 timestamp)",
  "function getBackendWallet() view returns (address)"
];

// ============================================
// TYPE DEFINITIONS
// ============================================
export interface OnChainData {
  isRegistered: boolean;
  owner: string;
  timestamp: number;
  timestampDate: Date | null;
}

export interface TxDetails {
  exists: boolean;
  hash: string;
  from: string;
  to: string;
  blockNumber: number;
  status: 'success' | 'failed' | 'pending';
  timestamp: Date | null;
}

// ============================================
// FUNCTION 1: Verify File Hash (Calls your smart contract)
// ============================================
export async function verifyFileOnChain(fileHash: string): Promise<OnChainData> {
  try {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    
    // Format hash
    let cleanHash = fileHash;
    if (cleanHash.startsWith('0x')) {
      cleanHash = cleanHash.substring(2);
    }
    const bytes32Hash = `0x${cleanHash}`;
    
    // Call your smart contract
    const [isRegistered, owner, timestamp] = await contract.verifyFile(bytes32Hash);
    
    return {
      isRegistered,
      owner,
      timestamp: Number(timestamp),
      timestampDate: Number(timestamp) > 0 ? new Date(Number(timestamp) * 1000) : null
    };
  } catch (error) {
    console.error("Blockchain verification error:", error);
    return {
      isRegistered: false,
      owner: "",
      timestamp: 0,
      timestampDate: null
    };
  }
}

// ============================================
// FUNCTION 2: Get Transaction Details
// ============================================
export async function getTransactionDetails(txHash: string): Promise<TxDetails | null> {
  try {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    
    const tx = await provider.getTransaction(txHash);
    if (!tx) return null;
    
    const receipt = await provider.getTransactionReceipt(txHash);
    
    let timestamp: Date | null = null;
    if (tx.blockNumber) {
      const block = await provider.getBlock(tx.blockNumber);
      timestamp = block?.timestamp ? new Date(block.timestamp * 1000) : null;
    }
    
    return {
      exists: true,
      hash: tx.hash,
      from: tx.from,
      to: tx.to || 'Contract Creation',
      blockNumber: tx.blockNumber || 0,
      status: receipt?.status === 1 ? 'success' : receipt?.status === 0 ? 'failed' : 'pending',
      timestamp
    };
  } catch (error) {
    console.error("Error fetching transaction:", error);
    return null;
  }
}

// ============================================
// FUNCTION 3: Helpers
// ============================================
export function isTransactionHash(input: string): boolean {
  return /^0x[a-fA-F0-9]{64}$/.test(input);
}

export function isFileHash(input: string): boolean {
  const cleanInput = input.startsWith('0x') ? input.substring(2) : input;
  return /^[a-fA-F0-9]{64}$/.test(cleanInput);
}

export function normalizeFileHash(input: string): string {
  return input.startsWith('0x') ? input.substring(2) : input;
}