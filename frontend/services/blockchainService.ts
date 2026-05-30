// frontend/services/blockchainService.ts
import { ethers } from 'ethers';

const CONTRACT_ADDRESS = "0x407B153F70ea0F631383cB6D39aB140f7FCBA0F4";
const RPC_URL = "https://ethereum-sepolia.publicnode.com";

const CONTRACT_ABI = [
  "function verifyFile(bytes32 fileHash) view returns (bool isRegistered, address owner, uint256 timestamp)",
  "function getBackendWallet() view returns (address)"
];

export interface OnChainData {
  isRegistered: boolean;
  owner: string;
  timestamp: number;
  timestampDate: Date | null;
}

export async function verifyFileOnChain(fileHash: string): Promise<OnChainData> {
  try {
    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    let cleanHash = fileHash.startsWith('0x') ? fileHash.substring(2) : fileHash;
    const bytes32Hash = `0x${cleanHash}`;
    const [isRegistered, owner, timestamp] = await contract.verifyFile(bytes32Hash);
    return { isRegistered, owner, timestamp: Number(timestamp), timestampDate: Number(timestamp) > 0 ? new Date(Number(timestamp) * 1000) : null };
  } catch (error) {
    console.error("Blockchain verification error:", error);
    return { isRegistered: false, owner: "", timestamp: 0, timestampDate: null };
  }
}

export function isFileHash(input: string): boolean {
  const cleanInput = input.startsWith('0x') ? input.substring(2) : input;
  return /^[a-fA-F0-9]{64}$/.test(cleanInput);
}

export function normalizeFileHash(input: string): string {
  return input.startsWith('0x') ? input.substring(2) : input;
}