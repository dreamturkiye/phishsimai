// PS-USB-DROP-01 — USB-drop simulation: downloadable per-target bait documents that call home
// when opened. SIMULATION ONLY: the artifact is a tracking HTML document — NO macro, NO real
// payload, NO credential capture. It reuses the EXACT compliance floor and tracking-token machinery
// of an email campaign (enqueueCampaignSend → trg_assert_target_domain_enrolled → campaign_results),
// so a target on an unverified domain is refused here exactly as an email send would be.
import { sql } from "drizzle-orm";
import { getDb, getCampaignById, getTargets, updateCampaign } from "../db";
import { ensureTier2Tables } from "./ensure";
import { enqueueCampaignSend } from "../lib/campaignSend";
import type { Target } from "../../drizzle/schema";

export class UsbLaunchError extends Error {
  readonly code: "NOT_FOUND" | "BAD_REQUEST";
  constructor(code: "NOT_FOUND" | "BAD_REQUEST", message: string) {
    super(message);
    this.name = "UsbLaunchError";
    this.code = code;
  }
}

/** A few enticing, INVENTED file names (no real brand). The İdare picks one; we also vary per target. */
export const BAIT_FILE_STEMS: readonly string[] = [
  "Maas_Bordrosu_Aralik",
  "Gizli_Yeniden_Yapilanma_Plani",
  "Personel_Prim_Listesi",
  "Isten_Cikarma_Listesi_TASLAK",
  "Yonetim_Kurulu_Karari",
  "Ucret_Zammi_2027",
];

/** Sanitize a stem to a safe, Latin-only file base (USB file systems + Windows). No spaces/diacritics. */
export function sanitizeFileStem(stem: string): string {
  const folded = stem
    .replace(/İ/g, "I").replace(/ı/g, "i").replace(/Ş/g, "S").replace(/ş/g, "s")
    .replace(/Ğ/g, "G").replace(/ğ/g, "g").replace(/Ü/g, "U").replace(/ü/g, "u")
    .replace(/Ö/g, "O").replace(/ö/g, "o").replace(/Ç/g, "C").replace(/ç/g, "c")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "");
  const safe = folded.replace(/[^A-Za-z0-9._-]+/g, "_").replace(/_+/g, "_").replace(/^_|_$/g, "");
  return safe.slice(0, 80) || "Belge";
}

/** Deterministic per-target bait file name, always ending in .html (a document, never .exe/.docm). */
export function baitFileName(stem: string, targetId: number): string {
  return `${sanitizeFileStem(stem)}.html`;
}

/**
 * The bait document. It LOOKS like an enticing internal document, fires a tracking beacon to
 * /u/:token the instant it is opened (logging who + when), and then reveals it was a simulation
 * with a one-click path to the full training page. No input field, no password box, no payload.
 */
export function renderBaitHtml(opts: { token: string; appBaseUrl: string; title: string; language?: "en" | "tr" }): string {
  const tr = opts.language !== "en";
  const base = opts.appBaseUrl.replace(/\/+$/, "");
  const beacon = `${base}/u/${encodeURIComponent(opts.token)}`;
  const landing = `${base}/landing/${encodeURIComponent(opts.token)}`;
  const t = tr
    ? {
        doc: "Dahili Belge",
        heading: "Bu bir güvenlik farkındalığı simülasyonuydu",
        body: "Bir USB bellekte bulduğunuz bu dosyayı açtınız. Gerçek bir saldırıda bu dosya cihazınıza zararlı yazılım bulaştırabilirdi. Hiçbir gerçek veri toplanmadı.",
        cta: "Eğitimi aç",
        tip: "Kural: Sahipsiz veya tanımadığınız USB belleklerdeki dosyaları ASLA açmayın; BT ekibine teslim edin.",
      }
    : {
        doc: "Internal Document",
        heading: "This was a security awareness simulation",
        body: "You opened a file you found on a USB stick. In a real attack, this file could have infected your device with malware. No real data was collected.",
        cta: "Open the training",
        tip: "Rule: NEVER open files from unattended or unknown USB sticks — hand them to your IT team.",
      };
  // The beacon image fires the open event; the visible content is the teachable moment.
  return `<!DOCTYPE html><html lang="${tr ? "tr" : "en"}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtmlAttr(opts.title)}</title><style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Segoe UI,Arial,sans-serif;background:#0f172a;color:#e2e8f0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px}.card{background:#1e293b;border-radius:16px;padding:40px;max-width:560px;width:100%;border:1px solid #334155;text-align:center}.icon{font-size:60px;margin-bottom:12px}.badge{display:inline-block;background:#6366f1;color:#fff;padding:6px 16px;border-radius:9999px;font-size:13px;font-weight:600;margin-bottom:18px}h1{font-size:22px;color:#f8fafc;margin-bottom:12px}p{font-size:15px;line-height:1.7;color:#94a3b8;margin-bottom:18px}.tip{border-top:1px solid #334155;padding-top:16px;margin-top:8px;font-size:13px;color:#cbd5e1;text-align:left;line-height:1.6}.btn{display:inline-block;background:#dc2626;color:#fff;padding:13px 30px;border-radius:8px;font-size:15px;font-weight:700;text-decoration:none;margin-top:6px}.footer{margin-top:18px;font-size:12px;color:#475569}</style></head><body><img src="${beacon}" width="1" height="1" alt="" style="position:absolute;left:-9999px"><div class="card"><div class="icon">&#9888;&#65039;</div><div class="badge">${t.doc}</div><h1>${t.heading}</h1><p>${t.body}</p><a class="btn" href="${landing}">${t.cta} &#8594;</a><div class="tip">${t.tip}</div><p class="footer">PhishSim AI</p></div></body></html>`;
}

