// frontend/src/types.ts
// ============================================================================
// BLOCKAUTH - TYPE DEFINITIONS (FIXED BOOLEAN ISSUES + NAVBAR TYPES)
// ============================================================================

import React from 'react'; // ADD THIS LINE AT THE TOP

// ============================================================================
// 1. CORE CONSTANTS & ENUMS
// ============================================================================

export const BLOCKCHAIN = {
  NETWORK: 'Sepolia' as const,
  CHAIN_ID: 11155111 as const,
  CONTRACT_ADDRESS: '0x92f4Fe57bC9e418eEB15A0112a130c9C17C164f9' as const,
  RPC_URL: 'https://sepolia.infura.io/v3/5a594345f1d848cd92133221469f00e1' as const,
} as const;

export const UPLOAD_CONSTRAINTS = {
  MAX_FILE_SIZE: 50 * 1024 * 1024,
  ALLOWED_MIME_TYPES: [
    'image/jpeg',
    'image/png',
    'image/gif',
    'application/pdf',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ] as const,
} as const;

export const ROUTES = {
  HOME: '/',
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  VERIFY: '/verify',
} as const;

export const API_ENDPOINTS = {
  UPLOAD: '/api/upload',
  FILES: '/api/files',
  VERIFY: '/api/verify',
  HEALTH: '/api/health',
} as const;

export enum BlockchainStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  FAILED = 'failed',
  VERIFIED = 'verified'
}

export enum LoadingState {
  IDLE = 'idle',
  LOADING = 'loading',
  SUCCESS = 'success',
  ERROR = 'error'
}

// ============================================================================
// 2. UTILITY TYPE GUARDS & VALIDATORS
// ============================================================================

export function isEthereumAddress(address: string): address is `0x${string}` {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

export function isSha256Hash(hash: string): hash is `0x${string}` {
  return /^0x[a-fA-F0-9]{64}$/.test(hash);
}

export function isTransactionHash(hash: string): hash is `0x${string}` {
  return /^0x[a-fA-F0-9]{64}$/.test(hash);
}

export function normalizeTimestamp(timestamp: bigint | string | number | null | undefined): Date | null {
  if (timestamp === null || timestamp === undefined) return null;
  
  try {
    const timestampNum = typeof timestamp === 'bigint' 
      ? Number(timestamp) 
      : typeof timestamp === 'string' 
        ? parseInt(timestamp) 
        : timestamp;
    
    const timestampMs = timestampNum < 1e12 ? timestampNum * 1000 : timestampNum;
    return new Date(timestampMs);
  } catch {
    return null;
  }
}

// ============================================================================
// 3. AUTHENTICATION TYPES
// ============================================================================

// In src/types.ts - Update the AuthUser interface:
export interface AuthUser {
  id: string;
  email: string;
  name?: string; // Make it optional
  created_at?: string;
}

export interface AuthResponse {
  user: AuthUser | null;
  session: {
    access_token: string;
    refresh_token: string;
  } | null;
  error: Error | null;
}

// ============================================================================
// 4. BLOCKCHAIN / SMART CONTRACT TYPES
// ============================================================================

export interface FileRecord {
  owner: string;
  timestamp: bigint;
}

export interface BlockchainVerification {
  isRegistered: boolean;
  owner: string | null;
  timestamp: bigint | null;
}

export interface BlockchainTransaction {
  hash: string;
  from: string;
  to: string;
  timestamp?: number;
  gasUsed?: string;
  status?: 0 | 1;
}

// ============================================================================
// 5. FILE METADATA (CANONICAL TYPE)
// ============================================================================

export interface FileMetadata {
  id?: number;
  user_id: string;
  file_name: string;
  file_hash: string;
  wallet_address: string;
  storage_path: string;
  public_url: string;
  file_size: number;
  mime_type: string;
  
  tx_hash?: string | null;
  gas_used?: string | null;
  blockchain_status?: BlockchainStatus;
  
  created_at?: string;
  updated_at?: string;
  
  blockchain?: BlockchainVerification;
}

// ============================================================================
// 6. API & COMMUNICATION TYPES
// ============================================================================

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  count?: number;
}

