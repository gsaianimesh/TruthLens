"use client";

import { motion } from "framer-motion";
import { ScanEye, FileSearch, Globe, Layers } from "lucide-react";

const cards = [
  {
    icon: ScanEye,
    title: "Image Detection",
    description:
      "Reality Defender's deep-learning models scan for manipulation artifacts and deepfake signatures. For large images, Gemini 2.0 Flash vision provides a secondary analysis path. Both generate AI-probability scores with detailed reasoning.",
    apis: ["Reality Defender", "Gemini 2.0 Flash"],
    color: "#7c5cfc",
    delay: 0,
  },
  {
    icon: FileSearch,
    title: "Text Detection",
    description:
      "Sapling's AI content detector analyzes sentence-level patterns to flag AI-generated text. A dual-Groq fallback performs deep linguistic entropy and structural analysis if the primary detector is unavailable.",
    apis: ["Sapling AI", "Groq LLaMA 3.3"],
    color: "#38bdf8",
    delay: 0.15,
  },
  {
    icon: Globe,
    title: "Fact Check",
    description:
      "Groq's LLaMA 3.3 70B extracts key claims from headlines or articles, cross-references them against trusted journalism sources, and returns a credibility rating with source citations.",
    apis: ["Groq Fact-Check", "Source Verification"],
    color: "#10b981",
    delay: 0.3,
  },
];

export default function HowItWorks() {
  return (
    <section className="w-full max-w-5xl mx-auto py-24 px-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="text-center mb-14"
      >
        <h2 className="text-3xl md:text-4xl font-bold font-heading mb-3">
          How It <span className="text-gradient">Works</span>
        </h2>
        <p className="text-foreground/50 max-w-lg mx-auto">
          Multiple AI models and specialized APIs run in parallel for every
          verification — no single point of failure.
        </p>
      </motion.div>

      {/* Pipeline overview */}
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4 }}
        className="flex items-center justify-center gap-3 mb-10 flex-wrap"
      >
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-light/60 border border-border text-xs text-foreground/50">
          <Layers size={13} className="text-primary" />
          Multi-model pipeline
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-light/60 border border-border text-xs text-foreground/50">
          <span className="w-1.5 h-1.5 rounded-full bg-accent" />
          Parallel execution
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-light/60 border border-border text-xs text-foreground/50">
          <span className="w-1.5 h-1.5 rounded-full bg-success" />
          Weighted score merging
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {cards.map((card) => (
          <motion.div
            key={card.title}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: card.delay }}
            whileHover={{ y: -6, transition: { duration: 0.2 } }}
            className="card p-6 group cursor-default relative overflow-hidden"
          >
            {/* Glow effect on hover */}
            <div
              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none"
              style={{
                background: `radial-gradient(300px circle at 50% 50%, ${card.color}10, transparent 70%)`,
              }}
            />

            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 transition-shadow duration-300"
              style={{
                backgroundColor: `${card.color}15`,
                boxShadow: `0 0 0px ${card.color}00`,
              }}
            >
              <card.icon size={24} style={{ color: card.color }} />
            </div>

            <h3 className="text-lg font-semibold font-heading mb-2 text-foreground/90 group-hover:text-foreground transition-colors">
              {card.title}
            </h3>
            <p className="text-sm text-foreground/50 leading-relaxed group-hover:text-foreground/70 transition-colors mb-4">
              {card.description}
            </p>

            {/* API badges */}
            <div className="flex flex-wrap gap-1.5">
              {card.apis.map((api) => (
                <span
                  key={api}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium border"
                  style={{
                    borderColor: `${card.color}30`,
                    color: card.color,
                    backgroundColor: `${card.color}08`,
                  }}
                >
                  <span className="w-1 h-1 rounded-full" style={{ backgroundColor: card.color }} />
                  {api}
                </span>
              ))}
            </div>

            {/* Bottom border glow */}
            <div
              className="absolute bottom-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
              style={{
                background: `linear-gradient(90deg, transparent, ${card.color}, transparent)`,
              }}
            />
          </motion.div>
        ))}
      </div>
    </section>
  );
}
