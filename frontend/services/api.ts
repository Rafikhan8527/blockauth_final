// frontend/services/api.ts
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export interface UploadResponse {
  success: boolean;
  message?: string;
  error?: string;              // 👈 ADD THIS for error messages
  fraudDetected?: boolean;
  reasons?: string[];
  similarities?: any;
  data?: {
    fileId: string;
    fileHash: string;
    txHash: string;
    publicUrl: string;
    storagePath?: string;
    gasUsed?: string;
    processingTime?: string;
    timestamp?: string;
  };
}

export interface FraudSimilarities {
  phash?: number;
  dhash?: number;
  histogram?: number;
  mirror?: number;
  maxQuadrant?: number;
}

const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to every request
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const api = {
  /**
   * Upload file with fraud detection and blockchain registration
   */
  uploadFile: async (file: File, walletAddress: string): Promise<UploadResponse> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('walletAddress', walletAddress);

    try {
      const response = await apiClient.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error: any) {
      if (error.response) {
        // Server responded with error
        return {
          success: false,
          error: error.response.data.error || 'Upload failed',
          fraudDetected: error.response.data.fraudDetected || false,
          reasons: error.response.data.reasons || [],
        };
      }
      // Network error
      return {
        success: false,
        error: 'Network error. Please check your connection.',
      };
    }
  },

  /**
   * Get user's uploaded files
   */
  getUserFiles: async () => {
    try {
      const response = await apiClient.get('/api/files');
      return response.data;
    } catch (error: any) {
      console.error('Get files error:', error);
      throw error;
    }
  },

  /**
   * Verify file by hash
   */
  verifyFile: async (fileHash: string) => {
    try {
      const response = await apiClient.post('/api/verify', { fileHash });
      return response.data;
    } catch (error: any) {
      console.error('Verify error:', error);
      throw error;
    }
  },

  /**
   * Health check
   */
  healthCheck: async () => {
    try {
      const response = await apiClient.get('/api/health');
      return response.data;
    } catch (error) {
      console.error('Health check error:', error);
      throw error;
    }
  },
};

export default api;