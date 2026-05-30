// backend/types/index.ts
export interface FraudResult {
    isFraud: boolean;
    confidence: 'HIGH' | 'MEDIUM' | 'LOW';
    fraudType: string;
    reasons: string[];
    metrics: Partial<ComparisonMetrics>;
    maxSimilarity: number;
    processingTimeMs: number;
}

export interface ComparisonMetrics {
    globalSim: number;
    edgeSim: number;
    colorSim: number;
    mirrorSim: number;
    transformSim: number;
    maxGridSim: number;
    textureSim: number;
    gradientSim: number;
    frequencySim: number;
    entropyDiff: number;
    compressionSim: number;
    clipSim: number;
}

export interface DocumentFraudResult {
    isFraud: boolean;
    confidence: 'HIGH' | 'MEDIUM' | 'LOW';
    fraudType: string;
    reasons: string[];
    maxSimilarity: number;
    processingTimeMs: number;
    matchedDocuments?: Array<{
        fileName: string;
        similarity: number;
        reason: string;
    }>;
}

export interface FileMetadata {
    user_id: string;
    file_name: string;
    file_hash: string;
    wallet_address: string;
    storage_path: string;
    public_url: string;
    tx_hash?: string;
    file_size: number;
    mime_type: string;
    gas_used?: string;
    blockchain_status?: string;
    file_type: 'image' | 'document';  // NEW: track file type
    
    // Image fields
    phash?: string;
    dhash?: string;
    histogram?: string;
    mirror_phash?: string;
    mirror_dhash?: string;
    quadrants?: any;
    width?: number;
    height?: number;
    texture_hash?: string;
    gradient_hash?: string;
    frequency_data?: number[];
    entropy?: number;
    compression_ratio?: number;
    grid_hashes?: string[];
    clip_embedding?: number[];
    feature_vector?: number[];
    
    // Document fields
    word_count?: number;
    unique_words?: number;
    sentence_count?: number;
    fuzzy_hash?: string;
    structure_data?: number[];
    
    aura_version?: string;
    fraud_checked?: boolean;
    fraud_passed?: boolean;
    created_at?: string;
}