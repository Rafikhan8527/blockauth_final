// backend/test-document-gemini-integration.ts
import fs from 'fs/promises';
import path from 'path';
import chalk from 'chalk';
import dotenv from 'dotenv';

dotenv.config();

// ============================================================
// CONFIGURATION
// ============================================================
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const JACCARD_FRAUD_THRESHOLD = 80;        // Word overlap >80% = FRAUD
const JACCARD_BORDERLINE_THRESHOLD = 60;    // 60-80% = BORDERLINE
const GEMINI_FRAUD_THRESHOLD = 85;          // Gemini similarity >85% = FRAUD
const GEMINI_BORDERLINE_THRESHOLD = 70;     // 70-85% = BORDERLINE
const CHUNK_FRAUD_THRESHOLD = 30;           // Chunk matches >30% = FRAUD

// ============================================================
// TEXT NORMALIZATION
// ============================================================
function normalizeText(text: string): string {
    return text
        .toLowerCase()
        .replace(/[^\w\s]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
}

function getWords(text: string): string[] {
    return normalizeText(text).split(/\s+/);
}

// ============================================================
// JACCARD SIMILARITY (Word overlap)
// ============================================================
function jaccardSimilarity(text1: string, text2: string): number {
    const words1 = new Set(getWords(text1));
    const words2 = new Set(getWords(text2));
    
    if (words1.size === 0 || words2.size === 0) return 0;
    
    const intersection = new Set([...words1].filter(x => words2.has(x)));
    const union = new Set([...words1, ...words2]);
    
    return (intersection.size / union.size) * 100;
}

// ============================================================
// CHUNK MATCHING
// ============================================================
function splitIntoSentences(text: string): string[] {
    const normalized = normalizeText(text);
    const sentences = normalized.split(/[.!?]+/);
    return sentences.filter(s => s.trim().length > 20);
}

function getChunks(text: string, windowSize: number = 3): string[] {
    const sentences = splitIntoSentences(text);
    const chunks: string[] = [];
    
    for (let i = 0; i <= sentences.length - windowSize; i++) {
        chunks.push(sentences.slice(i, i + windowSize).join(' '));
    }
    
    return chunks;
}

function chunkSimilarity(text1: string, text2: string): number {
    const chunks1 = getChunks(text1, 3);
    const chunks2 = getChunks(text2, 3);
    
    if (chunks1.length === 0) return 0;
    
    let matches = 0;
    
    for (const chunk1 of chunks1) {
        const words1 = new Set(chunk1.split(/\s+/));
        
        for (const chunk2 of chunks2) {
            const words2 = new Set(chunk2.split(/\s+/));
            const intersection = new Set([...words1].filter(x => words2.has(x)));
            const union = new Set([...words1, ...words2]);
            const similarity = (intersection.size / union.size) * 100;
            
            if (similarity > 70) {
                matches++;
                break;
            }
        }
    }
    
    return (matches / chunks1.length) * 100;
}

// ============================================================
// GEMINI EMBEDDING (3072-dim)
// ============================================================
async function generateGeminiEmbedding(text: string): Promise<number[]> {
    if (!GEMINI_API_KEY) {
        throw new Error('GEMINI_API_KEY not set in .env');
    }
    
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2-preview:embedContent?key=${GEMINI_API_KEY}`;
    
    const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            model: 'models/gemini-embedding-2-preview',
            content: { parts: [{ text: text.substring(0, 8000) }] }
        })
    });
    
    if (!response.ok) {
        const error = await response.text();
        throw new Error(`Gemini API Error: ${response.status} - ${error}`);
    }
    
    const data = await response.json();
    return data.embedding.values;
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
// COMBINED FRAUD DETECTION
// ============================================================
interface FraudResult {
    isFraud: boolean;
    verdict: 'FRAUD' | 'BORDERLINE' | 'CLEAN';
    scores: {
        jaccard: number;
        chunks: number;
        gemini: number;
    };
    reason: string;
    processingTimeMs: number;
}

async function detectDocumentFraud(
    newText: string,
    existingText: string
): Promise<FraudResult> {
    const startTime = Date.now();
    
    // Tier 1: Fast Jaccard (word overlap)
    const jaccard = jaccardSimilarity(newText, existingText);
    
    // If Jaccard > 80%, immediate FRAUD
    if (jaccard > JACCARD_FRAUD_THRESHOLD) {
        return {
            isFraud: true,
            verdict: 'FRAUD',
            scores: { jaccard, chunks: 0, gemini: 0 },
            reason: `Near-duplicate detected (Jaccard: ${jaccard.toFixed(1)}%)`,
            processingTimeMs: Date.now() - startTime
        };
    }
    
    // Tier 2: Chunk matching
    const chunks = chunkSimilarity(newText, existingText);
    
    // If chunks > 30%, FRAUD
    if (chunks > CHUNK_FRAUD_THRESHOLD) {
        return {
            isFraud: true,
            verdict: 'FRAUD',
            scores: { jaccard, chunks, gemini: 0 },
            reason: `Local plagiarism detected (${chunks.toFixed(1)}% chunks match)`,
            processingTimeMs: Date.now() - startTime
        };
    }
    
    // Tier 3: Gemini embedding (semantic similarity)
    let gemini = 0;
    try {
        const [emb1, emb2] = await Promise.all([
            generateGeminiEmbedding(newText),
            generateGeminiEmbedding(existingText)
        ]);
        gemini = cosineSimilarity(emb1, emb2);
    } catch (err) {
        console.warn(chalk.yellow('Gemini API failed, using Jaccard + Chunks only'));
    }
    
    // Combined decision
    let verdict: 'FRAUD' | 'BORDERLINE' | 'CLEAN';
    let reason: string;
    
    if (gemini > GEMINI_FRAUD_THRESHOLD) {
        verdict = 'FRAUD';
        reason = `Gemini confirms high semantic similarity (${gemini.toFixed(1)}%)`;
    } else if (jaccard > JACCARD_BORDERLINE_THRESHOLD || chunks > 15 || gemini > GEMINI_BORDERLINE_THRESHOLD) {
        verdict = 'BORDERLINE';
        reason = `Moderate similarity - Jaccard: ${jaccard.toFixed(1)}%, Chunks: ${chunks.toFixed(1)}%, Gemini: ${gemini.toFixed(1)}%`;
    } else {
        verdict = 'CLEAN';
        reason = `Low similarity detected`;
    }
    
    return {
        isFraud: verdict === 'FRAUD',
        verdict,
        scores: { jaccard, chunks, gemini },
        reason,
        processingTimeMs: Date.now() - startTime
    };
}

// ============================================================
// MAIN
// ============================================================
async function main() {
    const args = process.argv.slice(2);
    
    if (args.length !== 2) {
        console.error(chalk.red('Usage: npx ts-node test-document-gemini-integration.ts <new_doc> <existing_doc>'));
        console.error(chalk.gray('Example: npx ts-node test-document-gemini-integration.ts test-documents/plagiarized.txt test-documents/original.txt'));
        process.exit(1);
    }
    
    const newDocPath = path.resolve(args[0]);
    const existingDocPath = path.resolve(args[1]);
    
    try {
        await fs.access(newDocPath);
        await fs.access(existingDocPath);
    } catch {
        console.error(chalk.red('❌ File not found'));
        process.exit(1);
    }
    
    const newText = await fs.readFile(newDocPath, 'utf-8');
    const existingText = await fs.readFile(existingDocPath, 'utf-8');
    
    console.log(chalk.cyan('\n╔══════════════════════════════════════════════════════════════════════════╗'));
    console.log(chalk.cyan('║         DOCUMENT FRAUD DETECTION – GEMINI + JACCARD + CHUNK           ║'));
    console.log(chalk.cyan('╚══════════════════════════════════════════════════════════════════════════╝'));
    
    console.log(chalk.gray(`\n📄 New Document: ${path.basename(newDocPath)}`));
    console.log(chalk.gray(`📄 Existing Document: ${path.basename(existingDocPath)}`));
    console.log(chalk.gray(`   New doc length: ${newText.length} chars`));
    console.log(chalk.gray(`   Existing doc length: ${existingText.length} chars`));
    
    console.log(chalk.gray('\n🔍 Running fraud detection pipeline...'));
    
    const result = await detectDocumentFraud(newText, existingText);
    
    console.log(chalk.bold('\n📊 SIMILARITY SCORES'));
    console.log(chalk.gray(`   Jaccard (word overlap): ${result.scores.jaccard.toFixed(2)}%`));
    console.log(chalk.gray(`   Chunk similarity: ${result.scores.chunks.toFixed(2)}%`));
    if (result.scores.gemini > 0) {
        console.log(chalk.gray(`   Gemini embedding: ${result.scores.gemini.toFixed(2)}%`));
    } else {
        console.log(chalk.gray(`   Gemini embedding: (disabled or failed)`));
    }
    
    console.log(chalk.bold('\n⚖️  FINAL VERDICT'));
    if (result.verdict === 'FRAUD') {
        console.log(chalk.red(`   FRAUD: ${result.reason}`));
        console.log(chalk.yellow('\n💡 ACTION: REJECT UPLOAD'));
    } else if (result.verdict === 'BORDERLINE') {
        console.log(chalk.yellow(`   BORDERLINE: ${result.reason}`));
        console.log(chalk.yellow('\n💡 ACTION: FLAG FOR MANUAL REVIEW'));
    } else {
        console.log(chalk.green(`   CLEAN: ${result.reason}`));
        console.log(chalk.green('\n💡 ACTION: ACCEPT UPLOAD'));
    }
    
    console.log(chalk.bold(`\n⏱️  Processing time: ${result.processingTimeMs}ms`));
    
    process.exit(result.verdict === 'FRAUD' ? 1 : 0);
}

main().catch(err => {
    console.error(chalk.red('\n❌ Fatal error:'), err);
    process.exit(1);
});