// Pluggable narration step.
//
// If ELEVENLABS_API_KEY is present, synthesize one Turkish MP3 per scene via the SAME
// ElevenLabs integration the product uses (eleven_multilingual_v2 + ELEVENLABS_VOICE_ID_TR,
// xi-api-key header) and return the file paths so the renderer can mux them.
//
// If the key is absent (or the host is unreachable), synthesize NOTHING. We never fabricate
// audio. Instead we emit, per script, a narration manifest (text + SSML) so the voiced render
// can be produced later/elsewhere with the key, and the video renders silent.
import { promises as fs } from "node:fs";
import path from "node:path";
import type { VideoScript, Scene } from "./types.js";

const API = "https://api.elevenlabs.io/v1/text-to-speech";
const MODEL = "eleven_multilingual_v2";
// Same default generic voice id used elsewhere in the repo; TR override from env.
const DEFAULT_VOICE = "cgSgspJ2msm6clMCkdW9";

export function hasTtsKey(): boolean {
  return !!process.env.ELEVENLABS_API_KEY;
}

export function voiceId(): string {
  return process.env.ELEVENLABS_VOICE_ID_TR || DEFAULT_VOICE;
}

/** Minimal SSML wrapper around a narration line (used by the server-side voiced render). */
export function toSsml(scene: Scene): string {
  if (scene.ssml) return scene.ssml;
  const body = scene.narration
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    // a short breath after sentence enders reads more naturally
    .replace(/([.!?])\s+/g, '$1<break time="320ms"/> ');
  return `<speak><prosody rate="96%">${body}</prosody></speak>`;
}

export interface NarrationResult {
  /** Per-scene MP3 absolute paths, or null where audio was not produced. */
  audio: (string | null)[];
  voiced: boolean;
  note: string;
}

async function synthScene(text: string, outFile: string, apiKey: string): Promise<boolean> {
  const r = await fetch(`${API}/${voiceId()}`, {
    method: "POST",
    headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      text,
      model_id: MODEL,
      voice_settings: { stability: 0.5, similarity_boost: 0.75, style: 0.0, use_speaker_boost: true },
    }),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}`);
  const buf = Buffer.from(await r.arrayBuffer());
  await fs.writeFile(outFile, buf);
  return true;
}

/**
 * Produce narration for a script. Always writes the narration/SSML sidecar. Produces MP3s only
 * when the key is present AND reachable; on any network failure it degrades to silent + sidecar
 * rather than aborting the render.
 */
export async function narrate(script: VideoScript, outDir: string): Promise<NarrationResult> {
  const audioDir = path.join(outDir, "audio");
  await fs.mkdir(audioDir, { recursive: true });

  // Sidecar for the voiced render (text + SSML), committed-safe (no secrets).
  const sidecar = {
    id: script.id,
    title: script.title,
    model: MODEL,
    voiceEnv: "ELEVENLABS_VOICE_ID_TR",
    scenes: script.scenes.map((s, i) => ({
      index: i,
      id: s.id,
      narration: s.narration,
      ssml: toSsml(s),
    })),
  };
  await fs.writeFile(path.join(outDir, "narration.json"), JSON.stringify(sidecar, null, 2));

  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    return {
      audio: script.scenes.map(() => null),
      voiced: false,
      note: "ELEVENLABS_API_KEY not set — rendered silent; narration.json emitted for the voiced render.",
    };
  }

  const audio: (string | null)[] = [];
  try {
    for (let i = 0; i < script.scenes.length; i++) {
      const s = script.scenes[i];
      const out = path.join(audioDir, `scene-${String(i + 1).padStart(2, "0")}.mp3`);
      await synthScene(s.narration, out, apiKey);
      audio.push(out);
    }
    return { audio, voiced: true, note: `Voiced with ElevenLabs ${MODEL} (voice ${voiceId()}).` };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return {
      audio: script.scenes.map(() => null),
      voiced: false,
      note: `ElevenLabs unreachable (${msg}) — rendered silent; narration.json emitted for the voiced render.`,
    };
  }
}
