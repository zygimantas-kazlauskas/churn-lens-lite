import type { RiskBand } from "./types";

/**
 * Risk-band model. Mirrors ml/train.py risk_band() and
 * predictions.json -> meta.riskBands:
 *   Low [0, 0.3)   Medium [0.3, 0.6]   High (0.6, 1]
 * A probability of exactly 0.6 falls in Medium.
 */
export function riskBand(probability: number): RiskBand {
  if (probability < 0.3) return "low";
  if (probability <= 0.6) return "medium";
  return "high";
}

/** Segment cards / filters render in this order — most urgent first. */
export const RISK_ORDER: RiskBand[] = ["high", "medium", "low"];

export interface RiskBandMeta {
  label: string;
  /** One-line interpretation, from docs/methodology.md. */
  interpretation: string;
  /** Recommended retention action shown on the segment card. */
  recommendation: string;
  /** Badge fill — traffic-light palette. */
  badgeClass: string;
  /** Solid accent dot / bar fill. */
  dotClass: string;
  /** Card left-border accent. */
  borderClass: string;
  /** Hex color for Recharts. */
  color: string;
}

export const RISK_META: Record<RiskBand, RiskBandMeta> = {
  low: {
    label: "Low",
    interpretation: "Stable",
    recommendation: "Monitor; no action needed.",
    badgeClass: "bg-emerald-100 text-emerald-800 border-emerald-200",
    dotClass: "bg-emerald-500",
    borderClass: "border-l-emerald-500",
    color: "#10b981",
  },
  medium: {
    label: "Medium",
    interpretation: "Watch / nurture",
    recommendation: "Nurture; address service gaps before renewal.",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    dotClass: "bg-amber-500",
    borderClass: "border-l-amber-500",
    color: "#f59e0b",
  },
  high: {
    label: "High",
    interpretation: "Intervene",
    recommendation: "Prioritize outreach; offer a retention discount.",
    badgeClass: "bg-red-100 text-red-800 border-red-200",
    dotClass: "bg-red-500",
    borderClass: "border-l-red-500",
    color: "#ef4444",
  },
};
