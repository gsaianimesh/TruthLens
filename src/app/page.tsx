"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import VerificationPanel, { InputType } from "@/components/VerificationPanel";
import ResultDashboard, {
  VerificationResult,
} from "@/components/ResultDashboard";
import AnalysisLoader from "@/components/AnalysisLoader";
import HowItWorks from "@/components/HowItWorks";
import Footer from "@/components/Footer";

interface HistoryEntry {
  id: string;
  type: string;
  content: string;
  result: VerificationResult;
  timestamp: string;
}

export default function Home() {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisType, setAnalysisType] = useState<"image" | "text" | "news">("text");
  const [analysisImagePreview, setAnalysisImagePreview] = useState<string | null>(null);
  const [result, setResult] = useState<VerificationResult | null>(null);

  const saveToHistory = (
    type: string,
    content: string,
    res: VerificationResult
  ) => {
    const history: HistoryEntry[] = JSON.parse(
      localStorage.getItem("truthlens_history") || "[]"
    );
    history.unshift({
      id: Date.now().toString(),
      type,
      content: content.slice(0, 200),
      result: res,
      timestamp: new Date().toISOString(),
    });
    // Keep last 50 entries
    localStorage.setItem(
      "truthlens_history",
      JSON.stringify(history.slice(0, 50))
    );
  };

  const handleAnalyze = async (data: {
    type: InputType;
    content: string;
    file?: File;
    largeImage?: boolean;
  }) => {
    setIsAnalyzing(true);
    setResult(null);
    setAnalysisType((data.type as "image" | "text" | "news") || "text");
    setAnalysisImagePreview(data.type === "image" ? data.content : null);

    console.log(`[TruthLens] Starting analysis — type: ${data.type}, content length: ${data.content.length}${data.largeImage ? " (LARGE IMAGE — OpenRouter path)" : ""}`);

    try {
      let endpoint = "/api/verify/text";
      let body: Record<string, unknown> = {};

      if (data.type === "image") {
        endpoint = "/api/verify/image";
        body = { image: data.content, largeImage: !!data.largeImage };
        console.log(`[TruthLens] Sending image to ${endpoint} — base64 length: ${data.content.length}, largeImage: ${!!data.largeImage}`);
      } else if (data.type === "news") {
        endpoint = "/api/verify/news";
        body = { text: data.content };
        console.log(`[TruthLens] Sending news/claim to ${endpoint}: "${data.content.slice(0, 100)}..."`);
      } else {
        body = { text: data.content };
        console.log(`[TruthLens] Sending text to ${endpoint}: "${data.content.slice(0, 100)}..."`);
      }

      const startTime = performance.now();
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const elapsed = ((performance.now() - startTime) / 1000).toFixed(1);
      console.log(`[TruthLens] Response received — status: ${response.status}, time: ${elapsed}s`);

      if (!response.ok) {
        const errText = await response.text();
        console.error(`[TruthLens] API error response:`, errText);
        throw new Error("Analysis failed");
      }

      const res: VerificationResult = await response.json();
      console.log(`[TruthLens] Analysis result:`, res);
      console.log(`[TruthLens] AI Probability: ${res.ai_probability}%, Credibility: ${res.credibility_score}%`);

      setResult(res);
      saveToHistory(data.type || "text", data.content.slice(0, 100), res);
    } catch (error) {
      console.error("[TruthLens] Analysis error:", error);
      setResult({
        type: data.type || "text",
        credibility_score: 0,
        ai_probability: 0,
        explanation:
          "An error occurred during analysis. Please try again.",
        verified_sources: [],
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleReset = () => {
    setResult(null);
  };

  return (
    <div className="min-h-screen dot-grid">
      <Navbar />

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4 overflow-hidden">
        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-surface/50 text-xs text-foreground/50 mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
              AI-powered verification engine
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold font-heading leading-[1.1] mb-5 tracking-tight">
              Verify Anything.
              <br />
              <span className="text-gradient">Trust the Truth.</span>
            </h1>
            <p className="text-lg md:text-xl text-foreground/40 max-w-xl mx-auto mb-14 leading-relaxed">
              Detect AI images, identify AI-generated text, and fact-check claims — powered by multiple AI models.
            </p>
          </motion.div>

          {/* Main verification area */}
          <AnimatePresence mode="wait">
            {result ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <ResultDashboard result={result} onReset={handleReset} />
              </motion.div>
            ) : isAnalyzing ? (
              <motion.div
                key="loader"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <AnalysisLoader type={analysisType} isActive={isAnalyzing} imagePreview={analysisImagePreview} />
              </motion.div>
            ) : (
              <motion.div
                key="panel"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <VerificationPanel
                  onAnalyze={handleAnalyze}
                  isAnalyzing={isAnalyzing}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Trust indicators */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
            className="flex items-center justify-center gap-8 mt-12 text-xs text-foreground/25"
          >
            <span className="flex items-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-success/60" />
              Multi-model pipeline
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-primary/60" />
              Source-backed results
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-1 h-1 rounded-full bg-accent/60" />
              Privacy-first
            </span>
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <HowItWorks />

      {/* Footer */}
      <Footer />
    </div>
  );
}
