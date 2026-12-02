// CLI: render one script, several, or all.
//
//   npm run video:render -- <scriptId>      render one (e.g. 01-oltalama-tanima)
//   npm run video:render -- all             render every script
//   npm run video:render -- <id> --png-only rasterize scenes to PNG only (no ffmpeg/video)
//
// Env: ELEVENLABS_API_KEY + ELEVENLABS_VOICE_ID_TR → voiced render. Absent → silent + sidecar.
import { SCRIPTS, getScript } from "../scripts/tr/index.js";
import { renderScript } from "./render.js";
import { renderSceneSvg } from "./scenes.js";
import { narrate } from "./tts.js";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const VIDEO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

async function pngOnly(id: string): Promise<void> {
  const script = getScript(id);
  if (!script) throw new Error(`unknown script: ${id}`);
  const outDir = path.join(VIDEO_ROOT, "out", script.id, "frames");
  await fs.mkdir(outDir, { recursive: true });
  const { execFile } = await import("node:child_process");
  const { promisify } = await import("node:util");
  const run = promisify(execFile);
  const cacheDir = path.join(VIDEO_ROOT, "out", ".fccache");
  await fs.mkdir(cacheDir, { recursive: true });
  const conf = path.join(VIDEO_ROOT, "out", "fonts.conf");
  await fs.writeFile(conf, `<?xml version="1.0"?><!DOCTYPE fontconfig SYSTEM "fonts.dtd"><fontconfig><dir>${path.join(VIDEO_ROOT, "assets", "fonts")}</dir><cachedir>${cacheDir}</cachedir><config></config></fontconfig>`);
  const env = { ...process.env, FONTCONFIG_FILE: conf };
  for (let i = 0; i < script.scenes.length; i++) {
    const n = String(i + 1).padStart(2, "0");
    const svg = path.join(outDir, `scene-${n}.svg`);
    const png = path.join(outDir, `scene-${n}.png`);
    await fs.writeFile(svg, renderSceneSvg(script.scenes[i], script, i, script.scenes.length));
    await run("rsvg-convert", ["-w", "1920", "-h", "1080", svg, "-o", png], { env });
  }
  // Always write the narration sidecar too.
  await narrate(script, path.join(VIDEO_ROOT, "out", script.id));
  console.log(`PNG frames → ${outDir}`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const target = args[0];
  if (!target) {
    console.error("usage: video:render -- <scriptId|all> [--png-only]");
    console.error("scripts:\n  " + SCRIPTS.map((s) => s.id).join("\n  "));
    process.exit(1);
  }
  if (args.includes("--png-only")) {
    await pngOnly(target);
    return;
  }
  const list = target === "all" ? SCRIPTS : [getScript(target)].filter(Boolean);
  if (!list.length) {
    console.error(`unknown script: ${target}`);
    process.exit(1);
  }
  const results = [];
  for (const s of list) {
    console.log(`▶ rendering ${s!.id} …`);
    const r = await renderScript(s!);
    console.log(`✓ ${r.id} → ${path.relative(process.cwd(), r.mp4)}  ${r.width}×${r.height}  ${r.durationSec}s  ${r.voiced ? "VOICED" : "silent"}`);
    console.log(`  ${r.note}`);
    results.push(r);
  }
  const voiced = results.filter((r) => r.voiced).length;
  console.log(`\nDone: ${results.length} video(s), ${voiced} voiced, ${results.length - voiced} silent.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.stack : e);
  process.exit(1);
});
