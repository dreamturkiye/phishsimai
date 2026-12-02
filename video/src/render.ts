// Orchestrator: VideoScript → 1080p MP4.
//
//   script → [narration MP3 per scene]  (pluggable; silent if no key)
//          → SVG per scene → PNG (rsvg-convert, Concept A fonts)
//          → scene clip (ffmpeg: fade in/out, audio or silence)
//          → concat → <id>.mp4   (+ captions are burned into each PNG)
//
// Depends only on `rsvg-convert` (librsvg) and `ffmpeg`, which are present in the sandbox and
// trivially installable in CI. No headless browser required.
import { promises as fs } from "node:fs";
import { execFile } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderSceneSvg } from "./scenes.js";
import { narrate } from "./tts.js";
import { RENDER } from "./theme.js";
import type { VideoScript } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VIDEO_ROOT = path.resolve(__dirname, "..");
const FONTS_DIR = path.join(VIDEO_ROOT, "assets", "fonts");

function run(cmd: string, args: string[], env?: NodeJS.ProcessEnv): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(cmd, args, { env: env ?? process.env, maxBuffer: 1 << 26 }, (err, stdout, stderr) => {
      if (err) reject(new Error(`${cmd} failed: ${stderr || err.message}`));
      else resolve(stdout.toString());
    });
  });
}

/** Write a hermetic fontconfig pointing at the vendored Concept A fonts; return its env. */
async function fontEnv(workDir: string): Promise<NodeJS.ProcessEnv> {
  const cacheDir = path.join(workDir, ".fccache");
  await fs.mkdir(cacheDir, { recursive: true });
  const conf = path.join(workDir, "fonts.conf");
  await fs.writeFile(
    conf,
    `<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "fonts.dtd">
<fontconfig>
  <dir>${FONTS_DIR}</dir>
  <cachedir>${cacheDir}</cachedir>
  <config></config>
</fontconfig>
`,
  );
  return { ...process.env, FONTCONFIG_FILE: conf };
}

async function ffprobeDuration(file: string): Promise<number> {
  const out = await run("ffprobe", [
    "-v", "error", "-show_entries", "format=duration",
    "-of", "default=nk=1:nw=1", file,
  ]);
  const d = parseFloat(out.trim());
  return Number.isFinite(d) ? d : 0;
}

export interface RenderOptions {
  outRoot?: string;
  /** Override frames per second. */
  fps?: number;
  /** Quieter logs. */
  quiet?: boolean;
}

export interface RenderResult {
  id: string;
  mp4: string;
  durationSec: number;
  scenes: number;
  voiced: boolean;
  note: string;
  width: number;
  height: number;
}

export async function renderScript(script: VideoScript, opts: RenderOptions = {}): Promise<RenderResult> {
  const fps = opts.fps ?? RENDER.fps;
  const outRoot = opts.outRoot ?? path.join(VIDEO_ROOT, "out");
  const outDir = path.join(outRoot, script.id);
  const work = path.join(outDir, "work");
  await fs.rm(work, { recursive: true, force: true });
  await fs.mkdir(work, { recursive: true });
  const log = (m: string) => { if (!opts.quiet) console.log(`  [${script.id}] ${m}`); };

  const env = await fontEnv(work);
  const total = script.scenes.length;

  // 1. Narration (pluggable).
  log(`narration (${total} scenes)…`);
  const nar = await narrate(script, outDir);

  // 2. Per-scene: SVG → PNG → clip.
  const clips: string[] = [];
  let totalDur = 0;
  for (let i = 0; i < total; i++) {
    const scene = script.scenes[i];
    const n = String(i + 1).padStart(2, "0");
    const svgFile = path.join(work, `scene-${n}.svg`);
    const pngFile = path.join(work, `scene-${n}.png`);
    const clipFile = path.join(work, `clip-${n}.mp4`);

    await fs.writeFile(svgFile, renderSceneSvg(scene, script, i, total));
    await run("rsvg-convert", ["-w", "1920", "-h", "1080", svgFile, "-o", pngFile], env);

    const audio = nar.audio[i];
    let dur: number;
    if (audio) {
      const ad = await ffprobeDuration(audio);
      dur = Math.max(RENDER.minSceneSec, ad + RENDER.tailSec);
    } else {
      dur = Math.max(RENDER.minSceneSec, scene.seconds);
    }
    dur = Math.round(dur * 1000) / 1000;

    const fade = RENDER.fadeSec;
    const vf = `scale=1920:1080,format=yuv420p,fade=t=in:st=0:d=${fade},fade=t=out:st=${(dur - fade).toFixed(3)}:d=${fade}`;
    const args: string[] = ["-y", "-loglevel", "error", "-loop", "1", "-framerate", String(fps), "-t", String(dur), "-i", pngFile];
    if (audio) {
      args.push("-i", audio,
        "-filter_complex", `[0:v]${vf}[v];[1:a]apad[a]`,
        "-map", "[v]", "-map", "[a]");
    } else {
      args.push("-f", "lavfi", "-t", String(dur), "-i", "anullsrc=channel_layout=stereo:sample_rate=48000",
        "-filter_complex", `[0:v]${vf}[v]`,
        "-map", "[v]", "-map", "1:a");
    }
    args.push("-t", String(dur),
      "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", String(fps),
      "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2",
      "-movflags", "+faststart", clipFile);
    await run("ffmpeg", args, env);
    clips.push(clipFile);
    totalDur += dur;
    log(`scene ${n} ${scene.layout} ${dur.toFixed(1)}s${audio ? " +voice" : ""}`);
  }

  // 3. Concat.
  const listFile = path.join(work, "concat.txt");
  await fs.writeFile(listFile, clips.map((c) => `file '${c.replace(/'/g, "'\\''")}'`).join("\n") + "\n");
  const mp4 = path.join(outDir, `${script.id}.mp4`);
  try {
    await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile, "-c", "copy", "-movflags", "+faststart", mp4], env);
  } catch {
    // Fallback: re-encode concat if stream-copy rejected the join.
    await run("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", listFile,
      "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-ac", "2", "-movflags", "+faststart", mp4], env);
  }

  const probe = await run("ffprobe", ["-v", "error", "-select_streams", "v:0",
    "-show_entries", "stream=width,height", "-of", "csv=p=0:s=x", mp4], env);
  const [w, h] = probe.trim().split("x").map(Number);
  const finalDur = await ffprobeDuration(mp4);

  // Keep the final mp4, narration.json and (if produced) audio; drop the heavy work dir.
  await fs.rm(work, { recursive: true, force: true });

  const result: RenderResult = {
    id: script.id,
    mp4,
    durationSec: Math.round(finalDur * 10) / 10,
    scenes: total,
    voiced: nar.voiced,
    note: nar.note,
    width: w,
    height: h,
  };
  await fs.writeFile(path.join(outDir, "render.json"), JSON.stringify(result, null, 2));
  return result;
}
