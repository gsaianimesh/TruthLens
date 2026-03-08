"use client";

import { motion } from "framer-motion";
import CredibilityMeter from "@/components/CredibilityMeter";
import SourcesPanel from "@/components/SourcesPanel";
import {
  AlertTriangle,
  CheckCircle,
  XCircle,
  Share2,
  RotateCcw,
} from "lucide-react";

export interface VerificationResult {
  type: "image" | "text" | "news";
  credibility_score: number;
  ai_probability: number;
  explanation: string;
  verified_sources?: { title: string; url: string }[];
  claim_credibility?: "LOW" | "MEDIUM" | "HIGH";
}

interface ResultDashboardProps {
  result: VerificationResult;
  onReset: () => void;
}

export default function ResultDashboard({
  result,
  onReset,
}: ResultDashboardProps) {
  const getOverallStatus = () => {
    if (result.type === "news") {
      if (result.claim_credibility === "HIGH")
        return {
          icon: CheckCircle,
          color: "text-success",
          bg: "bg-success/10",
          border: "border-success/20",
          message: "This claim appears credible",
        };
      if (result.claim_credibility === "MEDIUM")
        return {
          icon: AlertTriangle,
          color: "text-warning",
          bg: "bg-warning/10",
          border: "border-warning/20",
          message: "This claim has mixed credibility",
        };
      return {
        icon: XCircle,
        color: "text-danger",
        bg: "bg-danger/10",
        border: "border-danger/20",
        message: "This claim appears unreliable",
      };
    }
    if (result.ai_probability <= 35)
      return {
        icon: CheckCircle,
        color: "text-success",
        bg: "bg-success/10",
        border: "border-success/20",
        message: `Likely human-${result.type === "image" ? "created" : "written"} content`,
      };
    if (result.ai_probability <= 65)
      return {
        icon: AlertTriangle,
        color: "text-warning",
        bg: "bg-warning/10",
        border: "border-warning/20",
        message: "Uncertain — could be AI or human generated",
      };
    return {
      icon: XCircle,
      color: "text-danger",
      bg: "bg-danger/10",
      border: "border-danger/20",
      message: `Likely AI-generated ${result.type === "image" ? "image" : "text"}`,
    };
  };

  const status = getOverallStatus();
  const StatusIcon = status.icon;

  const handleShare = async () => {
    const text = `TruthLens Analysis: AI Probability ${result.ai_probability}% — ${status.message}`;
    if (navigator.share) {
      await navigator.share({ title: "TruthLens Result", text });
    } else {
      await navigator.clipboard.writeText(text);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 40 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="w-full max-w-3xl mx-auto space-y-5"
    >
      {/* Status banner */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.2 }}
        className={`card rounded-xl p-4 flex items-center gap-3 ${status.border} border`}
      >
        <StatusIcon className={`${status.color} shrink-0`} size={24} />
        <p className={`font-medium ${status.color}`}>{status.message}</p>
      </motion.div>

      {/* Scores */}
      <div className="card-raised p-6">
        <h3 className="text-lg font-semibold font-heading mb-6 text-gradient">
          Analysis Results
        </h3>
        <div className="flex flex-wrap items-center justify-center gap-8">
          <CredibilityMeter
            score={result.ai_probability}
            label={
              result.type === "image"
                ? "AI Image Probability"
                : result.type === "text"
                ? "AI Text Probability"
                : "Misinfo Probability"
            }
            size="lg"
          />
          {result.type !== "news" && (
            <CredibilityMeter
              score={100 - result.ai_probability}
              label="Human Generated"
              size="sm"
            />
          )}
          {result.type === "news" && (
            <div className="flex flex-col items-center gap-2">
              <div
                className={`text-5xl font-bold font-heading ${
                  result.claim_credibility === "HIGH"
                    ? "text-success"
                    : result.claim_credibility === "MEDIUM"
                    ? "text-warning"
                    : "text-danger"
                }`}
              >
                {result.claim_credibility}
              </div>
              <p className="text-sm text-foreground/60">Claim Credibility</p>
            </div>
          )}
        </div>

        {/* Bar meter */}
        <div className="mt-8">
          <div className="flex justify-between text-xs text-foreground/40 mb-2">
            <span>Authentic</span>
            <span>AI / Misinfo</span>
          </div>
          <div className="h-3 bg-surface-light rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full meter-fill"
              initial={{ width: 0 }}
              animate={{ width: `${result.ai_probability}%` }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              style={{
                background: `linear-gradient(90deg, #22C55E, #FBBF24 50%, #FF4D6D)`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Explanation */}
      <div className="card p-6">
        <h3 className="text-lg font-semibold font-heading mb-3 text-foreground/80">
          Detailed Explanation
        </h3>
        <p className="text-foreground/70 leading-relaxed text-sm">
          {result.explanation}
        </p>
      </div>

      {/* Sources */}
      {result.verified_sources && result.verified_sources.length > 0 && (
        <SourcesPanel sources={result.verified_sources} />
      )}

      {/* Actions */}
      <div className="flex gap-3">
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={onReset}
          className="flex-1 py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-surface-light border border-border text-foreground/70 hover:text-foreground hover:border-primary/30 transition-all cursor-pointer"
        >
          <RotateCcw size={16} />
          New Analysis
        </motion.button>
        <motion.button
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          onClick={handleShare}
          className="flex-1 py-3 rounded-xl font-medium text-sm flex items-center justify-center gap-2 bg-primary/10 border border-primary/20 text-primary hover:bg-primary/20 transition-all cursor-pointer"
        >
          <Share2 size={16} />
          Share Result
        </motion.button>
      </div>
    </motion.div>
  );
}
