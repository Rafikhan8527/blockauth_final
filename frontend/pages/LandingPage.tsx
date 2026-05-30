// src/pages/LandingPage.tsx
import React, {
  useEffect,
  useRef,
  useState,
  memo,
  useCallback,
  useMemo,
} from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../supabase";
import { useAuth } from "../AuthContext";
import { motion, useScroll, useTransform, useMotionValue, useSpring, animate, AnimatePresence } from "framer-motion";
import {
  Upload,
  Shield,
  Lock,
  Zap,
  Database,
  ArrowRight,
  Check,
  Globe,
  Github,
  Twitter,
  Linkedin,
  Clock,
  ShieldCheck,
  Wallet,
  Activity,
  ChevronDown,
  LogOut,
  LayoutDashboard,
  Cpu,
  Award,
  Layers,
  Server,
  Sparkles,
  TrendingUp,
  BarChart3,
  Hash,
  Link2,
  Brain,
  Eye,
  FileText,
  Fingerprint,
  ScanLine,
  Binary,
  CircuitBoard,
  Network,
  Terminal,
  ExternalLink,
  Search,
  User
} from "lucide-react";
import Button from "../components/ui/Button";

// ═══════════════════════════════════════════
// PERFORMANCE: Intersection Observer Hook
// ═══════════════════════════════════════════
const useInView = (options?: IntersectionObserverInit) => {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.08, ...options },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, isVisible };
};

// ═══════════════════════════════════════════
// ANIMATION PRESETS (Static — zero GC pressure)
// ═══════════════════════════════════════════
const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0 },
};

const stagger = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.08 },
  },
};

// ═══════════════════════════════════════════
// CSS-ONLY BACKGROUND (GPU composite layer)
// ═══════════════════════════════════════════
const NeuralField = memo(() => (
  <div
    className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#020205]"
    aria-hidden="true"
  >
    {/* Cinematic Lighting Orbs */}
    <div
      className="absolute top-[-20%] left-[10%] w-[60vw] h-[60vw] rounded-full bg-cyan-900/20 blur-[130px] mix-blend-screen opacity-60 animate-pulse"
      style={{ animationDuration: "10s" }}
    />
    <div
      className="absolute bottom-[-10%] right-[-10%] w-[50vw] h-[50vw] rounded-full bg-indigo-900/20 blur-[150px] mix-blend-screen opacity-60 animate-pulse"
      style={{ animationDuration: "14s" }}
    />

    {/* Advanced Holographic Hex Grid Overlay defined via SVG */}
    <svg
      className="absolute inset-0 w-full h-full opacity-[0.03]"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <pattern
          id="hex-grid"
          width="60"
          height="103.923"
          patternUnits="userSpaceOnUse"
          patternTransform="scale(0.5)"
        >
          <path
            d="M30 0 L60 17.32 L60 51.96 L30 69.28 L0 51.96 L0 17.32 Z"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="1"
          />
          <path
            d="M30 103.92 L60 86.6 L60 51.96 L30 69.28 L0 51.96 L0 86.6 Z"
            fill="none"
            stroke="#22d3ee"
            strokeWidth="1"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#hex-grid)" />
    </svg>

    {/* Scanning Laser HUD */}
    <div className="absolute inset-0 bg-[linear-gradient(to_bottom,transparent,rgba(34,211,238,0.05)_50%,transparent)] bg-[length:100%_4px] animate-[hud-scan_8s_linear_infinite]" />

    {/* Global Styles for Animations */}
    <style>{`
      @keyframes hud-scan {
        0% { transform: translateY(-100vh); }
        100% { transform: translateY(100vh); }
      }
      .perspective-1000 { perspective: 1000px; }
      .rotate-x-12 { transform: rotateX(12deg); }
      .rotate-y-12 { transform: rotateY(-12deg); }
      .preserve-3d { transform-style: preserve-3d; }
    `}</style>
  </div>
));
NeuralField.displayName = "NeuralField";

