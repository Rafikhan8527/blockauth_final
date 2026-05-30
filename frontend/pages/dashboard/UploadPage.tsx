
import React, { useState, useCallback, useRef, memo } from "react";
import { useNavigate } from "react-router-dom";
import {
  UploadCloud,
  File,
  FileText,
  FileImage,
  X,
  Shield,
  ArrowRight,
  AlertCircle,
  CheckCircle,
  Loader2,
  Wallet,
  AlertTriangle,
  LayoutDashboard,
  ExternalLink,
  Clock,
  Hash,
  Link2,
  Brain,
  Eye,
  Fingerprint,
  Lock,
  Zap,
  Copy,
  CheckCheck,
  ArrowUpRight,
  Sparkles,
  Image as ImageIcon,
  FileType,
  CircuitBoard,
  Server,
  Activity,
} from "lucide-react";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { useAuth } from "../../AuthContext";
import { useWallet } from "../../WalletContext";
import { WalletConnect } from "../../components/WalletConnect";
import { motion, AnimatePresence } from "framer-motion";
// ═══════════════════════════════════════════
// Types
// ═══════════════════════════════════════════
type FileCategory = "image" | "document" | "unknown";

interface UploadState {
  file: File | null;
  preview: string | null;
  category: FileCategory;
}

interface UploadStatus {
  loading: boolean;
  error: string | null;
  success: boolean;
  fraudDetected: boolean;
  fraudReasons: string[];
  uploadData: any | null;
  similarityScore?: number;
  stage?: string;
}

// ═══════════════════════════════════════════
// Utils (pure, no renders)
// ═══════════════════════════════════════════
const IMAGE_EXTS = new Set([
  "jpg",
  "jpeg",
  "png",
  "gif",
  "webp",
  "bmp",
  "tiff",
]);
const DOC_EXTS = new Set(["pdf", "doc", "docx", "txt", "md", "rtf", "json"]);

function classifyFile(file: File): FileCategory {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (file.type.startsWith("image/") || IMAGE_EXTS.has(ext)) return "image";
  if (
    DOC_EXTS.has(ext) ||
    file.type.includes("pdf") ||
    file.type.includes("word") ||
    file.type === "text/plain"
  )
    return "document";
  return "unknown";
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 * 1024 * 1024)
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
}

function getExt(name: string): string {
  return (name.split(".").pop() || "").toUpperCase();
}

function validateWallet(address: string): boolean {
  return /^0x[a-fA-F0-9]{40}$/.test(address);
}

// ═══════════════════════════════════════════
// Animation presets (static — zero GC)
// ═══════════════════════════════════════════
const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
};

// ═══════════════════════════════════════════
// Copy Button
// ═══════════════════════════════════════════
const CopyButton = memo(({ text, label }: { text: string; label?: string }) => {
  const [copied, setCopied] = useState(false);
  const handleCopy = useCallback(() => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [text]);

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-indigo-400 transition-colors bg-slate-800/30 px-2.5 py-1 rounded-lg border border-white/5 hover:border-indigo-500/20"
      title="Copy to clipboard"
    >
      {copied ? (
        <>
          <CheckCheck size={12} className="text-emerald-400" />
          <span className="text-emerald-400">Copied</span>
        </>
      ) : (
        <>
          <Copy size={12} />
          {label && <span>{label}</span>}
        </>
      )}
    </button>
  );
});
CopyButton.displayName = "CopyButton";

// ═══════════════════════════════════════════
// Processing Stage Indicator — Premium
// ═══════════════════════════════════════════
const stages = [
  {
    id: "hash",
    label: "SHA-256 Digest",
    icon: Fingerprint,
    accent: "text-indigo-400",
    bg: "bg-indigo-500/10",
    border: "border-indigo-500/20",
  },
  {
    id: "chain-check",
    label: "Blockchain Check",
    icon: Lock,
    accent: "text-cyan-400",
    bg: "bg-cyan-500/10",
    border: "border-cyan-500/20",
  },
  {
    id: "embed",
    label: "Gemini Embedding",
    icon: Brain,
    accent: "text-purple-400",
    bg: "bg-purple-500/10",
    border: "border-purple-500/20",
  },
  {
    id: "fraud",
    label: "Fraud Detection",
    icon: Eye,
    accent: "text-amber-400",
    bg: "bg-amber-500/10",
    border: "border-amber-500/20",
  },
  {
    id: "store",
    label: "Secure Storage",
    icon: Shield,
    accent: "text-emerald-400",
    bg: "bg-emerald-500/10",
    border: "border-emerald-500/20",
  },
  {
    id: "chain-reg",
    label: "On-Chain Registry",
    icon: Link2,
    accent: "text-rose-400",
    bg: "bg-rose-500/10",
    border: "border-rose-500/20",
  },
];

