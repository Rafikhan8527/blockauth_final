// backend/server.ts - FIXED VERSION
import express from 'express';
import cors from 'cors';
import multer from 'multer';
import { createClient } from '@supabase/supabase-js';
import { ethers } from 'ethers';
import crypto from 'crypto';
import dotenv from 'dotenv';

// Type imports
import type { Request, Response, NextFunction } from 'express';
import type { MulterError } from 'multer';

// Load environment variables
dotenv.config();

// ============================================================================
// CONFIGURATION & VALIDATION
// ============================================================================

// Validate critical environment variables
const requiredEnvVars = [
  'PORT',
  'SUPABASE_URL',
  'SUPABASE_SERVICE_KEY',
  'BLOCKCHAIN_RPC',
  'PRIVATE_KEY',
  'CONTRACT_ADDRESS',
  'SUPABASE_BUCKET_NAME',
  'SUPABASE_TABLE_NAME'
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

// Configuration object
const config = {
  port: parseInt(process.env.PORT || '3001'),
  supabase: {
    url: process.env.SUPABASE_URL!,
    serviceKey: process.env.SUPABASE_SERVICE_KEY!,
    bucketName: process.env.SUPABASE_BUCKET_NAME!,
    tableName: process.env.SUPABASE_TABLE_NAME!
  },
  blockchain: {
    rpcUrl: process.env.BLOCKCHAIN_RPC!,
    privateKey: process.env.PRIVATE_KEY!,
    contractAddress: process.env.CONTRACT_ADDRESS!
  },
  storage: {
    maxFileSize: 50 * 1024 * 1024, // 50MB max file size
    allowedMimeTypes: [
      'image/jpeg', 'image/png', 'image/gif',
      'application/pdf',
      'text/plain',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  }
};

console.log('⚙️  BlockAuth Backend Configuration:');
console.log(`   Port: ${config.port}`);
console.log(`   Supabase Table: ${config.supabase.tableName}`);
console.log(`   Supabase Bucket: ${config.supabase.bucketName}`);
console.log(`   Contract Address: ${config.blockchain.contractAddress}`);

// ============================================================================
// INITIALIZE CLIENTS
// ============================================================================

// Initialize Supabase client
const supabase = createClient(config.supabase.url, config.supabase.serviceKey);

// Initialize Ethereum provider and signer
const provider = new ethers.JsonRpcProvider(config.blockchain.rpcUrl);
const signer = new ethers.Wallet(config.blockchain.privateKey, provider);

// Contract ABI - MUST match your deployed contract exactly
const contractABI = [
  "function registerFile(bytes32 fileHash, address owner) external",
  "function verifyFile(bytes32 fileHash) external view returns (bool, address, uint256)",
  "function getBackendWallet() external view returns (address)",
  "event FileRegistered(bytes32 indexed fileHash, address indexed owner, uint256 timestamp)"
] as const;

const contract = new ethers.Contract(
  config.blockchain.contractAddress,
  contractABI,
  signer
);

// Type assertion for contract methods
const contractWithMethods = contract as ethers.Contract & {
  registerFile: (fileHash: string, owner: string, options?: any) => Promise<any>;
  verifyFile: (fileHash: string) => Promise<[boolean, string, bigint]>;
  getBackendWallet: () => Promise<string>;
};

// ============================================================================
// MIDDLEWARE SETUP
// ============================================================================

const app = express();

// CORS configuration
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  credentials: true
}));

// JSON parsing
app.use(express.json());

