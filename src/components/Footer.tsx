"use client";

import { Shield } from "lucide-react";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface/50 py-12 px-4 mt-20">
      <div className="max-w-5xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-2">
          <Shield className="text-primary" size={18} />
          <span className="font-bold font-heading text-foreground/80">
            TruthLens
          </span>
        </div>
        <div className="flex items-center gap-6 text-sm text-foreground/40">
          <Link href="/" className="hover:text-foreground/70 transition-colors">
            Verify
          </Link>
          <Link
            href="/history"
            className="hover:text-foreground/70 transition-colors"
          >
            History
          </Link>
          <Link
            href="/transparency"
            className="hover:text-foreground/70 transition-colors"
          >
            Transparency
          </Link>
        </div>
        <p className="text-xs text-foreground/30">
          &copy; {new Date().getFullYear()} TruthLens. Fighting misinformation
          with AI.
        </p>
      </div>
    </footer>
  );
}