export interface FileUploadRequest {
  file: File;
  walletAddress: string;
}

export interface FileUploadResponse {
  success: boolean;
  data?: {
    fileId: string;
    fileHash: string;
    txHash: string;
    publicUrl: string;
    storagePath: string;
    gasUsed: string;
    timestamp: string;
    processingTime: string;
  };
  error?: string;
}

export interface VerificationRequest {
  fileHash: string;
}

export interface VerificationResponse {
  verified: boolean;
  details: {
    database: {
      exists: boolean;
      record?: {
        fileName: string;
        uploadedAt: string;
        walletAddress: string;
      };
    };
    blockchain: {
      isRegistered: boolean;
      owner: string;
      timestamp: string;
      registeredAt: string | null;
      error: string | null;
    };
    match: boolean;
  };
}

export interface HealthCheckResponse {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  uptime: number;
  services: {
    backend: { status: string };
    supabase: { 
      status: string; 
      error?: string; 
      tableExists?: boolean;
    };
    blockchain: {
      status: string;
      network?: string;
      chainId?: bigint;
      blockNumber?: number;
      wallet?: {
        address: string;
        balance: string;
      };
      contract?: {
        address: string;
        deployed: boolean;
      };
      error?: string;
    };
  };
}

// ============================================================================
// 7. WALLET CONNECTION TYPES
// ============================================================================

export interface WalletState {
  address: string | null;
  isConnected: boolean;
  chainId: number | null;
  balance: string | null;
  error: string | null;
}

export interface EthereumProvider {
  request: (args: { method: string; params?: any[] }) => Promise<any>;
  on: (event: string, callback: (...args: any[]) => void) => void;
  removeListener: (event: string, callback: (...args: any[]) => void) => void;
}

export interface NetworkInfo {
  chainId: number;
  name: string;
  isSupported: boolean;
}

export interface WalletConnectResult {
  success: boolean;
  walletState?: WalletState;
  error?: string;
}

// ============================================================================
// 8. UI & DASHBOARD TYPES (FIXED BOOLEAN DEFINITIONS)
// ============================================================================

export interface FileCardData {
  file: FileMetadata;
  blockchain: {
    isRegistered: boolean;
    owner: string | null;
    timestamp: bigint | null;
    verified: boolean;
    error?: string;
    normalizedDate?: Date | null;
  };
  uiState: {
    status: BlockchainStatus;
    isLoading: boolean;
    isVerified: boolean;
  };
}

export interface DashboardState {
  files: FileCardData[];
  isLoading: boolean;
  error: string | null;
  lastUpdated: string | null;
}

// ============================================================================
// 9. ERROR & STATE MANAGEMENT TYPES
// ============================================================================

export interface AppError {
  type: 'auth' | 'wallet' | 'upload' | 'blockchain' | 'network' | 'database';
  message: string;
  details?: any;
  timestamp: string;
}

export interface ApiState<T = any> {
  data: T | null;
  loading: boolean;
  error: string | null;
  timestamp: string | null;
}

export interface LoadingWrapper<T> {
  data: T | null;
  state: LoadingState;
  error: string | null;
}

// ============================================================================
// 10. ENVIRONMENT & CONFIGURATION
// ============================================================================

export interface EnvConfig {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_ANON_KEY: string;
  VITE_API_URL: string;
  VITE_BLOCKCHAIN_RPC_URL: string;
  VITE_CONTRACT_ADDRESS: string;
}

// ============================================================================
// 11. NAVBAR & UI COMPONENT TYPES
// ============================================================================

export interface NavItem {
  path: string;
  label: string;
  icon: React.ReactNode;
  requiresAuth: boolean;
}

