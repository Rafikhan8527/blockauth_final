// // backend/services/embeddingService.ts
// import { pipeline } from '@xenova/transformers';

// // Simple hash function (no crypto needed!)
// function simpleHash(text: string): string {
//     let hash = 0;
//     for (let i = 0; i < text.length; i++) {
//         hash = ((hash << 5) - hash) + text.charCodeAt(i);
//         hash |= 0;
//     }
//     return hash.toString(16);
// }

// // Cache for embeddings
// const embeddingCache = new Map<string, number[]>();

// let embeddingModel: any = null;

// export async function getEmbedding(text: string): Promise<number[] | null> {
//     try {
//         // Use simple hash for cache key
//         const cacheKey = simpleHash(text);
        
//         // Check cache first
//         if (embeddingCache.has(cacheKey)) {
//             console.log('📦 Using cached embedding');
//             return embeddingCache.get(cacheKey)!;
//         }

//         // Load model once
//         if (!embeddingModel) {
//             console.log('🔄 Loading Jina v5-Nano model...');
//             embeddingModel = await pipeline('feature-extraction', 'Xenova/jina-embeddings-v2-small-en');
//             console.log('✅ Model loaded!');
//         }

//         // Get embedding
//         const result = await embeddingModel(text, {
//             pooling: 'mean',
//             normalize: true
//         });

//         // Fix: Properly convert to number array
//         const embedding = Array.from(result.data as Float32Array);
        
//         // Cache it
//         embeddingCache.set(cacheKey, embedding);
        
//         return embedding;
//     } catch (error) {
//         console.error('❌ Error:', error);
//         return null;
//     }
// }

// export function cosineSimilarity(a: number[], b: number[]): number {
//     if (!a || !b || a.length !== b.length) return 0;
    
//     let dot = 0, normA = 0, normB = 0;
//     for (let i = 0; i < a.length; i++) {
//         dot += a[i] * b[i];
//         normA += a[i] * a[i];
//         normB += b[i] * b[i];
//     }
    
//     return (dot / (Math.sqrt(normA) * Math.sqrt(normB))) * 100;
// }