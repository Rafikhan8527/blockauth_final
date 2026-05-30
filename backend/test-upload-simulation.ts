// backend/test-upload-simulation.ts
import * as ort from 'onnxruntime-node';
import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

// ============================================================
// CONFIGURATION
// ============================================================
const RAW_SIMILARITY_THRESHOLD_SAME_SUBJECT = 70;
const GEOMETRIC_FRAUD_THRESHOLD = 0.85;
const TOP_K = 3;

// ============================================================
// DINOv2 raw embedding (197,376-dim)
// ============================================================
async function imageToTensor(imagePath: string): Promise<Float32Array> {
    const buffer = await fs.readFile(imagePath);
    const resized = await sharp(buffer)
        .resize(224, 224, { fit: 'cover' })
        .removeAlpha()
        .raw()
        .toBuffer();
    const pixels = new Float32Array(224 * 224 * 3);
    for (let i = 0; i < resized.length; i++) pixels[i] = resized[i] / 255.0;
    const channelsFirst = new Float32Array(1 * 3 * 224 * 224);
    for (let c = 0; c < 3; c++) {
        for (let y = 0; y < 224; y++) {
            for (let x = 0; x < 224; x++) {
                const pixelIndex = (y * 224 + x) * 3 + c;
                const channelIndex = c * 224 * 224 + y * 224 + x;
                channelsFirst[channelIndex] = pixels[pixelIndex];
            }
        }
    }
    return channelsFirst;
}

