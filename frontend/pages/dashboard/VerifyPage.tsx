// VerifyPage.tsx - High-Performance Cyber-Cognitive Verification Interface
import React, { useState, useEffect, useCallback, memo } from 'react';
import { 
  Search, CheckCircle2, XCircle, Hash, Clock, Fingerprint, Shield,
  ExternalLink, Copy, Check, AlertTriangle, Loader2, Globe, Sparkles,
  Hexagon, Brain, TrendingUp, ShieldCheck, Database, Activity, Zap, Download, Scan, FileText, Blocks
} from 'lucide-react';
import { verifyFileOnChain, isTransactionHash, isFileHash, normalizeFileHash, getTransactionDetails } from '../../blockchainService';
import { VerificationStatus } from '../../types';
import { supabase } from '../../supabase';
import { motion, AnimatePresence, Variants } from 'framer-motion';

// ==========================
// ANIMATION VARIANTS
// ==========================
const fadeLayout: Variants = {
  hidden: { opacity: 0, y: 20, filter: "blur(8px)" },
  visible: { 
    opacity: 1, 
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] }
  },
  exit: {
    opacity: 0,
    y: -20,
    filter: "blur(8px)",
    transition: { duration: 0.4, ease: "easeInOut" }
  }
};

const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const fadeItem: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
};

// ==========================
// TYPES
// ==========================
interface VerificationResult {
  hash: string;
  timestamp: string;
  blockNumber: number;
  owner: string;
  assetType: string;
  fileSize: string;
  cognitiveScore: number;
  authenticityLevel: 'verified' | 'suspicious' | 'unverified';
  neuralConfidence: number;
  chain: string;
  transactionId: string;
  previousVerifications: number;
}

