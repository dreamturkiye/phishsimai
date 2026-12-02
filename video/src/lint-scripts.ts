// Guardrail gate for the video scripts. Fails (exit 1) if a script:
//   • names a real brand (reuses the product's own scanForRealBrands list), or
//   • is structurally invalid (missing narration, missing layout fields, dup id).
// Run in CI via `npm run video:lint`.
import { SCRIPTS } from "../scripts/tr/index.js";
import { scanForRealBrands } from "../../server/ai/_core/guardrails.js";
import type { Scene, VideoScript } from "./types.js";

function sceneText(s: Scene): string {
  const parts: string[] = [s.narration, s.caption ?? "", s.kicker ?? "", s.heading ?? "", s.subheading ?? "", s.statement ?? ""];
  for (const b of s.bullets ?? []) parts.push(b.text);
  for (const st of s.steps ?? []) parts.push(st.text);
  for (const c of s.columns ?? []) parts.push(c.title, ...c.items);
  if (s.email) parts.push(s.email.sender, s.email.subject, ...s.email.body, ...s.email.cues.flatMap((q) => [q.label, q.target]));
  return parts.join(" \n ");
}

function structuralErrors(s: VideoScript): string[] {
  const e: string[] = [];
  if (!s.id || !s.title || !s.topic || !s.category) e.push("missing top-level field (id/title/topic/category)");
  if (!s.scenes?.length) e.push("no scenes");
  for (const sc of s.scenes ?? []) {
    const where = `scene ${sc.id}`;
    if (!sc.narration?.trim()) e.push(`${where}: empty narration`);
    if (!(sc.seconds > 0)) e.push(`${where}: seconds must be > 0`);
    if (sc.layout === "email" && !sc.email) e.push(`${where}: email layout without email`);
    if (sc.layout === "compare" && !(sc.columns && sc.columns.length === 2)) e.push(`${where}: compare needs 2 columns`);
    if (sc.layout === "steps" && !sc.steps?.length) e.push(`${where}: steps layout without steps`);
    if (sc.layout === "bullets" && !sc.bullets?.length) e.push(`${where}: bullets layout without bullets`);
    if (sc.layout === "statement" && !sc.statement?.trim()) e.push(`${where}: statement layout without statement`);
  }
  return e;
}

function main(): void {
  let failed = false;
  const seen = new Set<string>();
  console.log(`── video script guardrail (${SCRIPTS.length} scripts) ──\n`);
  for (const s of SCRIPTS) {
    const errs: string[] = [];
    if (seen.has(s.id)) errs.push(`duplicate id: ${s.id}`);
    seen.add(s.id);
    errs.push(...structuralErrors(s));
    const brandHits = new Set<string>();
    for (const sc of s.scenes) for (const b of scanForRealBrands(sceneText(sc))) brandHits.add(b);
    if (brandHits.size) errs.push(`REAL BRAND(S): ${[...brandHits].join(", ")} — use an invented/lookalike brand`);
    if (errs.length) {
      failed = true;
      console.error(`✗ ${s.id}`);
      for (const er of errs) console.error(`    ${er}`);
    } else {
      console.log(`✓ ${s.id} — ${s.scenes.length} scenes, lookalike-safe`);
    }
  }
  if (failed) {
    console.error("\nvideo:lint FAILED");
    process.exit(1);
  }
  console.log("\nvideo:lint OK");
}

main();
