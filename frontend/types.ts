
// ============================================================================
// BLOCKAUTH TYPES - COMPREHENSIVE TYPE DEFINITIONS
// ============================================================================

// ============================================================================
// 1. ENVIRONMENT & CONFIGURATION
// ============================================================================

export interface EnvConfig {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_ANON_KEY: string;
  VITE_API_URL: string;
  VITE_BLOCKCHAIN_RPC_URL?: string;
  VITE_CONTRACT_ADDRESS?: string;
}

// ============================================================================
// 2. AUTHENTICATION TYPES
// ============================================================================

export interface AuthUser {
  id: string;
  email: string;
  username?: string;
  created_at?: string;
  last_sign_in_at?: string;
  user_metadata?: {
    username?: string;
    avatar_url?: string;
    full_name?: string;
  };
  app_metadata?: {
    provider?: string;
    providers?: string[];
  };
}

export interface AuthSession {
  access_token: string;
  refresh_token: string;
  expires_in?: number;
  expires_at?: number;
  token_type?: string;
  user?: AuthUser;
}

export interface AuthResponse {
  user: AuthUser | null;
  session: AuthSession | null;
  error: Error | null;
}

export interface AuthState {
  user: AuthUser | null;
  session: AuthSession | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

// ============================================================================
// 3. USER TYPES (Enhanced from your original)
// ============================================================================

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  walletAddress: string;
  avatarUrl?: string;
  plan: UserPlan;
  created_at?: string;
  updated_at?: string;
  totalUploads?: number;
  verifiedCount?: number;
  storageUsed?: number;
  storageLimit?: number;
}

export type UserPlan = 'Free' | 'Pro' | 'Enterprise';

export interface UserStats {
  totalFiles: number;
  verifiedFiles: number;
  pendingFiles: number;
  totalStorage: number;
  usedStorage: number;
  savedGas?: string;
  lastUpload?: string;
}

// ============================================================================
// 4. FILE & METADATA TYPES (Enhanced from your original FileItem)
// ============================================================================

export interface FileItem {
  id: string;
  name: string;
  type: string;
  size: string; // Formatted size (e.g., "2.5 MB")
  sizeBytes?: number; // Raw size in bytes
  uploadedAt: string; // ISO date string
  hash: string; // SHA-256 hash
  status: FileStatus;
  txHash?: string;
  publicUrl?: string;
  storagePath?: string;
  mimeType?: string;
  gasUsed?: string;
  blockchain_status?: BlockchainStatus;
  wallet_address?: string;
}

export type FileStatus = 'verified' | 'pending' | 'failed' | 'processing' | 'rejected';

export type BlockchainStatus = 'confirmed' | 'pending' | 'failed' | 'not_found';

export interface FileMetadata {
  id: number | string;
  user_id: string;
  file_name: string;
  file_hash: string;
  wallet_address: string;
  storage_path: string;
  public_url: string;
  tx_hash: string | null;
  file_size: number;
  mime_type: string;
  gas_used: string | null;
  blockchain_status: BlockchainStatus;
  created_at: string;
  updated_at: string;
  
  // 4-Pillar Fraud Detection Fields
  phash?: string;           // Perceptual hash
  dhash?: string;           // Difference hash
  histogram?: string;       // Color histogram
  mirror_phash?: string;    // Mirror pHash
  mirror_dhash?: string;    // Mirror dHash
  quadrants?: {              // Quadrant hashes
    tl: string; tr: string; bl: string; br: string;
  };
  width?: number;           // Image width
  height?: number;          // Image height
  fraud_checked?: boolean;  // Was fraud check performed?
  fraud_passed?: boolean;   // Did it pass fraud check?
    entropy?: number;          
}

export interface DocumentMetadata {
  id: number | string;
  user_id: string;
  file_name: string;
  file_hash: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  public_url: string;
  wallet_address: string;
  tx_hash?: string | null;
  blockchain_status: BlockchainStatus;
  status?: string;
  word_count?: number;
  unique_words?: number;
  sentence_count?: number;
  fuzzy_hash?: string;
  text?: string;
  fraud_checked?: boolean;
  fraud_passed?: boolean;
  fraud_similarity?: number;
  created_at: string;
  updated_at?: string;
  mime_type?: string;
}

// ============================================================================
// 5. API RESPONSE TYPES
// ============================================================================

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  count?: number;
  timestamp?: string;
}