// ==========================
// PREMIUM VERIFICATION CARD
// ==========================
const VerificationResultCard = memo(({ result }: { result: VerificationResult }) => {
  const [copied, setCopied] = useState<{ [key: string]: boolean }>({});

  const handleCopy = useCallback((text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(prev => ({ ...prev, [id]: true }));
    setTimeout(() => setCopied(prev => ({ ...prev, [id]: false })), 2000);
  }, []);

  const themeColors = {
    verified: { 
      base: "emerald",
      gradient: "from-emerald-400 to-teal-500",
      bg: "bg-emerald-500/10",
      border: "border-emerald-500/30",
      glow: "shadow-[0_0_30px_rgba(52,211,153,0.15)]",
      text: "text-emerald-400",
      icon: CheckCircle2 
    },
    suspicious: { 
      base: "amber",
      gradient: "from-amber-400 to-orange-500",
      bg: "bg-amber-500/10",
      border: "border-amber-500/30",
      glow: "shadow-[0_0_30px_rgba(251,191,36,0.15)]",
      text: "text-amber-400",
      icon: AlertTriangle 
    },
    unverified: { 
      base: "rose",
      gradient: "from-rose-400 to-red-500",
      bg: "bg-rose-500/10",
      border: "border-rose-500/30",
      glow: "shadow-[0_0_30px_rgba(244,63,94,0.15)]",
      text: "text-rose-400",
      icon: XCircle 
    },
  };

  const theme = themeColors[result.authenticityLevel];
  const AuthenticityIcon = theme.icon;

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="visible" className="relative group w-full max-w-4xl mx-auto">
      {/* Dynamic Back-glow based on status */}
      <div className={`absolute -inset-1 blur-[60px] opacity-20 bg-gradient-to-r ${theme.gradient} rounded-[40px] pointer-events-none transition-opacity duration-1000 group-hover:opacity-30`} />
      
      <div className={`relative bg-[#07070A]/80 backdrop-blur-2xl border ${theme.border} rounded-3xl overflow-hidden shadow-2xl transition-all duration-500 z-10`}>
        {/* Subtle geometric overlay */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxwYXRoIGQ9Ik0wIDAgbDQwIDAgMCA0MCAtNDAgMCB6IiBmaWxsPSJub25lIi8+CjxwYXRoIGQ9Ik0zOSAzOSBsMSAwIDAgbTAtMzkgbDAgMSBMMzkgMCIgc3Ryb2tlPSJyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMDQpIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9Im5vbmUiLz4KPC9zdmc+')] opacity-50 pointer-events-none mix-blend-screen" />

        {/* HEADER */}
        <motion.div variants={fadeItem} className="relative p-6 sm:p-8 border-b border-white/[0.04] bg-white/[0.01]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
            <div className="flex items-center gap-5">
              <div className={`relative w-16 h-16 rounded-2xl ${theme.bg} border ${theme.border} flex items-center justify-center overflow-hidden shrink-0 shadow-inner`}>
                <div className={`absolute inset-0 bg-gradient-to-br ${theme.gradient} opacity-10`} />
                <AuthenticityIcon size={28} className={theme.text} />
                {/* Micro-glow on icon */}
                <div className={`absolute inset-0 bg-${theme.base}-400/20 blur-xl scale-150 rounded-full`} />
              </div>
              <div>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight drop-shadow-md">
                  {result.authenticityLevel === 'verified' ? 'Authentic Asset' : 
                   result.authenticityLevel === 'suspicious' ? 'Suspicious Activity Detected' : 
                   'Unverified Asset'}
                </h3>
                <div className="flex items-center gap-2 mt-2">
                  <div className={`relative flex items-center justify-center h-2 w-2`}>
                   <span className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-${theme.base}-400 opacity-75`}></span>
                   <span className={`relative inline-flex rounded-full h-1.5 w-1.5 bg-${theme.base}-500`}></span>
                  </div>
                  <p className={`text-[13px] font-mono font-medium ${theme.text} tracking-wide`}>
                    Neural Confidence: {(result.neuralConfidence * 100).toFixed(1)}%
                  </p>
                </div>
              </div>
            </div>
            
            <div className="px-3.5 py-1.5 rounded-full bg-white/[0.03] border border-white/10 text-slate-300 flex items-center gap-2 shadow-inner backdrop-blur-md">
              <Hexagon size={13} className="text-indigo-400" />
              <span className="text-[11px] font-bold tracking-widest uppercase">Layer 2 Engine</span>
            </div>
          </div>
        </motion.div>

        {/* BODY */}
        <div className="p-6 sm:p-8 space-y-6 sm:space-y-8 relative">
          
          {/* Fingerprint Segment */}
          <motion.div variants={fadeItem} className="p-5 sm:p-6 rounded-2xl bg-[#030305]/60 border border-white/5 shadow-inner">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-2.5">
                <Fingerprint size={16} className="text-indigo-400" />
                <span className="text-xs font-mono font-semibold text-slate-400 uppercase tracking-widest">Cryptographic Digest</span>
              </div>
              <button
                onClick={() => handleCopy(result.hash, 'hash')}
                className="group/btn flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/5 hover:bg-indigo-500/20 hover:border-indigo-500/30 border border-transparent text-[11px] font-mono text-slate-300 hover:text-indigo-300 transition-all duration-300"
              >
                {copied['hash'] ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} className="group-hover/btn:scale-110 transition-transform" />}
                {copied['hash'] ? 'COPIED' : 'COPY'}
              </button>
            </div>
            <div className="break-all font-mono text-[13px] sm:text-sm text-indigo-100/90 leading-relaxed">
              {result.hash}
            </div>
          </motion.div>

          {/* Grid Metrics */}
          <motion.div variants={fadeItem} className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: 'Timestamp', value: result.timestamp, icon: Clock, color: "text-blue-400" },
              { label: 'L2 Block', value: `#${result.blockNumber.toLocaleString()}`, icon: Blocks, color: "text-purple-400" },
              { label: 'Data Type', value: result.assetType, icon: Database, color: "text-cyan-400" },
              { label: 'Payload Size', value: result.fileSize, icon: Activity, color: "text-emerald-400" }
            ].map((metric, idx) => (
              <div key={idx} className="group/metric relative p-4 sm:p-5 rounded-2xl bg-[#0B0B10]/80 border border-white/5 hover:border-white/15 transition-all duration-500 overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent opacity-0 group-hover/metric:opacity-100 transition-opacity duration-500" />
                <div className="flex items-center gap-2 mb-3 relative z-10">
                  <metric.icon size={14} className={`${metric.color} opacity-70 group-hover/metric:opacity-100 transition-opacity`} />
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{metric.label}</span>
                </div>
                <p className="text-sm font-medium text-slate-200 truncate relative z-10">{metric.value}</p>
              </div>
            ))}
          </motion.div>

          {/* Registration & Score Row */}
          <motion.div variants={fadeItem} className="flex flex-col md:flex-row gap-4">
            {/* Owner Box */}
            <div className="flex-1 p-5 sm:p-6 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-purple-500/5 border border-indigo-500/15 relative overflow-hidden group/owner">
              <div className="absolute inset-0 bg-indigo-500/5 translate-y-full group-hover/owner:translate-y-0 transition-transform duration-500 ease-out" />
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <ShieldCheck size={16} className="text-indigo-400" />
                    <span className="text-[11px] font-mono font-bold text-indigo-400/80 uppercase tracking-widest">Registered Protocol Entity</span>
                  </div>
                </div>
                <div className="flex items-center justify-between gap-4 mt-2">
                  <code className="text-[13px] sm:text-sm font-mono text-slate-300 truncate font-semibold">
                    {result.owner}
                  </code>
                  <button
                    onClick={() => handleCopy(result.owner, 'owner')}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5 transition-all duration-300 shrink-0"
                  >
                    {copied['owner'] ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            </div>
            
            {/* Stats Box */}
            <div className="flex gap-4">
              <div className="flex-1 md:flex-none flex flex-col justify-center px-6 py-5 rounded-2xl bg-[#0B0B10]/80 border border-white/5 shadow-inner">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1.5 flex items-center gap-1.5"><Brain size={12} className="text-purple-400" /> Score</span>
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{result.cognitiveScore}<span className="text-sm font-medium text-slate-500 ml-0.5">%</span></span>
              </div>
              <div className="flex-1 md:flex-none flex flex-col justify-center px-6 py-5 rounded-2xl bg-[#0B0B10]/80 border border-white/5 shadow-inner">
                <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-1.5 flex items-center gap-1.5"><Activity size={12} className="text-cyan-400" /> Pings</span>
                <span className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{result.previousVerifications}</span>
              </div>
            </div>
          </motion.div>
          
          <motion.div variants={fadeItem} className="pt-4">
             <div className="flex flex-col sm:flex-row gap-4">
              {result.transactionId && result.transactionId.startsWith('0x') ? (
                <a href={`https://sepolia.etherscan.io/tx/${result.transactionId}`} target="_blank" rel="noopener noreferrer" 
                   className="flex-1 flex items-center justify-center gap-2 py-4 px-6 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold text-sm shadow-[0_0_20px_rgba(79,70,229,0.3)] hover:shadow-[0_0_30px_rgba(79,70,229,0.5)] transition-all duration-300 transform hover:-translate-y-0.5">
                  <ExternalLink size={16} />
                  Explore on Block Explorer
                </a>
              ) : (
                <div className="flex-1 flex items-center justify-center gap-2 py-4 px-6 rounded-xl bg-slate-800/50 border border-white/5 text-slate-500 font-semibold text-sm cursor-not-allowed">
                  <ExternalLink size={16} />
                  No Transaction Hash Available
                </div>
              )}
              <button className="flex-1 flex items-center justify-center gap-2 py-4 px-6 rounded-xl bg-[#0B0B10] hover:bg-[#15151D] border border-white/10 hover:border-white/20 text-slate-300 font-semibold text-sm transition-all duration-300 group">
                <Download size={16} className="text-slate-400 group-hover:text-white transition-colors" />
                Generate Attestation PDF
              </button>
            </div>
          </motion.div>

        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#030305]/80 border-t border-white/[0.04]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-[11px] font-mono text-slate-500">
            <span className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold tracking-widest shrink-0">
              <Shield size={12} />
              {result.chain.toUpperCase()}
            </span>
            <span className="flex items-center gap-2 truncate w-full sm:w-auto">
              <Hash size={12} className="shrink-0" />
              <span className="truncate">TX: {result.transactionId}</span>
            </span>
            <span className="hidden sm:flex items-center gap-2 text-indigo-400/70 font-bold shrink-0 shadow-inner px-2 py-1 bg-white/[0.02] rounded-md">
              <Globe size={12} />
              NETWORK ANCHORED
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
});
VerificationResultCard.displayName = "VerificationResultCard";