// Multer setup
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: {
    fileSize: config.storage.maxFileSize
  },
  fileFilter: (req: any, file: any, cb: any) => {
    if (config.storage.allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} not allowed`));
    }
  }
});

// ============================================================================
// TYPES
// ============================================================================

interface AuthUser {
  id: string;
  email: string;
}

interface FileMetadata {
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
}

interface BlockchainResult {
  txHash: string;
  gasUsed: string;
}

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// ============================================================================
// AUTHENTICATION MIDDLEWARE
// ============================================================================

const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No authorization token provided' });
    }

    const token = authHeader.split(' ')[1];
    
    // Verify token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    // Add user info to request
    req.user = {
      id: user.id,
      email: user.email || ''
    };

    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function generateFileHash(fileBuffer: Buffer): string {
  const hash = crypto.createHash('sha256');
  hash.update(fileBuffer);
  return '0x' + hash.digest('hex');
}

function isValidEthereumAddress(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

async function uploadToSupabaseStorage(
  userId: string, 
  fileName: string, 
  fileBuffer: Buffer
): Promise<{ storagePath: string; publicUrl: string }> {
  const sanitizedName = fileName.replace(/[^a-zA-Z0-9.-]/g, '_');
  const storagePath = `users/${userId}/${Date.now()}_${sanitizedName}`;
  
  const { error } = await supabase.storage
    .from(config.supabase.bucketName)
    .upload(storagePath, fileBuffer, {
      contentType: 'application/octet-stream',
      upsert: false
    });

  if (error) {
    console.error('Supabase storage error:', error);
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const { data: { publicUrl } } = supabase.storage
    .from(config.supabase.bucketName)
    .getPublicUrl(storagePath);

  return { storagePath, publicUrl };
}

async function storeFileMetadata(fileData: FileMetadata): Promise<string> {
  const { data, error } = await supabase
    .from(config.supabase.tableName)
    .insert([fileData])
    .select('id')
    .single();

  if (error) {
    console.error('Database error:', error);
    throw new Error(`Database insert failed: ${error.message}`);
  }
  
  return data.id;
}

async function registerOnBlockchain(
  fileHash: string, 
  walletAddress: string
): Promise<BlockchainResult> {
  try {
    console.log(`⛓️  Registering on blockchain: ${fileHash} for ${walletAddress}`);
    
    // Convert hash to bytes32 format expected by contract
    const bytes32Hash = ethers.hexlify(ethers.toBeArray(fileHash));
    
    // Check if already registered first
    try {
      const [isRegistered] = await contractWithMethods.verifyFile(bytes32Hash);
      if (isRegistered) {
        throw new Error('File already registered on blockchain');
      }
    } catch (checkError) {
      // Verification might fail if not registered, that's fine
    }
    
    // Estimate gas - FIXED: Use proper ethers v6 method
    const gasEstimate = await (contractWithMethods.registerFile as any).estimateGas(
      bytes32Hash,
      walletAddress
    );
    
    console.log(`⛽ Gas estimate: ${gasEstimate.toString()}`);
    
    // Send transaction
    const tx = await contractWithMethods.registerFile(bytes32Hash, walletAddress, {
      gasLimit: Math.floor(Number(gasEstimate) * 1.2) // 20% buffer
    });
    
    console.log(`📨 Transaction sent: ${tx.hash}`);
    
    // Wait for confirmation
    const receipt = await tx.wait();
    console.log(`✅ Transaction confirmed in block: ${receipt?.blockNumber}`);
    
    return {
      txHash: tx.hash,
      gasUsed: receipt?.gasUsed?.toString() || '0'
    };
    
  } catch (error: any) {
    console.error('Blockchain registration error details:', {
      code: error.code,
      reason: error.reason,
      message: error.message,
      data: error.data
    });
    
    if (error.code === 'CALL_EXCEPTION') {
      if (error.reason?.includes('File already registered')) {
        throw new Error('File already registered on blockchain');
      }
      throw new Error(`Contract call failed: ${error.reason || 'Unknown error'}`);
    } else if (error.code === 'INSUFFICIENT_FUNDS') {
      throw new Error('Backend wallet has insufficient funds for gas');
    } else if (error.message.includes('already registered')) {
      throw new Error('File already registered on blockchain');
    } else {
      throw new Error(`Blockchain error: ${error.reason || error.message}`);
    }
  }
}

// ============================================================================
// API ENDPOINTS
// ============================================================================

app.post('/api/upload', authMiddleware, upload.single('file'), async (req: Request, res: Response) => {
  const startTime = Date.now();
  
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const user = req.user;
    const { walletAddress } = req.body;
    const file = req.file;

    // Validation
    if (!file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    if (!walletAddress || !isValidEthereumAddress(walletAddress)) {
      return res.status(400).json({ error: 'Valid Ethereum wallet address required' });
    }

    console.log(`\n📤 Upload started for user: ${user.id.substring(0, 8)}...`);

    // Step 1: Generate hash
    const fileHash = generateFileHash(file.buffer);
    console.log(`🔐 Hash generated: ${fileHash.substring(0, 16)}...`);

    // Step 2: Quick DB check (optional)
    const { data: existingFile } = await supabase
      .from(config.supabase.tableName)
      .select('id')
      .eq('file_hash', fileHash)
      .eq('user_id', user.id)
      .maybeSingle();

    if (existingFile) {
      return res.status(409).json({ 
        error: 'This file has already been uploaded',
        fileHash 
      });
    }

    // Step 3: Upload to Supabase Storage
    console.log(`💾 Uploading to Supabase storage...`);
    const { storagePath, publicUrl } = await uploadToSupabaseStorage(
      user.id,
      file.originalname,
      file.buffer
    );
    console.log(`✅ File stored: ${storagePath}`);

    // Step 4: Register on blockchain
    console.log(`⛓️  Registering on blockchain...`);
    const { txHash, gasUsed } = await registerOnBlockchain(fileHash, walletAddress);
    console.log(`✅ Blockchain registration complete: ${txHash.substring(0, 16)}...`);

    // Step 5: Store metadata
    const fileMetadata: FileMetadata = {
      user_id: user.id,
      file_name: file.originalname,
      file_hash: fileHash,
      wallet_address: walletAddress,
      storage_path: storagePath,
      public_url: publicUrl,
      tx_hash: txHash,
      file_size: file.size,
      mime_type: file.mimetype,
      gas_used: gasUsed,
      blockchain_status: 'confirmed'
    };

    const dbRecordId = await storeFileMetadata(fileMetadata);
    console.log(`📝 Metadata stored in ${config.supabase.tableName}: ${dbRecordId}`);

    // Step 6: Return success
    const totalTime = Date.now() - startTime;
    console.log(`🎉 Upload completed in ${totalTime}ms\n`);

    res.status(201).json({
      success: true,
      message: 'File uploaded and registered successfully',
      data: {
        fileId: dbRecordId,
        fileHash,
        txHash,
        publicUrl,
        storagePath,
        gasUsed,
        timestamp: new Date().toISOString(),
        processingTime: `${totalTime}ms`
      }
    });

  } catch (error: any) {
    const totalTime = Date.now() - startTime;
    console.error(`❌ Upload failed after ${totalTime}ms:`, error.message);
    
    let statusCode = 500;
    let errorMessage = 'Internal server error';
    
    if (error.message.includes('already registered')) {
      statusCode = 409;
      errorMessage = error.message;
    } else if (error.message.includes('insufficient funds')) {
      statusCode = 402;
      errorMessage = error.message;
    } else if (error.message.includes('Storage') || error.message.includes('Supabase')) {
      statusCode = 503;
      errorMessage = 'Storage service unavailable';
    } else if (error.message.includes('Contract call')) {
      statusCode = 400;
      errorMessage = error.message;
    }
    
    res.status(statusCode).json({ 
      success: false, 
      error: errorMessage,
      processingTime: `${totalTime}ms`
    });
  }
});

app.get('/api/files', authMiddleware, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'User not authenticated' });
    }

    const user = req.user;
    
    const { data: files, error } = await supabase
      .from(config.supabase.tableName)
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;

    // Verify blockchain status for each file
    const filesWithVerification = await Promise.all(
      (files || []).map(async (file: any) => {
        try {
          const bytes32Hash = ethers.hexlify(ethers.toBeArray(file.file_hash));
          const [isRegistered, owner, timestamp] = await contractWithMethods.verifyFile(bytes32Hash);
          
          return {
            ...file,
            blockchain: {
              isRegistered: Boolean(isRegistered),
              owner,
              timestamp: timestamp.toString(),
              verified: isRegistered && 
                       owner.toLowerCase() === file.wallet_address.toLowerCase()
            }
          };
        } catch (error) {
          console.error(`Verification failed for ${file.file_hash}:`, error);
          return {
            ...file,
            blockchain: {
              isRegistered: false,
              owner: null,
              timestamp: null,
              verified: false,
              error: 'Verification failed'
            }
          };
        }
      })
    );

    res.json({
      success: true,
      count: filesWithVerification.length,
      files: filesWithVerification
    });

  } catch (error: any) {
    console.error('Get files error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Failed to retrieve files' 
    });
  }
});

app.post('/api/verify', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { fileHash } = req.body;
    
    if (!fileHash || !fileHash.startsWith('0x') || fileHash.length !== 66) {
      return res.status(400).json({ 
        error: 'Valid file hash required (0x prefixed, 64 hex characters)' 
      });
    }

    // Check database
    const { data: fileRecord } = await supabase
      .from(config.supabase.tableName)
      .select('*')
      .eq('file_hash', fileHash)
      .maybeSingle();

    // Check blockchain
    const bytes32Hash = ethers.hexlify(ethers.toBeArray(fileHash));
    let blockchainResult: [boolean, string, bigint] = [false, ethers.ZeroAddress, BigInt(0)];
    let blockchainError = null;
    
    try {
      blockchainResult = await contractWithMethods.verifyFile(bytes32Hash);
    } catch (error: any) {
      blockchainError = error;
    }

    const [isRegistered, owner, timestamp] = blockchainResult;
    const blockchainVerified = isRegistered && fileRecord && 
      owner.toLowerCase() === fileRecord.wallet_address.toLowerCase();

    const response = {
      success: true,
      verified: blockchainVerified,
      details: {
        database: {
          exists: !!fileRecord,
          record: fileRecord ? {
            fileName: fileRecord.file_name,
            uploadedAt: fileRecord.created_at,
            walletAddress: fileRecord.wallet_address
          } : null
        },
        blockchain: {
          isRegistered: Boolean(isRegistered),
          owner,
          timestamp: timestamp.toString(),
          registeredAt: timestamp > 0 ? new Date(Number(timestamp) * 1000).toISOString() : null,
          error: blockchainError?.message || null
        },
        match: blockchainVerified
      }
    };

    // For FYP demo logging
    console.log(`🔍 Verification for ${fileHash.substring(0, 16)}...:`);
    console.log(`   Database: ${fileRecord ? 'Found' : 'Not found'}`);
    console.log(`   Blockchain: ${isRegistered ? 'Registered' : 'Not registered'}`);
    console.log(`   Match: ${blockchainVerified ? '✅ Verified' : '❌ Not verified'}`);

    res.json(response);

  } catch (error: any) {
    console.error('Verification error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'Verification failed',
      details: error.message 
    });
  }
});

app.get('/api/health', async (req: Request, res: Response) => {
  interface HealthResponse {
    timestamp: string;
    uptime: number;
    status: string;
    services: {
      supabase: {
        status: string;
        error?: string;
        tableExists?: boolean;
      };
      blockchain: {
        status: string;
        network?: string;
        chainId?: bigint;
        blockNumber?: number;
        wallet?: {
          address: string;
          balance: string;
        };
        contract?: {
          address: string;
          deployed: boolean;
        };
        error?: string;
      };
    };
  }

  const healthChecks: HealthResponse = {
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    status: 'healthy',
    services: {
      supabase: { status: 'unhealthy' },
      blockchain: { status: 'unhealthy' }
    }
  };

  try {
    // Check Supabase connection
    const { data: supabaseTest, error: supabaseError } = await supabase
      .from(config.supabase.tableName)
      .select('count', { count: 'exact', head: true });
    
    healthChecks.services.supabase = {
      status: supabaseError ? 'unhealthy' : 'healthy',
      error: supabaseError?.message || undefined,
      tableExists: !supabaseError
    };
  } catch (error: any) {
    healthChecks.services.supabase = {
      status: 'unhealthy',
      error: error.message || 'Unknown error'
    };
  }

  try {
    // Check Blockchain connection
    const blockNumber = await provider.getBlockNumber();
    const network = await provider.getNetwork();
    const walletAddress = await signer.getAddress();
    const balance = await provider.getBalance(walletAddress);
    
    // Check contract
    const contractCode = await provider.getCode(config.blockchain.contractAddress);
    
    healthChecks.services.blockchain = {
      status: 'healthy',
      network: network.name,
      chainId: network.chainId,
      blockNumber,
      wallet: {
        address: walletAddress,
        balance: ethers.formatEther(balance)
      },
      contract: {
        address: config.blockchain.contractAddress,
        deployed: contractCode !== '0x'
      }
    };
  } catch (error: any) {
    healthChecks.services.blockchain = {
      status: 'unhealthy',
      error: error.message || 'Unknown error'
    };
  }

  // Determine overall status
  const allHealthy = Object.values(healthChecks.services).every(
    (service) => service.status === 'healthy'
  );

  const statusCode = allHealthy ? 200 : 503;
  healthChecks.status = allHealthy ? 'healthy' : 'unhealthy';

  res.status(statusCode).json(healthChecks);
});

// ============================================================================
// ERROR HANDLING & SERVER START
// ============================================================================

// FIXED: Remove '*' parameter from 404 handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ 
    success: false, 
    error: `Route ${req.originalUrl} not found` 
  });
});

app.use((error: Error, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled error:', error);
  
  if ((error as MulterError).code) {
    const multerError = error as MulterError;
    if (multerError.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ 
        error: `File too large. Max size: ${config.storage.maxFileSize / 1024 / 1024}MB` 
      });
    }
    return res.status(400).json({ error: `File upload error: ${error.message}` });
  }
  
  res.status(500).json({ 
    success: false, 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? error.message : undefined
  });
});

async function startServer() {
  try {
    console.log('\n🔍 BlockAuth Backend - Pre-flight Checks:');
    console.log('='.repeat(50));
    
    // Test Supabase
    console.log('Testing Supabase connection...');
    const { data: supabaseTest, error: supabaseError } = await supabase
      .from(config.supabase.tableName)
      .select('count', { count: 'exact', head: true });
    
    if (supabaseError) {
      console.warn(`⚠️  Supabase table "${config.supabase.tableName}" might not exist yet`);
      console.warn(`   Error: ${supabaseError.message}`);
      console.warn(`   You'll need to create this table in Supabase dashboard`);
    } else {
      console.log(`✅ Supabase connected, table "${config.supabase.tableName}" accessible`);
    }
    
    // Test Blockchain
    console.log('\nTesting Blockchain connection...');
    const network = await provider.getNetwork();
    const walletAddress = await signer.getAddress();
    const balance = await provider.getBalance(walletAddress);
    const balanceEth = ethers.formatEther(balance);
    
    console.log(`✅ Network: ${network.name} (Chain ID: ${network.chainId})`);
    console.log(`✅ Backend wallet: ${walletAddress}`);
    console.log(`✅ Balance: ${balanceEth} ETH`);
    
    if (parseFloat(balanceEth) < 0.01) {
      console.warn(`⚠️  LOW BALANCE: Add Sepolia ETH to ${walletAddress}`);
      console.warn(`   Get test ETH from: https://sepoliafaucet.com`);
    }
    
    // Test Contract
    console.log('\nTesting Smart Contract...');
    const contractCode = await provider.getCode(config.blockchain.contractAddress);
    
    if (contractCode === '0x') {
      console.error(`❌ Contract not deployed at ${config.blockchain.contractAddress}`);
      console.error(`   Deploy contract first: npx hardhat run deploy.js --network sepolia`);
      console.error(`   Then update CONTRACT_ADDRESS in backend/.env`);
      process.exit(1);
    } else {
      console.log(`✅ Contract found at ${config.blockchain.contractAddress}`);
      
      try {
        const backendWallet = await contractWithMethods.getBackendWallet();
        console.log(`✅ Contract backend wallet: ${backendWallet}`);
        
        if (backendWallet.toLowerCase() !== walletAddress.toLowerCase()) {
          console.warn(`⚠️  WARNING: Contract expects backend wallet: ${backendWallet}`);
          console.warn(`   Current backend wallet: ${walletAddress}`);
        }
      } catch (error) {
        console.log('ℹ️  getBackendWallet() not available in contract');
      }
    }
    
    console.log('='.repeat(50));
    
    // Start server
    app.listen(config.port, () => {
      console.log('\n🚀 BlockAuth Backend Server Started');
      console.log(`📡 Port: ${config.port}`);
      console.log(`🌐 URL: http://localhost:${config.port}`);
      console.log(`📊 Max file size: ${config.storage.maxFileSize / 1024 / 1024}MB`);
      console.log('\n🛡️  Protected Endpoints (JWT required):');
      console.log(`   POST /api/upload   - Upload file & register on blockchain`);
      console.log(`   GET  /api/files    - Get user's files with verification`);
      console.log(`   POST /api/verify   - Verify file against blockchain`);
      console.log('\n🔓 Public Endpoints:');
      console.log(`   GET  /api/health   - System health check\n`);
    });
    
  } catch (error) {
    console.error('❌ Server startup failed:', error);
    process.exit(1);
  }
}

process.on('SIGINT', () => {
  console.log('\n👋 Shutting down gracefully...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Received termination signal...');
  process.exit(0);
});

startServer();