export interface UploadResponse {
  success: boolean;
  fraudDetected?: boolean;
  reasons?: string[];
  similarities?: {
    phash?: number;
    dhash?: number;
    histogram?: number;
    mirror?: number;
    maxQuadrant?: number;
  };
  data?: {
    fileId: string;
    fileHash: string;
    txHash: string;
    publicUrl: string;
    processingTime?: string;
  };
}

export interface VerifyResponse {
  success: boolean;
  verified: boolean;
  details: {
    database: {
      exists: boolean;
      fileName?: string;
      uploadedAt?: string;
      walletAddress?: string;
    };
    blockchain: {
      isRegistered: boolean;
      owner?: string;
      timestamp?: string;
      registeredAt?: string | null;
    };
  };
}

// ============================================================================
// 6. VERIFICATION TYPES (Enhanced from your VerificationStatus enum)
// ============================================================================

export enum VerificationStatus {
  Idle = 'idle',
  Verifying = 'verifying',
  Verified = 'verified',
  NotVerified = 'not_verified',
  Failed = 'failed',
  Processing = 'processing'
}

export interface VerificationResult {
  status: VerificationStatus;
  isVerified: boolean;
  timestamp?: Date;
  blockNumber?: number;
  transactionHash?: string;
  owner?: string;
  error?: string;
}

export interface VerificationLog {
  id: string;
  file_hash: string;
  is_verified: boolean;
  verified_by: string;
  blockchain_timestamp?: number;
  verification_method: string;
  verified_at: string;
}

// ============================================================================
// 7. 4-PILLAR FRAUD DETECTION TYPES
// ============================================================================

export interface FraudDetectionResult {
  isFraud: boolean;
  reasons: string[];
  similarities: {
    phash?: number;
    dhash?: number;
    histogram?: number;
    mirror?: number;
    maxQuadrant?: number;
    quadrants?: {
      tl: number;
      tr: number;
      bl: number;
      br: number;
    };
  };
  thresholds?: {
    phash: number;
    dhash: number;
    histogram: number;
    mirror: number;
    quadrant: number;
  };
}

export interface QuadrantHashes {
  tl: string; // Top-Left
  tr: string; // Top-Right
  bl: string; // Bottom-Left
  br: string; // Bottom-Right
}

export interface PerceptualHashes {
  phash: string;
  dhash: string;
  histogram: string;
  mirror_phash: string;
  mirror_dhash: string;
  quadrants: QuadrantHashes;
}

// ============================================================================
// 8. BLOCKCHAIN TYPES
// ============================================================================

export interface BlockchainTransaction {
  hash: string;
  blockNumber: number;
  gasUsed: string;
  from: string;
  to: string;
  timestamp?: number;
  status?: 'success' | 'failed' | 'pending';
}

export interface ContractInfo {
  address: string;
  network: string;
  chainId: number;
  deployed: boolean;
  backendWallet?: string;
}

export interface WalletInfo {
  address: string;
  balance: string;
  network?: string;
  isConnected: boolean;
}

// ============================================================================
// 9. DASHBOARD & UI TYPES
// ============================================================================

export interface DashboardStats {
  totalFiles: number;
  verifiedFiles: number;
  protectedFiles: number;
  pendingFiles: number;
  totalStorage: string;
  savedGas?: string;
  recentActivity: ActivityItem[];
}

export interface ActivityItem {
  id: string;
  type: 'upload' | 'verify' | 'fraud_detected' | 'blockchain' | 'share';
  description: string;
  timestamp: string;
  status?: 'success' | 'failed' | 'pending';
  metadata?: any;
}

export interface Notification {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  action?: {
    label: string;
    handler: () => void;
  };
}

// ============================================================================
// 10. FORM TYPES
// ============================================================================

export interface LoginFormData {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterFormData {
  email: string;
  password: string;
  confirmPassword: string;
  username?: string;
  acceptTerms?: boolean;
}

export interface UploadFormData {
  file: File | null;
  notes?: string;
  isPublic?: boolean;
}

export interface FormErrors {
  [key: string]: string | undefined;
}

// ============================================================================
// 11. PAGINATION & FILTER TYPES
// ============================================================================

export interface PaginationParams {
  page: number;
  limit: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface FileFilterOptions {
  status?: FileStatus | 'all';
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  type?: string;
}

// ============================================================================
// 12. ERROR TYPES
// ============================================================================

export interface AppError {
  code?: string;
  message: string;
  details?: any;
  timestamp?: string;
  fatal?: boolean;
}

export type ErrorSeverity = 'low' | 'medium' | 'high' | 'critical';



// ============================================================================
// 13. EXPORT ALL TYPES
// ============================================================================

export type {
  // Re-export for convenience
};