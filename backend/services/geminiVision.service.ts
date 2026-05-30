// backend/services/geminiVision.service.ts
import { createClient } from '@supabase/supabase-js';
import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

export class GeminiVisionService {
    private apiKey: string;
    private supabase: any;

    constructor() {
        this.apiKey = process.env.GEMINI_API_KEY!;
        this.supabase = createClient(
            process.env.SUPABASE_URL!,
            process.env.SUPABASE_SERVICE_KEY!
        );
    }

    // ===========================================
    // GENERATE GEMINI EMBEDDING
    // ===========================================
    async generateImageEmbedding(imageBuffer: Buffer): Promise<number[]> {
        const base64Image = imageBuffer.toString('base64');
        const mimeType = await this.detectMimeType(imageBuffer);
        const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2-preview:embedContent?key=${this.apiKey}`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                model: 'models/gemini-embedding-2-preview',
                content: {
                    parts: [{ inlineData: { mimeType, data: base64Image } }]
                }
            })
        });
        if (!response.ok) {
            const error = await response.text();
            throw new Error(`Gemini Vision API Error: ${response.status} - ${error}`);
        }
        const data = await response.json();
        return data.embedding.values;
    }

    // ===========================================
    // DETECT MIME TYPE
    // ===========================================
    private async detectMimeType(buffer: Buffer): Promise<string> {
        const metadata = await sharp(buffer).metadata();
        const format = metadata.format;
        switch (format) {
            case 'jpeg': return 'image/jpeg';
            case 'png': return 'image/png';
            case 'gif': return 'image/gif';
            case 'webp': return 'image/webp';
            default: return 'image/jpeg';
        }
    }

    // ===========================================
    // COSINE SIMILARITY
    // ===========================================
    cosineSimilarity(a: number[], b: number[]): number {
        let dot = 0, normA = 0, normB = 0;
        for (let i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }
        if (normA === 0 || normB === 0) return 0;
        return (dot / (Math.sqrt(normA) * Math.sqrt(normB))) * 100;
    }

    // ===========================================
    // GEOMETRIC VERIFICATION (RANSAC + SIFT)
    // ===========================================
    private async geometricVerify(img1Path: string, img2Path: string): Promise<number> {
        try {
            const { stdout } = await execPromise(`python geometric_verify.py "${img1Path}" "${img2Path}"`);
            const result = JSON.parse(stdout);
            return result.inlier_ratio || 0;
        } catch (err) {
            console.warn(chalk.yellow('⚠️ Geometric verification failed'), err);
            return 0;
        }
    }

    // ===========================================
    // DOWNLOAD IMAGE TO TEMPORARY FILE
    // ===========================================
    private async downloadImageToTemp(url: string, id: string): Promise<string> {
        const response = await fetch(url);
        const buffer = Buffer.from(await response.arrayBuffer());
        const tempPath = path.join('/tmp', `geo_${id}.jpg`);
        await fs.writeFile(tempPath, buffer);
        return tempPath;
    }

    // ===========================================
    // MAIN FRAUD DETECTION (UPDATED WITH TOP-5 GEOMETRIC)
    // ===========================================
    async detectFraud(
        imageBuffer: Buffer,
        fileName: string,
        userId: string
    ): Promise<{
        isFraud: boolean;
        similarity: number;
        matchedImage?: string;
        matchedImageId?: string;
        processingTimeMs: number;
        reasons?: string[];
    }> {
        const startTime = Date.now();

        console.log(chalk.cyan(`\n🖼️ Gemini Vision Detection:`));
        console.log(chalk.gray(`   File: ${fileName}`));

        // 1. Generate embedding for new image
        console.log(chalk.gray(`   🤖 Generating image embedding...`));
        const newEmbedding = await this.generateImageEmbedding(imageBuffer);
        console.log(chalk.green(`   ✅ Embedding generated (${newEmbedding.length} dimensions)`));

        // 2. Get existing images from database (including public_url for download)
        const { data: existingImages, error } = await this.supabase
            .from('files')
            .select('id, file_name, user_id, gemini_vision_embedding, public_url')
            .not('gemini_vision_embedding', 'is', null);

        if (error) {
            console.error('Database error:', error);
            return { isFraud: false, similarity: 0, processingTimeMs: Date.now() - startTime };
        }

        if (!existingImages || existingImages.length === 0) {
            console.log(chalk.gray(`   📭 No existing images to compare - will save as first image`));
            return { isFraud: false, similarity: 0, processingTimeMs: Date.now() - startTime };
        }

        console.log(chalk.gray(`   🔍 Comparing with ${existingImages.length} existing images...`));

        // 3. Compute similarities for all images
        const similarities: { id: string; fileName: string; publicUrl: string; sim: number }[] = [];
        for (const img of existingImages) {
            if (!img.gemini_vision_embedding) continue;
            const sim = this.cosineSimilarity(newEmbedding, img.gemini_vision_embedding);
            similarities.push({
                id: img.id,
                fileName: img.file_name,
                publicUrl: img.public_url,
                sim
            });
        }

        // Sort descending
        similarities.sort((a, b) => b.sim - a.sim);
        const bestSim = similarities.length > 0 ? similarities[0].sim : 0;
        const bestMatchFileName = similarities.length > 0 ? similarities[0].fileName : undefined;
        const bestMatchId = similarities.length > 0 ? similarities[0].id : undefined;

        // 4. Filter candidates with similarity ≥ 80% and take top 5
        const CANDIDATE_THRESHOLD = 80;
        const TOP_K = 5;
        const candidates = similarities.filter(c => c.sim >= CANDIDATE_THRESHOLD).slice(0, TOP_K);

        let isFraud = false;
        const reasons: string[] = [];

        if (candidates.length === 0) {
            // No candidate ≥ 80% → CLEAN
            isFraud = false;
            reasons.push(`Highest similarity ${bestSim.toFixed(1)}% < ${CANDIDATE_THRESHOLD}% – different subject`);
            console.log(chalk.green(`   ✅ CLEAN - Different subject (max ${bestSim.toFixed(1)}%)`));
        } else {
            console.log(chalk.yellow(`   ⚠️ ${candidates.length} candidate(s) with similarity ≥ ${CANDIDATE_THRESHOLD}%. Running geometric verification...`));

            // Save new image to temp file once
            const newImageTemp = path.join('/tmp', `new_${Date.now()}.jpg`);
            await fs.writeFile(newImageTemp, imageBuffer);

            let anyFraud = false;
            let fraudReason = '';

            for (const cand of candidates) {
                console.log(chalk.gray(`      Checking against ${cand.fileName} (${cand.sim.toFixed(1)}%)`));
                // Download candidate image
                const storedImageTemp = await this.downloadImageToTemp(cand.publicUrl, cand.id);
                const inlierRatio = await this.geometricVerify(newImageTemp, storedImageTemp);
                console.log(chalk.gray(`         Inlier ratio: ${(inlierRatio * 100).toFixed(1)}%`));

                // Cleanup candidate temp file
                await fs.unlink(storedImageTemp).catch(() => {});

                if (inlierRatio > 0.85) {
                    anyFraud = true;
                    fraudReason = `Geometric verification (${(inlierRatio*100).toFixed(1)}% inliers) confirms edit of ${cand.fileName}`;
                    break;
                }
            }

            // Cleanup new image temp file
            await fs.unlink(newImageTemp).catch(() => {});

            if (anyFraud) {
                isFraud = true;
                reasons.push(fraudReason);
                console.log(chalk.red(`   ❌ FRAUD DETECTED!`));
            } else {
                isFraud = false;
                reasons.push(`Geometric verification passed for all ${candidates.length} candidates – different poses/expressions`);
                console.log(chalk.green(`   ✅ CLEAN - Different poses/expressions (geometric check passed).`));
            }
        }

        return {
            isFraud,
            similarity: bestSim,
            matchedImage: bestMatchFileName,
            matchedImageId: bestMatchId,
            processingTimeMs: Date.now() - startTime,
            reasons
        };
    }

    // ===========================================
    // SAVE IMAGE (unchanged)
    // ===========================================
    async saveImage(
        fileName: string,
        userId: string,
        imageBuffer: Buffer,
        storagePath: string,
        publicUrl: string,
        fileSize: number,
        mimeType: string,
        walletAddress: string
    ): Promise<any> {
        const embedding = await this.generateImageEmbedding(imageBuffer);
        const metadata = await sharp(imageBuffer).metadata();
        const { data, error } = await this.supabase
            .from('files')
            .insert({
                file_name: fileName,
                user_id: userId,
                file_size: fileSize,
                mime_type: mimeType,
                storage_path: storagePath,
                public_url: publicUrl,
                wallet_address: walletAddress,
                gemini_vision_embedding: embedding,
                embedding_model: 'gemini-embedding-2-preview',
                embedding_dimensions: embedding.length,
                width: metadata.width,
                height: metadata.height,
                fraud_checked: true,
                fraud_passed: true,
                created_at: new Date().toISOString()
            })
            .select()
            .single();
        if (error) throw error;
        return data;
    }
}
