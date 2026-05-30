// pages/dashboard/DashboardHome.tsx — Genesis v6.0
// Ultra-performant dashboard with unified Image + Document vault
import React, { useEffect, useState, useMemo, useCallback, memo, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FileText,
  CheckCircle2,
  Clock,
  ExternalLink,
  AlertCircle,
  Image as ImageIcon,
  Hash,
  Wallet,
  Shield,
  Eye,
  Download,
  X,
  TrendingUp,
  TrendingDown,
  Award,
  Zap,
  Lock,
  Database,
  Activity,
  BarChart3,
  PieChart,
  HardDrive,
  Calendar,
  Search,
  Grid,
  List,
  Upload,
  Brain,
  ArrowUpRight,
  Copy,
  CheckCheck,
  MoreHorizontal,
  RefreshCw,
  SlidersHorizontal,
  FileType,
  BookOpen,
  Layers,
  Filter,
  ChevronDown,
} from "lucide-react";
import { FileMetadata, DocumentMetadata } from "../../types";
import { fileService } from "../../supabase";
import { motion, AnimatePresence } from "framer-motion";
import { Line, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler,
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler,
);

// ═══════════════════════════════════════════
// ANIMATION PRESETS (static, zero GC)
// ═══════════════════════════════════════════
const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.06 } },
};

// ═══════════════════════════════════════════
// UNIFIED ASSET TYPE — merges images & docs
// ═══════════════════════════════════════════
interface UnifiedAsset {
  id: number | string;
  user_id: string;
  file_name: string;
  file_hash: string;
  file_size: number;
  storage_path: string;
  public_url: string;
  wallet_address: string;
  tx_hash?: string | null;
  blockchain_status: string;
  created_at: string;
  mime_type?: string;
  // Source discriminator
  assetType: "image" | "document";
  // Document-specific
  word_count?: number;
  sentence_count?: number;
  unique_words?: number;
  status?: string;
  // Image-specific
  width?: number;
  height?: number;
  entropy?: number;
  fraud_checked?: boolean;
  fraud_passed?: boolean;
}

// ═══════════════════════════════════════════
// STAT CARD — Premium glassmorphic metric tile
// ═══════════════════════════════════════════
interface StatCardProps {
  title: string;
  value: string;
  subtitle: string;
  icon: React.ElementType;
  accent: string;
  trend?: "up" | "down" | "neutral";
  delay?: number;
}

const StatCard = memo<StatCardProps>(
  ({ title, value, subtitle, icon: Icon, accent, trend = "neutral", delay = 0 }) => {
    const accentStyles: Record<string, { bg: string; text: string; border: string; glow: string; gradBg: string }> = {
      indigo: {
        bg: "from-indigo-500/10 to-indigo-600/5",
        text: "text-indigo-400",
        border: "border-indigo-500/15 hover:border-indigo-500/30",
        glow: "group-hover:shadow-indigo-500/10",
        gradBg: "bg-indigo-500/10",
      },
      emerald: {
        bg: "from-emerald-500/10 to-emerald-600/5",
        text: "text-emerald-400",
        border: "border-emerald-500/15 hover:border-emerald-500/30",
        glow: "group-hover:shadow-emerald-500/10",
        gradBg: "bg-emerald-500/10",
      },
      amber: {
        bg: "from-amber-500/10 to-amber-600/5",
        text: "text-amber-400",
        border: "border-amber-500/15 hover:border-amber-500/30",
        glow: "group-hover:shadow-amber-500/10",
        gradBg: "bg-amber-500/10",
      },
      purple: {
        bg: "from-purple-500/10 to-purple-600/5",
        text: "text-purple-400",
        border: "border-purple-500/15 hover:border-purple-500/30",
        glow: "group-hover:shadow-purple-500/10",
        gradBg: "bg-purple-500/10",
      },
      cyan: {
        bg: "from-cyan-500/10 to-cyan-600/5",
        text: "text-cyan-400",
        border: "border-cyan-500/15 hover:border-cyan-500/30",
        glow: "group-hover:shadow-cyan-500/10",
        gradBg: "bg-cyan-500/10",
      },
      rose: {
        bg: "from-rose-500/10 to-rose-600/5",
        text: "text-rose-400",
        border: "border-rose-500/15 hover:border-rose-500/30",
        glow: "group-hover:shadow-rose-500/10",
        gradBg: "bg-rose-500/10",
      },
    };
    const s = accentStyles[accent] || accentStyles.indigo;

    return (
      <motion.div
        variants={fadeUp}
        initial="initial"
        animate="animate"
        transition={{ delay, duration: 0.4 }}
        className="group"
      >
        <div
          className={`relative bg-gradient-to-br ${s.bg} backdrop-blur-sm border ${s.border} rounded-2xl p-5 transition-all duration-500 hover:shadow-2xl ${s.glow} hover:-translate-y-0.5 overflow-hidden`}
        >
          {/* Corner glow */}
          <div className={`absolute top-0 right-0 w-24 h-24 ${s.gradBg} blur-2xl rounded-full opacity-40 group-hover:opacity-70 transition-opacity pointer-events-none`} />
          
          <div className="relative z-10">
            <div className="flex items-start justify-between mb-3">
              <div
                className="w-10 h-10 rounded-xl bg-slate-900/60 border border-white/5 flex items-center justify-center group-hover:scale-110 transition-transform duration-300"
              >
                <Icon className={`w-5 h-5 ${s.text}`} />
              </div>
              {trend !== "neutral" && (
                <div
                  className={`flex items-center gap-1 text-[11px] font-mono px-2 py-0.5 rounded-md border ${
                    trend === "up" ? "text-emerald-400 bg-emerald-500/10 border-emerald-500/20" : "text-rose-400 bg-rose-500/10 border-rose-500/20"
                  }`}
                >
                  {trend === "up" ? (
                    <TrendingUp size={12} />
                  ) : (
                    <TrendingDown size={12} />
                  )}
                </div>
              )}
            </div>
            <h3 className="text-2xl font-bold text-white font-mono tracking-tight mb-0.5 drop-shadow-[0_0_10px_rgba(255,255,255,0.1)]">
              {value}
            </h3>
            <p className="text-sm font-medium text-slate-300 mb-0.5">{title}</p>
            <p className={`text-[11px] font-mono ${s.text} opacity-80`}>
              {subtitle}
            </p>
          </div>
        </div>
      </motion.div>
    );
  },
);
StatCard.displayName = "StatCard";

