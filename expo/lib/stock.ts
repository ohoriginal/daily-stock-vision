// The same stock bands the computer version shows: green 100%, blue 70%, lilac 50%, orange below, red at the alert.
export type StockLevel = "full" | "good" | "mid" | "low" | "crit";

export function stockLevel(p: { stock: number; ideal: number; alertPct: number }): StockLevel {
  if (p.stock <= 0) return "crit";
  if (p.ideal <= 0) return "full";
  const pct = (p.stock / p.ideal) * 100;
  if (pct <= 15 || pct <= p.alertPct) return "crit";
  if (pct < 50) return "low";
  if (pct < 70) return "mid";
  if (pct < 100) return "good";
  return "full";
}

/** Share of the ideal stock on the shelf, 0 to 1; a product with no ideal set reads as full while it has stock. */
export function stockShare(p: { stock: number; ideal: number }): number {
  if (p.stock <= 0) return 0;
  if (p.ideal <= 0) return 1;
  return Math.min(1, p.stock / p.ideal);
}

export function needsRestock(p: { stock: number; ideal: number; alertPct: number }): boolean {
  const level = stockLevel(p);
  return level === "crit" || level === "low";
}

// Readable as text on the light and on the dark ground.
export const levelColors: Record<StockLevel, { light: string; dark: string }> = {
  full: { light: "#1a7f45", dark: "#5fd08a" },
  good: { light: "#1f6fc4", dark: "#6fb0f5" },
  mid: { light: "#7556c9", dark: "#b6a0f0" },
  low: { light: "#a85f0a", dark: "#f0a94f" },
  crit: { light: "#c62828", dark: "#ff7a70" },
};

export const levelNames: Record<StockLevel, string> = {
  full: "estoque cheio",
  good: "estoque bom",
  mid: "estoque médio",
  low: "estoque baixo",
  crit: "estoque crítico",
};