const PipelineIndicator = memo(
  ({ currentStage }: { currentStage?: string }) => {
    const activeIdx = stages.findIndex((s) => s.id === currentStage);

    return (
      <div className="space-y-2">
        {stages.map((stage, i) => {
          const Icon = stage.icon;
          const isActive = i === activeIdx;
          const isDone = i < activeIdx;

          return (
            <motion.div
              key={stage.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.06 }}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[12px] font-mono transition-all duration-500 border relative overflow-hidden ${
                isActive
                  ? `${stage.bg} ${stage.border} ${stage.accent} shadow-lg`
                  : isDone
                    ? "bg-emerald-500/5 border-emerald-500/10 text-emerald-400"
                    : "bg-[#05050A]/50 border-white/5 text-slate-600"
              }`}
            >
              {/* Active glow bar */}
              {isActive && (
                <div className="absolute left-0 top-0 bottom-0 w-[3px] bg-gradient-to-b from-transparent via-current to-transparent opacity-60" />
              )}
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 ${
                  isActive
                    ? stage.bg
                    : isDone
                      ? "bg-emerald-500/10"
                      : "bg-slate-800/30"
                }`}
              >
                {isDone ? (
                  <CheckCircle
                    size={14}
                    className="text-emerald-400 drop-shadow-[0_0_5px_rgba(52,211,153,0.5)]"
                  />
                ) : isActive ? (
                  <Loader2
                    size={14}
                    className={`animate-spin ${stage.accent}`}
                  />
                ) : (
                  <Icon size={14} />
                )}
              </div>
              <span className="font-medium">{stage.label}</span>
              {isActive && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-current animate-pulse shadow-[0_0_8px_currentColor]" />
              )}
            </motion.div>
          );
        })}
      </div>
    );
  },
);
PipelineIndicator.displayName = "PipelineIndicator";

// ═══════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════
const UploadPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [uploadState, setUploadState] = useState<UploadState>({
  file: null,
  preview: null,
  category: "unknown",
});


