"use client";

import { motion } from "framer-motion";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import {
  ScanEye,
  FileSearch,
  Globe,
  ShieldCheck,
  Cpu,
  Layers,
  Zap,
  Lock,
} from "lucide-react";

const sections = [
  {
    icon: ScanEye,
    color: "#7c5cfc",
    title: "Image Verification",
    description:
      "Our image verification pipeline uses Reality Defender's deep-learning models to detect AI-generated images and deepfakes.",
    details: [
      "Reality Defender's neural network scans for manipulation artifacts",
      "Detects deepfake signatures from Midjourney, DALL·E, Stable Diffusion, and others",
      "Large images (>5MB) use Gemini 2.0 Flash vision as a fallback analysis path",
      "Groq LLaMA 3.3 generates detailed human-readable explanations",
      "Returns a probability score with comprehensive findings",
    ],
  },
  {
    icon: FileSearch,
    color: "#38bdf8",
    title: "Text Detection",
    description:
      "Our text analysis engine uses Sapling's AI content detector to examine sentence-level patterns and determine if text was AI-generated.",
    details: [
      "Sapling AI analyzes sentence-level patterns and statistical markers",
      "Returns per-sentence AI probability scores",
      "Dual-Groq fallback provides linguistic entropy and structural analysis",
      "Detects stylistic markers common in LLM outputs (ChatGPT, Claude, etc.)",
      "Provides detailed breakdown of AI vs. human writing indicators",
    ],
  },
  {
    icon: Globe,
    color: "#10b981",
    title: "Fact Checking",
    description:
      "Our fact-checking pipeline extracts key claims from headlines or articles and verifies them against trusted journalism sources.",
    details: [
      "Extracts core claims from news headlines and article text",
      "Cross-references claims against known facts and verified reporting",
      "Identifies potential misinformation patterns and logical inconsistencies",
      "Provides links to trusted sources (Reuters, BBC, AP, etc.)",
      "Returns credibility rating (LOW / MEDIUM / HIGH) with explanation",
    ],
  },
];

const principles = [
  {
    icon: ShieldCheck,
    title: "Transparency",
    description:
      "Every result comes with a detailed explanation of how the conclusion was reached.",
  },
  {
    icon: Cpu,
    title: "Multi-Model Analysis",
    description:
      "We use specialized AI models for each verification type to maximize accuracy.",
  },
  {
    icon: Layers,
    title: "Layered Verification",
    description:
      "Multiple signals are combined to produce a comprehensive credibility score.",
  },
  {
    icon: Zap,
    title: "Real-Time Processing",
    description:
      "Results are delivered in seconds using optimized inference infrastructure.",
  },
  {
    icon: Lock,
    title: "Privacy First",
    description:
      "Uploaded content is analyzed and discarded. We do not store your submissions on our servers.",
  },
];

export default function TransparencyPage() {
  return (
    <div className="min-h-screen dot-grid">
      <Navbar />

      <section className="pt-28 pb-16 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-16"
          >
            <h1 className="text-4xl md:text-5xl font-bold font-heading mb-4">
              How <span className="text-gradient">TruthLens</span> Works
            </h1>
            <p className="text-foreground/50 max-w-2xl mx-auto text-lg">
              We believe in full transparency. Here&apos;s exactly how our AI
              verification technology analyzes your content.
            </p>
          </motion.div>

          {/* Verification methods */}
          <div className="space-y-8 mb-20">
            {sections.map((section, i) => (
              <motion.div
                key={section.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="card p-6 md:p-8"
              >
                <div className="flex items-start gap-4 mb-4">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${section.color}15` }}
                  >
                    <section.icon
                      size={24}
                      style={{ color: section.color }}
                    />
                  </div>
                  <div>
                    <h2 className="text-xl font-semibold font-heading text-foreground/90">
                      {section.title}
                    </h2>
                    <p className="text-foreground/50 text-sm mt-1">
                      {section.description}
                    </p>
                  </div>
                </div>

                <ul className="space-y-2 ml-16">
                  {section.details.map((detail, j) => (
                    <motion.li
                      key={j}
                      initial={{ opacity: 0, x: -10 }}
                      whileInView={{ opacity: 1, x: 0 }}
                      viewport={{ once: true }}
                      transition={{ delay: i * 0.1 + j * 0.05 }}
                      className="flex items-start gap-2 text-sm text-foreground/60"
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                        style={{ backgroundColor: section.color }}
                      />
                      {detail}
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>

          {/* Principles */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-10"
          >
            <h2 className="text-3xl font-bold font-heading mb-3">
              Our <span className="text-gradient">Principles</span>
            </h2>
            <p className="text-foreground/40">
              What guides our approach to content verification.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-16">
            {principles.map((p, i) => (
              <motion.div
                key={p.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="card rounded-xl p-5 group hover:border-primary/20 transition-all"
              >
                <p.icon
                  className="text-primary mb-3 group-hover:text-accent transition-colors"
                  size={22}
                />
                <h3 className="font-semibold text-sm mb-1">{p.title}</h3>
                <p className="text-xs text-foreground/40 leading-relaxed">
                  {p.description}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Disclaimer */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="card rounded-xl p-6 text-center border-warning/20"
          >
            <p className="text-sm text-foreground/40 leading-relaxed">
              <strong className="text-warning">Important:</strong> TruthLens
              provides AI-powered analysis as a tool to assist in content
              verification. Results should be used as one factor in your
              assessment, not as definitive proof. Always cross-reference with
              multiple sources for critical decisions.
            </p>
          </motion.div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
