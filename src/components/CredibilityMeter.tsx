"use client";

import { motion } from "framer-motion";

interface CredibilityMeterProps {
  score: number;
  label: string;
  size?: "sm" | "lg";
}

export default function CredibilityMeter({
  score,
  label,
  size = "lg",
}: CredibilityMeterProps) {
  const getColor = (s: number) => {
    if (s <= 35) return { color: "#22C55E", label: "Likely Authentic" };
    if (s <= 65) return { color: "#FBBF24", label: "Uncertain" };
    return { color: "#FF4D6D", label: "Likely AI / Misinfo" };
  };

  const { color, label: statusLabel } = getColor(score);
  const circumference = 2 * Math.PI * (size === "lg" ? 70 : 40);
  const dashOffset = circumference - (score / 100) * circumference;
  const r = size === "lg" ? 70 : 40;
  const svgSize = size === "lg" ? 180 : 110;
  const cx = svgSize / 2;

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative">
        <svg
          width={svgSize}
          height={svgSize}
          viewBox={`0 0 ${svgSize} ${svgSize}`}
          className="-rotate-90"
        >
          <circle
            cx={cx}
            cy={cx}
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.05)"
            strokeWidth={size === "lg" ? 10 : 6}
          />
          <motion.circle
            cx={cx}
            cy={cx}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={size === "lg" ? 10 : 6}
            strokeLinecap="round"
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: dashOffset }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            style={{
              filter: `drop-shadow(0 0 8px ${color}50)`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className={`font-bold ${
              size === "lg" ? "text-3xl" : "text-xl"
            }`}
            style={{ color }}
          >
            {score}%
          </motion.span>
        </div>
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-foreground/80">{label}</p>
        <p className="text-xs mt-0.5" style={{ color }}>
          {statusLabel}
        </p>
      </div>
    </div>
  );
}