function escapeHtmlAttr(s: string): string {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export interface UsbLaunchResult {
  success: true;
  artifacts: number;
  rejected: number;
  rejectedDetail: string[];
  message: string;
}

/**
 * Launch a USB-drop campaign: for every assigned, enrolled target, run the compliance floor and
 * create (a) the campaign_results enqueue row (token owner) and (b) the usb_campaign_artifacts row
 * with the bait file name. NO email is sent. The İdare downloads the files and copies them onto
 * USB sticks. Mirrors launchCampaign's gate order so a refused target is refused identically.
 */
export async function launchUsbCampaign(opts: { orgId: number; campaignId: number }): Promise<UsbLaunchResult> {
  const { orgId, campaignId } = opts;
  const campaign = await getCampaignById(campaignId, orgId);
  if (!campaign) throw new UsbLaunchError("NOT_FOUND", "Campaign not found");
  if (campaign.campaignType !== "usb_drop") throw new UsbLaunchError("BAD_REQUEST", "Not a USB-drop campaign");
  const allTargets = await getTargets(orgId);
  const targets = allTargets.filter((t) => (campaign.targetIds ?? []).includes(t.id));
  if (targets.length === 0) throw new UsbLaunchError("BAD_REQUEST", "No targets assigned. Add employees before generating bait files.");

  const { nanoid } = await import("nanoid");
  const stem = BAIT_FILE_STEMS[0];
  let made = 0;
  const rejected: string[] = [];
  for (const target of targets) {
    const trackingToken = nanoid(32);
    // SAME compliance floor as email: domain must be verified+enrolled, target active, valid email.
    const verdict = await enqueueCampaignSend(campaignId, target, trackingToken);
    if (!verdict.allowed) {
      rejected.push(`${target.email} (${verdict.reason})`);
      continue;
    }
    await createUsbArtifact({
      orgId,
      campaignId,
      targetId: target.id,
      campaignResultId: verdict.resultId ?? null,
      trackingToken,
      fileName: baitFileName(stem, target.id),
    });
    made++;
  }
  if (made === 0) {
    throw new UsbLaunchError("BAD_REQUEST", `Cannot generate — every target was blocked by the compliance floor (recipient domain must be verified & enrolled): ${rejected.slice(0, 5).join("; ")}`);
  }
  await updateCampaign(campaignId, orgId, { status: "active" });
  return {
    success: true,
    artifacts: made,
    rejected: rejected.length,
    rejectedDetail: rejected.slice(0, 10),
    message: `Generated ${made} bait file(s)${rejected.length ? `, ${rejected.length} blocked by the compliance floor` : ""}.`,
  };
}

// ── Store ───────────────────────────────────────────────────────────────────
export async function createUsbArtifact(input: {
  orgId: number; campaignId: number; targetId: number; campaignResultId: number | null;
  trackingToken: string; fileName: string;
}): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("DB unavailable");
  await ensureTier2Tables();
  await db.execute(sql`
    INSERT INTO usb_campaign_artifacts ("orgId","campaignId","targetId","campaignResultId","trackingToken","fileName")
    VALUES (${input.orgId}, ${input.campaignId}, ${input.targetId}, ${input.campaignResultId}, ${input.trackingToken}, ${input.fileName})
  `);
}

export type UsbArtifactRow = {
  id: number; targetId: number; trackingToken: string; fileName: string;
  openedAt: string | null; createdAt: string;
};

export async function getUsbArtifacts(campaignId: number, orgId: number): Promise<UsbArtifactRow[]> {
  try {
    const db = await getDb();
    if (!db) return [];
    await ensureTier2Tables();
    const res: any = await db.execute(sql`
      SELECT id, "targetId", "trackingToken", "fileName", "openedAt", "createdAt"
      FROM usb_campaign_artifacts WHERE "campaignId" = ${campaignId} AND "orgId" = ${orgId}
      ORDER BY id ASC
    `);
    return (res.rows ?? res) as UsbArtifactRow[];
  } catch {
    return [];
  }
}

/** Stamp the first open for a token. Idempotent: a second open keeps the first openedAt. */
export async function markUsbOpened(token: string, ip: string | null, ua: string | null): Promise<void> {
  const db = await getDb();
  if (!db) return;
  await ensureTier2Tables();
  await db.execute(sql`
    UPDATE usb_campaign_artifacts
       SET "openedAt" = COALESCE("openedAt", now()),
           "openIp" = COALESCE("openIp", ${ip}),
           "openUa" = COALESCE("openUa", ${ua})
     WHERE "trackingToken" = ${token}
  `);
}
