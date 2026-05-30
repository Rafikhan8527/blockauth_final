// backend/services/geminiDocument.service.ts
import { createClient } from '@supabase/supabase-js';
import pdf from 'pdf-parse';
import mammoth from 'mammoth';
import crypto from 'crypto';
import chalk from 'chalk';

export class GeminiDocumentService {
    private apiKey: string;
    private supabase: any;

    constructor() {
        this.apiKey = process.env.GEMINI_API_KEY!;
        this.supabase = createClient(
            process.env.SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_KEY!
        );
    }

    async generateEmbedding(text: string): Promise<number[]> {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2-preview:embedContent?key=${this.apiKey}`;
        
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'models/gemini-embedding-2-preview',
                content: { parts: [{ text: text.substring(0, 8000) }] }
            })
        });
        
        if (!response.ok) {
            throw new Error(`Gemini API Error: ${response.status}`);
        }
        
        const data = await response.json();
        return data.embedding.values;
    }

    async extractText(buffer: Buffer, fileName: string, mimeType: string): Promise<string> {
        const ext = fileName.split('.').pop()?.toLowerCase() || '';
        
        if (ext === 'txt' || mimeType === 'text/plain') {
            return buffer.toString('utf-8');
        }
        else if (ext === 'pdf' || mimeType === 'application/pdf') {
            const data = await pdf(buffer);
            return data.text;
        }
        else if (ext === 'docx' || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
            const result = await mammoth.extractRawText({ buffer });
            return result.value;
        }
        else {
            return buffer.toString('utf-8');
        }
    }

    cosineSimilarity(a: number[], b: number[]): number {
        let dot = 0, normA = 0, normB = 0;
        for (let i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }
        return (dot / (Math.sqrt(normA) * Math.sqrt(normB))) * 100;
    }

    // ✅ NEW: Save document with embedding
    async saveDocument(
        fileName: string,
        userId: string,
        text: string,
        embedding: number[],
        storagePath: string,
        publicUrl: string,
        fileSize: number,
        fileType: string
    ): Promise<any> {
        const { data, error } = await this.supabase
            .from('documents')
            .insert({
                file_name: fileName,
                user_id: userId,
                text: text.substring(0, 10000),
                gemini_embedding_3072: embedding,
                embedding_model: 'gemini-embedding-2-preview',
                embedding_dimensions: embedding.length,
                storage_path: storagePath,
                public_url: publicUrl,
                file_size: fileSize,
                file_type: fileType,
                fraud_checked: true,
                fraud_passed: true,
                created_at: new Date().toISOString()
            })
            .select()
            .single();
        
        if (error) throw error;
        return data;
    }

    // ✅ UPDATED: Detect fraud and return result
    async detectFraud(
        fileBuffer: Buffer,
        fileName: string,
        mimeType: string,
        userId: string
    ): Promise<{
        isFraud: boolean;
        similarity: number;
        matchedDocument?: string;
        matchedDocId?: string;
        processingTimeMs: number;
        reasons?: string[];
    }> {
        const startTime = Date.now();
        
        console.log(chalk.cyan(`\n📄 Gemini Document Detection:`));
        console.log(chalk.gray(`   File: ${fileName}`));
        
        // 1. Extract text
        console.log(chalk.gray(`   📝 Extracting text...`));
        const text = await this.extractText(fileBuffer, fileName, mimeType);
        console.log(chalk.gray(`   📊 Text: ${text.length} chars, ${text.split(/\s+/).length} words`));
        
        // 2. Generate Gemini embedding
        console.log(chalk.gray(`   🤖 Generating 3072-dim embedding...`));
        const newEmbedding = await this.generateEmbedding(text);
        console.log(chalk.green(`   ✅ Embedding generated (${newEmbedding.length} dimensions)`));
        
        // 3. Get ALL existing documents
        const { data: existingDocs, error } = await this.supabase
            .from('documents')
            .select('id, file_name, user_id, gemini_embedding_3072');
        
        if (error) {
            console.error('Database error:', error);
            return { isFraud: false, similarity: 0, processingTimeMs: Date.now() - startTime };
        }
        
        if (!existingDocs || existingDocs.length === 0) {
            console.log(chalk.gray(`   📭 No existing documents to compare - will save as first document`));
            return { 
                isFraud: false, 
                similarity: 0, 
                processingTimeMs: Date.now() - startTime 
            };
        }
        
        console.log(chalk.gray(`   🔍 Comparing with ${existingDocs.length} existing documents...`));
        
        // 4. Compare with each document
        let bestMatch = { similarity: 0, docId: null, fileName: null };
        
        for (const doc of existingDocs) {
            if (!doc.gemini_embedding_3072) {
                continue;
            }
            
            const similarity = this.cosineSimilarity(newEmbedding, doc.gemini_embedding_3072);
            console.log(chalk.gray(`      ${doc.file_name}: ${similarity.toFixed(2)}%`));
            
            if (similarity > bestMatch.similarity) {
                bestMatch = { similarity, docId: doc.id, fileName: doc.file_name };
            }
        }
        
        // 5. Verdict (85% threshold)
        const FRAUD_THRESHOLD = 85;
        const isFraud = bestMatch.similarity > FRAUD_THRESHOLD;
        
        console.log(chalk.gray(`   📊 Best match: ${bestMatch.similarity.toFixed(2)}% with ${bestMatch.fileName || 'none'}`));
        
        if (isFraud) {
            console.log(chalk.red(`   ❌ FRAUD DETECTED!`));
        } else {
            console.log(chalk.green(`   ✅ CLEAN - Document will be saved`));
        }
        
        return {
            isFraud,
            similarity: bestMatch.similarity,
            matchedDocument: bestMatch.fileName || undefined,
            matchedDocId: bestMatch.docId || undefined,
            processingTimeMs: Date.now() - startTime,
            reasons: isFraud ? [`${bestMatch.similarity.toFixed(1)}% similar to ${bestMatch.fileName}`] : []
        };
    }
}