"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { Trash2, ScanEye, FileText, Newspaper, Clock } from "lucide-react";

interface HistoryEntry {
  id: string;
  type: string;
  content: string;
  result: {
    ai_probability: number;
    explanation: string;
    claim_credibility?: string;
  };
  timestamp: string;
}

const typeIcons: Record<string, typeof ScanEye> = {
  image: ScanEye,
  text: FileText,
  news: Newspaper,
};

const typeColors: Record<string, string> = {
  image: "text-accent",
  text: "text-primary",
  news: "text-warning",
};

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("truthlens_history");
    if (saved) setHistory(JSON.parse(saved));
  }, []);

  const clearHistory = () => {
    localStorage.removeItem("truthlens_history");
    setHistory([]);
  };

  const removeItem = (id: string) => {
    const updated = history.filter((h) => h.id !== id);
    localStorage.setItem("truthlens_history", JSON.stringify(updated));
    setHistory(updated);
  };

  const getScoreColor = (score: number) => {
    if (score <= 35) return "text-success";
    if (score <= 65) return "text-warning";
    return "text-danger";
  };

  return (
    <div className="min-h-screen dot-grid">
      <Navbar />

      <section className="pt-28 pb-16 px-4">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center justify-between mb-8"
          >
            <div>
              <h1 className="text-3xl font-bold font-heading">
                Verification <span className="text-gradient">History</span>
              </h1>
              <p className="text-foreground/40 text-sm mt-1">
                Your past verification results
              </p>
            </div>
            {history.length > 0 && (
              <button
                onClick={clearHistory}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm text-danger/70 hover:text-danger hover:bg-danger/10 transition-all cursor-pointer"
              >
                <Trash2 size={16} />
                Clear All
              </button>
            )}
          </motion.div>

          {history.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="card p-12 text-center"
            >
              <Clock className="mx-auto mb-4 text-foreground/20" size={48} />
              <p className="text-foreground/40 text-lg">No history yet</p>
              <p className="text-foreground/20 text-sm mt-1">
                Your verification results will appear here
              </p>
            </motion.div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {history.map((entry, i) => {
                  const Icon = typeIcons[entry.type] || FileText;
                  const color = typeColors[entry.type] || "text-foreground/50";
                  return (
                    <motion.div
                      key={entry.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -100 }}
                      transition={{ delay: i * 0.05 }}
                      className="card rounded-xl p-4 group"
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`w-10 h-10 rounded-lg bg-surface-light flex items-center justify-center shrink-0 ${color}`}
                        >
                          <Icon size={18} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs font-medium uppercase tracking-wider text-foreground/30">
                              {entry.type}
                            </span>
                            <span className="text-xs text-foreground/20">
                              {new Date(entry.timestamp).toLocaleDateString(
                                undefined,
                                {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                }
                              )}
                            </span>
                          </div>
                          <p className="text-sm text-foreground/70 truncate">
                            {entry.content}
                          </p>
                          <div className="flex items-center gap-3 mt-2">
                            <span
                              className={`text-sm font-semibold ${getScoreColor(entry.result.ai_probability)}`}
                            >
                              {entry.result.ai_probability}%{" "}
                              {entry.type === "news"
                                ? "misinfo"
                                : "AI"}{" "}
                              probability
                            </span>
                            {entry.result.claim_credibility && (
                              <span
                                className={`text-xs px-2 py-0.5 rounded-full ${
                                  entry.result.claim_credibility === "HIGH"
                                    ? "bg-success/10 text-success"
                                    : entry.result.claim_credibility ===
                                      "MEDIUM"
                                    ? "bg-warning/10 text-warning"
                                    : "bg-danger/10 text-danger"
                                }`}
                              >
                                {entry.result.claim_credibility}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => removeItem(entry.id)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 rounded-lg text-foreground/20 hover:text-danger hover:bg-danger/10 transition-all cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </section>

      <Footer />
    </div>
  );
}