export interface NavbarProps {
  userEmail?: string | null;
  onAuthStateChange?: (isAuthenticated: boolean) => void;
}

export interface ThemeColors {
  bgDark: string;
  bgGlass: string;
  borderGlass: string;
  neonCyan: string;
  neonViolet: string;
  neonPink: string;
  neonGreen: string;
  textPrimary: string;
  textSecondary: string;
  textDim: string;
}

export interface ThemeShadows {
  neonCyan: string;
  neonViolet: string;
  glass: string;
  innerGlow: string;
}

export interface ThemeGradients {
  bgVertical: string;
  bgHorizontal: string;
  neonBorder: string;
  glassPanel: string;
}

// ============================================================================
// 12. APP CONTEXT & TOAST TYPES
// ============================================================================

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration: number;
}

export interface ToastContextType {
  toasts: Toast[];
  addToast: (message: string, type?: Toast['type'], duration?: number) => void;
  removeToast: (id: string) => void;
}

export interface AppState {
  isLoading: boolean;
  error: string | null;
  user: AuthUser | null;
  wallet: WalletState;
}

export interface AppContextType {
  state: AppState;
  clearError: () => void;
  setLoading: (loading: boolean) => void;
  setUser: (user: AuthUser | null) => void;
  setWallet: (wallet: WalletState) => void;
}

// ============================================================================
// 13. TYPE ALIASES & UTILITY TYPES
// ============================================================================

export type Optional<T> = T | null | undefined;
export type Nullable<T> = T | null;
export type PartialWithRequired<T, K extends keyof T> = Partial<T> & Pick<T, K>;
export type ApiFunction<T = any> = (...args: any[]) => Promise<ApiState<T>>;

// ============================================================================
// 14. HELPER FUNCTIONS (SIMPLIFIED VERSION)
// ============================================================================

export function createFileCardData(file: FileMetadata): FileCardData {
  const blockchain = file.blockchain;
  
  const isRegistered = blockchain?.isRegistered ?? false;
  const owner = blockchain?.owner ?? null;
  const timestamp = blockchain?.timestamp ?? null;
  
  const isVerified = blockchain?.isRegistered === true && 
    blockchain.owner?.toLowerCase() === file.wallet_address.toLowerCase();
  
  const normalizedDate = timestamp ? normalizeTimestamp(timestamp) : null;
  
  let status = file.blockchain_status || BlockchainStatus.PENDING;
  if (isVerified && isRegistered) {
    status = BlockchainStatus.VERIFIED;
  }
  
  return {
    file,
    blockchain: {
      isRegistered,
      owner,
      timestamp,
      verified: isVerified,
      normalizedDate
    },
    uiState: {
      status,
      isLoading: false,
      isVerified: isVerified
    }
  };
}

export function validateFileUpload(file: File): { valid: boolean; error?: string } {
  const allowedTypes: string[] = [...UPLOAD_CONSTRAINTS.ALLOWED_MIME_TYPES];
  
  if (file.size > UPLOAD_CONSTRAINTS.MAX_FILE_SIZE) {
    return {
      valid: false,
      error: `File too large. Maximum size is ${UPLOAD_CONSTRAINTS.MAX_FILE_SIZE / 1024 / 1024}MB`
    };
  }
  
  if (!allowedTypes.includes(file.type)) {
    return {
      valid: false,
      error: `File type not allowed. Allowed types: ${allowedTypes.join(', ')}`
    };
  }
  
  return { valid: true };
}

export function isFileVerified(file: FileMetadata): boolean {
  const blockchain = file.blockchain;
  return blockchain?.isRegistered === true && 
    blockchain.owner?.toLowerCase() === file.wallet_address.toLowerCase();
}

export function getFileStatus(file: FileMetadata): BlockchainStatus {
  if (isFileVerified(file)) return BlockchainStatus.VERIFIED;
  return file.blockchain_status || BlockchainStatus.PENDING;
}