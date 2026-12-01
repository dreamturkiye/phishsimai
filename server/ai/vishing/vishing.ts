// PS-AI-CORE-06 — Vishing (voice phishing) pipeline.
//
// generate script → synthesize voice via the EXISTING ElevenLabs integration →
// store audio. For AUTHORIZED internal security-awareness training only.
//
// SAFETY (hard scope):
//   • The voice is a GENERIC synthetic TTS voice. We NEVER clone a real named
//     individual's voice or face, and never produce a deepfake of a real person.
//   • The caller persona is a fictional, lookalike-brand persona (guardrail enforced).
//   • No generic synthetic *video* pipeline exists in this repo, so video is SKIPPED
//     (recorded in docs/OPEN-COMMITMENTS.md). Audio only.
//   • Sending a vishing simulation stays gated by the existing consent controls
//     (enrolled target + verified domain) on the campaign path — this module only
//     produces the script/audio asset.
import { and, eq } from "drizzle-orm";
import { getDb } from "../../db";
import { vishingSimulations, type VishingSimulation } from "../../../drizzle/aiSchema";
import { ensureAiCoreTables } from "../_core/ensure";
import { completeJson, systemPreamble, type CoreAiContext } from "../_core/context";
import { assertLookalikeOnly, vishingGuardrailRules } from "../_core/guardrails";
import { storagePut } from "../../storage";

// Generic synthetic voices (the same account voices used elsewhere in the product). A Turkish
// request uses the multilingual model so Turkish is pronounced correctly; a TR-native voice id is
// read from env when provisioned. Never a guessed/cloned id.
const DEFAULT_VOICE = "cgSgspJ2msm6clMCkdW9";
const TR_VOICE = process.env.ELEVENLABS_VOICE_ID_TR || DEFAULT_VOICE;

export interface VishingScriptRequest {
  orgId: number;
  context: CoreAiContext;
  scenario: string;
  campaignId?: number;
  targetId?: number;
  createdByUserId?: number;
}

interface RawScript {
  scriptText?: unknown;
  callerPretext?: unknown;
}

/** Generate a vishing script (no audio yet) and store it as status 'script_ready'. */
export async function generateVishingScript(req: VishingScriptRequest): Promise<VishingSimulation | null> {
  const { context: ctx } = req;
  const tr = ctx.language === "tr";

  const system = [
    systemPreamble(ctx),
    vishingGuardrailRules(ctx.language),
    "",
    tr
      ? "Yetkili bir iç eğitim için kısa bir sesli-phishing (vishing) arama senaryosu yaz. Jenerik, sentetik bir sesle okunacak. 60–90 saniye."
      : "Write a short voice-phishing (vishing) call script for authorized internal training, read by a GENERIC synthetic voice. 60–90 seconds.",
    "Return ONLY a JSON object with keys:",
    '  "callerPretext" : the fictional caller persona (e.g. "help-desk agent from the lookalike vendor")',
    '  "scriptText"    : the spoken script',
  ].join("\n");

  try {
    await ensureAiCoreTables();
    const { data } = await completeJson<RawScript>({
      system,
      user: `${tr ? "Senaryo" : "Scenario"}: ${req.scenario.trim().slice(0, 600)}`,
      maxTokens: 900,
      temperature: 0.6,
    });

    const scriptText = typeof data.scriptText === "string" && data.scriptText.trim() ? data.scriptText.trim() : "";
    const callerPretext = typeof data.callerPretext === "string" ? data.callerPretext.trim().slice(0, 250) : null;
    if (!scriptText) throw new Error("Vishing script generation returned empty");

    // GUARDRAIL: no real brand, no real person reference.
    assertLookalikeOnly(scriptText, callerPretext, req.scenario);

    const db = await getDb();
    if (!db) return null;
    const [row] = await db
      .insert(vishingSimulations)
      .values({
        orgId: req.orgId,
        campaignId: req.campaignId ?? null,
        targetId: req.targetId ?? null,
        language: ctx.language,
        scenario: req.scenario.trim().slice(0, 2000),
        scriptText,
        callerPretext,
        voiceId: ctx.language === "tr" ? TR_VOICE : DEFAULT_VOICE,
        synthProvider: "elevenlabs",
        status: "script_ready",
        createdByUserId: req.createdByUserId ?? null,
      })
      .returning();
    return row ?? null;
  } catch (e) {
    console.warn("[ai-vishing] generateVishingScript:", e instanceof Error ? e.message : e);
    return null;
  }
}

export interface SynthResult {
  ok: boolean;
  audio?: Buffer;
  mime: string;
  audioUrl?: string | null;
  error?: string;
}

/**
 * Synthesize audio for a stored vishing simulation via the existing ElevenLabs integration.
 * Returns the audio buffer (for the endpoint to stream) and, when Vercel Blob is configured,
 * persists it and records audioUrl/status on the row. Generic synthetic voice only.
 */
export async function synthesizeVishingAudio(orgId: number, vishingId: number): Promise<SynthResult> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return { ok: false, mime: "audio/mpeg", error: "ElevenLabs not configured" };
  try {
    const db = await getDb();
    if (!db) return { ok: false, mime: "audio/mpeg", error: "DB unavailable" };
    const [row] = await db
      .select()
      .from(vishingSimulations)
      .where(and(eq(vishingSimulations.orgId, orgId), eq(vishingSimulations.id, vishingId)))
      .limit(1);
    if (!row) return { ok: false, mime: "audio/mpeg", error: "Vishing simulation not found" };

    const isTr = row.language === "tr";
    const voiceId = row.voiceId || (isTr ? TR_VOICE : DEFAULT_VOICE);
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
      method: "POST",
      headers: { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
      body: JSON.stringify({
        text: row.scriptText.slice(0, 2500),
        model_id: isTr ? "eleven_multilingual_v2" : "eleven_turbo_v2_5",
        voice_settings: { stability: 0.5, similarity_boost: 0.75 },
      }),
    });
    if (!r.ok) {
      await db.update(vishingSimulations).set({ status: "failed" }).where(eq(vishingSimulations.id, vishingId));
      return { ok: false, mime: "audio/mpeg", error: `ElevenLabs ${r.status}` };
    }
    const audio = Buffer.from(await r.arrayBuffer());
    // ~ estimate: eleven_turbo ≈ 150 wpm; rough duration from word count.
    const words = row.scriptText.split(/\s+/).filter(Boolean).length;
    const durationSeconds = Math.max(10, Math.round((words / 150) * 60));

    let audioUrl: string | null = null;
    let audioStorageKey: string | null = null;
    try {
      const uploaded = await storagePut(`vishing/${orgId}/${vishingId}.mp3`, audio, "audio/mpeg");
      audioUrl = uploaded.url || null;
      audioStorageKey = uploaded.key || null;
    } catch (e) {
      console.warn("[ai-vishing] blob store (non-fatal):", e instanceof Error ? e.message : e);
    }

    await db
      .update(vishingSimulations)
      .set({ status: "audio_ready", durationSeconds, audioUrl, audioStorageKey })
      .where(eq(vishingSimulations.id, vishingId));

    return { ok: true, audio, mime: "audio/mpeg", audioUrl };
  } catch (e) {
    return { ok: false, mime: "audio/mpeg", error: e instanceof Error ? e.message : "synth failed" };
  }
}

export async function getVishingSimulations(orgId: number): Promise<VishingSimulation[]> {
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return [];
    return db.select().from(vishingSimulations).where(eq(vishingSimulations.orgId, orgId));
  } catch {
    return [];
  }
}