// ═══════════════════════════════════════════
// COPY HASH BUTTON
// ═══════════════════════════════════════════
const CopyHash = memo(({ hash }: { hash: string }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      navigator.clipboard.writeText(hash || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    },
    [hash],
  );

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-1.5 font-mono text-[11px] text-slate-500 hover:text-indigo-400 bg-slate-800/40 px-2.5 py-1 rounded-lg border border-slate-800/60 hover:border-indigo-500/20 transition-all duration-200 group/copy"
    >
      <Hash size={10} />
      {(hash || "").substring(0, 12)}…
      {copied ? (
        <CheckCheck size={11} className="text-emerald-400" />
      ) : (
        <Copy
          size={11}
          className="opacity-0 group-hover/copy:opacity-100 transition-opacity"
        />
      )}
    </button>
  );
});
CopyHash.displayName = "CopyHash";

// ═══════════════════════════════════════════
// STATUS BADGE
// ═══════════════════════════════════════════
const StatusBadge = memo(
  ({ status }: { status: string }) => {
    const isConfirmed = status === "confirmed" || status === "verified";
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border ${
          isConfirmed
            ? "bg-emerald-500/8 text-emerald-400 border-emerald-500/15"
            : "bg-amber-500/8 text-amber-400 border-amber-500/15"
        }`}
      >
        {isConfirmed ? (
          <CheckCircle2 size={11} />
        ) : (
          <Clock size={11} className="animate-pulse" />
        )}
        {isConfirmed ? "On-Chain" : "Pending"}
      </span>
    );
  },
);
StatusBadge.displayName = "StatusBadge";

// ═══════════════════════════════════════════
// ASSET TYPE BADGE — Images vs Documents
// ═══════════════════════════════════════════
const AssetTypeBadge = memo(({ type }: { type: "image" | "document" }) => (
  <span
    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-mono tracking-widest uppercase border ${
      type === "image"
        ? "text-cyan-400 bg-cyan-500/10 border-cyan-500/20"
        : "text-purple-400 bg-purple-500/10 border-purple-500/20"
    }`}
  >
    {type === "image" ? <ImageIcon size={9} /> : <FileText size={9} />}
    {type}
  </span>
));
AssetTypeBadge.displayName = "AssetTypeBadge";

// ═══════════════════════════════════════════
// UNIFIED ASSET ROW — works for both types
// ═══════════════════════════════════════════
interface AssetRowProps {
  asset: UnifiedAsset;
  index: number;
  onPreview: (asset: UnifiedAsset) => void;
  formatFileSize: (bytes: number) => string;
  formatDate: (date: string) => string;
  getFileType: (fileName: string, mimeType?: string) => string;
}

