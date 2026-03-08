"use client";

import { useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Upload,
  FileText,
  Newspaper,
  Sparkles,
  X,
  Image as ImageIcon,
  Link,
  AlertTriangle,
} from "lucide-react";

export type InputType = "image" | "text" | "news" | null;

const IMAGE_SIZE_LIMIT = 5 * 1024 * 1024; // 5MB

interface VerificationPanelProps {
  onAnalyze: (data: { type: InputType; content: string; file?: File; largeImage?: boolean }) => void;
  isAnalyzing: boolean;
}

export default function VerificationPanel({
  onAnalyze,
  isAnalyzing,
}: VerificationPanelProps) {
  const [activeTab, setActiveTab] = useState<"image" | "text" | "news">("image");
  const [textContent, setTextContent] = useState("");
  const [newsUrl, setNewsUrl] = useState("");
  const [newsClaim, setNewsClaim] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [showLargeWarning, setShowLargeWarning] = useState(false);

  const isLargeImage = imageFile ? imageFile.size > IMAGE_SIZE_LIMIT : false;

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file && file.type.startsWith("image/")) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  }, []);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => setImagePreview(ev.target?.result as string);
      reader.readAsDataURL(file);
    }
  };

  const clearImage = () => {
    setImageFile(null);
    setImagePreview(null);
    setShowLargeWarning(false);
  };

  const handleAnalyze = () => {
    if (activeTab === "image" && imageFile) {
      // If image is too big and user hasn't acknowledged the warning yet
      if (isLargeImage && !showLargeWarning) {
        setShowLargeWarning(true);
        return;
      }
      const reader = new FileReader();
      reader.onload = (ev) => {
        onAnalyze({
          type: "image",
          content: ev.target?.result as string,
          file: imageFile,
          largeImage: isLargeImage,
        });
        setShowLargeWarning(false);
      };
      reader.readAsDataURL(imageFile);
    } else if (activeTab === "text" && textContent.trim()) {
      onAnalyze({ type: "text", content: textContent });
    } else if (activeTab === "news" && (newsUrl.trim() || newsClaim.trim())) {
      onAnalyze({ type: "news", content: newsUrl.trim() || newsClaim.trim() });
    }
  };

  const canAnalyze =
    (activeTab === "image" && imageFile) ||
    (activeTab === "text" && textContent.trim()) ||
    (activeTab === "news" && (newsUrl.trim() || newsClaim.trim()));

  const tabs = [
    { id: "image" as const, icon: ImageIcon, label: "Image" },
    { id: "text" as const, icon: FileText, label: "Text" },
    { id: "news" as const, icon: Newspaper, label: "News" },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: 0.3 }}
      className="w-full max-w-3xl mx-auto"
    >
      <div className="card-raised p-6 relative overflow-hidden">
        {/* Scanning effect overlay */}
        <AnimatePresence>
          {isAnalyzing && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-10 pointer-events-none"
            >
              <div className="absolute inset-0 bg-primary/5" />
              <div className="scan-line absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-accent to-transparent opacity-60" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab selectors */}
        <div className="flex gap-2 mb-5">
          {tabs.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-300 cursor-pointer ${
                activeTab === id
                  ? "bg-primary/10 text-primary border border-primary/20"
                  : "bg-surface-light/30 text-foreground/50 border border-transparent hover:border-border hover:text-foreground"
              }`}
            >
              <Icon size={16} />
              {label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <AnimatePresence mode="wait">
          {/* IMAGE TAB */}
          {activeTab === "image" && (
            <motion.div
              key="tab-image"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
            >
              {imagePreview ? (
                <>
                  <div className="relative mb-4 rounded-xl overflow-hidden border border-border">
                    <img
                      src={imagePreview}
                      alt="Preview"
                      className="w-full max-h-64 object-contain bg-surface"
                    />
                    <button
                      onClick={clearImage}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-surface/80 hover:bg-danger/20 text-foreground/60 hover:text-danger transition-colors"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {/* Large image warning */}
                  <AnimatePresence>
                    {showLargeWarning && isLargeImage && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mb-4 rounded-xl border border-yellow-500/30 bg-yellow-500/5 p-4"
                      >
                        <div className="flex items-start gap-3">
                          <AlertTriangle className="text-yellow-400 shrink-0 mt-0.5" size={20} />
                          <div className="flex-1">
                            <p className="text-yellow-300 font-medium text-sm mb-1">
                              Image is too large ({(imageFile!.size / (1024 * 1024)).toFixed(1)} MB)
                            </p>
                            <p className="text-foreground/50 text-xs mb-3">
                              Large images use a lighter analysis model and results may not be as accurate. For best results, choose a smaller image (under 5 MB).
                            </p>
                            <div className="flex gap-2">
                              <button
                                onClick={clearImage}
                                className="px-4 py-1.5 rounded-lg text-xs font-medium bg-surface-light border border-border text-foreground/70 hover:border-primary/30 hover:text-foreground transition-colors cursor-pointer"
                              >
                                Choose Another Image
                              </button>
                              <button
                                onClick={handleAnalyze}
                                className="px-4 py-1.5 rounded-lg text-xs font-medium bg-yellow-500/10 border border-yellow-500/30 text-yellow-300 hover:bg-yellow-500/20 transition-colors cursor-pointer"
                              >
                                Continue Anyway
                              </button>
                            </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              ) : (
                <div
                  onDrop={handleDrop}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  className={`border-2 border-dashed rounded-xl p-10 text-center transition-all duration-300 ${
                    isDragOver
                      ? "border-accent bg-accent/5"
                      : "border-border hover:border-primary/40"
                  }`}
                >
                  <Upload
                    className={`mx-auto mb-3 ${
                      isDragOver ? "text-accent" : "text-foreground/40"
                    }`}
                    size={36}
                  />
                  <p className="text-foreground/60 mb-1">
                    Drag & drop an image here
                  </p>
                  <p className="text-foreground/30 text-sm mb-4">
                    Supports JPG, PNG, WEBP
                  </p>
                  <label className="inline-block px-5 py-2.5 rounded-lg bg-primary/10 text-primary text-sm font-medium cursor-pointer hover:bg-primary/20 transition-colors border border-primary/20">
                    Browse Files
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleFileSelect}
                    />
                  </label>
                </div>
              )}
            </motion.div>
          )}

          {/* TEXT TAB */}
          {activeTab === "text" && (
            <motion.div
              key="tab-text"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
            >
              <textarea
                value={textContent}
                onChange={(e) => setTextContent(e.target.value)}
                placeholder="Paste the text you want to analyze for AI generation..."
                rows={6}
                className="w-full bg-surface-light/50 border border-border rounded-xl p-4 text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 resize-none transition-all"
              />
              <p className="text-foreground/30 text-xs mt-1.5 ml-1">
                Paste any text — articles, essays, social media posts — to check if it was AI-generated.
              </p>
            </motion.div>
          )}

          {/* NEWS TAB */}
          {activeTab === "news" && (
            <motion.div
              key="tab-news"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="relative mb-3">
                <div className="absolute left-4 top-3.5 text-foreground/30">
                  <Link size={16} />
                </div>
                <input
                  type="text"
                  value={newsUrl}
                  onChange={(e) => setNewsUrl(e.target.value)}
                  placeholder="Paste a news link or article URL..."
                  className="w-full bg-surface-light/50 border border-border rounded-xl py-3 pl-11 pr-4 text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
                />
              </div>
              <div className="flex items-center gap-3 mb-3">
                <div className="flex-1 h-px bg-border" />
                <span className="text-foreground/20 text-xs uppercase tracking-wider">or</span>
                <div className="flex-1 h-px bg-border" />
              </div>
              <textarea
                value={newsClaim}
                onChange={(e) => setNewsClaim(e.target.value)}
                placeholder="Type or paste a news headline or claim to fact-check..."
                rows={4}
                className="w-full bg-surface-light/50 border border-border rounded-xl p-4 text-foreground placeholder:text-foreground/30 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 resize-none transition-all"
              />
              <p className="text-foreground/30 text-xs mt-1.5 ml-1">
                Enter a URL, headline, or claim — we&apos;ll cross-reference it with trusted journalism sources.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Active mode indicator */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2 mt-4 text-xs text-foreground/40"
        >
          <div
            className={`w-2 h-2 rounded-full ${
              activeTab === "image"
                ? "bg-accent"
                : activeTab === "text"
                ? "bg-primary"
                : "bg-yellow-400"
            }`}
          />
          Mode:{" "}
          {activeTab === "image"
            ? "Image Verification"
            : activeTab === "text"
            ? "AI Text Detection"
            : "Fake News Check"}
        </motion.div>

        {/* Analyze button — hidden when large image warning is showing */}
        {!(showLargeWarning && isLargeImage) && (
        <motion.button
          whileHover={canAnalyze ? { scale: 1.02 } : {}}
          whileTap={canAnalyze ? { scale: 0.98 } : {}}
          onClick={handleAnalyze}
          disabled={!canAnalyze || isAnalyzing}
          className={`w-full mt-5 py-3.5 rounded-xl font-semibold text-base flex items-center justify-center gap-2 transition-all duration-300 cursor-pointer ${
            canAnalyze && !isAnalyzing
              ? "bg-primary text-white hover:bg-primary/90 shadow-sm"
              : "bg-surface-light text-foreground/30 cursor-not-allowed"
          }`}
        >
          {isAnalyzing ? (
            <>
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
              >
                <Sparkles size={18} />
              </motion.div>
              Analyzing...
            </>
          ) : (
            <>
              <Sparkles size={18} />
              Analyze
            </>
          )}
        </motion.button>
        )}
      </div>
    </motion.div>
  );
}
