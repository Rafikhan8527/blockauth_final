// backend/routes/upload.ts
import express from "express";
import multer from "multer";
import { createClient } from "@supabase/supabase-js";
import { createHash } from "crypto";
import { ethers } from "ethers";
import { GeminiDocumentService } from "../services/geminiDocument.service";
import { GeminiVisionService } from "../services/geminiVision.service";
import { authMiddleware } from "../middleware/auth";
import path from "path";
import chalk from "chalk";
import sharp from "sharp";

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024 },
});

// Gemini Services
const geminiDocumentService = new GeminiDocumentService();
const geminiVisionService = new GeminiVisionService();

// ===========================================
// DEFINE TYPES
// ===========================================
interface BlockchainResult {
  success: boolean;
  txHash?: string;
  error?: string;
}

// File type constants
const DOCUMENT_EXTENSIONS = [
  ".txt",
  ".pdf",
  ".doc",
  ".docx",
  ".md",
  ".rtf",
  ".json",
];
const DOCUMENT_MIME_TYPES = [
  "text/plain",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/markdown",
  "application/rtf",
  "application/json",
];

const IMAGE_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".bmp",
  ".tiff",
];
const IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/tiff",
];

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
      };
    }
  }
}

function detectFileType(
  filename: string,
  mimetype: string,
): "image" | "document" | "unknown" {
  const ext = path.extname(filename).toLowerCase();

  if (
    DOCUMENT_EXTENSIONS.includes(ext) ||
    DOCUMENT_MIME_TYPES.includes(mimetype)
  ) {
    return "document";
  }

  if (IMAGE_EXTENSIONS.includes(ext) || IMAGE_MIME_TYPES.includes(mimetype)) {
    return "image";
  }

  return "unknown";
}

// Initialize blockchain
let provider: ethers.JsonRpcProvider | null = null;
let contract: ethers.Contract | null = null;

if (
  process.env.BLOCKCHAIN_RPC &&
  process.env.PRIVATE_KEY &&
  process.env.CONTRACT_ADDRESS
) {
  try {
    provider = new ethers.JsonRpcProvider(process.env.BLOCKCHAIN_RPC);
    const signer = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

    contract = new ethers.Contract(
      process.env.CONTRACT_ADDRESS,
      [
        "function registerFile(bytes32 fileHash, address owner) external",
        "function verifyFile(bytes32 fileHash) external view returns (bool, address, uint256)",
        "function getBackendWallet() external view returns (address)",
      ],
      signer,
    );
    console.log(chalk.green("✅ Blockchain initialized"));
  } catch (error) {
    const err = error as Error;
    console.log(
      chalk.yellow(`⚠️ Blockchain initialization failed: ${err.message}`),
    );
  }
}

async function checkBlockchain(
  fileHash: string,
): Promise<{ exists: boolean; owner?: string; timestamp?: Date }> {
  if (!contract) {
    return { exists: false };
  }

  try {
    const bytes32Hash = `0x${fileHash}`;
    const [isRegistered, owner, timestamp] =
      await contract.verifyFile(bytes32Hash);

    if (isRegistered) {
      return {
        exists: true,
        owner,
        timestamp:
          timestamp > 0n ? new Date(Number(timestamp) * 1000) : undefined,
      };
    }
    return { exists: false };
  } catch (error) {
    const err = error as Error;
    console.log(chalk.yellow(`⚠️ Blockchain check error: ${err.message}`));
    return { exists: false };
  }
}

async function registerOnBlockchain(
  fileHash: string,
  walletAddress: string,
): Promise<BlockchainResult> {
  if (!contract) {
    return { success: false };
  }

  try {
    const bytes32Hash = `0x${fileHash}`;
    const tx = await contract.registerFile(bytes32Hash, walletAddress);
    const receipt = await tx.wait();

    return {
      success: true,
      txHash: tx.hash,
    };
  } catch (error) {
    const err = error as Error;
    console.log(
      chalk.yellow(`⚠️ Blockchain registration error: ${err.message}`),
    );
    return {
      success: false,
      error: err.message,
    };
  }
}