function cosineSimilarityPercent(a: number[], b: number[]): number {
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
// Geometric verification (returns inlier ratio)
// ============================================================
async function geometricVerify(img1: string, img2: string): Promise<number> {
    try {
        const { stdout } = await execPromise(`python geometric_verify.py "${img1}" "${img2}"`);
        const result = JSON.parse(stdout);
        return result.inlier_ratio || 0;
    } catch (err) {
        console.warn(chalk.yellow('⚠️ Geometric verification failed'), err);
        return 0;
    }
}

// ============================================================
// Main
// ============================================================
async function main() {
    const startTotal = Date.now();

    const args = process.argv.slice(2);
    if (args.length !== 1) {
        console.error(chalk.red('Usage: npx ts-node test-upload-simulation.ts <query_image_path>'));
        console.error(chalk.gray('Example: npx ts-node test-upload-simulation.ts images/query.jpeg'));
        process.exit(1);
    }

    const queryPath = path.resolve(args[0]);
    const imagesDir = path.dirname(queryPath);
    const queryBasename = path.basename(queryPath);

    // Check query image exists
    try {
        await fs.access(queryPath);
    } catch (err) {
        console.error(chalk.red('❌ Query image not found'));
        process.exit(1);
    }

    // Read all images from the same folder, excluding the query itself
    let allFiles: string[] = [];
    try {
        allFiles = await fs.readdir(imagesDir);
    } catch (err) {
        console.error(chalk.red(`❌ Cannot read directory ${imagesDir}`));
        process.exit(1);
    }

    const storedFiles = allFiles
        .filter(f => /\.(jpg|jpeg|png|webp)$/i.test(f) && f !== queryBasename)
        .map(f => path.join(imagesDir, f));

    if (storedFiles.length === 0) {
        console.error(chalk.red('❌ No other images found in the same folder'));
        process.exit(1);
    }

    console.log(chalk.cyan('\n╔══════════════════════════════════════════════════════════════╗'));
    console.log(chalk.cyan('║      DINOv2 RAW + RANSAC/SIFT – UPLOAD SIMULATION (Top‑K)       ║'));
    console.log(chalk.cyan('╚══════════════════════════════════════════════════════════════╝'));

    // 1. Load DINOv2 model once
    const modelPath = path.join(__dirname, 'model', 'model_quantized.onnx');
    const session = await ort.InferenceSession.create(modelPath);
    console.log(chalk.green('\n✅ DINOv2 model loaded'));

    // 2. Pre‑compute embeddings for all stored images (simulate DB)
    console.log(chalk.gray('\n📦 Pre‑computing embeddings for stored images...'));
    const storedEmbeddings: { path: string; embedding: number[] }[] = [];
    const startPrecompute = Date.now();
    for (const file of storedFiles) {
        const tensor = await imageToTensor(file);
        const input = new ort.Tensor('float32', tensor, [1, 3, 224, 224]);
        const output = await session.run({ pixel_values: input });
        const embedding = Array.from(output.last_hidden_state.data as Float32Array);
        storedEmbeddings.push({ path: file, embedding });
    }
    const precomputeTime = Date.now() - startPrecompute;
    console.log(chalk.gray(`   ✅ Pre‑computed ${storedEmbeddings.length} embeddings in ${precomputeTime}ms`));

    // 3. Compute embedding for query image
    console.log(chalk.gray('\n🔍 Computing embedding for query image...'));
    const startQueryEmb = Date.now();
    const queryTensor = await imageToTensor(queryPath);
    const queryInput = new ort.Tensor('float32', queryTensor, [1, 3, 224, 224]);
    const queryOut = await session.run({ pixel_values: queryInput });
    const queryEmbedding = Array.from(queryOut.last_hidden_state.data as Float32Array);
    const queryEmbTime = Date.now() - startQueryEmb;
    console.log(chalk.gray(`   ✅ Query embedding computed in ${queryEmbTime}ms`));

    // 4. Cosine similarity with all stored images
    console.log(chalk.gray('\n📊 Computing raw similarities...'));
    const startSim = Date.now();
    const similarities = storedEmbeddings.map(img => ({
        path: img.path,
        sim: cosineSimilarityPercent(queryEmbedding, img.embedding)
    }));
    similarities.sort((a, b) => b.sim - a.sim);
    const simTime = Date.now() - startSim;
    console.log(chalk.gray(`   ✅ Similarities computed in ${simTime}ms`));

    // Show top 10 similarities for info
    console.log(chalk.gray('\n🏆 Top similarities:'));
    for (let i = 0; i < Math.min(10, similarities.length); i++) {
        console.log(chalk.gray(`   ${i+1}. ${path.basename(similarities[i].path)}: ${similarities[i].sim.toFixed(2)}%`));
    }

    // 5. Filter candidates with raw similarity >= threshold, take top‑K
    const candidates = similarities
        .filter(c => c.sim >= RAW_SIMILARITY_THRESHOLD_SAME_SUBJECT)
        .slice(0, TOP_K);

    if (candidates.length === 0) {
        const totalTime = Date.now() - startTotal;
        console.log(chalk.bold('\n⚖️  FINAL VERDICT'));
        console.log(chalk.green(`   CLEAN: No candidate with raw similarity ≥ ${RAW_SIMILARITY_THRESHOLD_SAME_SUBJECT}%`));
        console.log(chalk.green(`\n💡 ACTION: ACCEPT UPLOAD (Unique work)`));
        console.log(chalk.bold(`\n⏱️  TOTAL TIME: ${totalTime}ms`));
        process.exit(0);
    }

    console.log(chalk.gray(`\n🔑 Running geometric verification on top ${candidates.length} candidates...`));

    let fraudDetected = false;
    let bestInlier = 0;
    let matchedImage = '';

    // 6. For each candidate, run SIFT + RANSAC
    for (const cand of candidates) {
        const candPath = cand.path;
        console.log(chalk.gray(`\n   ➤ Comparing with ${path.basename(candPath)} (raw sim ${cand.sim.toFixed(2)}%)`));
        const startGeo = Date.now();
        const inlierRatio = await geometricVerify(queryPath, candPath);
        const geoTime = Date.now() - startGeo;
        console.log(chalk.gray(`      Geometric inlier ratio: ${(inlierRatio * 100).toFixed(1)}% (${geoTime}ms)`));
        if (inlierRatio > GEOMETRIC_FRAUD_THRESHOLD) {
            fraudDetected = true;
            bestInlier = inlierRatio;
            matchedImage = candPath;
            break; // stop on first fraud
        }
        if (inlierRatio > bestInlier) bestInlier = inlierRatio;
    }

    const totalTime = Date.now() - startTotal;

    // 7. Final verdict
    console.log(chalk.bold('\n⚖️  FINAL VERDICT'));
    if (fraudDetected) {
        console.log(chalk.red(`   FRAUD: Geometric consistency (${(bestInlier * 100).toFixed(1)}% inliers) with ${path.basename(matchedImage)} → Edited copy`));
        console.log(chalk.yellow('\n💡 ACTION: REJECT UPLOAD (Edited copy detected)'));
    } else {
        console.log(chalk.green(`   CLEAN: No geometric fraud detected (best inlier ratio ${(bestInlier * 100).toFixed(1)}% ≤ ${GEOMETRIC_FRAUD_THRESHOLD * 100}%)`));
        console.log(chalk.green('\n💡 ACTION: ACCEPT UPLOAD (Unique work)'));
    }

    console.log(chalk.bold('\n⏱️  TIMING BREAKDOWN'));
    console.log(chalk.gray(`   Pre‑compute stored embeddings: ${precomputeTime}ms (one‑time, not per upload)`));
    console.log(chalk.gray(`   Query DINOv2 embedding:        ${queryEmbTime}ms`));
    console.log(chalk.gray(`   Cosine similarity (all stored): ${simTime}ms`));
    console.log(chalk.gray(`   Geometric verification (per candidate): ~${(totalTime - precomputeTime - queryEmbTime - simTime) / candidates.length}ms avg`));
    console.log(chalk.bold(`   TOTAL UPLOAD TIME:            ${totalTime}ms`));

    process.exit(fraudDetected ? 1 : 0);
}

main().catch(err => {
    console.error(chalk.red('\n❌ Fatal error:'), err);
    process.exit(1);
});