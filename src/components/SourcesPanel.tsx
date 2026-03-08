"use client";

import { motion } from "framer-motion";
import { ExternalLink, Shield, ShieldCheck, ShieldAlert } from "lucide-react";

interface Source {
  title: string;
  url: string;
}

export default function SourcesPanel({ sources }: { sources: Source[] }) {
  const getSourceIcon = (url: string) => {
    if (url.includes("reuters") || url.includes("apnews") || url.includes("bbc"))
      return ShieldCheck;
    if (url.includes("wikipedia") || url.includes("snopes"))
      return Shield;
    return ShieldAlert;
  };

  const getSourceColor = (url: string) => {
    if (url.includes("reuters") || url.includes("apnews") || url.includes("bbc"))
      return "text-success";
    if (url.includes("wikipedia") || url.includes("snopes"))
      return "text-accent";
    return "text-foreground/50";
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.4 }}
      className="card p-6"
    >
      <h3 className="text-lg font-semibold font-heading mb-4 text-foreground/80">
        Verified Sources
      </h3>
      <div className="space-y-3">
        {sources.map((source, i) => {
          const Icon = getSourceIcon(source.url);
          const color = getSourceColor(source.url);
          return (
            <motion.a
              key={i}
              href={source.url}
              target="_blank"
              rel="noopener noreferrer"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + i * 0.1 }}
              className="flex items-center gap-3 p-3 rounded-xl bg-surface-light/50 border border-border hover:border-primary/30 transition-all group"
            >
              <Icon className={`${color} shrink-0`} size={20} />
              <span className="flex-1 text-sm text-foreground/80 group-hover:text-foreground transition-colors truncate">
                {source.title}
              </span>
              <ExternalLink
                className="text-foreground/30 group-hover:text-primary transition-colors shrink-0"
                size={16}
              />
            </motion.a>
          );
        })}
      </div>
    </motion.div>
  );
}
