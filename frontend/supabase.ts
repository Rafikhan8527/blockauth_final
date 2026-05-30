 



// frontend/src/supabase.ts
// ============================================================================
// SUPABASE CLIENT CONFIGURATION (UPGRADED VERSION)
// ============================================================================

import { createClient } from '@supabase/supabase-js';
import type {
  AuthUser,
  AuthResponse,
  FileMetadata,
  DocumentMetadata,
  BlockchainStatus,
  ApiResponse,
  EnvConfig,
  // WalletState
} from './types';

// ============================================================================
// 1. ENVIRONMENT VALIDATION
// ============================================================================

const requiredEnvVars = [
  'VITE_SUPABASE_URL',
  'VITE_SUPABASE_ANON_KEY',
  'VITE_API_URL'
] as const;

// Validate environment variables at module load
for (const envVar of requiredEnvVars) {
  const envValue = import.meta.env[envVar];
  if (!envValue || envValue.trim() === '') {
    console.error(`❌ Missing or empty required environment variable: ${envVar}`);
    throw new Error(`Missing environment variable: ${envVar}`);
  }
}

// Type-safe environment configuration
export const envConfig: EnvConfig = {
  VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL as string,
  VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY as string,
  VITE_API_URL: import.meta.env.VITE_API_URL as string,
  VITE_BLOCKCHAIN_RPC_URL: import.meta.env.VITE_BLOCKCHAIN_RPC_URL as string,
  VITE_CONTRACT_ADDRESS: import.meta.env.VITE_CONTRACT_ADDRESS as string
};

// ============================================================================
// 2. SUPABASE CLIENT INITIALIZATION
// ============================================================================

export const supabase = createClient(
  envConfig.VITE_SUPABASE_URL,
  envConfig.VITE_SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
      storage: window.localStorage,
      storageKey: 'blockauth-session'
    },
    global: {
      headers: {
        'x-application-name': 'BlockAuth-FYP'
      }
    },
    db: {
      schema: 'public'
    }
  }
);

// ============================================================================
// 3. CACHE FOR USER DATA (Performance Optimization)
// ============================================================================

let cachedUserId: string | null = null;
let lastUserFetch: number = 0;
const USER_CACHE_TTL = 5000; // 5 seconds cache

/**
 * Get user ID with caching to reduce API calls
 */
async function getCachedUserId(): Promise<string | null> {
  const now = Date.now();
  
  // Return cached user ID if within TTL
  if (cachedUserId && (now - lastUserFetch) < USER_CACHE_TTL) {
    return cachedUserId;
  }
  
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    
    if (error || !user?.id) {
      cachedUserId = null;
      return null;
    }
    
    cachedUserId = user.id;
    lastUserFetch = now;
    return user.id;
  } catch {
    cachedUserId = null;
    return null;
  }
}

// ============================================================================
// 4. HELPER FUNCTIONS
// ============================================================================

/**
 * Normalize timestamp from blockchain (bigint) or Supabase (string) to Date
 */