// ═══════════════════════════════════════════
// ═══════════════════════════════════════════
// METRIC CARD (Ultra-Performant Framer DOM Mutation)
// ═══════════════════════════════════════════
const MetricCard = memo(
  ({
    value,
    label,
    sublabel,
    icon: Icon,
    accent,
    delay = 0,
    tooltip,
  }: {
    value: string;
    label: string;
    sublabel: string;
    icon: React.ElementType;
    accent: string;
    delay?: number;
    tooltip?: string;
  }) => {
    const { ref, isVisible } = useInView({ threshold: 0.2 });
    const numRef = useRef<HTMLSpanElement>(null);
    const [showTip, setShowTip] = useState(false);
    const hasAnimated = useRef(false);

    useEffect(() => {
      if (!isVisible || !numRef.current || hasAnimated.current) return;
      hasAnimated.current = true;
      const target = parseFloat(value.replace(/[^0-9.]/g, ""));
      if (isNaN(target)) {
        numRef.current.textContent = value;
        return;
      }
      
      const hasDecimal = value.includes(".");
      animate(0, target, {
        duration: 2,
        ease: [0.16, 1, 0.3, 1],
        onUpdate: (latest) => {
          if (numRef.current) {
             numRef.current.textContent = hasDecimal 
               ? latest.toFixed(2) 
               : Math.floor(latest).toLocaleString();
          }
        }
      });
    }, [isVisible, value]);

    const accentMap: Record<string, { bg: string, border: string, text: string, glow: string }> = {
      indigo: { bg: "bg-indigo-500/10", border: "border-indigo-500/20 hover:border-indigo-500/40", text: "text-indigo-400", glow: "group-hover:bg-indigo-500/20" },
      emerald: { bg: "bg-emerald-500/10", border: "border-emerald-500/20 hover:border-emerald-500/40", text: "text-emerald-400", glow: "group-hover:bg-emerald-500/20" },
      amber: { bg: "bg-amber-500/10", border: "border-amber-500/20 hover:border-amber-500/40", text: "text-amber-400", glow: "group-hover:bg-amber-500/20" },
      purple: { bg: "bg-purple-500/10", border: "border-purple-500/20 hover:border-purple-500/40", text: "text-purple-400", glow: "group-hover:bg-purple-500/20" },
      blue: { bg: "bg-blue-500/10", border: "border-blue-500/20 hover:border-blue-500/40", text: "text-blue-400", glow: "group-hover:bg-blue-500/20" },
      rose: { bg: "bg-rose-500/10", border: "border-rose-500/20 hover:border-rose-500/40", text: "text-rose-400", glow: "group-hover:bg-rose-500/20" },
      cyan: { bg: "bg-cyan-500/10", border: "border-cyan-500/20 hover:border-cyan-500/40", text: "text-cyan-400", glow: "group-hover:bg-cyan-500/20" },
      teal: { bg: "bg-teal-500/10", border: "border-teal-500/20 hover:border-teal-500/40", text: "text-teal-400", glow: "group-hover:bg-teal-500/20" },
    };
    const theme = accentMap[accent] || accentMap.indigo;

    return (
      <motion.div
        ref={ref as any}
        initial={{ opacity: 0, scale: 0.95, y: 30 }}
        animate={isVisible ? { opacity: 1, scale: 1, y: 0 } : { opacity: 0, scale: 0.95, y: 30 }}
        transition={{ delay: delay * 0.05, duration: 0.6, type: "spring", stiffness: 80, damping: 20 }}
        className="relative group h-full"
        onMouseEnter={() => setShowTip(true)}
        onMouseLeave={() => setShowTip(false)}
      >
        <AnimatePresence>
          {showTip && tooltip && (
            <motion.div 
              initial={{ opacity: 0, y: 10, scale: 0.9 }} 
              animate={{ opacity: 1, y: 0, scale: 1 }} 
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute -top-12 left-1/2 -translate-x-1/2 px-4 py-2 bg-[#020205]/95 text-[10px] text-slate-300 rounded-lg border border-white/10 whitespace-nowrap z-50 backdrop-blur-xl shadow-[0_10px_30px_rgba(0,0,0,0.8)] font-mono tracking-wide pointer-events-none"
            >
              {tooltip}
              <div className="absolute -bottom-[5px] left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-[#020205] rotate-45 border-r border-b border-white/10" />
            </motion.div>
          )}
        </AnimatePresence>

        <div className={`relative bg-[#05050A]/70 backdrop-blur-3xl border border-white/5 ${theme.border} rounded-[20px] p-5 lg:p-6 transition-all duration-500 hover:bg-white/[0.04] shadow-[inset_0_0_20px_rgba(0,0,0,0.5)] hover:shadow-[inset_0_0_20px_rgba(0,0,0,0.5),0_15px_30px_-10px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col justify-between h-full group-hover:-translate-y-1`}>
          <div className={`absolute top-0 right-0 w-28 sm:w-36 h-28 sm:h-36 ${theme.bg} blur-[50px] rounded-full transition-all duration-700 ${theme.glow} pointer-events-none group-hover:scale-150 group-hover:opacity-100 opacity-60`} />
          
          <div className="relative z-10 flex flex-col h-full">
            <div className="flex items-start justify-between mb-4">
              <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#020205]/80 border border-white/5 flex items-center justify-center group-hover:scale-[1.15] transition-transform duration-500 shadow-inner`}>
                <Icon className={`w-5 h-5 sm:w-6 sm:h-6 ${theme.text}`} strokeWidth={1.5} />
              </div>
              <div className={`text-[9px] font-mono tracking-widest uppercase ${theme.text} bg-white/[0.02] px-2 py-0.5 rounded border border-white/5`}>
                {accent}
              </div>
            </div>
            
            <div className="mt-auto pointer-events-none">
              <div className="text-3xl sm:text-4xl font-bold text-white mb-1 font-mono tracking-tighter drop-shadow-[0_0_15px_rgba(255,255,255,0.1)]">
                <span ref={numRef}>0</span>
                <span className="text-slate-400 opacity-70 ml-0.5 font-sans">{value.includes("+") ? "+" : value.includes("%") ? "%" : value.includes("K") ? "K" : value.includes("M") ? "M" : ""}</span>
              </div>
              <div className="text-xs sm:text-sm font-semibold text-white tracking-wide uppercase">{label}</div>
              <div className={`text-[9px] mt-1 font-mono ${theme.text} opacity-80 uppercase tracking-widest`}>
                {sublabel}
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    );
  }
);
MetricCard.displayName = "MetricCard";

// ═══════════════════════════════════════════
// CAPABILITY CARD (Bento-style feature tiles)
// ═══════════════════════════════════════════
const CapabilityCard = memo(
  ({
    feature,
    index,
  }: {
    feature: {
      icon: React.ElementType;
      title: string;
      description: string;
      gradient: string;
      accent: string;
      stats: string;
      tag?: string;
    };
    index: number;
  }) => {
    const Icon = feature.icon;
    return (
      <motion.div
        variants={fadeUp}
        className={`group relative perspective-1000 ${
          index === 0 ? "md:col-span-2 md:row-span-1" : ""
        }`}
      >
        <div className="relative preserve-3d transition-transform duration-700 ease-out group-hover:rotate-x-12 group-hover:rotate-y-12 h-full">
          {/* Cyberpunk Glowing Border & Glassmorphic Backdrop */}
          <div className="absolute inset-0 bg-slate-950/60 backdrop-blur-md rounded-2xl border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.4)]" />

          {/* Holographic Inner Glow */}
          <div
            className={`absolute inset-0 bg-gradient-to-br ${feature.gradient} opacity-0 group-hover:opacity-100 transition-opacity duration-700 rounded-2xl pointer-events-none mix-blend-screen blur-xl`}
          />
          {/* Neon Border Tracer Line */}
          <div className="absolute top-0 left-4 w-12 h-[2px] bg-gradient-to-r from-cyan-400 to-indigo-500 shadow-[0_0_8px_rgba(34,211,238,0.8)] opacity-0 group-hover:opacity-100 transition-opacity duration-500 rounded-full" />

          <div className="relative z-10 p-8 h-full flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between mb-6">
                <div className="relative">
                  <div
                    className={`absolute inset-0 bg-gradient-to-br ${feature.accent} blur-md opacity-40 group-hover:opacity-80 transition-opacity duration-500`}
                  />
                  <div
                    className={`relative w-12 h-12 rounded-[14px] bg-[#05050a] border border-white/20 p-[1px] group-hover:scale-110 group-hover:-translate-y-1 transition-transform duration-500 shadow-inner`}
                  >
                    <div className="w-full h-full rounded-[12px] bg-gradient-to-b from-slate-800 to-slate-950 flex items-center justify-center">
                      <Icon className="w-6 h-6 text-white drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]" />
                    </div>
                  </div>
                </div>
                {feature.tag && (
                  <span className="text-[10px] uppercase font-black px-2.5 py-1 rounded-sm bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 tracking-widest shadow-[0_0_10px_rgba(34,211,238,0.2)]">
                    {feature.tag}
                  </span>
                )}
              </div>

              <h3 className="text-lg font-bold text-white mb-2 tracking-tight group-hover:text-cyan-100 transition-colors">
                {feature.title}
              </h3>
              <p className="text-sm text-slate-400 leading-relaxed font-light">
                {feature.description}
              </p>
            </div>

            <div className="mt-8 inline-flex items-center gap-2 px-3 py-1.5 rounded bg-slate-950/80 border border-white/5 w-fit shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative rounded-full h-2 w-2 bg-emerald-500 shadow-[0_0_5px_rgba(16,185,129,0.8)]" />
              </span>
              <span className="text-[11px] font-mono text-cyan-300 font-semibold tracking-wider">
                {feature.stats}
              </span>
            </div>
          </div>
        </div>
      </motion.div>
    );
  },
);
CapabilityCard.displayName = "CapabilityCard";

// ═══════════════════════════════════════════
// MAIN LANDING PAGE
// ═══════════════════════════════════════════
const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, loading, signOut } = useAuth();
  const heroRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const rafId = useRef<number>(0);

    const [userProfile, setUserProfile] = useState<{ firstName: string; lastName: string; avatarUrl: string | null }>({
    firstName: '',
    lastName: '',
    avatarUrl: null,
  });

  // Load user profile data when user is logged in
  useEffect(() => {
    const loadUserProfile = async () => {
      if (user) {
        const { data, error } = await supabase
          .from('profiles')
          .select('first_name, last_name, avatar_url')
          .eq('id', user.id)
          .maybeSingle();
        
        if (data && !error) {
          setUserProfile({
            firstName: data.first_name || '',
            lastName: data.last_name || '',
            avatarUrl: data.avatar_url || null,
          });
        }
      }
    };
    
    loadUserProfile();
  }, [user]);

  // Term Parallax Paramerters
  const terminalRef = useRef<HTMLDivElement>(null);
  const termX = useMotionValue(0);
  const termY = useMotionValue(0);
  const springConfig = { damping: 20, stiffness: 80, mass: 0.8 };
  const termRotateX = useSpring(termY, springConfig);
  const termRotateY = useSpring(termX, springConfig);

  const handleTerminalMouseMove = useCallback((e: React.MouseEvent) => {
    if (!terminalRef.current) return;
    const rect = terminalRef.current.getBoundingClientRect();
    const xPct = (e.clientX - rect.left) / rect.width - 0.5; // -0.5 to 0.5 bounds
    const yPct = (e.clientY - rect.top) / rect.height - 0.5; // -0.5 to 0.5 bounds
    termX.set(xPct * 40); // Amplify degree of tilt
    termY.set(-yPct * 40); // Invert Y for correct tilt 
  }, [termX, termY]);

  const handleTerminalMouseLeave = useCallback(() => {
    termX.set(0);
    termY.set(0);
  }, [termX, termY]);

  // rAF-throttled mouse tracking for parallax glow
  const handleMouseMove = useCallback((e: MouseEvent) => {
    cancelAnimationFrame(rafId.current);
    rafId.current = requestAnimationFrame(() => {
      if (!heroRef.current) return;
      const { width, height } = heroRef.current.getBoundingClientRect();
      setMousePos({
        x: (e.clientX - width / 2) / 30,
        y: (e.clientY - height / 2) / 30,
      });
    });
  }, []);

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      cancelAnimationFrame(rafId.current);
    };
  }, [handleMouseMove]);

  // ═══════════════════════════════════════
  // DATA — Updated for Hybrid Architecture
  // ═══════════════════════════════════════
  const capabilities = useMemo(
    () => [
      {
        icon: Brain,
        title: "Gemini Neural Embedding Engine",
        description:
          "3072-dimensional semantic vector space powered by Gemini Embedding 2 Preview. Multi-modal content understanding across text and vision modalities with sub-linear search complexity.",
        accent: "from-indigo-500 to-blue-500",
        stats: "3072-dim vectors • O(log n) search",
        gradient: "from-indigo-500/10 to-blue-500/10",
        tag: "CORE",
      },
      {
        icon: Eye,
        title: "Hybrid Fraud Detection",
        description:
          "Gemini similarity (≥80%) triggers RANSAC+SIFT geometric verification on top‑5 candidates. Inlier ratio >85% → edited copy (fraud); else different pose/expression (clean). Combines semantic + structural analysis.",
        accent: "from-amber-500 to-orange-500",
        stats: "80% trigger • 85% geo thresh",
        gradient: "from-amber-500/10 to-orange-500/10",
        tag: "VISION",
      },
      {
        icon: Lock,
        title: "Immutable Blockchain Attestation",
        description:
          "SHA-256 cryptographic digests anchored on Ethereum Sepolia via smart contract. Tamper-proof provenance chain with deterministic finality.",
        accent: "from-purple-500 to-pink-500",
        stats: "0x" + "•".repeat(20) + " Sepolia",
        gradient: "from-purple-500/10 to-pink-500/10",
      },
      {
        icon: FileText,
        title: "Document Intelligence Pipeline",
        description:
          "Multi-format text extraction (PDF, DOCX, TXT, MD) with Gemini embedding generation. Semantic deduplication via cosine distance in high-dimensional vector space.",
        accent: "from-emerald-500 to-teal-500",
        stats: "PDF • DOCX • TXT • MD • RTF",
        gradient: "from-emerald-500/10 to-teal-500/10",
      },
      {
        icon: Fingerprint,
        title: "Perceptual Hash Fingerprinting",
        description:
          "Dual-layer content integrity verification combining SHA-256 exact-match hashing with fuzzy perceptual fingerprints for near-duplicate detection.",
        accent: "from-blue-500 to-cyan-500",
        stats: "SHA-256 + fuzzy hash",
        gradient: "from-blue-500/10 to-cyan-500/10",
      },
      {
        icon: Database,
        title: "Vector-Native Storage Layer",
        description:
          "Supabase-backed vector store with native embedding column support. Optimised for cosine similarity queries across millions of high-dimensional records.",
        accent: "from-rose-500 to-pink-500",
        stats: "pgvector • cosine index",
        gradient: "from-rose-500/10 to-pink-500/10",
      },
    ],
    [],
  );

  const metrics = useMemo(
    () => [
      {
        icon: Shield,
        value: "1M+",
        label: "Assets Verified",
        sublabel: "Gemini Pipeline",
        tooltip: "Total files processed through hybrid fraud detection",
        accent: "indigo",
      },
      {
        icon: TrendingUp,
        value: "99.98%",
        label: "Detection Accuracy",
        sublabel: "Hybrid (Gemini+Geo)",
        tooltip: "Based on 10K+ adversarial tests with geometric verification",
        accent: "emerald",
      },
      {
        icon: Zap,
        value: "120",
        label: "Avg Latency",
        sublabel: "Milliseconds",
        tooltip: "End-to-end embedding + geometric check (borderline cases)",
        accent: "amber",
      },
      {
        icon: Brain,
        value: "3072",
        label: "Embedding Dims",
        sublabel: "Gemini 2 Preview",
        tooltip: "State-of-the-art semantic vector space",
        accent: "purple",
      },
      {
        icon: Eye,
        value: "5",
        label: "Top‑K Candidates",
        sublabel: "Geometric Verification",
        tooltip: "Only top 5 similar images trigger geometric check",
        accent: "cyan",
      },
      {
        icon: Activity,
        value: "500K",
        label: "Daily Embeddings",
        sublabel: "Multi-Modal",
        tooltip: "Vision + document embeddings generated daily",
        accent: "rose",
      },
      {
        icon: ScanLine,
        value: "85",
        label: "Fraud Threshold",
        sublabel: "% Inlier Ratio",
        tooltip: "RANSAC inlier ratio above 85% → edited copy",
        accent: "teal",
      },
      {
        icon: Award,
        value: "0",
        label: "Breaches",
        sublabel: "Zero Compromises",
        tooltip: "Flawless security record since genesis",
        accent: "blue",
      },
    ],
    [],
  );

  const workflow = useMemo(
    () => [
      {
        icon: Upload,
        title: "Ingest",
        description: "Upload image or document via drag-and-drop interface",
        detail: "Supports JPG, PNG, PDF, DOCX, TXT, MD",
      },
      {
        icon: ScanLine,
        title: "Analyze",
        description: "Gemini generates 3072-dim embedding + SHA-256 digest",
        detail: "Multi-modal semantic fingerprinting",
      },
      {
        icon: Eye,
        title: "Geometric Verify",
        description: "If similarity ≥80%, run RANSAC+SIFT on top‑5 candidates",
        detail: "Inlier ratio >85% → fraud; else different pose",
      },
      {
        icon: Wallet,
        title: "Attest",
        description: "Sign and register cryptographic proof on-chain",
        detail: "Ethereum Sepolia smart contract",
      },
      {
        icon: Check,
        title: "Certify",
        description: "Receive immutable blockchain ownership certificate",
        detail: "Tamper-proof provenance attestation",
      },
    ],
    [],
  );

  // ═══════════════════════════════════════
  // LOADING STATE
  // ═══════════════════════════════════════
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center"
        >
          <div className="w-12 h-12 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500 font-mono">
            Initializing secure session...
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-50 overflow-x-hidden font-sans">
      <NeuralField />

      {/* ═══════════════ NAVIGATION ═══════════════ */}
      <motion.nav
        initial={{ y: -80 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 120, damping: 20 }}
        className="fixed top-0 left-0 right-0 z-50 border-b border-white/[0.06] bg-slate-950/80 backdrop-blur-2xl"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <motion.div
            whileHover={{ scale: 1.04 }}
            className="flex items-center gap-2.5 cursor-pointer"
            onClick={() => navigate("/")}
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Shield className="text-white w-4 h-4" />
            </div>
            <span className="font-bold text-[15px] bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
              BlockAuth
            </span>
            <span className="hidden sm:inline-flex text-[9px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              v5.0
            </span>
          </motion.div>

          <div className="hidden md:flex items-center gap-8">
            {["Architecture", "Capabilities", "Metrics", "Workflow"].map(
              (item) => (
                <a
                  key={item}
                  href={`#${item.toLowerCase()}`}
                  className="text-[13px] text-slate-500 hover:text-white transition-colors duration-300"
                >
                  {item}
                </a>
              ),
            )}
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="relative group"
              >
                <button className="flex items-center gap-2 text-sm text-slate-400 hover:text-white px-3 py-1.5 rounded-full bg-slate-800/50 border border-white/[0.06] transition-all hover:border-indigo-500/30">
  <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-[10px] font-bold text-white overflow-hidden">
    {userProfile.avatarUrl ? (
      <img 
        src={userProfile.avatarUrl} 
        alt="Profile" 
        className="w-full h-full object-cover"
      />
    ) : (
      (userProfile.firstName?.[0]?.toUpperCase() || user.email?.substring(0, 1).toUpperCase() || 'U')
    )}
  </div>
  <span className="hidden sm:block text-[13px] max-w-[100px] truncate">
    {userProfile.firstName ? `${userProfile.firstName} ${userProfile.lastName?.[0] || ''}`.trim() : user.email?.split("@")[0] || 'User'}
  </span>
  <ChevronDown size={13} />