const AssetRow = memo<AssetRowProps>(
  ({ asset, index, onPreview, formatFileSize, formatDate, getFileType }) => {
    const isImg = asset.assetType === "image";

    return (
      <motion.tr
        variants={fadeUp}
        initial="initial"
        animate="animate"
        transition={{ delay: index * 0.03 }}
        className="group hover:bg-white/[0.02] transition-colors duration-200 cursor-pointer border-b border-slate-800/30 last:border-0"
        onClick={() => onPreview(asset)}
      >
        {/* File info */}
        <td className="px-5 py-3.5">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${isImg ? "from-cyan-500/10 to-blue-500/10 border-cyan-500/15" : "from-purple-500/10 to-indigo-500/10 border-purple-500/15"} border flex items-center justify-center text-[10px] font-bold ${isImg ? "text-cyan-300" : "text-purple-300"} font-mono flex-shrink-0`}>
              {getFileType(asset.file_name, asset.mime_type)}
            </div>
            <div className="min-w-0">
              <div className="font-medium text-[13px] text-slate-200 truncate max-w-[200px] flex items-center gap-1.5">
                {asset.file_name}
                {(asset.blockchain_status === "confirmed" || asset.status === "verified") && (
                  <Shield size={11} className="text-emerald-400 flex-shrink-0" />
                )}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <AssetTypeBadge type={asset.assetType} />
                {asset.word_count && (
                  <span className="text-[9px] text-slate-600 font-mono">{asset.word_count.toLocaleString()} words</span>
                )}
              </div>
            </div>
          </div>
        </td>

        {/* Preview */}
        <td className="px-5 py-3.5">
          {isImg && asset.public_url ? (
            <div className="relative w-10 h-10 rounded-lg overflow-hidden border border-slate-800 group-hover:border-indigo-500/30 transition-colors">
              <img
                src={asset.public_url}
                alt=""
                loading="lazy"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                <Eye size={13} className="text-white" />
              </div>
            </div>
          ) : (
            <div className={`w-10 h-10 rounded-lg ${asset.assetType === "document" ? "bg-purple-500/5 border-purple-500/10" : "bg-slate-800/50 border-slate-800"} border flex items-center justify-center`}>
              <FileText size={15} className={asset.assetType === "document" ? "text-purple-400" : "text-slate-600"} />
            </div>
          )}
        </td>

        {/* Status */}
        <td className="px-5 py-3.5">
          <StatusBadge status={asset.blockchain_status || asset.status || "pending"} />
        </td>

        {/* Hash */}
        <td className="px-5 py-3.5">
          <CopyHash hash={asset.file_hash} />
        </td>

        {/* Date */}
        <td className="px-5 py-3.5">
          <span className="text-[12px] text-slate-500">
            {formatDate(asset.created_at)}
          </span>
        </td>

        {/* Size */}
        <td className="px-5 py-3.5">
          <span className="text-[12px] text-slate-500 font-mono">
            {formatFileSize(asset.file_size)}
          </span>
        </td>

        {/* Actions */}
        <td className="px-5 py-3.5">
          <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
            {asset.public_url && (
              <>
                <a
                  href={asset.public_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 hover:bg-slate-700/50 rounded-lg text-slate-500 hover:text-white transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <ExternalLink size={14} />
                </a>
                <a
                  href={asset.public_url}
                  download
                  className="p-1.5 hover:bg-slate-700/50 rounded-lg text-slate-500 hover:text-white transition-colors"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Download size={14} />
                </a>
              </>
            )}
          </div>
        </td>
      </motion.tr>
    );
  },
);
AssetRow.displayName = "AssetRow";

// ═══════════════════════════════════════════
// GRID CARD — Unified grid item
// ═══════════════════════════════════════════
const AssetGridCard = memo(
  ({
    asset,
    index,
    onPreview,
    formatFileSize,
  }: {
    asset: UnifiedAsset;
    index: number;
    onPreview: (a: UnifiedAsset) => void;
    formatFileSize: (b: number) => string;
  }) => {
    const isImg = asset.assetType === "image";

    return (
      <motion.div
        variants={fadeUp}
        initial="initial"
        animate="animate"
        transition={{ delay: index * 0.04 }}
        className={`group bg-slate-900/30 border border-slate-800/40 rounded-xl overflow-hidden cursor-pointer transition-all duration-300 hover:shadow-lg ${
          isImg ? "hover:border-cyan-500/20 hover:shadow-cyan-500/5" : "hover:border-purple-500/20 hover:shadow-purple-500/5"
        }`}
        onClick={() => onPreview(asset)}
      >
        {/* Thumbnail / Icon */}
        {isImg && asset.public_url ? (
          <div className="relative aspect-[4/3] overflow-hidden bg-slate-900">
            <img
              src={asset.public_url}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            {(asset.blockchain_status === "confirmed") && (
              <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-emerald-500/20 backdrop-blur-sm border border-emerald-500/30 flex items-center justify-center">
                <Shield size={11} className="text-emerald-400" />
              </div>
            )}
            <div className="absolute top-2 left-2">
              <AssetTypeBadge type="image" />
            </div>
          </div>
        ) : (
          <div className="aspect-[4/3] bg-gradient-to-br from-purple-500/5 to-indigo-500/5 flex flex-col items-center justify-center gap-2 relative">
            <FileText size={32} className="text-purple-400/60" />
            {asset.word_count && (
              <span className="text-[10px] text-purple-400/80 font-mono">{asset.word_count.toLocaleString()} words</span>
            )}
            <div className="absolute top-2 left-2">
              <AssetTypeBadge type="document" />
            </div>
            {(asset.blockchain_status === "confirmed" || asset.status === "verified") && (
              <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-emerald-500/20 backdrop-blur-sm border border-emerald-500/30 flex items-center justify-center">
                <Shield size={11} className="text-emerald-400" />
              </div>
            )}
          </div>
        )}

        {/* Info */}
        <div className="p-3.5">
          <h4 className="text-[13px] font-medium text-slate-200 truncate mb-1.5">
            {asset.file_name}
          </h4>
          <div className="flex items-center justify-between">
            <StatusBadge status={asset.blockchain_status || asset.status || "pending"} />
            <span className="text-[10px] text-slate-600 font-mono">
              {formatFileSize(asset.file_size)}
            </span>
          </div>
        </div>
      </motion.div>
    );
  },
);
AssetGridCard.displayName = "AssetGridCard";

// ═══════════════════════════════════════════
// TAB BUTTON (for Images / Documents / All)
// ═══════════════════════════════════════════
type AssetTab = "all" | "images" | "documents";

const TabButton = memo(({
  label,
  count,
  icon: Icon,
  active,
  onClick,
  accent,
}: {
  label: string;
  count: number;
  icon: React.ElementType;
  active: boolean;
  onClick: () => void;
  accent: string;
}) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-[12px] font-medium transition-all duration-300 border ${
      active
        ? `${accent} shadow-lg`
        : "text-slate-500 hover:text-slate-300 border-transparent hover:bg-white/[0.02]"
    }`}
  >
    <Icon size={14} />
    {label}
    <span className={`text-[10px] font-mono ml-1 px-1.5 py-0.5 rounded-md ${active ? "bg-white/10" : "bg-slate-800/50"}`}>
      {count}
    </span>
  </button>
));
TabButton.displayName = "TabButton";