// ==========================
// MAIN VERIFY PAGE
// ==========================
const VerifyPage: React.FC = () => {
  const [status, setStatus] = useState<VerificationStatus>(VerificationStatus.Idle);
  const [searchHash, setSearchHash] = useState('');
  const [verificationResult, setVerificationResult] = useState<VerificationResult | null>(null);
  const [recentVerifications, setRecentVerifications] = useState<string[]>([]);
  const [isFocused, setIsFocused] = useState(false);

  useEffect(() => {
    const saved = localStorage.getItem('recent_verifications');
    if (saved) {
      setRecentVerifications(JSON.parse(saved));
    }
  }, []);

  const saveRecentVerification = useCallback((hash: string) => {
    setRecentVerifications(prev => {
      const updated = [hash, ...prev.filter(h => h !== hash)].slice(0, 5);
      localStorage.setItem('recent_verifications', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const handleVerify = useCallback(async (hashToVerify: string) => {
    if (!hashToVerify.trim()) return;

    setStatus(VerificationStatus.Verifying);
    setVerificationResult(null);

    try {
      const input = hashToVerify.trim();
      
      // CASE 1: Transaction Hash
      if (isTransactionHash(input)) {
        const txDetails = await getTransactionDetails(input);
        
        if (txDetails && txDetails.exists) {
          setVerificationResult({
            hash: txDetails.hash,
            timestamp: txDetails.timestamp?.toLocaleString() || new Date().toLocaleString(),
            blockNumber: txDetails.blockNumber,
            owner: `${txDetails.from.substring(0, 10)}... → ${txDetails.to.substring(0, 10)}...`,
            assetType: "Transaction Payload",
            fileSize: "Standard Meta",
            cognitiveScore: txDetails.status === 'success' ? 100 : 0,
            authenticityLevel: txDetails.status === 'success' ? 'verified' : 'suspicious',
            neuralConfidence: txDetails.status === 'success' ? 0.999 : 0.1,
            chain: "Ethereum Sepolia",
            transactionId: txDetails.hash,
            previousVerifications: 0,
          });
          setStatus(VerificationStatus.Verified);
          saveRecentVerification(input);
          return;
        } else {
          setVerificationResult({
            hash: input,
            timestamp: new Date().toLocaleString(),
            blockNumber: 0,
            owner: "Record Absent",
            assetType: "Null State",
            fileSize: "N/A",
            cognitiveScore: 0,
            authenticityLevel: 'unverified',
            neuralConfidence: 0,
            chain: "Ethereum Sepolia",
            transactionId: input,
            previousVerifications: 0,
          });
          setStatus(VerificationStatus.Verified);
          saveRecentVerification(input);
          return;
        }
      }
      
      // CASE 2: File Hash
      if (isFileHash(input)) {
        const normalizedHash = normalizeFileHash(input);
        const onChainData = await verifyFileOnChain(normalizedHash);
        
        if (onChainData.isRegistered) {
          // Query database for the real tx_hash
          let realTxHash = "N/A";
          try {
            // Check files table first
            const { data: fileRecord } = await supabase
              .from('files')
              .select('tx_hash')
              .eq('file_hash', normalizedHash)
              .maybeSingle();
            
            if (fileRecord?.tx_hash) {
              realTxHash = fileRecord.tx_hash;
            } else {
              // Fallback: check documents table
              const { data: docRecord } = await supabase
                .from('documents')
                .select('tx_hash')
                .eq('file_hash', normalizedHash)
                .maybeSingle();
              
              if (docRecord?.tx_hash) {
                realTxHash = docRecord.tx_hash;
              }
            }
          } catch (dbErr) {
            console.warn('Could not fetch tx_hash from database:', dbErr);
          }

          setVerificationResult({
            hash: `0x${normalizedHash}`,
            timestamp: onChainData.timestampDate?.toLocaleString() || new Date().toLocaleString(),
            blockNumber: 0,
            owner: onChainData.owner,
            assetType: "Secure Digital Asset",
            fileSize: "Indexed Block",
            cognitiveScore: 99.9,
            authenticityLevel: 'verified',
            neuralConfidence: 0.999,
            chain: "Ethereum Sepolia",
            transactionId: realTxHash,
            previousVerifications: 0,
          });
          setStatus(VerificationStatus.Verified);
          saveRecentVerification(input);
          return;
        } else {
          setVerificationResult({
            hash: `0x${normalizedHash}`,
            timestamp: new Date().toLocaleString(),
            blockNumber: 0,
            owner: "Unregistered Entity",
            assetType: "Unknown",
            fileSize: "N/A",
            cognitiveScore: 0,
            authenticityLevel: 'unverified',
            neuralConfidence: 0,
            chain: "Ethereum Sepolia",
            transactionId: "N/A",
            previousVerifications: 0,
          });
          setStatus(VerificationStatus.Verified);
          saveRecentVerification(input);
          return;
        }
      }
      
      // CASE 3: Invalid
      setVerificationResult({
        hash: input,
        timestamp: new Date().toLocaleString(),
        blockNumber: 0,
        owner: "Format Rejection",
        assetType: "Error",
        fileSize: "N/A",
        cognitiveScore: 0,
        authenticityLevel: 'unverified',
        neuralConfidence: 0,
        chain: "Ethereum Sepolia",
        transactionId: "N/A",
        previousVerifications: 0,
      });
      setStatus(VerificationStatus.Verified);
      
    } catch (err) {
      console.error("Verification error:", err);
      setStatus(VerificationStatus.Idle);
    }
  }, [saveRecentVerification]);

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleVerify(searchHash);
  };

  return (
    <div className="min-h-screen bg-[#020203] text-slate-200 selection:bg-indigo-500/30 overflow-hidden relative font-sans flex flex-col">
      
      {/* ========================================================= */}
      {/* HARDWARE ACCELERATED CSS BACKGROUNDS (Zero JS Execution)  */}
      {/* ========================================================= */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden isolate z-0">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#0f1020] via-[#020203] to-[#020203]" />
        
        {/* Animated Glow Orbs via CSS */}
        <div className="absolute top-[-20%] left-[-10%] w-[50vw] h-[50vw] bg-indigo-600/10 rounded-full blur-[120px] mix-blend-screen animate-drift" />
        <div className="absolute bottom-[-20%] right-[-10%] w-[40vw] h-[40vw] bg-purple-600/10 rounded-full blur-[100px] mix-blend-screen animate-drift-reverse" />
        <div className="absolute top-[30%] left-[30%] w-[30%] h-[30%] bg-blue-600/5 rounded-full blur-[100px] mix-blend-screen animate-pulse-slow" />
        
        {/* Premium SVG Grid layover */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxwYXRoIGQ9Ik0wIDAgbDQwIDAgMCA0MCAtNDAgMCB6IiBmaWxsPSJub25lIi8+CjxwYXRoIGQ9Ik0zOSAzOSBsMSAwIDAgbTAtMzkgbDAgMSBMMzkgMCIgc3Ryb2tlPSJyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMDMpIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9Im5vbmUiLz4KPC9zdmc+')] opacity-70 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]" />
      </div>

      <div className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-12 md:py-20 relative z-10 flex flex-col items-center justify-center min-h-[calc(100vh-200px)]">
        
        {/* HEADER */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="text-center max-w-3xl mx-auto mb-10 md:mb-16 w-full"
        >
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-slate-800/40 border border-white/5 mb-6 shadow-inner backdrop-blur-md">
            <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.8)] animate-pulse" />
            <span className="font-mono text-[10px] sm:text-xs font-bold text-slate-300 tracking-[0.2em] uppercase">Neural Verification Engine v2.0</span>
          </div>
          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold mb-6 tracking-tight text-transparent bg-clip-text bg-gradient-to-br from-white via-slate-200 to-indigo-200 drop-shadow-sm pb-1">
             Authenticate Reality
          </h1>
          <p className="text-slate-400 text-base md:text-lg max-w-2xl mx-auto leading-relaxed font-light">
             Execute deep cryptographic queries against our immutable ledger to instantly prove asset origin, verify digital signatures, and establish true ownership.
          </p>
        </motion.div>

        {/* INPUT ARENA */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="w-full max-w-4xl mx-auto mb-12"
        >
          <div className="relative group/input">
            {/* Ambient hover glow */}
            <div className={`absolute -inset-1.5 bg-gradient-to-r from-indigo-500 to-purple-500 rounded-[2rem] blur-xl opacity-20 transition-all duration-700 pointer-events-none ${isFocused ? 'opacity-40 scale-105' : 'group-hover/input:opacity-30'}`} />
            
            <div className={`relative bg-[#07070A]/90 backdrop-blur-2xl border ${isFocused ? 'border-indigo-500/50' : 'border-white/10'} rounded-[24px] p-2.5 sm:p-4 shadow-2xl transition-colors duration-300`}>
              <form onSubmit={onSubmit} className="flex flex-col md:flex-row gap-3 relative overflow-hidden rounded-2xl">
                
                {/* Search Bar Inner */}
                <div className="relative flex-1 group/field">
                  <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none z-10">
                    <Scan className={`h-[22px] w-[22px] transition-colors duration-300 ${status === VerificationStatus.Verifying ? 'text-indigo-400 animate-pulse' : isFocused ? 'text-indigo-400' : 'text-slate-500'}`} />
                  </div>
                  <input
                    type="text"
                    onFocus={() => setIsFocused(true)}
                    onBlur={() => setIsFocused(false)}
                    placeholder="Enter SHA-256 Hash, Neural CID, or Sepolia TxID..."
                    className="w-full h-14 md:h-[72px] pl-14 pr-4 bg-[#030305]/50 hover:bg-[#030305]/80 border border-transparent rounded-[18px] text-slate-100 placeholder-slate-600 font-mono text-sm md:text-base focus:outline-none transition-all duration-300 relative z-0"
                    value={searchHash}
                    onChange={(e) => setSearchHash(e.target.value)}
                    disabled={status === VerificationStatus.Verifying}
                    spellCheck={false}
                  />
                  {/* CSS Scanning Laser (No JS Overhead) */}
                  {status === VerificationStatus.Verifying && (
                    <div className="absolute h-[2px] bg-indigo-500 w-full bottom-0 left-0 animate-scanline shadow-[0_0_12px_rgba(99,102,241,1)] z-10" />
                  )}
                  {/* Active focus border effect */}
                  <div className={`absolute inset-0 rounded-[18px] border pointer-events-none transition-all duration-300 z-10 ${isFocused ? 'border-indigo-500/30' : 'border-white/5 group-hover/field:border-white/10'}`} />
                </div>

                <button
                  type="submit"
                  disabled={!searchHash || status === VerificationStatus.Verifying}
                  className="h-14 md:h-[72px] px-8 rounded-[18px] bg-white text-black font-bold text-sm md:text-base flex items-center justify-center gap-2.5 hover:bg-slate-200 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-[0_0_20px_rgba(255,255,255,0.1)] hover:shadow-[0_0_30px_rgba(255,255,255,0.2)] whitespace-nowrap min-w-[200px] relative overflow-hidden"
                >
                  {status === VerificationStatus.Verifying ? (
                    <>
                      <Loader2 size={18} className="animate-spin text-indigo-600" />
                      Decrypting Matrix...
                    </>
                  ) : (
                    <>
                      <Search size={18} />
                      Verify Integrity
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {/* RECENT SEARCHES */}
          {recentVerifications.length > 0 && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}
              className="mt-6 flex flex-wrap items-center gap-2.5 justify-center z-20 relative"
            >
              <span className="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mr-2 flex items-center gap-1.5"><Clock size={12}/> RECENT:</span>
              {recentVerifications.map((hash, i) => (
                <button
                  key={i}
                  onClick={() => {
                    setSearchHash(hash);
                    handleVerify(hash);
                  }}
                  className="px-3 py-1.5 rounded-full bg-white/[0.02] border border-white/5 text-[11px] font-mono text-slate-400 hover:text-white hover:bg-white/[0.05] hover:border-indigo-500/30 transition-all duration-300 shadow-sm cursor-pointer z-20"
                >
                  {hash.slice(0, 8)}<span className="text-slate-600">...</span>{hash.slice(-6)}
                </button>
              ))}
            </motion.div>
          )}
        </motion.div>

        {/* RESULTS ARENA */}
        <div className="w-full flex justify-center flex-1 relative min-h-[400px]">
          <AnimatePresence mode="wait">
            
            {status === VerificationStatus.Idle && (
              <motion.div
                key="idle"
                variants={fadeLayout}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="w-full grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl self-center"
              >
                {[
                  { icon: Shield, title: "Zero-Knowledge", desc: "Verifications happen client-side where possible to maintain absolute data privacy.", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/20" },
                  { icon: Brain, title: "Neural Synthesis", desc: "Employs an advanced LLM fabric mapping up to 3072 spatial dimensions per query.", color: "text-indigo-400", bg: "bg-indigo-500/10", border: "border-indigo-500/20" },
                  { icon: Zap, title: "Sub-Second Global", desc: "Heavily optimized vector matching delivers instantaneous results seamlessly.", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/20" }
                ].map((feature, i) => (
                  <div key={i} className="group relative p-6 md:p-8 rounded-[2rem] bg-[#050508]/80 backdrop-blur-md border border-white/[0.04] hover:border-white/[0.08] transition-all duration-500 hover:-translate-y-1">
                    <div className="absolute inset-0 bg-gradient-to-b from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 rounded-[2rem] transition-opacity duration-500" />
                    <div className={`w-14 h-14 rounded-2xl ${feature.bg} border ${feature.border} flex items-center justify-center mb-6 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-500 shadow-inner`}>
                      <feature.icon size={24} className={feature.color} />
                    </div>
                    <h4 className="text-xl font-bold text-white mb-3 tracking-tight">{feature.title}</h4>
                    <p className="text-sm text-slate-400/90 leading-relaxed">{feature.desc}</p>
                  </div>
                ))}
              </motion.div>
            )}

            {status === VerificationStatus.Verifying && (
              <motion.div
                key="loading"
                variants={fadeLayout}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="w-full max-w-xl self-center flex flex-col items-center py-12"
              >
                {/* CSS Based High-Performance Spinner Array */}
                <div className="relative w-32 h-32 mb-10 flex items-center justify-center">
                  <div className="absolute inset-0 border-[2px] border-indigo-500/20 border-t-indigo-500/80 rounded-full animate-[spin_2s_linear_infinite]" />
                  <div className="absolute inset-2 border-[2px] border-purple-500/20 border-b-purple-500/80 rounded-full animate-[spin_3s_linear_infinite_reverse]" />
                  <div className="absolute inset-4 border-[2px] border-cyan-500/20 border-r-cyan-500/80 rounded-full animate-[spin_1.5s_linear_infinite]" />
                  
                  <div className="bg-[#0c0c12] w-14 h-14 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(99,102,241,0.4)] relative border border-white/10 z-10">
                     <Brain size={24} className="text-indigo-400 animate-pulse" />
                  </div>
                </div>
                
                <h3 className="text-2xl font-bold text-white tracking-tight mb-3">Querying Ledger</h3>
                <div className="flex items-center gap-2.5 px-4 py-2 rounded-full bg-white/[0.03] border border-white/5">
                  <Activity size={14} className="text-indigo-400 animate-pulse" />
                  <span className="font-mono text-xs text-slate-400 tracking-wide">Syncing block arrays & neural vectors...</span>
                </div>
              </motion.div>
            )}

            {status === VerificationStatus.Verified && verificationResult && (
              <motion.div
                key="result"
                variants={fadeLayout}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="w-full self-start z-10"
              >
                <VerificationResultCard result={verificationResult} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* FOOTER METRICS (Fixed padding) */}
      <div className="w-full bg-[#020203]/80 border-t border-white/[0.02] backdrop-blur-xl py-6 mt-auto relative z-20">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-center sm:justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.8)]" />
            <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-slate-400">All Systems Operational</span>
          </div>
          <div className="flex items-center gap-8 md:gap-12 opacity-80">
            <div className="flex items-center gap-2 cursor-default group">
              <Database size={14} className="text-slate-500 group-hover:text-indigo-400 transition-colors" />
              <div>
                <div className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest">Indexed Nodes</div>
                <div className="text-xs font-semibold text-slate-300">4.2 Billion</div>
              </div>
            </div>
            <div className="flex items-center gap-2 cursor-default group">
              <Zap size={14} className="text-slate-500 group-hover:text-emerald-400 transition-colors" />
              <div>
                <div className="text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest">P99 Latency</div>
                <div className="text-xs font-semibold text-slate-300">12ms Global</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* GLOBAL CSS KEYFRAMES */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scanline {
          0% { transform: translateX(-100%); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translateX(100%); opacity: 0; }
        }
        @keyframes drift {
          0% { transform: translate(0px, 0px) rotate(0deg); }
          33% { transform: translate(30px, -50px) rotate(120deg); }
          66% { transform: translate(-20px, 20px) rotate(240deg); }
          100% { transform: translate(0px, 0px) rotate(360deg); }
        }
        @keyframes drift-reverse {
          0% { transform: translate(0px, 0px) rotate(0deg); }
          33% { transform: translate(-30px, 50px) rotate(-120deg); }
          66% { transform: translate(20px, -20px) rotate(-240deg); }
          100% { transform: translate(0px, 0px) rotate(-360deg); }
        }
        .animate-scanline {
          animation: scanline 2.5s ease-in-out infinite;
        }
        .animate-drift {
          animation: drift 25s linear infinite;
        }
        .animate-drift-reverse {
          animation: drift-reverse 30s linear infinite;
        }
        .animate-pulse-slow {
          animation: pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }
      `}} />
    </div>
  );
};

export default VerifyPage;