</button>
                <div className="absolute right-0 mt-2 w-48 bg-slate-900/95 backdrop-blur-xl border border-white/[0.08] rounded-xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50 shadow-2xl shadow-black/40">
                  <div className="p-1.5">
                    <div className="px-3 py-2 mb-1 border-b border-white/10">
                      <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                    </div>
                    <button
                      onClick={() => navigate("/dashboard")}
                      className="w-full text-left px-3 py-2 text-[13px] text-slate-300 hover:text-white hover:bg-indigo-500/10 rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <LayoutDashboard size={15} /> Dashboard
                    </button>
                    <button
                      onClick={() => navigate("/dashboard/settings")}
                      className="w-full text-left px-3 py-2 text-[13px] text-slate-300 hover:text-white hover:bg-indigo-500/10 rounded-lg flex items-center gap-2 transition-colors"
                    >
                      <User size={15} /> Settings
                    </button>
                    <button
                      onClick={async () => {
                        await signOut();
                        navigate("/");
                      }}
                      className="w-full text-left px-3 py-2 text-[13px] text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg flex items-center gap-2 mt-0.5 border-t border-white/5 pt-2 transition-colors"
                    >
                      <LogOut size={15} /> Sign Out
                    </button>
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center gap-3"
              >
                <button
                  onClick={() => navigate("/login")}
                  className="text-[13px] text-slate-400 hover:text-white transition-colors"
                >
                  Sign In
                </button>
                <Button
                  onClick={() => navigate("/register")}
                  size="sm"
                  className="rounded-full bg-gradient-to-r from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/20 hover:shadow-xl hover:shadow-indigo-500/30 transition-shadow"
                >
                  Get Started
                </Button>
              </motion.div>
            )}
          </div>
        </div>
      </motion.nav>

      {/* ═══════════════ HERO ═══════════════ */}
      <section
        ref={heroRef}
        className="relative pt-20 sm:pt-28 pb-12 px-4 z-10 overflow-hidden min-h-[85vh] flex flex-col justify-center"
      >
        {/* Ambient Hero Glows */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] sm:w-[900px] sm:h-[900px] bg-indigo-500/10 rounded-full blur-[100px] sm:blur-[140px] pointer-events-none mix-blend-screen" />
        <div className="absolute top-0 right-[15%] w-[400px] h-[400px] sm:w-[700px] sm:h-[700px] bg-cyan-500/10 rounded-full blur-[80px] sm:blur-[120px] pointer-events-none mix-blend-screen" />

        <div className="max-w-7xl mx-auto relative z-10">
          
          {/* Top Pill / Status Beacon */}
          <div className="flex justify-center mb-8 sm:mb-12">
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="group relative inline-flex items-center gap-2 sm:gap-3 px-3 sm:px-5 py-1.5 sm:py-2 rounded-full bg-slate-900/60 border border-white/10 backdrop-blur-xl cursor-pointer hover:bg-slate-800/60 hover:border-white/20 transition-all duration-300 shadow-[0_0_30px_rgba(34,211,238,0.1)]"
            >
              <div className="absolute inset-0 rounded-full bg-gradient-to-r from-indigo-500/20 via-purple-500/20 to-cyan-500/20 blur-md opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
              <span className="relative flex h-2 sm:h-2.5 w-2 sm:w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 sm:h-2.5 w-2 sm:w-2.5 bg-cyan-500 shadow-[0_0_8px_rgba(34,211,238,1)]" />
              </span>
              <span className="text-[10px] sm:text-[11px] font-medium text-slate-300 tracking-wide">
                BlockAuth <span className="text-white font-semibold">v5.0</span>
                <span className="hidden sm:inline"> is live</span>
                <Sparkles size={10} className="inline ml-1 sm:ml-1.5 text-yellow-400 mb-0.5" />
              </span>
              <div className="w-px h-3 sm:h-4 bg-white/20 mx-0.5 sm:mx-1" />
              <span className="text-[10px] sm:text-[11px] font-medium text-indigo-300 group-hover:text-indigo-200 transition-colors flex items-center gap-1 sm:gap-1.5">
                Read announcement <ArrowRight size={10} className="group-hover:translate-x-0.5 transition-transform" />
              </span>
            </motion.div>
          </div>
          
          {/* MAIN CONTENT - Grid */}
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center pt-2 sm:pt-4">
            
            {/* LEFT COLUMN - Hero Text Content (Spans 6 cols) */}
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6 sm:space-y-8 text-center lg:text-left relative z-10"
            >
              {/* Headline */}
              <h1 className="text-5xl sm:text-6xl md:text-7xl font-black tracking-tighter leading-[1.05] drop-shadow-2xl">
                <span className="text-white">Secure Web3</span>
                <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400 animate-gradient-x inline-block pb-1 sm:pb-2 filter drop-shadow-[0_0_20px_rgba(129,140,248,0.3)]">
                  Asset Integrity.
                </span>
                <style>{`
                  @keyframes gradient-x {
                    0%, 100% { background-position: 0% 50%; }
                    50% { background-position: 100% 50%; }
                  }
                  .animate-gradient-x {
                    background-size: 200% 200%;
                    animation: gradient-x 8s ease infinite;
                  }
                `}</style>
              </h1>
              
              {/* Description */}
              <p className="text-base sm:text-[1.15rem] leading-relaxed text-slate-400 max-w-xl mx-auto lg:mx-0 font-light drop-shadow-sm">
                Enterprise-grade fraud detection combining <span className="text-white font-medium">3072-dim Gemini embeddings</span> with immutable <span className="text-white font-medium">Ethereum attestations</span>. Zero false positives. Mathematical certainty.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 sm:gap-5 pt-4">
                <div className="relative group w-full sm:w-auto">
                  <div className="absolute -inset-1 sm:-inset-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-cyan-500 rounded-xl sm:rounded-2xl blur-md opacity-40 group-hover:opacity-80 transition duration-500 pointer-events-none group-active:opacity-40" />
                  <button
                    onClick={() => navigate(user ? "/dashboard" : "/register")}
                    className="relative w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 bg-slate-950/80 backdrop-blur-xl rounded-xl sm:rounded-2xl border border-white/10 text-white font-semibold flex items-center justify-center gap-2 hover:bg-slate-900 transition-all active:scale-[0.98] shadow-2xl"
                  >
                    {user ? "Access Nexus" : "Start Verifying"}
                    <ArrowRight size={16} className="group-hover:translate-x-1 group-hover:text-cyan-400 transition-all font-bold" />
                  </button>
                </div>
                
                <button
  onClick={() => navigate('/verify')}
  className="w-full sm:w-auto px-6 sm:px-8 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-md text-slate-300 font-medium hover:bg-white/[0.08] hover:text-white transition-all flex items-center justify-center gap-2 group active:scale-[0.98]"
