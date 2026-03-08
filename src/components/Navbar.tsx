"use client";

import { motion } from "framer-motion";
import { Shield, Menu, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function Navbar() {
  const [open, setOpen] = useState(false);

  return (
    <motion.nav
      initial={{ opacity: 0, y: -20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border"
    >
      <div className="max-w-6xl mx-auto flex items-center justify-between px-6 py-3.5">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center transition-colors group-hover:bg-primary/20">
            <Shield className="text-primary" size={18} />
          </div>
          <span className="text-lg font-bold font-heading text-foreground">
            TruthLens
          </span>
        </Link>

        {/* Desktop links */}
        <div className="hidden md:flex items-center gap-1">
          <Link
            href="/"
            className="px-3.5 py-2 rounded-lg text-sm text-foreground/50 hover:text-foreground hover:bg-surface-light/50 transition-all"
          >
            Verify
          </Link>
          <Link
            href="/history"
            className="px-3.5 py-2 rounded-lg text-sm text-foreground/50 hover:text-foreground hover:bg-surface-light/50 transition-all"
          >
            History
          </Link>
          <Link
            href="/transparency"
            className="px-3.5 py-2 rounded-lg text-sm text-foreground/50 hover:text-foreground hover:bg-surface-light/50 transition-all"
          >
            How It Works
          </Link>
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setOpen(!open)}
          className="md:hidden p-2 rounded-lg text-foreground/50 hover:bg-surface-light/50 transition-colors"
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          className="md:hidden bg-background/95 backdrop-blur-xl border-t border-border"
        >
          <div className="flex flex-col gap-1 p-3 text-sm">
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="py-2.5 px-3 rounded-lg text-foreground/50 hover:text-foreground hover:bg-surface-light/50 transition-all"
            >
              Verify
            </Link>
            <Link
              href="/history"
              onClick={() => setOpen(false)}
              className="py-2.5 px-3 rounded-lg text-foreground/50 hover:text-foreground hover:bg-surface-light/50 transition-all"
            >
              History
            </Link>
            <Link
              href="/transparency"
              onClick={() => setOpen(false)}
              className="py-2.5 px-3 rounded-lg text-foreground/50 hover:text-foreground hover:bg-surface-light/50 transition-all"
            >
              How It Works
            </Link>
          </div>
        </motion.div>
      )}
    </motion.nav>
  );
}
