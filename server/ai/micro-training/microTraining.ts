// PS-AI-CORE-04 — Instant Personalized Micro-Training.
//
// Triggered the moment a target clicks a simulation link or submits on the fake
// landing page. Generates a 60–90 second module explaining the EXACT cues they
// missed, in the target's language. Stored in micro_training_moments. Reading the
// simulation's own cues (sender, subject, lookalike domain) means the lesson is
// about the email they actually fell for, not a generic tip sheet.
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../db";
import { microTrainingMoments, type MicroTrainingMoment } from "../../../drizzle/aiSchema";
import { ensureAiCoreTables } from "../_core/ensure";
import { completeJson, systemPreamble, type CoreAiContext } from "../_core/context";

export interface MicroTrainingRequest {
  orgId: number;
  targetId: number;
  campaignResultId?: number;
  trigger: "click" | "credential_submit";
  context: CoreAiContext;
  /** What the simulation looked like, so the lesson names the real cues. */
  simulation?: { senderName?: string; subject?: string; lookalikeDomain?: string; attackType?: string };
  /** Optional pre-identified cues; the model fills these in if omitted. */
  cuesMissed?: string[];
}

interface RawModule {
  title?: unknown;
  bodyMarkdown?: unknown;
  cuesMissed?: unknown;
  estimatedSeconds?: unknown;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export async function generateMicroTraining(req: MicroTrainingRequest): Promise<MicroTrainingMoment | null> {
  const { context: ctx } = req;
  const tr = ctx.language === "tr";

  const triggerText = req.trigger === "credential_submit"
    ? (tr ? "sahte giriş sayfasına kimlik bilgisi girdi" : "submitted credentials on the fake login page")
    : (tr ? "simülasyon bağlantısına tıkladı" : "clicked the simulation link");

  const sim = req.simulation ?? {};
  const simDesc = [
    sim.senderName ? `${tr ? "Gönderen" : "Sender"}: ${sim.senderName}` : "",
    sim.subject ? `${tr ? "Konu" : "Subject"}: ${sim.subject}` : "",
    sim.lookalikeDomain ? `${tr ? "Sahte alan adı" : "Lookalike domain"}: ${sim.lookalikeDomain}` : "",
    sim.attackType ? `${tr ? "Saldırı türü" : "Attack type"}: ${sim.attackType}` : "",
  ].filter(Boolean).join("\n");

  const system = [
    systemPreamble(ctx),
    "",
    tr
      ? "Bir çalışan bir phishing SİMÜLASYONUNDA hata yaptı. 60–90 saniyede okunabilen, kısa, cesaretlendirici (suçlayıcı değil) bir mikro-eğitim yaz."
      : "An employee just failed a phishing SIMULATION. Write a 60–90 second micro-training module: short, encouraging (not blaming).",
    "Return ONLY a JSON object with keys:",
    '  "title"           : a short module title',
    '  "cuesMissed"      : an array of the specific warning signs they missed in THIS email',
    '  "bodyMarkdown"    : the lesson in markdown, readable in 60–90 seconds, naming those exact cues',
    '  "estimatedSeconds": a number between 60 and 90',
    tr ? "Tüm metin doğal, ana dil Türkçesi olmalı." : "All text must read as native English.",
  ].join("\n");

  const user = [
    `${tr ? "Olay" : "Event"}: ${triggerText}.`,
    simDesc ? `${tr ? "Simülasyon ayrıntıları" : "Simulation details"}:\n${simDesc}` : "",
    req.cuesMissed?.length ? `${tr ? "Bilinen kaçırılan ipuçları" : "Known missed cues"}: ${req.cuesMissed.join("; ")}` : "",
  ].filter(Boolean).join("\n");

  try {
    await ensureAiCoreTables();
    const { data } = await completeJson<RawModule>({ system, user, maxTokens: 900, temperature: 0.5, orgId: req.orgId });

    const title = typeof data.title === "string" && data.title.trim()
      ? data.title.trim().slice(0, 250)
      : (tr ? "Bu phishing denemesinde kaçırdıklarınız" : "What you missed in this phishing attempt");
    const body = typeof data.bodyMarkdown === "string" && data.bodyMarkdown.trim()
      ? data.bodyMarkdown.trim()
      : (tr ? "Gönderen adresini ve bağlantı alan adını her zaman kontrol edin." : "Always check the sender address and the link domain.");
    const cues = Array.isArray(data.cuesMissed)
      ? data.cuesMissed.filter((c) => typeof c === "string").slice(0, 10) as string[]
      : (req.cuesMissed ?? []);
    const seconds = clamp(Number(data.estimatedSeconds) || 75, 60, 90);

    const db = await getDb();
    if (!db) {
      // DB unavailable: still return the generated module so the UI can show it immediately.
      return {
        id: 0, orgId: req.orgId, targetId: req.targetId, campaignResultId: req.campaignResultId ?? null,
        trigger: req.trigger, language: ctx.language, cuesMissed: cues, title, bodyMarkdown: body,
        estimatedSeconds: seconds, deliveredAt: new Date(), acknowledgedAt: null, createdAt: new Date(),
      } as unknown as MicroTrainingMoment;
    }

    const [row] = await db
      .insert(microTrainingMoments)
      .values({
        orgId: req.orgId,
        targetId: req.targetId,
        campaignResultId: req.campaignResultId ?? null,
        trigger: req.trigger,
        language: ctx.language,
        cuesMissed: cues,
        title,
        bodyMarkdown: body,
        estimatedSeconds: seconds,
        deliveredAt: new Date(),
      })
      .returning();
    return row ?? null;
  } catch (e) {
    console.warn("[ai-micro-training] generate:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Mark a module acknowledged (the target finished reading it). */
export async function acknowledgeMicroTraining(orgId: number, momentId: number): Promise<boolean> {
  try {
    const db = await getDb();
    if (!db) return false;
    await db
      .update(microTrainingMoments)
      .set({ acknowledgedAt: new Date() })
      .where(and(eq(microTrainingMoments.orgId, orgId), eq(microTrainingMoments.id, momentId)));
    return true;
  } catch {
    return false;
  }
}

/** All moments for an org, newest first (the admin list). bodyMarkdown is included for preview. */
export async function getMicroTrainingMoments(orgId: number, limit = 200): Promise<MicroTrainingMoment[]> {
  try {
    await ensureAiCoreTables();
    const db = await getDb();
    if (!db) return [];
    return db.select().from(microTrainingMoments).where(eq(microTrainingMoments.orgId, orgId)).orderBy(desc(microTrainingMoments.createdAt)).limit(limit);
  } catch {
    return [];
  }
}

/** The moment generated for one simulation result (one per click/submit), if any. */
export async function getMomentForResult(orgId: number, campaignResultId: number): Promise<MicroTrainingMoment | null> {
  try {
    const db = await getDb();
    if (!db) return null;
    const [row] = await db
      .select()
      .from(microTrainingMoments)
      .where(and(eq(microTrainingMoments.orgId, orgId), eq(microTrainingMoments.campaignResultId, campaignResultId)))
      .orderBy(desc(microTrainingMoments.createdAt))
      .limit(1);
    return row ?? null;
  } catch {
    return null;
  }
}

/** Mark the moment for a result acknowledged (the employee pressed "I have reviewed this"). */
export async function acknowledgeMomentForResult(orgId: number, campaignResultId: number): Promise<void> {
  try {
    const db = await getDb();
    if (!db) return;
    await db
      .update(microTrainingMoments)
      .set({ acknowledgedAt: new Date() })
      .where(and(eq(microTrainingMoments.orgId, orgId), eq(microTrainingMoments.campaignResultId, campaignResultId)));
  } catch { /* non-fatal */ }
}
