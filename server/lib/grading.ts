// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3-GRADING-01 — the single A–F grade mapping, used across analytics, reports,
//  certificates and the read API so one definition can never drift from another.
//
//  TWO DIRECTIONS, DELIBERATELY SEPARATE:
//    • gradeFromScore(score)  — PERFORMANCE (exam/training): higher is better → A for a high score.
//    • gradeFromRisk(risk)    — RISK (human-risk 0–100): lower is better → A for low risk.
//  Both return a letter in A|B|C|D|F. A helper returns a label + accent colour for UI/PDF.
// ─────────────────────────────────────────────────────────────────────────────

export type Grade = "A" | "B" | "C" | "D" | "F";

/** Performance grade: 90+ A, 80+ B, 70+ C, 60+ D, else F. (Standard academic banding.) */
export function gradeFromScore(score: number): Grade {
  const s = Number.isFinite(score) ? score : 0;
  if (s >= 90) return "A";
  if (s >= 80) return "B";
  if (s >= 70) return "C";
  if (s >= 60) return "D";
  return "F";
}

/** Risk grade: ≤20 A, ≤40 B, ≤60 C, ≤80 D, else F. (Lower human-risk → better grade.) */
export function gradeFromRisk(risk: number): Grade {
  const r = Number.isFinite(risk) ? risk : 100;
  if (r <= 20) return "A";
  if (r <= 40) return "B";
  if (r <= 60) return "C";
  if (r <= 80) return "D";
  return "F";
}

const ACCENT: Record<Grade, string> = {
  A: "#16a34a", // green
  B: "#65a30d", // lime
  C: "#d97706", // amber
  D: "#ea580c", // orange
  F: "#dc2626", // red
};
const LABEL_EN: Record<Grade, string> = { A: "Excellent", B: "Good", C: "Fair", D: "Needs work", F: "At risk" };
const LABEL_TR: Record<Grade, string> = { A: "Çok iyi", B: "İyi", C: "Orta", D: "Geliştirilmeli", F: "Riskli" };

export function gradeAccent(g: Grade): string { return ACCENT[g]; }
export function gradeLabel(g: Grade, lang: "en" | "tr"): string { return (lang === "tr" ? LABEL_TR : LABEL_EN)[g]; }