function normalizeTimestamp(timestamp: bigint | string | number | null | undefined): Date | null {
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
// 5. AUTHENTICATION SERVICE
// ============================================================================

export const authService = {
  async signIn(email: string, password: string): Promise<AuthResponse> {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;

      // Clear cache on new sign in
      cachedUserId = data.user?.id || null;
      lastUserFetch = Date.now();

      return {
        user: data.user ? {
          id: data.user.id,
          email: data.user.email || '',
          created_at: data.user.created_at
        } : null,
        session: data.session ? {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token
        } : null,
        error: null
      };
    } catch (error) {
      console.error('Sign in error:', error);
      return {
        user: null,
        session: null,
        error: error as Error
      };
    }
  },

  async signUp(email: string, password: string): Promise<AuthResponse> {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            app_metadata: { provider: 'email' }
          }
        }
      });

      if (error) throw error;

      return {
        user: data.user ? {
          id: data.user.id,
          email: data.user.email || '',
          created_at: data.user.created_at
        } : null,
        session: data.session ? {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token
        } : null,
        error: null
      };
    } catch (error) {
      console.error('Sign up error:', error);
      return {
        user: null,
        session: null,
        error: error as Error
      };
    }
  },

  async signOut(): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      
      // Clear cache on sign out
      cachedUserId = null;
      lastUserFetch = 0;
      
      return { success: true };
    } catch (error) {
      console.error('Sign out error:', error);
      return { 
        success: false, 
        error: (error as Error).message 
      };
    }
  },

  async getSession(): Promise<{
    user: AuthUser | null;
    session: { access_token: string; refresh_token: string } | null;
    error?: string;
  }> {
    try {
      const { data: { session }, error } = await supabase.auth.getSession();
      
      if (error) throw error;

      if (!session?.user) {
        return { user: null, session: null };
      }

      return {
        user: {
          id: session.user.id,
          email: session.user.email || '',
          created_at: session.user.created_at
        },
        session: session ? {
          access_token: session.access_token,
          refresh_token: session.refresh_token
        } : null
      };
    } catch (error) {
      console.error('Get session error:', error);
      return { 
        user: null, 
        session: null, 
        error: (error as Error).message 
      };
    }
  },

  onAuthStateChange(
    callback: (event: 'SIGNED_IN' | 'SIGNED_OUT' | 'USER_UPDATED', user: AuthUser | null) => void
  ) {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        const user = session?.user ? {
          id: session.user.id,
          email: session.user.email || '',
          created_at: session.user.created_at
        } : null;
        
        // Clear cache on auth state changes
        cachedUserId = user?.id || null;
        lastUserFetch = user ? Date.now() : 0;
        
        let mappedEvent: 'SIGNED_IN' | 'SIGNED_OUT' | 'USER_UPDATED';
        switch (event) {
          case 'SIGNED_IN':
          case 'TOKEN_REFRESHED':
            mappedEvent = 'SIGNED_IN';
            break;
          case 'SIGNED_OUT':
            mappedEvent = 'SIGNED_OUT';
            break;
          default:
            mappedEvent = 'USER_UPDATED';
        }
        
        callback(mappedEvent, user);
      }
    );

    return subscription.unsubscribe;
  }
};

// ============================================================================
// 6. FILE MANAGEMENT SERVICE (IMPROVED ERROR HANDLING)
// ============================================================================