// ═══════════════════════════════════════════
// MAIN DASHBOARD COMPONENT
// ═══════════════════════════════════════════
const DashboardHome: React.FC = () => {
  const navigate = useNavigate();
  const [files, setFiles] = useState<FileMetadata[]>([]);
  const [documents, setDocuments] = useState<DocumentMetadata[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedAsset, setSelectedAsset] = useState<UnifiedAsset | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterStatus, setFilterStatus] = useState<"all" | "verified" | "pending">("all");
  const [activeTab, setActiveTab] = useState<AssetTab>("all");
  const [refreshing, setRefreshing] = useState(false);

  const [stats, setStats] = useState({
    totalFiles: 0,
    totalDocs: 0,
    totalAll: 0,
    verified: 0,
    pending: 0,
    totalSize: 0,
    avgSize: 0,
    successRate: 0,
    storageUsed: "0 B",
    totalWords: 0,
  });

  // ═══ Data loading ═══
  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError(null);

    // Fetch both in parallel for speed
    const [filesRes, docsRes] = await Promise.all([
      fileService.getUserFiles(),
      fileService.getUserDocuments(),
    ]);

    const fileData = filesRes.success && filesRes.data ? filesRes.data : [];
    const docData = docsRes.success && docsRes.data ? docsRes.data : [];

    setFiles(fileData);
    setDocuments(docData);

    if (!filesRes.success && !docsRes.success) {
      setError(filesRes.error || docsRes.error || "Failed to load assets");
      setLoading(false);
      return;
    }

    // Compute unified stats
    const allCount = fileData.length + docData.length;
    const verifiedFiles = fileData.filter((f) => f.blockchain_status === "confirmed").length;
    const verifiedDocs = docData.filter((d) => d.blockchain_status === "confirmed" || d.status === "verified").length;
    const verified = verifiedFiles + verifiedDocs;
    const pending = allCount - verified;
    const totalSize = [...fileData, ...docData].reduce((acc, f) => acc + (f.file_size || 0), 0);
    const totalWords = docData.reduce((acc, d) => acc + (d.word_count || 0), 0);

    setStats({
      totalFiles: fileData.length,
      totalDocs: docData.length,
      totalAll: allCount,
      verified,
      pending,
      totalSize,
      avgSize: allCount > 0 ? totalSize / allCount : 0,
      successRate: allCount > 0 ? (verified / allCount) * 100 : 0,
      storageUsed: formatFileSize(totalSize),
      totalWords,
    });

    setLoading(false);
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAllData();
    setTimeout(() => setRefreshing(false), 600);
  }, [loadAllData]);

  // ═══ Utility functions ═══
  const formatFileSize = useCallback((bytes: number): string => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    if (bytes < 1024 * 1024 * 1024) return (bytes / (1024 * 1024)).toFixed(1) + " MB";
    return (bytes / (1024 * 1024 * 1024)).toFixed(2) + " GB";
  }, []);

  const formatDate = useCallback((dateString: string): string => {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  }, []);

  const isImage = useCallback(
    (asset: UnifiedAsset): boolean => asset.assetType === "image",
    [],
  );

  const getFileType = useCallback(
    (fileName: string, mimeType?: string): string => {
      if (mimeType?.startsWith("image/")) return "IMG";
      if (mimeType === "application/pdf" || fileName.endsWith(".pdf")) return "PDF";
      if (mimeType === "text/plain" || fileName.endsWith(".txt")) return "TXT";
      if (fileName.endsWith(".md")) return "MD";
      if (fileName.endsWith(".docx") || fileName.endsWith(".doc")) return "DOC";
      if (fileName.endsWith(".json")) return "JSON";
      const ext = fileName.split(".").pop()?.toUpperCase() || "FILE";
      return ext.length > 4 ? ext.substring(0, 4) : ext;
    },
    [],
  );

  // ═══ Unified asset list ═══
  const unifiedAssets = useMemo((): UnifiedAsset[] => {
    const imgAssets: UnifiedAsset[] = files.map((f) => ({
      id: f.id,
      user_id: f.user_id,
      file_name: f.file_name,
      file_hash: f.file_hash,
      file_size: f.file_size,
      storage_path: f.storage_path,
      public_url: f.public_url,
      wallet_address: f.wallet_address,
      tx_hash: f.tx_hash,
      blockchain_status: f.blockchain_status,
      created_at: f.created_at,
      mime_type: f.mime_type,
      assetType: "image" as const,
      width: f.width,
      height: f.height,
      entropy: f.entropy,
      fraud_checked: f.fraud_checked,
      fraud_passed: f.fraud_passed,
    }));

    const docAssets: UnifiedAsset[] = documents.map((d) => ({
      id: d.id,
      user_id: d.user_id,
      file_name: d.file_name,
      file_hash: d.file_hash,
      file_size: d.file_size,
      storage_path: d.storage_path,
      public_url: d.public_url,
      wallet_address: d.wallet_address,
      tx_hash: d.tx_hash,
      blockchain_status: d.blockchain_status,
      created_at: d.created_at,
      mime_type: d.mime_type,
      assetType: "document" as const,
      word_count: d.word_count,
      sentence_count: d.sentence_count,
      unique_words: d.unique_words,
      status: d.status,
      fraud_checked: d.fraud_checked,
      fraud_passed: d.fraud_passed,
    }));

    return [...imgAssets, ...docAssets].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }, [files, documents]);

  // ═══ Filtered data ═══
  const filteredAssets = useMemo(() => {
    return unifiedAssets.filter((asset) => {
      // Tab filter
      if (activeTab === "images" && asset.assetType !== "image") return false;
      if (activeTab === "documents" && asset.assetType !== "document") return false;

      // Search
      const matchesSearch =
        (asset.file_name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (asset.file_hash || "").toLowerCase().includes(searchTerm.toLowerCase());
      
      // Status
      const matchesStatus =
        filterStatus === "all" ||
        (filterStatus === "verified" && (asset.blockchain_status === "confirmed" || asset.status === "verified")) ||
        (filterStatus === "pending" && asset.blockchain_status === "pending" && asset.status !== "verified");
      
      return matchesSearch && matchesStatus;
    });
  }, [unifiedAssets, searchTerm, filterStatus, activeTab]);

  // ═══ Chart configs ═══
  const doughnutData = useMemo(
    () => ({
      labels: ["Images", "Documents", "Pending"],
      datasets: [
        {
          data: [
            files.filter((f) => f.blockchain_status === "confirmed").length,
            documents.filter((d) => d.blockchain_status === "confirmed" || d.status === "verified").length,
            stats.pending,
          ],
          backgroundColor: ["rgba(34,211,238,0.15)", "rgba(168,85,247,0.15)", "rgba(245,158,11,0.15)"],
          borderColor: ["#22d3ee", "#a855f7", "#f59e0b"],
          borderWidth: 1.5,
          spacing: 2,
          borderRadius: 4,
        },
      ],
    }),
    [files, documents, stats],
  );

  const lineChartData = useMemo(() => {
    const last7 = [...Array(7)]
      .map((_, i) => {
        const d = new Date();
        d.setDate(d.getDate() - i);
        return d;
      })
      .reverse();

    const labels = last7.map((d) =>
      d.toLocaleDateString("en-US", { weekday: "short" }),
    );

    const allItems = [...files, ...documents];
    const counts = last7.map(
      (d) =>
        allItems.filter(
          (f) =>
            new Date(f.created_at).toLocaleDateString() ===
            d.toLocaleDateString(),
        ).length,
    );

    return {
      labels,
      datasets: [
        {
          label: "Uploads",
          data: counts,
          borderColor: "#818cf8",
          backgroundColor: (ctx: any) => {
            const gradient = ctx.chart.ctx.createLinearGradient(0, 0, 0, 200);
            gradient.addColorStop(0, "rgba(129,140,248,0.15)");
            gradient.addColorStop(1, "rgba(129,140,248,0.01)");
            return gradient;
          },
          tension: 0.4,
          fill: true,
          pointRadius: 3,
          pointBackgroundColor: "#818cf8",
          pointBorderColor: "#0f172a",
          pointBorderWidth: 2,
          pointHoverRadius: 5,
        },
      ],
    };
  }, [files, documents]);

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { intersect: false, mode: "index" as const },
      scales: {
        y: {
          grid: { color: "rgba(51,65,85,0.3)", drawBorder: false },
          ticks: { color: "#64748b", font: { size: 11 } },
          border: { display: false },
        },
        x: {
          grid: { display: false },
          ticks: { color: "#64748b", font: { size: 11 } },
          border: { display: false },
        },
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: "#1e293b",
          titleColor: "#f1f5f9",
          bodyColor: "#94a3b8",
          borderColor: "#334155",
          borderWidth: 1,
          cornerRadius: 8,
          padding: 10,
        },
      },
    }),
    [],
  );

  // ═══ Loading state ═══
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500 font-mono">
            Loading your vault…
          </p>
        </div>
      </div>
    );
  }

  // ═══ Error state ═══
  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[500px]">
        <div className="text-center max-w-sm">
          <div className="w-14 h-14 rounded-2xl bg-red-500/10 border border-red-500/15 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-7 h-7 text-red-400" />
          </div>
          <h3 className="text-lg font-semibold text-white mb-1">
            Connection Error
          </h3>
          <p className="text-sm text-slate-500 mb-5">{error}</p>
          <button
            onClick={loadAllData}
            className="px-5 py-2 bg-slate-800 border border-slate-700 text-slate-200 rounded-xl text-sm hover:bg-slate-700 transition-colors inline-flex items-center gap-2"
          >
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      </div>
    );
  }

  const hasAssets = files.length > 0 || documents.length > 0;

  // ═══ RENDER ═══
  return (
    <div className="space-y-6">
      {/* ─── Header ─── */}
      <motion.div
        variants={fadeUp}
        initial="initial"
        animate="animate"
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
      >
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1 flex items-center gap-1.5">
            <Shield size={13} className="text-indigo-400" />
            {!hasAssets
              ? "Upload your first file to get started"
              : `${stats.verified} of ${stats.totalAll} assets verified • ${stats.totalFiles} images • ${stats.totalDocs} documents`}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRefresh}
            className="p-2 bg-slate-800/50 border border-slate-800 rounded-xl text-slate-500 hover:text-white hover:border-slate-700 transition-all"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
          </button>
          <button
            onClick={() => setViewMode(viewMode === "grid" ? "list" : "grid")}
            className="p-2 bg-slate-800/50 border border-slate-800 rounded-xl text-slate-500 hover:text-white hover:border-slate-700 transition-all"
          >
            {viewMode === "grid" ? <List size={16} /> : <Grid size={16} />}
          </button>
          <button
  onClick={() => navigate("/dashboard/upload")}
  className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium rounded-xl hover:from-indigo-500 hover:to-purple-500 transition-all shadow-lg shadow-indigo-500/15 flex items-center gap-2"