router.post(
  "/upload",
  authMiddleware,
  upload.single("file"),
  async (req, res) => {
    const startTime = Date.now();

    try {
      if (!req.file) {
        return res.status(400).json({ error: "No file provided" });
      }

      if (!req.user) {
        return res.status(401).json({ error: "Not authenticated" });
      }

      // STEP 1: DETECT FILE TYPE
      const fileType = detectFileType(req.file.originalname, req.file.mimetype);

      console.log(chalk.cyan(`\n📤 Upload: ${req.file.originalname}`));
      console.log(chalk.gray(`   Type: ${fileType}`));
      console.log(
        chalk.gray(`   Size: ${(req.file.size / 1024).toFixed(2)} KB`),
      );
      console.log(chalk.gray(`   MIME: ${req.file.mimetype}`));
      console.log(chalk.gray(`   User: ${req.user.id.substring(0, 8)}...`));

      if (fileType === "unknown") {
        return res.status(400).json({
          success: false,
          error: "Unsupported file type",
          details: "Please upload an image or document",
        });
      }

      // STEP 2: GENERATE HASH
      const fileHash = createHash("sha256")
        .update(req.file.buffer)
        .digest("hex");
      console.log(chalk.blue(`🔐 File Hash: ${fileHash.substring(0, 16)}...`));

      // STEP 3: CHECK BLOCKCHAIN FIRST
      console.log(chalk.blue(`⛓️  Checking blockchain...`));
      const blockchainCheck = await checkBlockchain(fileHash);

      if (blockchainCheck.exists) {
        console.log(chalk.red(`❌ File already registered on blockchain`));
        return res.status(409).json({
          success: false,
          error: "File already registered on blockchain",
          details: {
            registered: true,
            owner: blockchainCheck.owner,
            timestamp: blockchainCheck.timestamp,
          },
        });
      }

      console.log(chalk.green(`✅ No blockchain record found`));

      // STEP 4: CREATE SUPABASE CLIENT
      const supabase = createClient(
        process.env.SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_KEY!,
      );

      // STEP 5: CHECK DATABASE FOR EXACT MATCH
      const tableName = fileType === "document" ? "documents" : "files";

      const { data: existingFile, error: checkError } = await supabase
        .from(tableName)
        .select("id, user_id, file_name, created_at")
        .eq("file_hash", fileHash)
        .maybeSingle();

      if (existingFile) {
        console.log(chalk.red(`❌ File already exists in database`));
        return res.status(409).json({
          success: false,
          error: "File already exists",
          details: {
            exists: true,
            uploadedBy:
              existingFile.user_id === req.user.id ? "you" : "another user",
            fileName: existingFile.file_name,
            uploadedAt: existingFile.created_at,
          },
        });
      }

      // STEP 6: RUN GEMINI FRAUD DETECTION
      let fraudResult = null;

      if (fileType === "document") {
        console.log(
          chalk.blue(`\n📄 Running Gemini document fraud detection...`),
        );
        fraudResult = await geminiDocumentService.detectFraud(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype,
          req.user.id,
        );
      } else if (fileType === "image") {
        console.log(
          chalk.blue(`\n🖼️ Running Gemini Vision fraud detection...`),
        );
        fraudResult = await geminiVisionService.detectFraud(
          req.file.buffer,
          req.file.originalname,
          req.user.id,
        );
      }

      if (fraudResult?.isFraud) {
        console.log(
          chalk.red(
            `\n❌ FRAUD DETECTED: ${fraudResult.similarity?.toFixed(1)}% similar`,
          ),
        );
        fraudResult.reasons?.forEach((reason) =>
          console.log(chalk.red(`   • ${reason}`)),
        );

        return res.status(409).json({
          success: false,
          error: "Copyright infringement detected",
          fraudDetected: true,
          similarity: fraudResult.similarity,
          matchedFile: fraudResult.matchedImage || fraudResult.matchedDocument,
          reasons: fraudResult.reasons,
          processingTime: fraudResult.processingTimeMs,
        });
      }

      // STEP 7: UPLOAD TO STORAGE
      console.log(chalk.blue(`\n💾 Uploading to storage...`));
      const fileName = `${fileType}s/${req.user.id}/${Date.now()}_${req.file.originalname}`;
      const { error: uploadError } = await supabase.storage
        .from(process.env.SUPABASE_BUCKET_NAME || "files")
        .upload(fileName, req.file.buffer);

      if (uploadError) {
        throw new Error(`Storage upload failed: ${uploadError.message}`);
      }

      // Get public URL
      const { data: urlData } = supabase.storage
        .from(process.env.SUPABASE_BUCKET_NAME || "files")
        .getPublicUrl(fileName);

      // STEP 8: EXTRACT FEATURES & GENERATE EMBEDDING
      let docFeatures = null;
      let imageEmbedding = null;

      if (fileType === "document") {
        const text = await geminiDocumentService.extractText(
          req.file.buffer,
          req.file.originalname,
          req.file.mimetype,
        );

        const embedding = await geminiDocumentService.generateEmbedding(text);

        const words = text
          .toLowerCase()
          .replace(/[^\w\s]/g, "")
          .split(/\s+/)
          .filter((w) => w.length > 0);

        docFeatures = {
          metadata: {
            wordCount: words.length,
            uniqueWordCount: new Set(words).size,
            sentenceCount: text
              .split(/[.!?]+/)
              .filter((s) => s.trim().length > 0).length,
          },
          fingerprint: {
            fuzzyHash: createHash("sha256").update(text).digest("hex"),
            structure: [words.length],
          },
          fullText: text,
          embedding: embedding,
        };
      } else if (fileType === "image") {
        imageEmbedding = await geminiVisionService.generateImageEmbedding(
          req.file.buffer,
        );
        console.log(
          chalk.green(
            `   ✅ Saving ${imageEmbedding.length}-dim image embedding`,
          ),
        );
      }

      // STEP 9: SAVE TO DATABASE
      const fileExt =
        req.file.originalname.split(".").pop()?.toLowerCase() || "unknown";

      // Get wallet address from request (sent by frontend)
      const walletAddress = req.body.walletAddress || "";

      // Add this after: const walletAddress = req.body.walletAddress || "";

// ===========================================
// VERIFY WALLET OWNERSHIP
// ===========================================
if (walletAddress && walletAddress.startsWith("0x")) {
  const supabaseCheck = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_KEY!);

  const { data: walletRecord, error: walletError } = await supabaseCheck
    .from("wallet_ownership")
    .select("user_id, wallet_type")
    .eq("wallet_address", walletAddress.toLowerCase())
    .maybeSingle();

  if (walletError || !walletRecord) {
    return res.status(403).json({ success: false, error: "Wallet not verified. Please connect your wallet first." });
  }

  if (walletRecord.user_id !== req.user.id) {
    return res.status(403).json({ success: false, error: "This wallet belongs to another user. Please use your own wallet." });
  }

  await supabaseCheck.from("wallet_ownership").update({ last_used_at: new Date().toISOString() }).eq("wallet_address", walletAddress.toLowerCase());

  console.log(`✅ Wallet verified: ${walletAddress}`);
}

      // Common fields for both tables
      const insertData: any = {
        user_id: req.user.id,
        file_name: req.file.originalname,
        file_type: fileExt,
        file_size: req.file.size,
        storage_path: fileName,
        public_url: urlData.publicUrl,
        file_hash: fileHash,
        wallet_address: walletAddress,
        created_at: new Date().toISOString(),
        fraud_checked: true,
        fraud_passed: !fraudResult?.isFraud,
        aura_version: "4.0-gemini",
      };

      // Add document-specific fields (NO CHANGES HERE)
      if (fileType === "document" && docFeatures) {
        insertData.word_count = docFeatures.metadata.wordCount;
        insertData.unique_words = docFeatures.metadata.uniqueWordCount;
        insertData.sentence_count = docFeatures.metadata.sentenceCount;
        insertData.fuzzy_hash = docFeatures.fingerprint.fuzzyHash;
        insertData.text = docFeatures.fullText?.substring(0, 10000);
        insertData.status = "verified";
        insertData.blockchain_status = "pending";

        if (docFeatures.embedding) {
          insertData.gemini_embedding_3072 = docFeatures.embedding;
          insertData.embedding_model = "gemini-embedding-2-preview";
          insertData.embedding_dimensions = docFeatures.embedding.length;
          console.log(
            chalk.green(
              `   ✅ Saving ${docFeatures.embedding.length}-dim document embedding`,
            ),
          );
        }
      }

      // ✅ CHANGES HERE - Add image-specific fields with blockchain_status
      if (fileType === "image" && imageEmbedding) {
        insertData.gemini_vision_embedding = imageEmbedding;
        insertData.embedding_model = "gemini-embedding-2-preview";
        insertData.embedding_dimensions = imageEmbedding.length;
        insertData.fraud_similarity = fraudResult?.similarity || 0;
        insertData.blockchain_status = "pending"; // ✅ ADDED: Initial status

        try {
          const metadata = await sharp(req.file.buffer).metadata();
          insertData.width = metadata.width;
          insertData.height = metadata.height;
        } catch (e) {
          // Ignore
        }
      }

      // Add fraud results
      if (fraudResult) {
        insertData.fraud_reasons = fraudResult.reasons;
        insertData.fraud_confidence =
          fraudResult.confidence ||
          (fraudResult.similarity > 85 ? "HIGH" : "LOW");
        insertData.fraud_similarity = fraudResult.similarity;
      }

      const { data: newRecord, error: dbError } = await supabase
        .from(tableName)
        .insert(insertData)
        .select()
        .single();

      if (dbError) {
        await supabase.storage
          .from(process.env.SUPABASE_BUCKET_NAME || "files")
          .remove([fileName]);

        throw new Error(`Database insert failed: ${dbError.message}`);
      }

      // STEP 10: REGISTER ON BLOCKCHAIN
      let blockchainResult: BlockchainResult = { success: false };

      if (contract) {
        if (!walletAddress || !walletAddress.startsWith("0x")) {
          console.log(
            chalk.yellow(`⚠️ Invalid wallet address: ${walletAddress}`),
          );
        } else {
          console.log(chalk.blue(`\n⛓️  Registering on blockchain...`));
          blockchainResult = await registerOnBlockchain(
            fileHash,
            walletAddress,
          );

          if (blockchainResult.success && blockchainResult.txHash) {
            console.log(
              chalk.green(
                `✅ Blockchain registration complete: ${blockchainResult.txHash}`,
              ),
            );

            console.log(
              chalk.blue(
                `📊 Updating blockchain_status to 'confirmed' for file ID: ${newRecord.id}`,
              ),
            );

            await supabase
              .from(tableName)
              .update({
                tx_hash: blockchainResult.txHash,
                blockchain_status: "confirmed",
              })
              .eq("id", newRecord.id);

            // Verify it worked
            const { data: verify } = await supabase
              .from(tableName)
              .select("blockchain_status")
              .eq("id", newRecord.id)
              .single();

            console.log(
              chalk.blue(
                `📊 After update, blockchain_status = ${verify?.blockchain_status}`,
              ),
            );
          } else {
            console.log(
              chalk.yellow(
                `⚠️ Blockchain registration pending: ${blockchainResult.error || "Unknown error"}`,
              ),
            );
          }
        }
      }

      // STEP 11: RETURN SUCCESS
      console.log(
        chalk.green(`\n✅ Upload complete in ${Date.now() - startTime}ms`),
      );

      const response: any = {
        success: true,
        message: "File uploaded successfully",
        fileType,
        fraudDetected: false,
        data: {
          id: newRecord.id,
          fileName: newRecord.file_name,
          publicUrl: newRecord.public_url,
          fileHash: fileHash.substring(0, 16) + "...",
        },
        processingTime: Date.now() - startTime,
      };

      if (fileType === "document" && docFeatures) {
        response.data.wordCount = docFeatures.metadata.wordCount;
        response.data.similarity = fraudResult?.similarity || 0;
      }

      if (fileType === "image" && imageEmbedding) {
        response.data.dimensions = imageEmbedding.length;
        response.data.similarity = fraudResult?.similarity || 0;
      }

      if (blockchainResult.success && blockchainResult.txHash) {
        response.data.blockchain = {
          status: "confirmed",
          txHash: blockchainResult.txHash,
        };
      } else if (contract) {
        response.data.blockchain = {
          status: "pending",
          error: blockchainResult.error,
        };
      }

      res.status(201).json(response);
    } catch (error) {
      const err = error as Error;
      console.error(chalk.red("\n❌ Upload error:"), err);
      res.status(500).json({
        success: false,
        error: err.message || "Internal server error",
      });
    }
  },
);

export default router;
