"use client";

import { useState, useEffect, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Shield,
  Brain,
  Search,
  Database,
  CheckCircle2,
  Loader2,
  Sparkles,
  FileText,
  Image as ImageIcon,
  Newspaper,
  Fingerprint,
  BarChart3,
  Merge,
  Zap,
  Clock,
} from "lucide-react";

type AnalysisType = "image" | "text" | "news";

interface Stage {
  id: string;
  label: string;
  icon: React.ReactNode;
  detail: string;
  estimatedMs: number;
}

const stagesByType: Record<AnalysisType, Stage[]> = {
  image: [
    {
      id: "prep",
      label: "Preparing Image",
      icon: <ImageIcon size={16} />,
      detail: "Decoding and preprocessing image data...",
      estimatedMs: 800,
    },
    {
      id: "rd",
      label: "Reality Defender Scan",
      icon: <Shield size={16} />,
      detail: "Running deepfake detection neural network...",
      estimatedMs: 3000,
    },
    {
      id: "vision",
      label: "Visual Forensic Analysis",
      icon: <Search size={16} />,
      detail: "Analyzing artifacts, compression patterns, metadata...",
      estimatedMs: 4000,
    },
    {
      id: "merge",
      label: "Merging Intelligence",
      icon: <Merge size={16} />,
      detail: "Combining multi-model scores with weighted fusion...",
      estimatedMs: 1500,
    },
    {
      id: "done",
      label: "Finalizing Report",
      icon: <BarChart3 size={16} />,
      detail: "Building credibility assessment...",
      estimatedMs: 1200,
    },
  ],
  text: [
    {
      id: "prep",
      label: "Parsing Text",
      icon: <FileText size={16} />,
      detail: "Computing statistical features & linguistic markers...",
      estimatedMs: 800,
    },
    {
      id: "zerogpt",
      label: "AI Detection API",
      icon: <Zap size={16} />,
      detail: "Querying specialized AI text detection service...",
      estimatedMs: 2000,
    },
    {
      id: "deep",
      label: "Deep Forensic Analysis",
      icon: <Fingerprint size={16} />,
      detail: "Analyzing burstiness, perplexity, vocabulary diversity...",
      estimatedMs: 2500,
    },
    {
      id: "pattern",
      label: "Pattern Analysis",
      icon: <Brain size={16} />,
      detail: "Cross-referencing text stats with detection model...",
      estimatedMs: 1800,
    },
    {
      id: "merge",
      label: "Scoring & Verdict",
      icon: <BarChart3 size={16} />,
      detail: "Weighted multi-model score fusion...",
      estimatedMs: 1000,
    },
  ],
  news: [
    {
      id: "prep",
      label: "Parsing Claim",
      icon: <Newspaper size={16} />,
      detail: "Extracting key claims and entities...",
      estimatedMs: 800,
    },
    {
      id: "factcheck",
      label: "Fact-Check Engine",
      icon: <Database size={16} />,
      detail: "Cross-referencing with trusted journalism sources...",
      estimatedMs: 3000,
    },
    {
      id: "aitext",
      label: "AI Text Detection",
      icon: <Brain size={16} />,
      detail: "Checking if article text is AI-generated...",
      estimatedMs: 2500,
    },
    {
      id: "merge",
      label: "Merging Intelligence",
      icon: <Merge size={16} />,
      detail: "Combining fact-check and AI detection scores...",
      estimatedMs: 1500,
    },
    {
      id: "done",
      label: "Building Report",
      icon: <BarChart3 size={16} />,
      detail: "Generating sources and credibility assessment...",
      estimatedMs: 1200,
    },
  ],
};

interface AnalysisLoaderProps {
  type: AnalysisType;
  isActive: boolean;
  imagePreview?: string | null;
}