>
  <Upload size={15} />
  Upload
</button>
        </div>
      </motion.div>

      {hasAssets ? (
        <>
          {/* ─── Stats Grid ─── */}
          <motion.div
            variants={stagger}
            initial="initial"
            animate="animate"
            className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4"
          >
            <StatCard
              title="Total Assets"
              value={stats.totalAll.toString()}
              subtitle={stats.storageUsed + " stored"}
              icon={Database}
              accent="indigo"
              delay={0}
            />
            <StatCard
              title="Images"
              value={stats.totalFiles.toString()}
              subtitle="Gemini Vision verified"
              icon={ImageIcon}
              accent="cyan"
              delay={0.04}
            />
            <StatCard
              title="Documents"
              value={stats.totalDocs.toString()}
              subtitle={stats.totalWords.toLocaleString() + " total words"}
              icon={FileText}
              accent="purple"
              delay={0.08}
            />
            <StatCard
              title="On-Chain"
              value={stats.verified.toString()}
              subtitle={stats.successRate.toFixed(0) + "% success rate"}
              icon={Shield}
              accent="emerald"
              trend="up"
              delay={0.12}
            />
            <StatCard
              title="Pending"
              value={stats.pending.toString()}
              subtitle="Awaiting confirmation"
              icon={Clock}
              accent="amber"
              delay={0.16}
            />
            <StatCard
              title="Avg Size"
              value={formatFileSize(stats.avgSize)}
              subtitle="Per upload"
              icon={HardDrive}
              accent="rose"
              delay={0.20}
            />
          </motion.div>

          {/* ─── Charts ─── */}
          <motion.div
            variants={fadeUp}
            initial="initial"
            animate="animate"
            transition={{ delay: 0.2 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-4"
          >
            {/* Doughnut */}
            <div className="bg-slate-900/30 border border-slate-800/40 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-4">
                <PieChart size={15} className="text-indigo-400" />
                <h3 className="text-sm font-medium text-slate-300">
                  Asset Distribution
                </h3>
              </div>
              <div className="h-[180px] flex items-center justify-center">
                <Doughnut
                  data={doughnutData}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: "72%",
                    plugins: {
                      legend: {
                        position: "bottom",
                        labels: {
                          color: "#64748b",
                          font: { size: 11 },
                          padding: 16,
                          usePointStyle: true,
                          pointStyleWidth: 8,
                        },
                      },
                    },
                  }}
                />
              </div>
              <div className="text-center -mt-2">
                <span className="text-[11px] text-slate-600 font-mono">
                  {stats.successRate.toFixed(0)}% verified
                </span>
              </div>
            </div>

            {/* Line chart */}
            <div className="lg:col-span-2 bg-slate-900/30 border border-slate-800/40 rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BarChart3 size={15} className="text-indigo-400" />
                  <h3 className="text-sm font-medium text-slate-300">
                    Upload Activity
                  </h3>
                </div>
                <span className="text-[10px] font-mono text-slate-600">
                  Last 7 days
                </span>
              </div>
              <div className="h-[180px]">
                <Line data={lineChartData} options={chartOptions} />
              </div>
            </div>
          </motion.div>

          {/* ─── Asset Type Tabs ─── */}
          <motion.div
            variants={fadeUp}
            initial="initial"
            animate="animate"
            transition={{ delay: 0.25 }}
            className="flex flex-wrap items-center gap-2"
          >
            <div className="flex gap-1.5 bg-slate-900/40 border border-slate-800/60 rounded-xl p-1">
              <TabButton
                label="All Assets"
                count={unifiedAssets.length}
                icon={Layers}
                active={activeTab === "all"}
                onClick={() => setActiveTab("all")}
                accent="bg-indigo-500/15 text-indigo-400 border-indigo-500/20"
              />
              <TabButton
                label="Images"
                count={files.length}
                icon={ImageIcon}
                active={activeTab === "images"}
                onClick={() => setActiveTab("images")}
                accent="bg-cyan-500/15 text-cyan-400 border-cyan-500/20"
              />
              <TabButton
                label="Documents"
                count={documents.length}
                icon={FileText}
                active={activeTab === "documents"}
                onClick={() => setActiveTab("documents")}
                accent="bg-purple-500/15 text-purple-400 border-purple-500/20"
              />
            </div>
          </motion.div>

          {/* ─── Search + Filters ─── */}
          <motion.div
            variants={fadeUp}
            initial="initial"
            animate="animate"
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-3 items-center justify-between"
          >
            <div className="relative w-full sm:w-80">
              <Search
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-600"
                size={15}
              />
              <input
                type="text"
                placeholder="Search files, documents, or hashes…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-900/40 border border-slate-800/60 rounded-xl text-[13px] text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500/40 focus:border-indigo-500/30 transition-all"
              />
            </div>

            <div className="flex gap-1.5 bg-slate-900/40 border border-slate-800/60 rounded-xl p-1">
              {(["all", "verified", "pending"] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setFilterStatus(status)}
                  className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium transition-all ${
                    filterStatus === status
                      ? status === "verified"
                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/20"
                        : status === "pending"
                          ? "bg-amber-500/15 text-amber-400 border border-amber-500/20"
                          : "bg-indigo-500/15 text-indigo-400 border border-indigo-500/20"
                      : "text-slate-500 hover:text-slate-300 border border-transparent"
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                  {status === "all" && (
                    <span className="ml-1.5 text-[10px] opacity-60">
                      {filteredAssets.length}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </motion.div>

          {/* ─── Assets List/Grid ─── */}
          <motion.div
            variants={fadeUp}
            initial="initial"
            animate="animate"
            transition={{ delay: 0.35 }}
          >
            {viewMode === "list" ? (
              <div className="bg-slate-900/30 border border-slate-800/40 rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="border-b border-slate-800/50">
                        <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                          File
                        </th>
                        <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                          Preview
                        </th>
                        <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                          Status
                        </th>
                        <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                          Hash
                        </th>
                        <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                          Uploaded
                        </th>
                        <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">
                          Size
                        </th>
                        <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider text-right">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <AnimatePresence>
                        {filteredAssets.map((asset, i) => (
                          <AssetRow
                            key={`${asset.assetType}-${asset.id}`}
                            asset={asset}
                            index={i}
                            onPreview={setSelectedAsset}
                            formatFileSize={formatFileSize}
                            formatDate={formatDate}
                            getFileType={getFileType}
                          />
                        ))}
                      </AnimatePresence>
                    </tbody>
                  </table>

                  {filteredAssets.length === 0 && (
                    <div className="text-center py-12">
                      <Search
                        size={32}
                        className="text-slate-800 mx-auto mb-3"
                      />
                      <p className="text-sm text-slate-600">
                        No assets match your search
                      </p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredAssets.map((asset, i) => (
                  <AssetGridCard
                    key={`${asset.assetType}-${asset.id}`}
                    asset={asset}
                    index={i}
                    onPreview={setSelectedAsset}
                    formatFileSize={formatFileSize}
                  />
                ))}

                {filteredAssets.length === 0 && (
                  <div className="col-span-full text-center py-16">
                    <Search
                      size={32}
                      className="text-slate-800 mx-auto mb-3"
                    />
                    <p className="text-sm text-slate-600">
                      No assets match your search
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Results count */}
            {filteredAssets.length > 0 && (
              <div className="mt-3 text-[11px] text-slate-600 font-mono text-center">
                Showing {filteredAssets.length} of {unifiedAssets.length} assets •
                {activeTab === "all" ? ` ${stats.totalFiles} images + ${stats.totalDocs} documents` : ` ${activeTab} filter active`} •
                Gemini-verified pipeline
              </div>
            )}
          </motion.div>
        </>
      ) : (
        /* ─── Empty State ─── */
        <motion.div
          variants={fadeUp}
          initial="initial"
          animate="animate"
          transition={{ delay: 0.15 }}
          className="bg-slate-900/30 border border-slate-800/40 rounded-2xl p-12 sm:p-16 text-center"
        >
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500/10 to-purple-500/10 border border-indigo-500/15 flex items-center justify-center mx-auto mb-5">
            <Upload className="w-7 h-7 text-indigo-400" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">
            Your vault is empty
          </h2>
          <p className="text-sm text-slate-500 mb-6 max-w-sm mx-auto">
            Upload your first image or document to have it verified by the Gemini fraud
            detection pipeline and secured on the Ethereum blockchain.
          </p>
         <button
  onClick={() => navigate("/dashboard/upload")}
  className="px-6 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-sm font-medium rounded-xl hover:from-indigo-500 hover:to-purple-500 shadow-lg shadow-indigo-500/15 inline-flex items-center gap-2 transition-all"
>
  <Upload size={16} />
  Upload Your First File
</button>
        </motion.div>
      )}

      {/* ═══ Asset Preview Modal ═══ */}
      <AnimatePresence>
        {selectedAsset && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
            onClick={() => setSelectedAsset(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ type: "spring", damping: 30, stiffness: 400 }}
              className="relative w-full max-w-5xl max-h-[92vh] flex flex-col bg-slate-950 border border-slate-800/60 rounded-2xl overflow-hidden shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal header */}
              <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-800/50 bg-slate-900/50">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-lg bg-gradient-to-br ${selectedAsset.assetType === "image" ? "from-cyan-500/15 to-blue-500/15 border-cyan-500/15" : "from-purple-500/15 to-indigo-500/15 border-purple-500/15"} border flex items-center justify-center flex-shrink-0`}>
                    {selectedAsset.assetType === "image" ? (
                      <ImageIcon size={17} className="text-cyan-400" />
                    ) : (
                      <FileText size={17} className="text-purple-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-white flex items-center gap-2 truncate">
                      {selectedAsset.file_name}
                      <AssetTypeBadge type={selectedAsset.assetType} />
                      <StatusBadge status={selectedAsset.blockchain_status || selectedAsset.status || "pending"} />
                    </h3>
                    <p className="text-[10px] text-slate-600 font-mono truncate">
                      {selectedAsset.file_hash}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedAsset(null)}
                  className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-500 hover:text-white transition-colors flex-shrink-0"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Modal body */}
              <div className="flex-1 overflow-auto p-5 flex items-center justify-center min-h-[300px] bg-slate-950/50">
                {selectedAsset.assetType === "image" && selectedAsset.public_url ? (
                  <img
                    src={selectedAsset.public_url}
                    alt={selectedAsset.file_name}
                    className="max-w-full max-h-[65vh] object-contain rounded-xl"
                  />
                ) : selectedAsset.assetType === "document" ? (
                  <div className="text-center py-8 w-full max-w-lg">
                    <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center mx-auto mb-4">
                      <FileText size={32} className="text-purple-400" />
                    </div>
                    <h4 className="text-lg font-semibold text-white mb-3">{selectedAsset.file_name}</h4>
                    
                    {/* Document metadata cards */}
                    <div className="grid grid-cols-3 gap-3 mt-4">
                      {selectedAsset.word_count != null && (
                        <div className="bg-slate-900/50 border border-slate-800/40 rounded-xl p-3 text-center">
                          <div className="text-lg font-bold text-purple-400 font-mono">{selectedAsset.word_count.toLocaleString()}</div>
                          <div className="text-[10px] text-slate-500 uppercase tracking-wider mt-0.5">Words</div>
                        </div>
                      )}
                      {selectedAsset.sentence_count != null && (
                        <div className="bg-slate-900/50 border border-slate-800/40 rounded-xl p-3 text-center">
                          <div className="text-lg font-bold text-indigo-400 font-mono">{selectedAsset.sentence_count.toLocaleString()}</div>
                          <div className="text-[10px] text-slate-500 uppercase tracking-wider mt-0.5">Sentences</div>
                        </div>
                      )}
                      {selectedAsset.unique_words != null && (
                        <div className="bg-slate-900/50 border border-slate-800/40 rounded-xl p-3 text-center">
                          <div className="text-lg font-bold text-cyan-400 font-mono">{selectedAsset.unique_words.toLocaleString()}</div>
                          <div className="text-[10px] text-slate-500 uppercase tracking-wider mt-0.5">Unique Words</div>
                        </div>
                      )}
                    </div>

                    {selectedAsset.public_url && (
                      <a
                        href={selectedAsset.public_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-purple-500/10 border border-purple-500/20 text-purple-400 rounded-xl text-sm hover:bg-purple-500/20 transition-colors"
                      >
                        <ExternalLink size={14} /> View Document
                      </a>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-12">
                    <FileText
                      size={48}
                      className="text-slate-800 mx-auto mb-3"
                    />
                    <p className="text-sm text-slate-600">
                      Preview not available
                    </p>
                  </div>
                )}
              </div>

              {/* Modal footer */}
              <div className="px-5 py-3.5 border-t border-slate-800/50 bg-slate-900/50 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4 text-[11px] text-slate-500 font-mono">
                  <span className="flex items-center gap-1.5">
                    <HardDrive size={12} className="text-slate-600" />
                    {formatFileSize(selectedAsset.file_size)}
                  </span>
                  <span className="w-px h-3 bg-slate-800" />
                  <span className="flex items-center gap-1.5">
                    <Calendar size={12} className="text-slate-600" />
                    {new Date(selectedAsset.created_at).toLocaleDateString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      },
                    )}
                  </span>
                  <span className="w-px h-3 bg-slate-800" />
                  <span className="flex items-center gap-1.5">
                    <Wallet size={12} className="text-slate-600" />
                    {selectedAsset.wallet_address
                      ? `${selectedAsset.wallet_address.substring(0, 6)}···${selectedAsset.wallet_address.substring(38)}`
                      : "—"}
                  </span>
                  {selectedAsset.entropy && (
                    <>
                      <span className="w-px h-3 bg-slate-800" />
                      <span className="flex items-center gap-1.5">
                        <Activity size={12} className="text-amber-500" />
                        Entropy: {selectedAsset.entropy.toFixed(2)}
                      </span>
                    </>
                  )}
                </div>

                <div className="flex gap-2">
                  {selectedAsset.public_url && (
                    <>
                      <a
                        href={selectedAsset.public_url}
                        download
                        className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-[12px] font-medium rounded-lg inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Download size={13} /> Download
                      </a>
                      <a
                        href={selectedAsset.public_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[12px] font-medium rounded-lg border border-slate-700 inline-flex items-center gap-1.5 transition-colors"
                      >
                        <ExternalLink size={13} /> Open
                      </a>
                    </>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DashboardHome;
