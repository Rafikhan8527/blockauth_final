// backend/test-gemini-pair.ts
import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import dotenv from 'dotenv';
import { exec } from 'child_process';
import { promisify } from 'util';

dotenv.config();

const execPromise = promisify(exec);

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
if (!GEMINI_API_KEY) {
    console.error(chalk.red('❌ GEMINI_API_KEY not set in .env'));
    process.exit(1);
}

// ============================================================
// Gemini embedding generation
// ============================================================
async function generateGeminiEmbedding(imageBuffer: Buffer): Promise<{ embedding: number[]; timeMs: number }> {
    const start = Date.now();
    const base64Image = imageBuffer.toString('base64');
    const metadata = await sharp(imageBuffer).metadata();
    let mimeType = 'image/jpeg';
    switch (metadata.format) {
        case 'jpeg': mimeType = 'image/jpeg'; break;
        case 'png': mimeType = 'image/png'; break;
        case 'webp': mimeType = 'image/webp'; break;
        case 'gif': mimeType = 'image/gif'; break;
        default: mimeType = 'image/jpeg';
    }
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2-preview:embedContent?key=${GEMINI_API_KEY}`;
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
        const errorText = await response.text();
        throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
    }
    const data = await response.json();
    const embedding = data.embedding.values;
    return { embedding, timeMs: Date.now() - start };
}

function cosineSimilarity(a: number[], b: number[]): number {
    let dot = 0, normA = 0, normB = 0;
    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }
    if (normA === 0 || normB === 0) return 0;
    return (dot / (Math.sqrt(normA) * Math.sqrt(normB))) * 100;
}

// ============================================================
// Geometric verification – returns detailed data
// ============================================================
async function geometricVerifyDetails(img1Path: string, img2Path: string): Promise<{
    inlierRatio: number;
    inliers: number;
    totalMatches: number;
    totalKeypointsImg1: number;
    totalKeypointsImg2: number;
    descriptorShape: number[];
    descriptorSample: number[];
    timeMs: number;
}> {
    const start = Date.now();
    try {
        const { stdout } = await execPromise(`python geometric_verify.py "${img1Path}" "${img2Path}"`);
        const result = JSON.parse(stdout);
        return {
            inlierRatio: result.inlier_ratio || 0,
            inliers: result.inliers || 0,
            totalMatches: result.total_matches || 0,
            totalKeypointsImg1: result.total_keypoints_img1 || 0,
            totalKeypointsImg2: result.total_keypoints_img2 || 0,
            descriptorShape: result.descriptor_shape_img1 || [],
            descriptorSample: result.descriptor_sample || [],
            timeMs: Date.now() - start
        };
    } catch (err) {
        console.warn(chalk.yellow('⚠️ Geometric verification failed'), err);
        return {
            inlierRatio: 0,
            inliers: 0,
            totalMatches: 0,
            totalKeypointsImg1: 0,
            totalKeypointsImg2: 0,
            descriptorShape: [],
            descriptorSample: [],
            timeMs: Date.now() - start
        };
    }
}

// ============================================================
// Main
// ============================================================
async function main() {
    const args = process.argv.slice(2);
    if (args.length !== 2) {
        console.error(chalk.red('Usage: npx ts-node test-gemini-pair.ts <image1> <image2>'));
        console.error(chalk.gray('Example: npx ts-node test-gemini-pair.ts images/Real.jpg images/Fraud.jpg'));
        process.exit(1);
    }
    const img1Path = path.resolve(args[0]);
    const img2Path = path.resolve(args[1]);

    try {
        await fs.access(img1Path);
        await fs.access(img2Path);
    } catch {
        console.error(chalk.red('❌ One or both image files not found'));
        process.exit(1);
    }

    console.log(chalk.cyan('\n╔══════════════════════════════════════════════════════════════╗'));
    console.log(chalk.cyan('║              GEMINI PAIR COMPARISON + GEOMETRIC               ║'));
    console.log(chalk.cyan('╚══════════════════════════════════════════════════════════════╝'));

    // Step 1 – Read images
    console.log(chalk.gray('\n📷 Reading images...'));
    const buffer1 = await fs.readFile(img1Path);
    const buffer2 = await fs.readFile(img2Path);
    const metadata1 = await sharp(buffer1).metadata();
    const metadata2 = await sharp(buffer2).metadata();
    console.log(chalk.gray(`   Image 1: ${path.basename(img1Path)} (${metadata1.width}x${metadata1.height})`));
    console.log(chalk.gray(`   Image 2: ${path.basename(img2Path)} (${metadata2.width}x${metadata2.height})`));

    // Step 2 – Gemini embeddings
    console.log(chalk.gray('\n🤖 Generating Gemini embeddings...'));
    const [gem1, gem2] = await Promise.all([
        generateGeminiEmbedding(buffer1),
        generateGeminiEmbedding(buffer2)
    ]);
    console.log(chalk.gray(`   Embedding dimensions: ${gem1.embedding.length}`));
    console.log(chalk.gray(`   Embedding 1 first 5 values: [${gem1.embedding.slice(0,5).map(v=>v.toFixed(4)).join(', ')}]`));
    console.log(chalk.gray(`   Embedding 2 first 5 values: [${gem2.embedding.slice(0,5).map(v=>v.toFixed(4)).join(', ')}]`));
    console.log(chalk.gray(`   Time: image1 ${gem1.timeMs}ms, image2 ${gem2.timeMs}ms`));

    // Step 3 – Cosine similarity
    const similarity = cosineSimilarity(gem1.embedding, gem2.embedding);
    console.log(chalk.gray(`\n📊 Cosine similarity: ${similarity.toFixed(2)}%`));

    const GEMINI_FRAUD_THRESHOLD = 80;   // <-- reduced from 85 to 80
    const GEOMETRIC_FRAUD_THRESHOLD = 0.85;
    let verdict: string;
    let reason: string;
    let geo: any = null;

    if (similarity < GEMINI_FRAUD_THRESHOLD) {
        verdict = 'CLEAN';
        reason = `Gemini similarity ${similarity.toFixed(1)}% < ${GEMINI_FRAUD_THRESHOLD}% → Different subject`;
    } else {
        console.log(chalk.gray('\n🔑 Running geometric verification (RANSAC+SIFT)...'));
        geo = await geometricVerifyDetails(img1Path, img2Path);
        console.log(chalk.gray(`   Keypoints in image1: ${geo.totalKeypointsImg1}`));
        console.log(chalk.gray(`   Keypoints in image2: ${geo.totalKeypointsImg2}`));
        console.log(chalk.gray(`   Descriptor shape: [${geo.descriptorShape.join(', ')}]`));
        if (geo.descriptorSample.length) {
            console.log(chalk.gray(`   First descriptor sample: [${geo.descriptorSample.map(v=>v.toFixed(2)).join(', ')}]`));
        }
        console.log(chalk.gray(`   Good matches: ${geo.totalMatches}`));
        console.log(chalk.gray(`   RANSAC inliers: ${geo.inliers} (${(geo.inlierRatio * 100).toFixed(1)}%)`));
        console.log(chalk.gray(`   Time: ${geo.timeMs}ms`));
        if (geo.inlierRatio > GEOMETRIC_FRAUD_THRESHOLD) {
            verdict = 'FRAUD';
            reason = `Geometric consistency (${(geo.inlierRatio*100).toFixed(1)}% inliers) > ${GEOMETRIC_FRAUD_THRESHOLD*100}% → Edited copy`;
        } else {
            verdict = 'CLEAN';
            reason = `Low geometric consistency (${(geo.inlierRatio*100).toFixed(1)}% inliers) ≤ ${GEOMETRIC_FRAUD_THRESHOLD*100}% → Different pose/expression`;
        }
    }

    // Step 4 – Final verdict
    console.log(chalk.bold('\n⚖️  FINAL VERDICT'));
    if (verdict === 'FRAUD') {
        console.log(chalk.red(`   FRAUD: ${reason}`));
        console.log(chalk.yellow('\n💡 ACTION: REJECT UPLOAD (Edited copy detected)'));
        process.exit(1);
    } else {
        console.log(chalk.green(`   CLEAN: ${reason}`));
        console.log(chalk.green('\n💡 ACTION: ACCEPT UPLOAD (Unique work)'));
        process.exit(0);
    }
}

main().catch(err => {
    console.error(chalk.red('\n❌ Fatal error:'), err);
    process.exit(1);
});