export const fileService = {
  async getUserFiles(): Promise<ApiResponse<FileMetadata[]>> {
    try {
      const userId = await getCachedUserId();
      
      if (!userId) {
        return {
          success: false,
          error: 'Not authenticated'
        };
      }

      const { data, error } = await supabase
        .from('files')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        // Handle specific Supabase errors
        if (error.code === 'PGRST301') {
          return {
            success: false,
            error: 'Database connection error'
          };
        }
        throw error;
      }

      const files: FileMetadata[] = (data || []).map((row: any) => ({
        id: row.id,
        user_id: row.user_id,
        file_name: row.file_name,
        file_hash: row.file_hash,
        wallet_address: row.wallet_address,
        storage_path: row.storage_path,
        public_url: row.public_url,
        file_size: row.file_size,
        mime_type: row.mime_type,
        tx_hash: row.tx_hash || null,
        gas_used: row.gas_used || null,
        blockchain_status: (row.blockchain_status as BlockchainStatus) || 'pending',
        created_at: row.created_at,
        updated_at: row.updated_at
      }));

      return {
        success: true,
        data: files,
        count: files.length
      };
    } catch (error) {
      console.error('Get user files error:', error);
      return {
        success: false,
        error: (error as Error).message
      };
    }
  },

  async getUserDocuments(): Promise<ApiResponse<DocumentMetadata[]>> {
    try {
      const userId = await getCachedUserId();
      if (!userId) {
        return { success: false, error: 'Not authenticated' };
      }

      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        if (error.code === 'PGRST301') {
          return { success: false, error: 'Database connection error' };
        }
        throw error;
      }

      const docs: DocumentMetadata[] = (data || []).map((row: any) => ({
        id: row.id,
        user_id: row.user_id,
        file_name: row.file_name,
        file_hash: row.file_hash,
        file_type: row.file_type || 'doc',
        file_size: row.file_size,
        storage_path: row.storage_path,
        public_url: row.public_url,
        wallet_address: row.wallet_address || '',
        tx_hash: row.tx_hash || null,
        blockchain_status: (row.blockchain_status as BlockchainStatus) || 'pending',
        status: row.status || 'verified',
        word_count: row.word_count,
        unique_words: row.unique_words,
        sentence_count: row.sentence_count,
        fuzzy_hash: row.fuzzy_hash,
        fraud_checked: row.fraud_checked,
        fraud_passed: row.fraud_passed,
        fraud_similarity: row.fraud_similarity,
        created_at: row.created_at,
        updated_at: row.updated_at,
        mime_type: row.mime_type || row.file_type,
      }));

      return { success: true, data: docs, count: docs.length };
    } catch (error) {
      console.error('Get user documents error:', error);
      return { success: false, error: (error as Error).message };
    }
  },

  async getFileByHash(fileHash: string): Promise<ApiResponse<FileMetadata>> {
    try {
      const userId = await getCachedUserId();
      
      if (!userId) {
        return {
          success: false,
          error: 'Not authenticated'
        };
      }

      const { data, error } = await supabase
        .from('files')
        .select('*')
        .eq('file_hash', fileHash)
        .eq('user_id', userId)
        .maybeSingle(); // Use maybeSingle instead of single

      if (error) {
        return {
          success: false,
          error: (error as Error).message
        };
      }

      if (!data) {
        return {
          success: false,
          error: 'File not found'
        };
      }

      const file: FileMetadata = {
        id: data.id,
        user_id: data.user_id,
        file_name: data.file_name,
        file_hash: data.file_hash,
        wallet_address: data.wallet_address,
        storage_path: data.storage_path,
        public_url: data.public_url,
        file_size: data.file_size,
        mime_type: data.mime_type,
        tx_hash: data.tx_hash || null,
        gas_used: data.gas_used || null,
        blockchain_status: (data.blockchain_status as BlockchainStatus) || 'pending',
        created_at: data.created_at,
        updated_at: data.updated_at
      };

      return {
        success: true,
        data: file
      };
    } catch (error) {
      console.error('Get file by hash error:', error);
      return {
        success: false,
        error: (error as Error).message
      };
    }
  },

  async updateFileMetadata(
    fileId: number,
    updates: {
      tx_hash?: string;
      gas_used?: string;
      blockchain_status?: BlockchainStatus;
    }
  ): Promise<ApiResponse> {
    try {
      const userId = await getCachedUserId();
      
      if (!userId) {
        return {
          success: false,
          error: 'Not authenticated'
        };
      }

      const { error } = await supabase
        .from('files')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', fileId)
        .eq('user_id', userId);

      if (error) {
        if (error.code === 'PGRST116') {
          return {
            success: false,
            error: 'File not found or unauthorized'
          };
        }
        throw error;
      }

      return { success: true };
    } catch (error) {
      console.error('Update file metadata error:', error);
      return {
        success: false,
        error: (error as Error).message
      };
    }
  },

  async fileExists(fileHash: string): Promise<{ exists: boolean; ownerId?: string }> {
    try {
      const { data, error } = await supabase
        .from('files')
        .select('user_id')
        .eq('file_hash', fileHash)
        .maybeSingle();

      if (error) {
        console.error('File exists check error:', error);
        return { exists: false };
      }

      return {
        exists: !!data,
        ownerId: data?.user_id
      };
    } catch (error) {
      console.error('File exists check error:', error);
      return { exists: false };
    }
  }
};

// ============================================================================
// 7. STORAGE SERVICE
// ============================================================================