const { walletAddress, walletType, isVerified: walletVerified } = useWallet();
  const [status, setStatus] = useState<UploadStatus>({
    loading: false,
    error: null,
    success: false,
    fraudDetected: false,
    fraudReasons: [],
    uploadData: null,
  });

  const [dragActive, setDragActive] = useState(false);


  

  // ═══ File handlers ═══
  const handleFile = useCallback((selectedFile: File) => {
    if (selectedFile.size > 50 * 1024 * 1024) {
      setStatus((p) => ({ ...p, error: "File size must be under 50 MB" }));
      return;
    }

    const cat = classifyFile(selectedFile);

    if (cat === "image") {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadState((p) => ({
          ...p,
          file: selectedFile,
          preview: reader.result as string,
          category: cat,
        }));
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setUploadState((p) => ({
        ...p,
        file: selectedFile,
        preview: null,
        category: cat,
      }));
    }

    setStatus((p) => ({
      ...p,
      error: null,
      fraudDetected: false,
      fraudReasons: [],
    }));
  }, []);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      if (e.dataTransfer.files?.[0]) handleFile(e.dataTransfer.files[0]);
    },
    [handleFile],
  );

  const handleRemove = useCallback(() => {
    setUploadState((p) => ({
      ...p,
      file: null,
      preview: null,
      category: "unknown",
    }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  }, []);



 
  // ═══ Upload ═══
  const handleUpload = useCallback(async () => {
    if (!uploadState.file || !walletAddress) return;
    if (!validateWallet(walletAddress)) {
      setStatus(p => ({ ...p, error: "Invalid Ethereum address" }));
      return;
    }

    setStatus({
      loading: true,
      error: null,
      success: false,
      fraudDetected: false,
      fraudReasons: [],
      uploadData: null,
      stage: "hash",
    });

    const stageTimers = [
      setTimeout(() => setStatus((p) => ({ ...p, stage: "chain-check" })), 800),
      setTimeout(() => setStatus((p) => ({ ...p, stage: "embed" })), 2000),
      setTimeout(() => setStatus((p) => ({ ...p, stage: "fraud" })), 3500),
      setTimeout(() => setStatus((p) => ({ ...p, stage: "store" })), 5000),
      setTimeout(() => setStatus((p) => ({ ...p, stage: "chain-reg" })), 6500),
    ];

    try {
      const formData = new FormData();
formData.append("file", uploadState.file);
formData.append("walletAddress", walletAddress || "");  // ← CHANGED
formData.append("walletType", walletType || "unknown");  // ← ADD THIS
      // In handleUpload function, replace the fetch call
      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/api/upload`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
          },
          body: formData,
        },
      );
      const data = await response.json();
      stageTimers.forEach(clearTimeout);

      if (data.fraudDetected) {
        setStatus({
          loading: false,
          error: null,
          success: false,
          fraudDetected: true,
          fraudReasons: data.reasons || [],
          uploadData: data,
          similarityScore: data.similarity,
        });
      } else if (data.success) {
        setStatus({
          loading: false,
          error: null,
          success: true,
          fraudDetected: false,
          fraudReasons: [],
          uploadData: data.data || data,
        });
      } else {
        setStatus({
          loading: false,
          error: data.error || "Upload failed",
          success: false,
          fraudDetected: false,
          fraudReasons: [],
          uploadData: null,
        });
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err: any) {
      stageTimers.forEach(clearTimeout);
      setStatus({
        loading: false,
        error: err.message || "Upload failed",
        success: false,
        fraudDetected: false,
        fraudReasons: [],
        uploadData: null,
      });
    }
  }, [uploadState.file, walletAddress]);

 const handleReset = useCallback(() => {
  setStatus({
    loading: false,
    error: null,
    success: false,
    fraudDetected: false,
    fraudReasons: [],
    uploadData: null,
  });
  setUploadState({
    file: null,
    preview: null,
    category: "unknown",
  });
  if (fileInputRef.current) fileInputRef.current.value = "";
  window.scrollTo({ top: 0, behavior: "smooth" });
}, []);

  const canSubmit = uploadState.file && walletVerified && !status.loading;
  // ═══════════════════════════════════════════
  // SUCCESS STATE
  // ═══════════════════════════════════════════
  if (status.success && status.uploadData) {
    return (
      <motion.div
        {...fadeUp}
        transition={{ duration: 0.5 }}
        className="max-w-3xl mx-auto"
      >
        {/* Success header */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", damping: 12, delay: 0.1 }}
            className="w-20 h-20 rounded-[20px] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-5 shadow-[0_0_40px_rgba(52,211,153,0.15)]"
          >
            <CheckCircle className="w-10 h-10 text-emerald-400 drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]" />
          </motion.div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 tracking-tight">
            Verification Complete
          </h1>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            {uploadState.category === "image"
              ? "Image verified and registered on the Ethereum blockchain"
              : "Document verified and securely stored with Gemini embedding"}
          </p>
        </div>

        {/* Receipt card */}
        <div className="bg-[#05050A]/80 backdrop-blur-3xl border border-emerald-500/15 rounded-[24px] overflow-hidden shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/5">
          {/* Receipt header */}
          <div className="px-6 py-4 border-b border-white/5 bg-white/[0.01] flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <Shield size={15} className="text-emerald-400" />
              </div>
              <span className="text-sm font-semibold text-white tracking-wide">
                Blockchain Receipt
              </span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 tracking-widest uppercase flex items-center gap-1.5 shadow-[0_0_15px_rgba(52,211,153,0.2)]">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              VERIFIED
            </span>
          </div>

          <div className="p-6 space-y-4">
            {/* File hash */}
            <div className="bg-[#020205]/60 rounded-xl p-4 border border-white/5 hover:border-indigo-500/20 transition-colors">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Fingerprint size={13} className="text-indigo-400" />
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest">
                    SHA-256 Digest
                  </span>
                </div>
                <CopyButton
                  text={
                    status.uploadData?.fileHash ||
                    status.uploadData?.sha256 ||
                    ""
                  }
                  label="Copy"
                />
              </div>
              <p className="text-[13px] font-mono text-indigo-300 break-all bg-[#05050A]/80 p-3.5 rounded-lg border border-white/5 shadow-inner">
                {status.uploadData?.fileHash ||
                  status.uploadData?.sha256 ||
                  "N/A"}
              </p>
            </div>

            {/* Tx hash */}
            {status.uploadData?.blockchain?.txHash && (
              <div className="bg-[#020205]/60 rounded-xl p-4 border border-white/5 hover:border-emerald-500/20 transition-colors">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Link2 size={13} className="text-emerald-400" />
                    <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest">
                      Transaction Hash
                    </span>
                  </div>
                  <CopyButton
                    text={status.uploadData.blockchain.txHash}
                    label="Copy"
                  />
                </div>
                <a
                  href={`https://sepolia.etherscan.io/tx/${status.uploadData.blockchain.txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-[13px] font-mono text-emerald-300 hover:text-emerald-200 bg-[#05050A]/80 p-3.5 rounded-lg border border-white/5 hover:border-emerald-500/20 transition-all group"
                >
                  <span className="flex-1 break-all">
                    {status.uploadData.blockchain.txHash}
                  </span>
                  <ExternalLink
                    size={14}
                    className="flex-shrink-0 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform"
                  />
                </a>
              </div>
            )}

            {/* Metadata row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {status.uploadData?.processingTime && (
                <div className="bg-[#020205]/60 rounded-xl p-4 border border-white/5 group hover:border-amber-500/20 transition-colors">
                  <p className="text-[10px] text-slate-600 mb-1 flex items-center gap-1.5 uppercase tracking-widest font-mono">
                    <Zap size={10} className="text-amber-400" /> Latency
                  </p>
                  <p className="text-lg font-bold text-amber-400 font-mono drop-shadow-[0_0_10px_rgba(245,158,11,0.3)]">
                    {typeof status.uploadData.processingTime === "number"
                      ? status.uploadData.processingTime + "ms"
                      : status.uploadData.processingTime}
                  </p>
                </div>
              )}
              {status.uploadData?.dimensions && (
                <div className="bg-[#020205]/60 rounded-xl p-4 border border-white/5 group hover:border-purple-500/20 transition-colors">
                  <p className="text-[10px] text-slate-600 mb-1 flex items-center gap-1.5 uppercase tracking-widest font-mono">
                    <Brain size={10} className="text-purple-400" /> Embedding
                  </p>
                  <p className="text-lg font-bold text-purple-400 font-mono drop-shadow-[0_0_10px_rgba(168,85,247,0.3)]">
                    {status.uploadData.dimensions}d
                  </p>
                </div>
              )}
              {status.uploadData?.similarity !== undefined && (
                <div className="bg-[#020205]/60 rounded-xl p-4 border border-white/5 group hover:border-emerald-500/20 transition-colors">
                  <p className="text-[10px] text-slate-600 mb-1 flex items-center gap-1.5 uppercase tracking-widest font-mono">
                    <Eye size={10} className="text-emerald-400" /> Similarity
                  </p>
                  <p className="text-lg font-bold text-emerald-400 font-mono drop-shadow-[0_0_10px_rgba(52,211,153,0.3)]">
                    {status.uploadData.similarity.toFixed(1)}%
                  </p>
                </div>
              )}
            </div>

            {/* Public URL */}
            {status.uploadData?.publicUrl && (
              <a
                href={status.uploadData.publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between p-4 bg-[#020205]/60 rounded-xl border border-white/5 hover:border-indigo-500/20 transition-all group"
              >
                <span className="text-[12px] text-slate-400 flex items-center gap-2">
                  <ArrowUpRight size={13} className="text-indigo-400" />
                  View uploaded file
                </span>
                <ExternalLink
                  size={13}
                  className="text-slate-600 group-hover:text-indigo-400 transition-colors"
                />
              </a>
            )}
          </div>

          {/* Actions */}
          <div className="px-6 py-4 border-t border-white/5 flex flex-col sm:flex-row gap-3 bg-white/[0.01]">
            <Button
              onClick={() => navigate("/dashboard")}
              fullWidth
              className="bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 h-12 rounded-xl shadow-lg shadow-indigo-500/20"
            >
              <LayoutDashboard size={16} className="mr-2" />
              Dashboard
            </Button>
            <Button
              variant="outline"
              onClick={handleReset}
              fullWidth
              className="h-12 border-white/10 hover:bg-white/[0.03] rounded-xl"
            >
              <UploadCloud size={16} className="mr-2" />
              Upload Another
            </Button>
          </div>
        </div>

        <p className="text-center text-[10px] text-slate-600 mt-5 font-mono tracking-wide">
          Verified by BlockAuth Genesis v6.0 • Gemini Embedding 2 Preview •
          Sepolia Network
        </p>
      </motion.div>
    );
  }

  // ═══════════════════════════════════════════
  // FRAUD DETECTED STATE
  // ═══════════════════════════════════════════
  if (status.fraudDetected) {
    return (
      <motion.div
        {...fadeUp}
        transition={{ duration: 0.5 }}
        className="max-w-3xl mx-auto"
      >
        <div className="text-center mb-8">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", damping: 12, delay: 0.1 }}
            className="w-20 h-20 rounded-[20px] bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-5 shadow-[0_0_40px_rgba(239,68,68,0.15)]"
          >
            <AlertTriangle className="w-10 h-10 text-red-400 drop-shadow-[0_0_15px_rgba(239,68,68,0.5)]" />
          </motion.div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2 tracking-tight">
            Copyright Infringement Detected
          </h1>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            The Gemini fraud detection pipeline identified potential violations
          </p>
          {status.similarityScore && (
            <div className="inline-flex items-center gap-2 mt-4 px-4 py-2 rounded-full bg-red-500/10 border border-red-500/20 text-[12px] font-mono text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.1)]">
              <Eye size={12} />
              Cosine Similarity: {status.similarityScore.toFixed(1)}%
            </div>
          )}
        </div>

        <div className="bg-[#05050A]/80 backdrop-blur-3xl border border-red-500/15 rounded-[24px] overflow-hidden shadow-[0_20px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/5">
          <div className="px-6 py-4 border-b border-white/5 bg-white/[0.01]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center">
                <Shield size={15} className="text-red-400" />
              </div>
              <span className="text-sm font-semibold text-white">
                Rejection Analysis
              </span>
            </div>
          </div>

          <div className="p-6 space-y-3">
            {status.fraudReasons.map((reason, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.08 }}
                className="flex items-start gap-3 p-4 bg-red-500/5 rounded-xl border border-red-500/10 hover:border-red-500/20 transition-colors"
              >
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5 drop-shadow-[0_0_5px_rgba(239,68,68,0.5)]" />
                <span className="text-[13px] text-red-300">{reason}</span>
              </motion.div>
            ))}
          </div>

          <div className="px-6 py-4 border-t border-white/5 flex flex-col sm:flex-row gap-3 bg-white/[0.01]">
            <Button
              variant="outline"
              onClick={handleReset}
              fullWidth
              className="h-12 border-white/10 hover:bg-white/[0.03] rounded-xl"
            >
              <UploadCloud size={16} className="mr-2" />
              Try Different File
            </Button>
            <Button
              onClick={() => navigate("/dashboard")}
              fullWidth
              className="bg-gradient-to-r from-indigo-600 to-purple-600 h-12 rounded-xl"
            >
              <LayoutDashboard size={16} className="mr-2" />
              Dashboard
            </Button>
          </div>
        </div>
      </motion.div>
    );
  }

  // ═══════════════════════════════════════════
  // UPLOAD UI — Premium Glassmorphic Layout
  // ═══════════════════════════════════════════
  const acceptTypes =
    ".jpg,.jpeg,.png,.gif,.webp,.bmp,.tiff,.pdf,.doc,.docx,.txt,.md,.rtf,.json";

  return (
    <motion.div
      {...fadeUp}
      transition={{ duration: 0.5 }}
      className="max-w-6xl mx-auto"
    >
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 border border-indigo-500/20 flex items-center justify-center shadow-[0_0_20px_rgba(99,102,241,0.15)]">
            <UploadCloud size={20} className="text-indigo-400" />
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Upload & Verify
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              {status.loading
                ? "Processing through the Gemini verification pipeline…"
                : "Submit an image or document for AI fraud detection and blockchain attestation"}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* ─── Main Area (3 cols) ─── */}
        <div className="lg:col-span-3 space-y-5">
          {/* Dropzone */}
          <div
            className={`relative rounded-[24px] border-2 border-dashed transition-all duration-500 overflow-hidden ${
              status.loading
                ? "border-indigo-500/30 bg-indigo-500/[0.03] pointer-events-none shadow-[0_0_40px_rgba(99,102,241,0.1)]"
                : dragActive
                  ? "border-indigo-500 bg-indigo-500/5 scale-[1.01] shadow-[0_0_60px_rgba(99,102,241,0.15)]"
                  : uploadState.file
                    ? "border-emerald-500/30 bg-emerald-500/[0.02] shadow-[0_0_30px_rgba(52,211,153,0.08)]"
                    : "border-slate-800/60 hover:border-slate-700 bg-[#05050A]/40 hover:bg-[#05050A]/60"
            }`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={acceptTypes}
              onChange={(e) => {
                if (e.target.files?.[0]) handleFile(e.target.files[0]);
              }}
              className="hidden"
            />

            {/* Loading overlay */}
            <AnimatePresence>
              {status.loading && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-10 bg-[#020205]/80 backdrop-blur-xl flex items-center justify-center"
                >
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto mb-4 shadow-[0_0_30px_rgba(99,102,241,0.2)]">
                      <Loader2
                        size={28}
                        className="animate-spin text-indigo-400"
                      />
                    </div>
                    <p className="text-sm font-medium text-indigo-300 mb-1">
                      {status.stage === "hash" && "Generating SHA-256 digest…"}
                      {status.stage === "chain-check" &&
                        "Checking blockchain registry…"}
                      {status.stage === "embed" &&
                        "Generating 3072-dim Gemini embedding…"}
                      {status.stage === "fraud" &&
                        "Running cosine similarity detection…"}
                      {status.stage === "store" &&
                        "Uploading to secure storage…"}
                      {status.stage === "chain-reg" &&
                        "Registering on Ethereum Sepolia…"}
                    </p>
                    <p className="text-[11px] text-slate-600 font-mono tracking-wider flex items-center justify-center gap-2">
                      <Activity
                        size={11}
                        className="animate-pulse text-indigo-400"
                      />
                      Pipeline active
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex flex-col items-center justify-center p-8 sm:p-10 min-h-[360px]">
              {!uploadState.file ? (
                <>
                  {/* Ambient decoration */}
                  <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 blur-[80px] rounded-full pointer-events-none" />
                  <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-500/5 blur-[60px] rounded-full pointer-events-none" />

                  <div className="w-20 h-20 rounded-[20px] bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-white/5 flex items-center justify-center mb-5 group-hover:scale-110 transition-transform shadow-[0_0_30px_rgba(99,102,241,0.1)]">
                    <UploadCloud className="text-indigo-400" size={32} />
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-1.5">
                    Drop your file here
                  </h3>
                  <p className="text-[13px] text-slate-400 mb-6 text-center max-w-sm leading-relaxed">
                    Images (JPG, PNG, WebP) and documents (PDF, DOCX, TXT, MD).
                    Up to 50 MB per file.
                  </p>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-6 py-2.5 bg-gradient-to-r from-indigo-600/80 to-purple-600/80 border border-indigo-500/30 rounded-xl text-sm text-white font-medium hover:from-indigo-500 hover:to-purple-500 transition-all shadow-lg shadow-indigo-500/15 flex items-center gap-2"
                  >
                    <UploadCloud size={15} />
                    Browse Files
                  </button>

                  {/* Format tags */}
                  <div className="flex flex-wrap justify-center gap-1.5 mt-6 max-w-xs">
                    {["JPG", "PNG", "WebP", "PDF", "DOCX", "TXT", "MD"].map(
                      (fmt) => (
                        <span
                          key={fmt}
                          className="px-2 py-0.5 text-[9px] font-mono text-slate-500 bg-white/[0.02] border border-white/5 rounded"
                        >
                          .{fmt.toLowerCase()}
                        </span>
                      ),
                    )}
                  </div>
                </>
              ) : (
                /* File selected preview */
                <div className="flex flex-col items-center w-full relative">
                  {/* Ambient glow for selected state */}
                  <div
                    className={`absolute top-0 w-48 h-48 blur-[80px] rounded-full pointer-events-none ${uploadState.category === "image" ? "bg-cyan-500/10" : "bg-purple-500/10"}`}
                  />

                  {uploadState.category === "image" && uploadState.preview ? (
                    <div className="relative mb-5 group">
                      <div className="absolute -inset-2 bg-gradient-to-r from-indigo-500/20 to-cyan-500/20 rounded-2xl blur-xl opacity-40 group-hover:opacity-60 transition-opacity" />
                      <img
                        src={uploadState.preview}
                        alt=""
                        className="relative max-h-48 rounded-xl border border-white/10 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.8)]"
                        loading="lazy"
                      />
                      <div className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-cyan-500/10 border border-cyan-500/20 text-[9px] font-mono text-cyan-400 tracking-widest">
                        IMAGE
                      </div>
                    </div>
                  ) : (
                    <div className="relative w-24 h-24 rounded-[20px] bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border border-purple-500/15 flex items-center justify-center mb-5 shadow-[0_0_30px_rgba(168,85,247,0.1)]">
                      <FileText className="text-purple-400" size={36} />
                      <div className="absolute -top-1 -right-1 px-2 py-0.5 rounded-md bg-purple-500/10 border border-purple-500/20 text-[8px] font-mono text-purple-400 tracking-widest">
                        DOC
                      </div>
                    </div>
                  )}

                  {/* File info card */}
                  <div className="flex items-center gap-3 bg-[#020205]/80 backdrop-blur-xl px-5 py-3.5 rounded-xl border border-white/5 mb-3 max-w-md w-full shadow-lg relative z-10">
                    <div
                      className={`w-10 h-10 rounded-lg flex items-center justify-center text-[10px] font-bold font-mono flex-shrink-0 border ${
                        uploadState.category === "image"
                          ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400"
                          : "bg-purple-500/10 border-purple-500/20 text-purple-400"
                      }`}
                    >
                      {getExt(uploadState.file.name)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-white font-medium truncate">
                        {uploadState.file.name}
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono flex items-center gap-2">
                        <span>{formatBytes(uploadState.file.size)}</span>
                        <span className="w-px h-3 bg-slate-800" />
                        <span className="capitalize">
                          {uploadState.category}
                        </span>
                      </p>
                    </div>
                    <button
                      onClick={handleRemove}
                      className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all flex-shrink-0"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Error message */}
          <AnimatePresence>
            {status.error && (
              <motion.div
                {...fadeUp}
                className="p-4 bg-red-500/5 border border-red-500/15 rounded-xl flex items-start gap-3"
              >
                <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                <p className="text-[13px] text-red-300">{status.error}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* ─── Sidebar (2 cols) ─── */}
        <div className="lg:col-span-2 space-y-5">
          {/* Pipeline progress (when loading) */}
          <AnimatePresence>
            {status.loading && (
              <motion.div
                {...fadeUp}
                className="bg-[#05050A]/80 backdrop-blur-3xl border border-indigo-500/10 rounded-[20px] p-5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)]"
              >
                <div className="flex items-center gap-2.5 mb-5">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                    <Sparkles size={14} className="text-indigo-400" />
                  </div>
                  <h3 className="text-sm font-semibold text-white tracking-wide">
                    Verification Pipeline
                  </h3>
                </div>
                <PipelineIndicator currentStage={status.stage} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Ownership details */}
          <div className="bg-[#05050A]/80 backdrop-blur-3xl border border-white/5 rounded-[20px] p-5 shadow-[0_10px_30px_-10px_rgba(0,0,0,0.5)]">
            <h3 className="font-semibold text-sm text-white mb-5 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <Shield size={14} className="text-indigo-400" />
              </div>
              Ownership Details
            </h3>

            <div className="space-y-4">
  <div>
    <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-widest mb-2 block font-mono">
      Step 1: Connect Wallet
    </label>
    <WalletConnect required={true} />
    {walletVerified && (
      <p className="text-emerald-400 text-xs mt-2 flex items-center gap-2">
        ✓ Wallet verified: {walletAddress?.substring(0, 10)}...{walletAddress?.substring(36)}
      </p>
    )}
    <p className="text-[10px] text-slate-600 mt-2 font-mono tracking-wide">
      Connect your Web3 wallet (MetaMask, Rabby, Coinbase, etc.) to prove ownership
    </p>
  </div>

              {user && (
                <div className="p-3.5 rounded-xl bg-[#020205]/60 border border-white/5">
                  <p className="text-[10px] text-slate-600 mb-0.5 font-mono uppercase tracking-widest">
                    Authenticated as
                  </p>
                  <p className="text-[13px] text-slate-300 truncate font-mono">
                    {user.email}
                  </p>
                </div>
              )}

              {uploadState.category === "image" && uploadState.file && (
                <div className="p-3.5 rounded-xl bg-indigo-500/5 border border-indigo-500/10">
                  <p className="text-[10px] text-slate-600 mb-0.5 font-mono uppercase tracking-widest">
                    Est. Gas Fee
                  </p>
                  <p className="text-[13px] text-indigo-400 font-mono font-bold">
                    ~0.002 ETH
                  </p>
                </div>
              )}

              {/* Submit */}
              <Button
  fullWidth
  size="lg"
  onClick={handleUpload}
  disabled={!canSubmit}
  className="relative group h-12 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-500/20 disabled:shadow-none"
>
  {status.loading ? (
    <span className="flex items-center gap-2">
      <Loader2 size={16} className="animate-spin" />
      Processing…
    </span>
  ) : (
    <span className="flex items-center gap-2">
      <Shield size={16} />
      Verify & Register
      <ArrowRight size={16} className="group-hover:translate-x-0.5 transition-transform" />
    </span>
  )}
</Button>

{/* ADD THIS WARNING MESSAGE */}
{!walletVerified && (
  <p className="text-yellow-400 text-xs mt-3 text-center">
    ⚠️ Connect your wallet to enable upload
  </p>
)}
{walletVerified && !uploadState.file && (
  <p className="text-slate-500 text-xs mt-3 text-center">
    Select a file to upload
  </p>
)}
            </div>
          </div>

          {/* Gemini Verification Stack */}
          <div className="bg-gradient-to-br from-indigo-500/[0.04] to-purple-500/[0.04] border border-white/5 rounded-[20px] p-5 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-[60px] pointer-events-none" />

            <h4 className="text-[13px] font-semibold text-white mb-4 flex items-center gap-2.5 relative z-10">
              <div className="w-7 h-7 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center">
                <Brain size={13} className="text-purple-400" />
              </div>
              Gemini Verification Stack
            </h4>
            <ul className="space-y-2.5 relative z-10">
              {(uploadState.category === "image"
                ? [
                    {
                      text: "3072-dim Gemini vision embedding",
                      icon: Brain,
                      color: "text-purple-400",
                    },
                    {
                      text: "Cosine similarity fraud detection",
                      icon: Eye,
                      color: "text-amber-400",
                    },
                    {
                      text: "SHA-256 cryptographic digest",
                      icon: Fingerprint,
                      color: "text-indigo-400",
                    },
                    {
                      text: "Ethereum on-chain attestation",
                      icon: Link2,
                      color: "text-emerald-400",
                    },
                    {
                      text: "Multi-modal content fingerprint",
                      icon: CircuitBoard,
                      color: "text-cyan-400",
                    },
                  ]
                : [
                    {
                      text: "Gemini text embedding (3072-dim)",
                      icon: Brain,
                      color: "text-purple-400",
                    },
                    {
                      text: "Semantic plagiarism detection",
                      icon: Eye,
                      color: "text-amber-400",
                    },
                    {
                      text: "SHA-256 + fuzzy hash fingerprint",
                      icon: Fingerprint,
                      color: "text-indigo-400",
                    },
                    {
                      text: "Multi-format extraction (PDF, DOCX)",
                      icon: FileType,
                      color: "text-cyan-400",
                    },
                    {
                      text: "Secure vector-native storage",
                      icon: Server,
                      color: "text-emerald-400",
                    },
                  ]
              ).map((item, i) => {
                const Icon = item.icon;
                return (
                  <li
                    key={i}
                    className="flex items-center gap-3 text-[12px] text-slate-400 group hover:text-slate-300 transition-colors"
                  >
                    <div className="w-6 h-6 rounded-md bg-emerald-500/10 border border-emerald-500/15 flex items-center justify-center flex-shrink-0">
                      <CheckCircle size={12} className="text-emerald-500" />
                    </div>
                    {item.text}
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Supported formats */}
          <div className="bg-[#05050A]/50 border border-white/5 rounded-[20px] p-4">
            <p className="text-[10px] text-slate-600 font-mono mb-3 tracking-widest uppercase flex items-center gap-1.5">
              <FileType size={10} className="text-slate-500" />
              Supported Formats
            </p>
            <div className="flex flex-wrap gap-1.5">
              {[
                {
                  fmt: "JPG",
                  color: "text-cyan-400 border-cyan-500/20 bg-cyan-500/5",
                },
                {
                  fmt: "PNG",
                  color: "text-cyan-400 border-cyan-500/20 bg-cyan-500/5",
                },
                {
                  fmt: "WebP",
                  color: "text-cyan-400 border-cyan-500/20 bg-cyan-500/5",
                },
                {
                  fmt: "GIF",
                  color: "text-cyan-400 border-cyan-500/20 bg-cyan-500/5",
                },
                {
                  fmt: "TIFF",
                  color: "text-cyan-400 border-cyan-500/20 bg-cyan-500/5",
                },
                {
                  fmt: "PDF",
                  color: "text-purple-400 border-purple-500/20 bg-purple-500/5",
                },
                {
                  fmt: "DOCX",
                  color: "text-purple-400 border-purple-500/20 bg-purple-500/5",
                },
                {
                  fmt: "TXT",
                  color: "text-purple-400 border-purple-500/20 bg-purple-500/5",
                },
                {
                  fmt: "MD",
                  color: "text-purple-400 border-purple-500/20 bg-purple-500/5",
                },
              ].map(({ fmt, color }) => (
                <span
                  key={fmt}
                  className={`px-2.5 py-1 text-[10px] font-mono border rounded-md ${color}`}
                >
                  .{fmt.toLowerCase()}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default memo(UploadPage);