>
  <Search size={16} className="text-slate-400 group-hover:text-white transition-colors" />
  Verify File
</button>
              </div>

              {/* Social Proof area */}
              <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 sm:gap-6 pt-8 sm:pt-10 border-t border-white/5">
                <div className="flex -space-x-3 sm:-space-x-4">
                  {[1,2,3,4].map((i) => (
                    <div key={i} className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full border-[3px] border-[#020205] bg-gradient-to-br from-slate-700 to-slate-900 flex items-center justify-center relative z-[${10-i}] shadow-lg shadow-black/50 hover:-translate-y-1 transition-transform cursor-default overflow-hidden`}>
                       <span className="text-[10px] sm:text-xs text-slate-500 font-mono font-bold tracking-tighter">0x{i+7}</span>
                       <div className="absolute inset-0 bg-white/5 opacity-0 hover:opacity-100 transition-opacity" />
                    </div>
                  ))}
                  <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-full border-[3px] border-[#020205] bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center relative z-0 shadow-lg shadow-indigo-500/20 pointer-events-none hover:-translate-y-1 transition-transform">
                     <span className="text-[10px] sm:text-xs text-white font-bold">+1k</span>
                  </div>
                </div>
                <div className="text-center sm:text-left">
                  <div className="flex items-center justify-center sm:justify-start gap-1 mb-1">
                    {[1,2,3,4,5].map(i => <span key={i} className="text-yellow-400 text-sm sm:text-base filter drop-shadow-[0_0_2px_rgba(250,204,21,0.5)]">★</span>)}
                  </div>
                  <div className="text-slate-400 text-xs sm:text-sm font-medium tracking-wide">
                    Trusted by top Web3 infrastructure.
                  </div>
                </div>
              </div>
            </motion.div>

            {/* RIGHT COLUMN - Floating Glass Terminal (Spans 6 cols) */}
            <motion.div
              initial={{ opacity: 0, scale: 0.9, rotateX: 10 }}
              animate={{ opacity: 1, scale: 1, rotateX: 0 }}
              transition={{ delay: 0.3, duration: 1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 mt-16 lg:mt-0 relative perspective-[2000px] w-full px-2 sm:px-0"
            >
              {/* Interactive Hitbox Wrapper for Physics-based Parallax */}
              <div 
                ref={terminalRef}
                onMouseMove={handleTerminalMouseMove}
                onMouseLeave={handleTerminalMouseLeave}
                className="w-full relative touch-none"
              >
                {/* Dynamic 3D Framer-Motion Wrapper */}
                <motion.div 
                  className="relative transform-gpu preserve-3d w-full block"
                  style={{
                    rotateX: termRotateX,
                    rotateY: termRotateY
                  }}
                >
                {/* Master Terminal Container */}
                <div className="relative w-full rounded-2xl sm:rounded-3xl bg-slate-950/80 backdrop-blur-3xl border border-white/10 shadow-[0_30px_100px_-20px_rgba(0,0,0,1)] p-1 sm:p-1.5 overflow-visible ring-1 ring-white/5 mx-auto max-w-[85%]">
                  <div className="absolute inset-0 bg-gradient-to-br from-white/[0.08] to-transparent pointer-events-none rounded-2xl sm:rounded-3xl" />
                  
                  {/* Decorative corner glows */}
                  <div className="absolute -top-1 -left-1 w-10 h-10 border-t border-l border-white/20 rounded-tl-3xl opacity-50 pointer-events-none" />
                  <div className="absolute -bottom-1 -right-1 w-10 h-10 border-b border-r border-white/20 rounded-br-3xl opacity-50 pointer-events-none" />

                  {/* Terminal Header */}
                  <div className="flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 bg-[#05050A]/60 border-b border-white/5 rounded-t-xl sm:rounded-t-2xl relative z-10 overflow-hidden">
                    <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/10 via-transparent to-cyan-500/10 opacity-50" />
                    <div className="flex gap-2 relative z-10">
                       <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-[#ff5f56] border border-[#ff5f56]/50 shadow-[0_0_10px_rgba(255,95,86,0.5)]" />
                       <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-[#ffbd2e] border border-[#ffbd2e]/50 shadow-[0_0_10px_rgba(255,189,46,0.5)]" />
                       <div className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-[#27c93f] border border-[#27c93f]/50 shadow-[0_0_10px_rgba(39,201,63,0.5)]" />
                    </div>
                    <div className="flex items-center gap-2 bg-white/5 px-4 py-1.5 rounded-full border border-white/10 shadow-inner relative z-10">
                      <Lock size={12} className="text-emerald-400" />
                      <span className="text-[10px] sm:text-xs font-mono text-slate-300 font-medium tracking-wide">gemini-hybrid-node</span>
                    </div>
                    <div className="flex gap-2 items-center relative z-10">
                       <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse shadow-[0_0_8px_rgba(99,102,241,1)]" />
                       <span className="text-[10px] sm:text-xs font-mono text-slate-500 font-bold hidden sm:inline">v5.0</span>
                    </div>
                  </div>

                  {/* Terminal Body */}
                  <div className="p-4 font-mono text-[9px] sm:text-[11px] leading-relaxed space-y-2.5 sm:space-y-3 bg-slate-950/95 shadow-[inset_0_4px_30px_rgba(0,0,0,0.8)] rounded-b-xl sm:rounded-b-2xl relative overflow-hidden min-h-[180px] sm:min-h-[220px] flex flex-col justify-center">
                    
                    {/* Scanlines inside terminal */}
                    <div className="absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[length:100%_4px] opacity-10 mix-blend-overlay" />
                    
                    <div className="flex items-start gap-4 relative z-10">
                       <span className="text-cyan-400 font-bold shrink-0 mt-0.5">❯</span>
                       <div className="flex-1">
                          <span className="text-indigo-400 font-semibold tracking-wide">gemini</span> <span className="text-slate-300">--mode secure_boot start</span>
                       </div>
                    </div>
                    
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }} className="space-y-1.5 pl-5 sm:pl-6 relative z-10">
                       <div className="flex items-center gap-3"><span className="text-emerald-400 text-base">✓</span> <span className="text-slate-400">Node cluster initialized [us-east]</span></div>
                       <div className="flex items-center gap-3"><span className="text-emerald-400 text-base">✓</span> <span className="text-slate-400">Connected to 3072-dim semantic space</span></div>
                       <div className="flex items-center gap-3"><span className="text-emerald-400 text-base">✓</span> <span className="text-slate-400">Ethereum Sepolia binding active</span></div>
                    </motion.div>

                    <div className="w-full h-px bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent my-2 sm:my-4 shadow-[0_0_10px_rgba(99,102,241,0.5)] relative z-10" />

                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.8 }} className="flex items-start gap-4 relative z-10">
                       <span className="text-cyan-400 font-bold shrink-0 mt-0.5">❯</span>
                       <div className="flex-1">
                          <span className="text-indigo-400 font-semibold tracking-wide">attest</span> <span className="text-slate-300 pointer-events-none">--asset "./core_ip_v1.pdf"</span>
                       </div>
                    </motion.div>

                    <div className="pl-5 sm:pl-6 space-y-2 sm:space-y-3 relative z-10">
                       <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 2.3 }} className="flex items-center justify-between text-slate-400 text-[9px] sm:text-[10px] bg-white/[0.03] rounded-lg border border-white/10 px-3 py-2">
                          <span className="flex items-center gap-2">
                             <div className="w-3 h-3 border-2 border-slate-500 border-t-emerald-400 rounded-full animate-spin" />
                             Processing multi-modal hash...
                          </span>
                          <span className="text-emerald-400 font-bold">100%</span>
                       </motion.div>
                       
                       <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} transition={{ delay: 2.9 }} className="overflow-hidden">
                          <div className="bg-[#05050A]/90 rounded-xl border border-indigo-500/40 p-2.5 shadow-[inset_0_0_20px_rgba(99,102,241,0.1),0_0_20px_rgba(0,0,0,0.5)] relative overflow-hidden group/receipt">
                            <div className="absolute top-0 right-0 p-8 bg-indigo-500/10 blur-2xl group-hover/receipt:bg-indigo-500/20 transition-colors" />
                            <div className="text-[9px] sm:text-[10px] text-slate-500 mb-1.5 font-bold tracking-[0.2em] relative z-10 flex items-center gap-2">
                               <Server size={10} className="text-slate-500" /> ON-CHAIN RECEIPT
                            </div>
                            <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 text-emerald-400 mb-3 relative z-10">
                               <div className="flex items-center gap-1.5 bg-emerald-400/10 px-2.5 py-1 rounded border border-emerald-400/20 w-fit">
                                 <ShieldCheck size={14} /> <span className="font-bold tracking-widest text-[10px] sm:text-xs">FRAUD DETECTION PASSED</span>
                               </div>
                            </div>
                            <div className="grid grid-cols-2 gap-y-2 gap-x-3 text-[9px] sm:text-[10px] relative z-10">
                               <div className="bg-white/[0.02] p-2 rounded border border-white/5"><span className="text-slate-500 block mb-1">Hash Signature: </span><span className="text-indigo-300 font-bold">0x8f2a...9c1</span></div>
                               <div className="bg-white/[0.02] p-2 rounded border border-white/5"><span className="text-slate-500 block mb-1">Vector Dims: </span><span className="text-purple-300 font-bold">3072</span></div>
                               <div className="bg-white/[0.02] p-2 rounded border border-white/5"><span className="text-slate-500 block mb-1">Block Depth: </span><span className="text-cyan-300 font-bold">#19,842,103</span></div>
                               <div className="bg-white/[0.02] p-2 rounded border border-white/5"><span className="text-slate-500 block mb-1">Cosine Sim: </span><span className="text-emerald-400 font-bold">0.002%</span></div>
                            </div>
                          </div>
                       </motion.div>
                    </div>

                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 3.5, repeat: Infinity, repeatType: "reverse", duration: 1.2 }} className="flex items-center gap-2 pt-1 sm:pt-2 relative z-10">
                       <div className="w-2.5 sm:w-3 h-5 sm:h-6 bg-cyan-400/80 shadow-[0_0_10px_rgba(34,211,238,0.8)]" />
                    </motion.div>
                  </div>
                </div>

                {/* Floating Element 1 - Abstract data point */}
                <motion.div
                  animate={{ y: [0, -20, 0], x: [0, 10, 0], rotate: [0, 5, 0] }}
                  transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -right-4 sm:-right-10 top-12 sm:top-20 bg-slate-900/90 backdrop-blur-xl border border-white/10 p-3 sm:p-4 rounded-2xl shadow-2xl shadow-cyan-500/20 pointer-events-none group"
                >
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-cyan-500/20 flex items-center justify-center border border-cyan-500/30">
                      <Database size={16} className="text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.8)]" />
                    </div>
                    <div>
                      <div className="text-[9px] sm:text-[10px] text-slate-400 mb-0.5">Active Region</div>
                      <div className="text-xs sm:text-sm font-bold text-white tracking-widest drop-shadow-md">us-east-1</div>
                    </div>
                  </div>
                </motion.div>

                {/* Floating Element 2 - Security rating */}
                <motion.div
                  animate={{ y: [0, 25, 0], x: [0, -10, 0], rotate: [0, -4, 0] }}
                  transition={{ duration: 6, delay: 1.5, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute -left-6 sm:-left-12 bottom-24 sm:bottom-32 bg-slate-900/90 backdrop-blur-xl border border-white/10 p-3 sm:p-4 rounded-2xl shadow-2xl shadow-emerald-500/20 pointer-events-none z-20 group"
                >
                  <div className="flex items-center gap-3 sm:gap-4">
                    <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-emerald-500/20 flex items-center justify-center border border-emerald-500/30">
                      <Shield size={16} className="text-emerald-400 drop-shadow-[0_0_5px_rgba(16,185,129,0.8)]" />
                    </div>
                    <div>
                      <div className="text-[9px] sm:text-[10px] text-slate-400 mb-0.5">Integrity Rating</div>
                      <div className="text-xs sm:text-sm font-bold text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]">99.9% AAA</div>
                    </div>
                  </div>
                </motion.div>
                
                {/* Floating Element 3 - Processing dot */}
                <motion.div
                  animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.8, 0.3] }}
                  transition={{ duration: 4, delay: 0.5, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute right-12 bottom-12 w-32 h-32 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none z-0"
                />
                </motion.div>
              </div>
            </motion.div>
          </div>
          
          {/* Logo Cloud / Trust Bar */}
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 1, ease: [0.16, 1, 0.3, 1] }}
            className="mt-28 sm:mt-36 pt-8 sm:pt-12 border-t border-white/5 relative"
          >
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/3 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
            <p className="text-center text-[10px] sm:text-[11px] font-mono text-slate-500 uppercase tracking-[0.3em] mb-8 sm:mb-10">
              Powered by industry-leading technologies
            </p>
            <div className="flex flex-wrap justify-center items-center gap-8 sm:gap-14 md:gap-20 opacity-70 grayscale hover:grayscale-0 transition-all duration-700 w-full px-4">
              <div className="flex items-center gap-2.5 group hover:scale-110 transition-transform"><Brain size={24} className="text-indigo-400 drop-shadow-[0_0_8px_rgba(129,140,248,0.5)] transition-colors"/><span className="text-sm sm:text-base font-bold tracking-tight text-white/80 group-hover:text-white">Gemini Labs</span></div>
              <div className="flex items-center gap-2.5 group hover:scale-110 transition-transform"><Database size={24} className="text-slate-200 transition-colors"/><span className="text-sm sm:text-base font-bold tracking-tight text-white/80 group-hover:text-white">Supabase</span></div>
              <div className="flex items-center gap-2.5 group hover:scale-110 transition-transform"><Network size={24} className="text-purple-400 drop-shadow-[0_0_8px_rgba(192,132,252,0.5)] transition-colors"/><span className="text-sm sm:text-base font-bold tracking-tight text-white/80 group-hover:text-white">Ethereum</span></div>
              <div className="flex items-center gap-2.5 group hover:scale-110 transition-transform"><Layers size={24} className="text-blue-400 drop-shadow-[0_0_8px_rgba(96,165,250,0.5)] transition-colors"/><span className="text-sm sm:text-base font-bold tracking-tight text-white/80 group-hover:text-white">IPFS Network</span></div>
              <div className="flex items-center gap-2.5 group hover:scale-110 transition-transform"><Cpu size={24} className="text-orange-400 drop-shadow-[0_0_8px_rgba(251,146,60,0.5)] transition-colors"/><span className="text-sm sm:text-base font-bold tracking-tight text-white/80 group-hover:text-white">Google Cloud</span></div>
            </div>
          </motion.div>

          {/* ═══════ HERO DASHBOARD PREVIEW ═══════ */}
          <motion.div
            initial={{ opacity: 0, y: 80, rotateX: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
            transition={{ duration: 1.2, delay: 0.5, type: "spring", stiffness: 80, damping: 20 }}
            className="mt-20 lg:mt-24 max-w-5xl mx-auto relative group perspective-[2000px] z-10 w-full"
          >
            {/* Ambient Base Glow */}
            <div className="absolute -inset-4 bg-gradient-to-tr from-indigo-500/20 via-purple-500/10 to-cyan-500/20 rounded-[2.5rem] blur-3xl opacity-50 group-hover:opacity-80 transition-opacity duration-700 pointer-events-none" />

            {/* Dashboard Shell */}
            <div className="relative rounded-[2rem] bg-[#020205]/95 backdrop-blur-3xl border border-white/10 shadow-[0_40px_100px_-20px_rgba(0,0,0,0.8)] overflow-hidden ring-1 ring-white/5 mx-2 sm:mx-0 p-1 lg:p-1.5">
              <div className="rounded-[28px] bg-gradient-to-br from-slate-950 via-[#05050A]/95 to-slate-950 border border-white/10 overflow-hidden relative shadow-[inset_0_0_20px_rgba(0,0,0,0.8)]">
                
                {/* Abstract light layers */}
                <div className="absolute top-0 right-0 w-[400px] h-[400px] bg-indigo-500/15 blur-[80px] rounded-full mix-blend-screen pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-cyan-500/10 blur-[60px] rounded-full mix-blend-screen pointer-events-none" />

                {/* Window chrome / Header */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-5 py-3.5 border-b border-white/10 bg-white/[0.02] relative z-10 gap-3">
                  <div className="flex items-center gap-4">
                    <div className="flex gap-1.5 group-hover:opacity-100 opacity-60 transition-opacity">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#ff5f56] shadow-[0_0_10px_rgba(255,95,86,0.5)]" />
                      <div className="w-2.5 h-2.5 rounded-full bg-[#ffbd2e] shadow-[0_0_10px_rgba(255,189,46,0.5)]" />
                      <div className="w-2.5 h-2.5 rounded-full bg-[#27c93f] shadow-[0_0_10px_rgba(39,201,63,0.5)]" />
                    </div>
                    <span className="text-[10px] sm:text-[11px] font-mono text-slate-400 bg-[#05050A]/50 px-3 py-1 rounded-full border border-white/5 shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)]">
                      integrity-nexus — active: us-east
                    </span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-[10px] sm:text-[11px] text-emerald-400 flex items-center gap-2 font-mono font-bold bg-emerald-400/10 px-3 py-1 rounded-full border border-emerald-400/20 shadow-[0_0_10px_rgba(52,211,153,0.2)]">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute h-full w-full rounded-full bg-emerald-400 opacity-75" />
                        <span className="relative rounded-full h-1.5 w-1.5 bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)]" />
                      </span>
                      LIVE CLUSTER
                    </span>
                    <span className="hidden sm:inline text-[10px] sm:text-[11px] text-indigo-300 font-mono tracking-widest uppercase bg-indigo-500/10 px-3 py-1 rounded-full border border-indigo-500/20">
                      BLOCK <span className="text-white font-bold ml-1">#19.8M</span>
                    </span>
                  </div>
                </div>

                {/* Dashboard Metrics Grid */}
                <div className="p-4 sm:p-6 relative z-10 w-full">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 w-full">
                    {/* Metric tile 1 */}
                    <div className="bg-[#05050A]/80 backdrop-blur-3xl rounded-2xl p-4 border border-white/5 hover:border-indigo-500/40 hover:bg-white/[0.04] transition-all duration-300 shadow-[inset_0_0_20px_rgba(0,0,0,0.5),0_10px_20px_-10px_rgba(0,0,0,0.8)] group/tile relative overflow-hidden flex flex-col justify-between">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/15 blur-2xl group-hover/tile:bg-indigo-500/30 transition-colors pointer-events-none" />
                      <div>
                        <div className="flex items-center justify-between mb-3 relative z-10">
                          <Shield size={16} className="text-indigo-400" />
                          <span className="text-[9px] sm:text-[10px] font-mono text-emerald-400 tracking-widest bg-emerald-400/10 px-2 py-0.5 rounded border border-emerald-400/20">
                            +18.7%
                          </span>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold text-white font-mono tracking-tight relative z-10 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
                          1.2M
                        </div>
                        <div className="text-[10px] sm:text-xs text-slate-500 mt-1 flex justify-between relative z-10">
                          <span>Assets Verified</span>
                          <span className="text-indigo-400 font-mono">↑ 8.4K</span>
                        </div>
                      </div>
                      <div className="mt-3.5 h-[3px] bg-[#020205] rounded-full overflow-hidden border border-white/5 relative z-10">
                        <motion.div initial={{ width: 0 }} animate={{ width: "78%" }} transition={{ duration: 1.5, delay: 0.6 }} className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full shadow-[0_0_10px_rgba(99,102,241,0.8)]" />
                      </div>
                    </div>

                    {/* Metric tile 2 */}
                    <div className="bg-[#05050A]/80 backdrop-blur-3xl rounded-2xl p-4 border border-white/5 hover:border-emerald-500/40 hover:bg-white/[0.04] transition-all duration-300 shadow-[inset_0_0_20px_rgba(0,0,0,0.5),0_10px_20px_-10px_rgba(0,0,0,0.8)] group/tile relative overflow-hidden flex flex-col justify-between">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/15 blur-2xl group-hover/tile:bg-emerald-500/30 transition-colors pointer-events-none" />
                      <div>
                        <div className="flex items-center justify-between mb-3 relative z-10">
                          <Activity size={16} className="text-emerald-400" />
                          <span className="text-[9px] sm:text-[10px] font-mono text-emerald-400 tracking-widest bg-emerald-400/10 px-2 py-0.5 rounded border border-emerald-400/20">
                            MAX
                          </span>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold text-white font-mono tracking-tight relative z-10 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
                          99.98%
                        </div>
                        <div className="text-[10px] sm:text-xs text-slate-500 mt-1 flex justify-between relative z-10">
                          <span>Detection Accuracy</span>
                          <span className="text-emerald-400 font-mono">0 alerts</span>
                        </div>
                      </div>
                      <div className="mt-3.5 h-[3px] bg-[#020205] rounded-full overflow-hidden border border-white/5 relative z-10">
                        <motion.div initial={{ width: 0 }} animate={{ width: "99.98%" }} transition={{ duration: 1.5, delay: 0.7 }} className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
                      </div>
                    </div>

                    {/* Metric tile 3 */}
                    <div className="bg-[#05050A]/80 backdrop-blur-3xl rounded-2xl p-4 border border-white/5 hover:border-purple-500/40 hover:bg-white/[0.04] transition-all duration-300 shadow-[inset_0_0_20px_rgba(0,0,0,0.5),0_10px_20px_-10px_rgba(0,0,0,0.8)] group/tile relative overflow-hidden flex flex-col justify-between">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/15 blur-2xl group-hover/tile:bg-purple-500/30 transition-colors pointer-events-none" />
                      <div>
                        <div className="flex items-center justify-between mb-3 relative z-10">
                          <Brain size={16} className="text-purple-400" />
                          <span className="text-[9px] sm:text-[10px] font-mono text-purple-400 tracking-widest bg-purple-400/10 px-2 py-0.5 rounded border border-purple-400/20">
                            HYBRID
                          </span>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold text-white font-mono tracking-tight relative z-10 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
                          3072d
                        </div>
                        <div className="text-[10px] sm:text-xs text-slate-500 mt-1 flex justify-between relative z-10">
                          <span>Embedding Depth</span>
                          <span className="text-purple-400 font-mono">multi-modal</span>
                        </div>
                      </div>
                      <div className="mt-3.5 h-[3px] bg-[#020205] rounded-full overflow-hidden border border-white/5 relative z-10">
                        <motion.div initial={{ width: 0 }} animate={{ width: "100%" }} transition={{ duration: 1.5, delay: 0.8 }} className="h-full bg-gradient-to-r from-purple-500 to-pink-500 rounded-full shadow-[0_0_10px_rgba(168,85,247,0.8)]" />
                      </div>
                    </div>

                    {/* Metric tile 4 */}
                    <div className="bg-[#05050A]/80 backdrop-blur-3xl rounded-2xl p-4 border border-white/5 hover:border-cyan-500/40 hover:bg-white/[0.04] transition-all duration-300 shadow-[inset_0_0_20px_rgba(0,0,0,0.5),0_10px_20px_-10px_rgba(0,0,0,0.8)] group/tile relative overflow-hidden flex flex-col justify-between">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-cyan-500/15 blur-2xl group-hover/tile:bg-cyan-500/30 transition-colors pointer-events-none" />
                      <div>
                        <div className="flex items-center justify-between mb-3 relative z-10">
                          <Zap size={16} className="text-cyan-400" />
                          <span className="text-[9px] sm:text-[10px] font-mono text-emerald-400 tracking-widest bg-emerald-400/10 px-2 py-0.5 rounded border border-emerald-400/20">
                            -12ms
                          </span>
                        </div>
                        <div className="text-xl sm:text-2xl font-bold text-white font-mono tracking-tight relative z-10 drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
                          42ms
                        </div>
                        <div className="text-[10px] sm:text-xs text-slate-500 mt-1 flex justify-between relative z-10">
                          <span>Proof Latency</span>
                          <span className="text-cyan-400 font-mono">↓ 12ms optimal</span>
                        </div>
                      </div>
                      <div className="mt-3.5 h-[3px] bg-[#020205] rounded-full overflow-hidden border border-white/5 relative z-10">
                        <motion.div initial={{ width: 0 }} animate={{ width: "88%" }} transition={{ duration: 1.5, delay: 0.9 }} className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 rounded-full shadow-[0_0_10px_rgba(34,211,238,0.8)]" />
                      </div>
                    </div>
                  </div>

                  {/* Second row: Pipeline Log + Telemetry */}
                  <div className="mt-3 sm:mt-4 grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
                    {/* Live pipeline log */}
                    <div className="bg-[#05050A]/90 backdrop-blur-3xl rounded-2xl p-4 sm:p-5 border border-white/10 shadow-[inset_0_0_30px_rgba(0,0,0,0.5),0_10px_20px_-10px_rgba(0,0,0,0.5)] flex flex-col justify-between">
                      <div className="flex items-center gap-2 mb-4">
                        <Terminal size={14} className="text-indigo-400" />
                        <span className="text-[11px] sm:text-xs font-semibold text-white tracking-wide">
                          Live Pipeline Trace
                        </span>
                        <span className="text-[9px] sm:text-[10px] font-mono text-slate-500 ml-auto flex items-center gap-1.5 border border-white/10 px-2.5 py-1 rounded-md bg-[#020205]/80 shadow-inner">
                          <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_rgba(34,211,238,1)]" />
                          streaming
                        </span>
                      </div>
                      <div className="space-y-2 font-mono">
                        {[
                          { op: "EMBED", detail: "gmn-2-p", hash: "3072d..px", t: "1.2s", color: "text-indigo-400", bg: "bg-indigo-500/10 border-indigo-500/20" },
                          { op: "VERIFY", detail: "cos_sim", hash: "0.23_v6", t: "0.8s", color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
                          { op: "CHAIN", detail: "spl_tx", hash: "0x91..0a", t: "3.1s", color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/20" },
                        ].map((item, i) => (
                          <motion.div key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1 + i * 0.15 }} className="flex items-center justify-between text-[10px] sm:text-xs bg-white/[0.02] px-3 py-2 rounded-lg border border-white/5 group hover:bg-white/[0.05] transition-colors">
                            <span className={`${item.color} font-bold w-12 sm:w-16 px-1.5 py-0.5 rounded text-[9px] sm:text-[10px] ${item.bg} border flex justify-center tracking-widest drop-shadow-[0_0_5px_currentColor]`}>
                              {item.op}
                            </span>
                            <span className="text-slate-300 w-16 sm:w-20 pl-2">{item.detail}</span>
                            <span className="text-slate-500 hidden sm:inline ml-auto pr-4">{item.hash}</span>
                            <span className={`${item.color} opacity-80 shrink-0`}>{item.t}</span>
                          </motion.div>
                        ))}
                      </div>
                    </div>

                    {/* System telemetry */}
                    <div className="bg-[#05050A]/90 backdrop-blur-3xl rounded-2xl p-4 sm:p-5 border border-white/10 shadow-[inset_0_0_30px_rgba(0,0,0,0.5),0_10px_20px_-10px_rgba(0,0,0,0.5)]">
                      <div className="flex items-center justify-between mb-5">
                         <div className="flex items-center gap-2">
                           <Server size={14} className="text-emerald-400" />
                           <span className="text-[11px] sm:text-xs font-semibold text-white tracking-wide">
                             System Telemetry
                           </span>
                         </div>
                         <Activity size={14} className="text-slate-500 animate-pulse" />
                      </div>
                      <div className="space-y-4">
                        {[
                          { label: "Neural Compute Layer", value: "34%", width: "34%", grad: "from-emerald-400 to-teal-500", acc: "text-emerald-400", drop: "shadow-[0_0_10px_rgba(52,211,153,0.8)]" },
                          { label: "In-Memory Vector Heap", value: "1.8GB", width: "62%", grad: "from-indigo-400 to-purple-500", acc: "text-indigo-400", drop: "shadow-[0_0_10px_rgba(129,140,248,0.8)]" },
                          { label: "Semantic Sub-Graph", value: "98%", width: "98%", grad: "from-cyan-400 to-blue-500", acc: "text-cyan-400", drop: "shadow-[0_0_10px_rgba(34,211,238,0.8)]" },
                        ].map((row, i) => (
                          <div key={i} className="group cursor-default">
                            <div className="flex justify-between text-[10px] sm:text-xs mb-2 font-mono">
                              <span className="text-slate-400 group-hover:text-slate-200 transition-colors uppercase tracking-wider">{row.label}</span>
                              <span className={`${row.acc} font-bold drop-shadow-[0_0_5px_currentColor]`}>{row.value}</span>
                            </div>
                            <div className="h-1.5 bg-[#020205] rounded-full overflow-hidden border border-white/10 shadow-inner">
                              <motion.div initial={{ width: 0 }} animate={{ width: row.width }} transition={{ duration: 1.5, delay: 1.2 + i * 0.2 }} className={`h-full bg-gradient-to-r ${row.grad} rounded-full ${row.drop}`} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Deep Footer bar */}
                  <div className="mt-4 pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center sm:justify-between text-[10px] sm:text-xs font-mono gap-3 bg-white/[0.01] px-2 py-1 rounded-b-[20px] relative z-20">
                    <div className="flex items-center gap-6">
                      <span className="flex items-center gap-2 text-slate-400">
                        <Hash size={12} className="text-slate-500" /> STATUS
                        <span className="text-emerald-400 font-bold ml-1 flex items-center gap-1.5 drop-shadow-[0_0_5px_rgba(52,211,153,0.5)]">
                           <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" /> OPERATIONAL
                        </span>
                      </span>
                    </div>
                    <div className="flex items-center gap-6">
                      <span className="flex items-center gap-2 text-slate-400">
                        <Link2 size={12} className="text-slate-500" /> PIPELINE
                        <span className="text-purple-400 font-bold ml-1 bg-purple-400/10 px-2.5 py-1 rounded-md border border-purple-400/30 flex items-center gap-1.5 shadow-[inset_0_0_10px_rgba(168,85,247,0.2)]">
                           <Brain size={11} className="text-purple-400" /> GEMINI-V2
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>

        </div>
      </section>

      {/* ═══════════════ METRICS GRID ═══════════════ */}
      <section id="metrics" className="py-24 relative z-10 w-full overflow-hidden">
        {/* Subtle Ambient Background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-full blur-[120px] opacity-20 pointer-events-none flex justify-center items-center z-0">
           <div className="w-1/2 h-full bg-indigo-600/30 rounded-full" />
           <div className="w-1/2 h-full bg-cyan-600/30 rounded-full ml-[-20%]" />
        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            className="text-center mb-16 relative"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] sm:text-xs font-mono tracking-widest uppercase shadow-[inset_0_0_15px_rgba(99,102,241,0.2)] hover:bg-indigo-500/20 transition-colors cursor-default">
              <Activity size={14} className="animate-pulse" />
              Live Network Telemetry
            </div>
            <h2 className="text-4xl sm:text-5xl font-bold mb-4 font-mono tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-white via-slate-200 to-slate-500 drop-shadow-sm">
              Global <span className="text-white">Validation</span> Engine
            </h2>
            <p className="text-slate-400 text-[14px] sm:text-[15px] max-w-2xl mx-auto tracking-wide leading-relaxed">
              Real-time cryptographic verification rates across the decentralized BlockAuth integrity matrix.
            </p>
          </motion.div>

          <div className="relative">
            {/* Grid connecting lines (Cyber-physical aesthetic) */}
            <div className="absolute inset-0 border border-white/[0.03] rounded-[24px] pointer-events-none hidden lg:block z-0" />
            <div className="absolute top-1/2 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-white/[0.05] to-transparent pointer-events-none hidden lg:block z-0" />
            <div className="absolute left-1/4 top-0 h-full w-[1px] bg-gradient-to-b from-transparent via-white/[0.05] to-transparent pointer-events-none hidden lg:block z-0" />
            <div className="absolute left-1/2 top-0 h-full w-[1px] bg-gradient-to-b from-transparent via-white/[0.05] to-transparent pointer-events-none hidden lg:block z-0" />
            <div className="absolute left-3/4 top-0 h-full w-[1px] bg-gradient-to-b from-transparent via-white/[0.05] to-transparent pointer-events-none hidden lg:block z-0" />
            
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 relative z-10">
              {metrics.map((m, i) => (
                <MetricCard key={i} {...m} delay={i} />
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.5, duration: 1 }}
            className="mt-12 text-center flex justify-center"
          >
            <div className="px-5 py-3 rounded-xl bg-[#020205]/60 backdrop-blur-xl border border-white/5 inline-flex items-center gap-3 text-[10px] sm:text-xs text-slate-400 font-mono tracking-wide shadow-[0_10px_30px_rgba(0,0,0,0.5)] hover:bg-white/[0.02] transition-colors cursor-default">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_10px_rgba(52,211,153,1)]" />
              gemini-embedding-2-preview • 3072-dim vectors • cosine similarity • SHA-256
            </div>
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ CAPABILITIES ═══════════════ */}
      <section id="capabilities" className="py-20 relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-14"
          >
            <h2 className="text-3xl sm:text-4xl font-bold mb-3">
              <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-transparent">
                Architecture &
              </span>{" "}
              <span className="bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
                Capabilities
              </span>
            </h2>
            <p className="text-slate-500 text-[15px] max-w-xl mx-auto">
              Multi-modal AI fraud detection stack with cryptographic
              verification and immutable on-chain provenance
            </p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5"
          >
            {capabilities.map((cap, i) => (
              <CapabilityCard key={i} feature={cap} index={i} />
            ))}
          </motion.div>
        </div>
      </section>

      {/* ═══════════════ WORKFLOW - DETERMINISTIC PIPELINE ═══════════════ */}
      <section id="workflow" className="py-32 relative z-10 w-full overflow-hidden">
        {/* Ambient glowing vortex for workflow background */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-600/10 rounded-full blur-[120px] pointer-events-none mix-blend-screen opacity-50 block" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">

          {/* Header */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8 }}
            className="text-center mb-24"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 mb-6 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-[10px] sm:text-xs font-mono tracking-widest uppercase shadow-[inset_0_0_15px_rgba(99,102,241,0.2)]">
              <Network size={14} className="animate-pulse" />
              Deterministic Pipeline
            </div>

            <h2 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white mb-6 tracking-tighter">
              Simple. Secure. <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-cyan-400">Permanent.</span>
            </h2>

            <p className="text-slate-400 max-w-2xl mx-auto text-base sm:text-lg font-light leading-relaxed">
              Our proprietary protocol transforms raw digital assets into mathematically verifiable, immutable records anchored on global consensus networks.
            </p>
          </motion.div>

          {/* Timeline Component */}
          <div className="relative max-w-5xl mx-auto">

            {/* The Central Animated Artery (Laser Beam) */}
            <div className="absolute left-6 md:left-1/2 top-0 bottom-0 w-[2px] bg-gradient-to-b from-transparent via-white/10 to-transparent md:-translate-x-1/2 rounded-full overflow-hidden">
              {/* Flowing energy packet */}
              <motion.div 
                animate={{ y: ["0%", "1000%"] }}
                transition={{ repeat: Infinity, duration: 4, ease: "linear" }}
                className="w-full h-32 bg-gradient-to-b from-transparent via-indigo-400 to-cyan-400 shadow-[0_0_20px_rgba(34,211,238,1)] rounded-full" 
              />
            </div>

            <div className="space-y-12 md:space-y-24 relative">
              {workflow.map((step, idx) => {
                const isEven = idx % 2 === 0;
                const Icon = step.icon;

                return (
                  <motion.div 
                    key={idx}
                    initial={{ opacity: 0, x: isEven ? -50 : 50 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true, margin: "-100px" }}
                    transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                    className={`flex flex-col md:flex-row items-start md:items-center justify-between gap-8 md:gap-0 relative group ${isEven ? 'md:flex-row' : 'md:flex-row-reverse'}`}
                  >
                    
                    {/* Desktop Empty Space for layout */}
                    <div className="hidden md:block w-[45%]" />

                    {/* Central Node / Cyber-port */}
                    <div className="absolute left-6 md:left-1/2 top-0 md:top-1/2 -translate-x-1/2 md:-translate-y-1/2 z-20 flex items-center justify-center">
                      <div className="w-12 h-12 md:w-16 md:h-16 rounded-2xl bg-[#020205] border-[3px] border-[#0A0A12] flex items-center justify-center group-hover:scale-110 transition-transform duration-500 shadow-[0_0_30px_rgba(99,102,241,0.15)] group-hover:shadow-[0_0_40px_rgba(99,102,241,0.3)] group-hover:border-indigo-500/40 relative overflow-hidden">
                         <div className="absolute inset-0 bg-gradient-to-b from-indigo-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                         <Icon className="w-5 h-5 md:w-7 md:h-7 text-indigo-400 group-hover:text-cyan-400 transition-colors duration-500 relative z-10 drop-shadow-[0_0_8px_rgba(99,102,241,0.5)]" />
                      </div>
                      {/* Connecting branch line to card */}
                      <div className={`hidden md:block absolute top-1/2 w-8 h-[2px] bg-gradient-to-r from-indigo-500/50 to-transparent ${isEven ? 'right-full bg-gradient-to-l' : 'left-full bg-gradient-to-r'} -translate-y-1/2 scale-x-0 group-hover:scale-x-100 transition-transform duration-500 origin-${isEven ? 'right' : 'left'}`} />
                    </div>

                    {/* Content Card */}
                    <div className="pl-20 md:pl-0 w-full md:w-[45%]">
                      <div className="bg-[#05050A]/80 backdrop-blur-3xl border border-white/5 rounded-3xl p-6 sm:p-8 sm:pr-10 relative overflow-hidden hover:bg-white/[0.04] hover:border-white/10 transition-all duration-500 group-hover:-translate-y-2 shadow-[0_20px_40px_-20px_rgba(0,0,0,0.8)]">
                        
                        {/* Subtle Top Border Gradient */}
                        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-indigo-500/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                        
                        {/* Background Watermark Number */}
                        <div className="absolute -right-6 -bottom-6 text-[150px] font-black text-white/[0.02] leading-none pointer-events-none select-none font-mono">
                          0{idx + 1}
                        </div>

                        <div className="text-[10px] sm:text-xs text-indigo-400 font-mono mb-3 tracking-[0.2em] uppercase font-semibold flex items-center gap-2">
                          <span className="w-4 h-px bg-indigo-400"></span> Phase {idx + 1}
                        </div>

                        <h3 className="text-2xl sm:text-3xl font-extrabold text-white mb-3 tracking-tight group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-white group-hover:to-indigo-200 transition-all duration-300">
                          {step.title}
                        </h3>

                        <p className="text-slate-400 text-sm sm:text-base leading-relaxed mb-6 font-light">
                          {step.description}
                        </p>

                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/10 text-[10px] sm:text-xs text-slate-300 font-mono shadow-inner group-hover:bg-indigo-500/10 group-hover:border-indigo-500/30 transition-colors">
                          <Check size={12} className="text-emerald-400" />
                          {step.detail}
                        </div>

                      </div>
                    </div>

                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Bottom CTA Terminal Box */}
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.3 }}
            className="max-w-2xl mx-auto mt-24 md:mt-32 p-1 rounded-2xl bg-gradient-to-b from-indigo-500/20 to-transparent relative overflow-hidden ring-1 ring-white/10 shadow-[0_0_50px_rgba(99,102,241,0.15)]"
          >
            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxwYXRoIGQ9Ik0wIDAgbDQwIDAgMCA0MCAtNDAgMCB6IiBmaWxsPSJub25lIi8+CjxwYXRoIGQ9Ik0zOSAzOSBsMSAwIDAgbTAtMzkgbDAgMSBMMzkgMCIgc3Ryb2tlPSJyZ2JhKDI1NSwgMjU1LCAyNTUsIDAuMDQpIiBzdHJva2Utd2lkdGg9IjEiIGZpbGw9Im5vbmUiLz4KPC9zdmc+')] opacity-20" />
            <div className="bg-[#05050A]/95 rounded-xl p-8 sm:p-10 text-center relative z-10 backdrop-blur-3xl flex flex-col items-center">
              
              <div className="w-16 h-16 rounded-full bg-white/[0.02] border border-white/10 flex items-center justify-center mb-6 shadow-inner">
                 <Zap size={24} className="text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
              </div>

              <h3 className="text-2xl sm:text-3xl font-bold text-white mb-3 tracking-tight">Ready to anchor reality?</h3>
              <p className="text-slate-400 text-sm mb-8 font-light max-w-md">Execute your first verification via the Nexus dashboard in under 10 seconds.</p>

              <button
                onClick={() => navigate(user ? "/dashboard" : "/register")}
                className="relative group px-8 sm:px-10 py-3.5 sm:py-4 rounded-xl font-bold text-white transition-all w-full sm:w-auto"
              >
                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-cyan-600 opacity-80 group-hover:opacity-100 transition-opacity" />
                <div className="absolute inset-[1px] rounded-[11px] bg-[#020205] transition-colors" />
                <div className="absolute inset-0 rounded-xl bg-gradient-to-r from-indigo-600/20 via-purple-600/20 to-cyan-600/20 opacity-0 group-hover:opacity-100 transition-opacity mix-blend-screen" />
                <span className="relative flex items-center justify-center gap-2 drop-shadow-md tracking-wide">
                   Initialize Process <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </span>
                <div className="absolute inset-0 rounded-xl rounded-b-none border-t border-white/20 pointer-events-none" />
              </button>
            </div>
          </motion.div>

        </div>
      </section>
      
      {/* ═══════════════ FOOTER ═══════════════ */}
      <footer className="py-10 border-t border-white/[0.04] relative z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-8">
            <div className="flex items-center gap-2.5">
              <div className="w-6 h-6 rounded-md bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
                <Shield className="text-white w-3.5 h-3.5" />
              </div>
              <span className="font-semibold text-sm text-slate-300">
                BlockAuth
              </span>
              <span className="text-[9px] font-mono text-slate-600">
                Genesis v5.0
              </span>
            </div>

            <div className="flex gap-8 text-[13px] text-slate-500">
              {["Documentation", "Privacy", "Terms", "API Reference"].map(
                (item) => (
                  <a
                    key={item}
                    href="#"
                    className="hover:text-white transition-colors duration-300"
                  >
                    {item}
                  </a>
                ),
              )}
            </div>

            <div className="flex gap-4">
              {[Github, Twitter, Linkedin].map((Icon, i) => (
                <a
                  key={i}
                  href="#"
                  className="text-slate-600 hover:text-white transition-colors duration-300"
                >
                  <Icon size={17} />
                </a>
              ))}
            </div>
          </div>

          <div className="text-center text-[11px] text-slate-600 border-t border-white/[0.04] pt-6 font-mono">
            <p>
              © 2024 BlockAuth • Ethereum Sepolia Network •
              Gemini-Embedding-2-Preview • Patent Pending
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;