// backend/server.ts - UPDATED with wallet routes
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

// Import routes
import uploadRoutes from './routes/upload';
import walletRoutes from './routes/wallet';  // 👈 ADD THIS LINE

// ============================================================================
// VALIDATE ENVIRONMENT VARIABLES
// ============================================================================
const requiredEnvVars = [
  'PORT', 'SUPABASE_URL', 'SUPABASE_SERVICE_KEY',
  'BLOCKCHAIN_RPC', 'PRIVATE_KEY', 'CONTRACT_ADDRESS',
  'SUPABASE_BUCKET_NAME', 'SUPABASE_TABLE_NAME'
];

for (const envVar of requiredEnvVars) {
  if (!process.env[envVar]) {
    console.error(`❌ Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

// ============================================================================
// EXPRESS SETUP
// ============================================================================
const app = express();
const port = parseInt(process.env.PORT || '3001');

// CORS configuration
app.use(cors({
  origin: [
    'http://localhost:5173', 
    'http://localhost:3000',
    'http://192.168.18.16:5173',
    'http://192.168.18.16:3001'
  ],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

app.use(express.json());

// ============================================================================
// ROUTES
// ============================================================================
app.use('/api', uploadRoutes);      // Upload routes
app.use('/api/wallet', walletRoutes);  // 👈 ADD THIS LINE - Wallet routes

// ============================================================================
// HEALTH CHECK
// ============================================================================
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    version: 'AURA v4.0 Unified',
    timestamp: new Date().toISOString(),
    endpoints: {
      upload: '/api/upload',
      wallet: '/api/wallet/verify',
      myWallets: '/api/wallet/my-wallets'
    }
  });
});

// ============================================================================
// START SERVER
// ============================================================================
app.listen(port, () => {
  console.log('\n🚀 UNIFIED AURA v4.0 Server Started');
  console.log(`📡 Port: ${port}`);
  console.log(`🖼️  Image Detection: ACTIVE`);
  console.log(`📄 Document Detection: ACTIVE`);
  console.log(`🔐 Wallet Routes: ACTIVE`);
  console.log(`🌐 URL: http://localhost:${port}\n`);
});

// EXPORTS (for middleware to use)
// ============================================================================
// Note: auth middleware now creates its own Supabase client, so no exports needed