export default function AnalysisLoader({ type, isActive, imagePreview }: AnalysisLoaderProps) {
  const [currentStage, setCurrentStage] = useState(0);
  const [elapsedMs, setElapsedMs] = useState(0);
  const stages = stagesByType[type] || stagesByType.text;

  const totalEstimatedMs = useMemo(
    () => stages.reduce((sum, s) => sum + s.estimatedMs, 0),
    [stages]
  );

  // Progress through stages on a timer
  useEffect(() => {
    if (!isActive) {
      setCurrentStage(0);
      setElapsedMs(0);
      return;
    }

    setCurrentStage(0);
    setElapsedMs(0);

    let stageIndex = 0;

    const advanceStage = () => {
      stageIndex++;
      if (stageIndex < stages.length) {
        setCurrentStage(stageIndex);
        timeout = setTimeout(advanceStage, stages[stageIndex].estimatedMs);
      }
    };

    let timeout = setTimeout(advanceStage, stages[0].estimatedMs);

    return () => clearTimeout(timeout);
  }, [isActive, stages]);

  // Elapsed timer
  useEffect(() => {
    if (!isActive) return;
    const interval = setInterval(() => {
      setElapsedMs((prev) => prev + 100);
    }, 100);
    return () => clearInterval(interval);
  }, [isActive]);

  const elapsed = (elapsedMs / 1000).toFixed(1);

  // Compute ETA
  const elapsedUpToCurrentStage = stages
    .slice(0, currentStage)
    .reduce((sum, s) => sum + s.estimatedMs, 0);
  const remainingMs = Math.max(0, totalEstimatedMs - elapsedMs);
  const etaSeconds = Math.ceil(remainingMs / 1000);

  return (
    <AnimatePresence>
      {isActive && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.97 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
          className="w-full max-w-3xl mx-auto"
        >
          <div className="card-raised p-8 relative overflow-hidden">
            <div className="relative z-10">

              {/* === IMAGE PREVIEW WITH SCAN OVERLAY === */}
              {type === "image" && imagePreview && (
                <div className="relative rounded-xl overflow-hidden mb-6 border border-border">
                  {/* The image */}
                  <img
                    src={imagePreview}
                    alt="Scanning"
                    className="w-full max-h-72 object-contain bg-surface"
                  />
                  {/* Dark overlay */}
                  <div className="absolute inset-0 bg-background/40" />
                  {/* Scanning beam */}
                  <motion.div
                    className="absolute left-0 right-0 h-[3px]"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent 0%, rgba(0,229,255,0.1) 15%, rgba(0,229,255,0.8) 50%, rgba(0,229,255,0.1) 85%, transparent 100%)",
                      boxShadow: "0 0 20px 8px rgba(0,229,255,0.25), 0 0 60px 15px rgba(0,229,255,0.1)",
                    }}
                    animate={{ top: ["0%", "100%", "0%"] }}
                    transition={{
                      duration: 3,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                  {/* Grid overlay */}
                  <div
                    className="absolute inset-0 pointer-events-none opacity-[0.06]"
                    style={{
                      backgroundImage:
                        "linear-gradient(rgba(0,229,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.5) 1px, transparent 1px)",
                      backgroundSize: "40px 40px",
                    }}
                  />
                  {/* Corner brackets */}
                  <div className="absolute top-3 left-3 w-6 h-6 border-t-2 border-l-2 border-accent/60 rounded-tl-sm" />
                  <div className="absolute top-3 right-3 w-6 h-6 border-t-2 border-r-2 border-accent/60 rounded-tr-sm" />
                  <div className="absolute bottom-3 left-3 w-6 h-6 border-b-2 border-l-2 border-accent/60 rounded-bl-sm" />
                  <div className="absolute bottom-3 right-3 w-6 h-6 border-b-2 border-r-2 border-accent/60 rounded-br-sm" />
                  {/* Scanning label */}
                  <motion.div
                    className="absolute top-4 left-1/2 -translate-x-1/2 bg-background/70 backdrop-blur px-3 py-1 rounded-full border border-accent/30 flex items-center gap-2"
                    animate={{ opacity: [0.7, 1, 0.7] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <motion.div
                      className="w-2 h-2 rounded-full bg-accent"
                      animate={{ opacity: [1, 0.2, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                    <span className="text-[11px] text-accent font-mono font-medium tracking-wider uppercase">
                      Scanning
                    </span>
                  </motion.div>
                </div>
              )}

              {/* === HEADER === */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <motion.div
                    className="text-accent"
                    animate={{ opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  >
                    <Sparkles size={20} />
                  </motion.div>
                  <div>
                    <h3 className="text-lg font-semibold font-heading text-foreground">
                      {type === "image"
                        ? "Scanning Image"
                        : type === "news"
                        ? "Fact-Checking Claim"
                        : "Detecting AI Text"}
                    </h3>
                    <p className="text-xs text-foreground/40 mt-0.5">
                      Multi-model analysis in progress
                    </p>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <div className="flex items-center gap-2 text-sm text-foreground/50 font-mono tabular-nums">
                    <motion.div
                      className="w-2 h-2 rounded-full bg-accent"
                      animate={{ opacity: [1, 0.3, 1] }}
                      transition={{ duration: 1, repeat: Infinity }}
                    />
                    {elapsed}s
                  </div>
                  {/* ETA */}
                  <div className="flex items-center gap-1.5 text-[11px] text-foreground/30 font-mono tabular-nums">
                    <Clock size={11} />
                    ~{etaSeconds}s remaining
                  </div>
                </div>
              </div>

              {/* === PROGRESS BAR === */}
              <div className="mb-5">
                <div className="h-1.5 bg-surface-light rounded-full overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-primary via-accent to-primary rounded-full"
                    initial={{ width: "0%" }}
                    animate={{
                      width: `${Math.min(
                        ((currentStage + 1) / stages.length) * 100,
                        95
                      )}%`,
                    }}
                    transition={{ duration: 0.8, ease: "easeOut" }}
                  />
                </div>
                <div className="flex justify-between mt-1.5 text-[10px] text-foreground/25 font-mono">
                  <span>
                    Stage {currentStage + 1}/{stages.length}
                  </span>
                  <span>
                    {Math.round(
                      Math.min(((currentStage + 1) / stages.length) * 100, 95)
                    )}
                    %
                  </span>
                </div>
              </div>

              {/* === PIPELINE STEPS === */}
              <div className="space-y-2">
                {stages.map((stage, index) => {
                  const isCompleted = index < currentStage;
                  const isCurrent = index === currentStage;

                  return (
                    <motion.div
                      key={stage.id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.08 }}
                      className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-500 ${
                        isCurrent
                          ? "bg-primary/10 border border-primary/30"
                          : isCompleted
                          ? "bg-success/5 border border-success/10"
                          : "bg-surface-light/30 border border-transparent"
                      }`}
                    >
                      {/* Status icon */}
                      <div className="flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center">
                        {isCompleted ? (
                          <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            className="text-success"
                          >
                            <CheckCircle2 size={18} />
                          </motion.div>
                        ) : isCurrent ? (
                          <motion.div
                            animate={{ opacity: [0.5, 1, 0.5] }}
                            transition={{
                              duration: 1.5,
                              repeat: Infinity,
                            }}
                            className="text-accent"
                          >
                            <Loader2 size={18} className="animate-spin" />
                          </motion.div>
                        ) : (
                          <div className="text-foreground/20">
                            {stage.icon}
                          </div>
                        )}
                      </div>

                      {/* Label & detail */}
                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-sm font-medium ${
                            isCurrent
                              ? "text-foreground"
                              : isCompleted
                              ? "text-foreground/60"
                              : "text-foreground/25"
                          }`}
                        >
                          {stage.label}
                        </div>
                        {isCurrent && (
                          <motion.p
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            className="text-xs text-foreground/40 mt-0.5"
                          >
                            {stage.detail}
                          </motion.p>
                        )}
                      </div>

                      {/* Status pill */}
                      {isCompleted && (
                        <motion.span
                          initial={{ opacity: 0, scale: 0.8 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="text-[10px] text-success/60 bg-success/10 px-2 py-0.5 rounded-full font-mono"
                        >
                          done
                        </motion.span>
                      )}
                      {isCurrent && (
                        <motion.span
                          animate={{ opacity: [0.4, 1, 0.4] }}
                          transition={{ duration: 1.5, repeat: Infinity }}
                          className="text-[10px] text-accent bg-accent/10 px-2 py-0.5 rounded-full font-mono"
                        >
                          running
                        </motion.span>
                      )}
                    </motion.div>
                  );
                })}
              </div>

              {/* === BOTTOM INFO === */}
              <motion.div
                className="mt-5 flex items-center justify-center gap-4 text-[11px] text-foreground/25"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                <span className="flex items-center gap-1.5">
                  <Shield size={12} /> Multi-model verification
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <Brain size={12} /> Parallel AI analysis
                </span>
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