export const storageService = {
  async uploadFile(
    file: File,
    userId: string
  ): Promise<{ 
    success: boolean; 
    data?: { storagePath: string; publicUrl: string }; 
    error?: string 
  }> {
    try {
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const storagePath = `users/${userId}/${Date.now()}_${sanitizedName}`;

      const { error: uploadError } = await supabase.storage
        .from('files')
        .upload(storagePath, file, {
          contentType: file.type,
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('files')
        .getPublicUrl(storagePath);

      return {
        success: true,
        data: { storagePath, publicUrl }
      };
    } catch (error) {
      console.error('Upload file error:', error);
      return {
        success: false,
        error: (error as Error).message
      };
    }
  },

  async deleteFile(storagePath: string): Promise<{ success: boolean; error?: string }> {
    try {
      const { error } = await supabase.storage
        .from('files')
        .remove([storagePath]);

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('Delete file error:', error);
      return {
        success: false,
        error: (error as Error).message
      };
    }
  },

  async listUserFiles(userId: string): Promise<{ 
    success: boolean; 
    data?: any[]; 
    error?: string 
  }> {
    try {
      const { data, error } = await supabase.storage
        .from('files')
        .list(`users/${userId}`);

      if (error) throw error;

      return {
        success: true,
        data: data
      };
    } catch (error) {
      console.error('List user files error:', error);
      return {
        success: false,
        error: (error as Error).message
      };
    }
  }
};

// ============================================================================
// 8. VERIFICATION LOGGING SERVICE
// ============================================================================

export const verificationService = {
  async logVerification(
    fileHash: string,
    isVerified: boolean,
    blockchainTimestamp?: bigint,
    verificationMethod?: string
  ): Promise<ApiResponse> {
    try {
      const userId = await getCachedUserId();
      
      if (!userId) {
        return {
          success: false,
          error: 'Not authenticated'
        };
      }

      const normalizedTimestamp = blockchainTimestamp ? Number(blockchainTimestamp) : null;

      const { error } = await supabase
        .from('verification_logs')
        .insert({
          file_hash: fileHash,
          is_verified: isVerified,
          verified_by: userId,
          blockchain_timestamp: normalizedTimestamp,
          verification_method: verificationMethod || 'manual',
          verified_at: new Date().toISOString()
        });

      if (error) throw error;

      return { success: true };
    } catch (error) {
      console.error('Log verification error:', error);
      return {
        success: false,
        error: (error as Error).message
      };
    }
  },

  async getVerificationHistory(fileHash: string): Promise<ApiResponse> {
    try {
      const { data, error } = await supabase
        .from('verification_logs')
        .select('*')
        .eq('file_hash', fileHash)
        .order('verified_at', { ascending: false });

      if (error) throw error;

      // Normalize timestamps for frontend display
      const normalizedData = data?.map((log: any) => ({
        ...log,
        verified_at_date: normalizeTimestamp(log.verified_at),
        blockchain_timestamp_date: log.blockchain_timestamp 
          ? normalizeTimestamp(BigInt(log.blockchain_timestamp))
          : null
      })) || [];

      return {
        success: true,
        data: normalizedData,
        count: normalizedData.length
      };
    } catch (error) {
      console.error('Get verification history error:', error);
      return {
        success: false,
        error: (error as Error).message
      };
    }
  }
};

// ============================================================================
// 9. EXPORT ALL SERVICES
// ============================================================================

export const supabaseClient = {
  client: supabase,
  config: envConfig,
  auth: authService,
  files: fileService,
  storage: storageService,
  verification: verificationService,
  
  async getUserId(): Promise<string | null> {
    return getCachedUserId();
  },
  
  async isAuthenticated(): Promise<boolean> {
    return !!(await getCachedUserId());
  },
  
  async clearSession(): Promise<void> {
    await supabase.auth.signOut();
    localStorage.removeItem('blockauth-session');
    cachedUserId = null;
    lastUserFetch = 0;
  }
};

export default supabaseClient;
