// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3-SIEM-01 — SIEM event export.
//
//  Cloud-appropriate SIEM integration: syslog is an on-prem transport, so the right cloud form is a
//  configurable WEBHOOK the İdare's SIEM (Splunk HEC, Sentinel, QRadar, a generic collector) can
//  receive, in CEF or JSON. Events: sent, click, credential, report, training_complete.
//
//  emitSiemEvent is FIRE-AND-FORGET and NEVER throws — a SIEM outage must never affect a simulation
//  or a training record. It loads the org config, checks the event is enabled, formats the line,
//  POSTs it with an optional (decrypted) auth header, and records the honest last-delivery state.
//
//  NO credential VALUES are ever included — only the fact that a submit happened (consistent with
//  the product's "never store credentials" rule).
// ─────────────────────────────────────────────────────────────────────────────
import { getSiemConfig, recordSiemDelivery } from "./siemDb";
import { decryptSecret } from "../auth/secretBox";

export type SiemEventType = "sent" | "click" | "credential" | "report" | "training_complete";

export interface SiemEvent {
  type: SiemEventType;
  orgId: number;
  at: string;              // ISO timestamp
  campaignId?: number | null;
  targetId?: number | null;
  targetEmail?: string | null;
  campaignName?: string | null;
  moduleTitle?: string | null;
  score?: number | null;
  srcIp?: string | null;
  userAgent?: string | null;
}

// CEF severity per event (0–10). A credential submit is the most serious simulated outcome.
const CEF_SEVERITY: Record<SiemEventType, number> = { sent: 2, click: 6, credential: 9, report: 1, training_complete: 1 };
const CEF_NAME: Record<SiemEventType, string> = {
  sent: "Simulation email sent",
  click: "Simulation link clicked",
  credential: "Credentials submitted (simulation)",
  report: "Phishing reported by user",
  training_complete: "Training completed",
};

function cefEscape(v: string): string {
  return String(v).replace(/\\/g, "\\\\").replace(/\|/g, "\\|").replace(/\n/g, " ");
}
function cefExtEscape(v: string): string {
  return String(v).replace(/\\/g, "\\\\").replace(/=/g, "\\=").replace(/\n/g, " ");
}

/** Format one event as an ArcSight CEF line. Pure + tested. */
export function formatCef(e: SiemEvent): string {
  const header = [
    "CEF:0",
    "PhishSim AI", // Device Vendor
    "PhishSim",    // Device Product
    "1.0",         // Device Version
    `phishsim.${e.type}`, // Signature ID
    CEF_NAME[e.type],     // Name
    String(CEF_SEVERITY[e.type]),
  ].map(cefEscape).join("|");

  const ext: Record<string, string | number | null | undefined> = {
    rt: e.at,
    duser: e.targetEmail ?? undefined,
    cs1Label: "campaign",
    cs1: e.campaignName ?? undefined,
    cn1Label: "score",
    cn1: e.score ?? undefined,
    src: e.srcIp ?? undefined,
    requestClientApplication: e.userAgent ?? undefined,
    cs2Label: "module",
    cs2: e.moduleTitle ?? undefined,
    externalId: e.campaignId != null ? String(e.campaignId) : undefined,
  };
  const extStr = Object.entries(ext)
    .filter(([, v]) => v !== undefined && v !== null && v !== "")
    .map(([k, v]) => `${k}=${cefExtEscape(String(v))}`)
    .join(" ");
  return `${header}|${extStr}`;
}

/** Format one event as a JSON payload (the generic-collector form). */
export function formatJson(e: SiemEvent): string {
  return JSON.stringify({
    vendor: "PhishSim AI",
    product: "PhishSim",
    event: e.type,
    orgId: e.orgId,
    time: e.at,
    campaignId: e.campaignId ?? null,
    campaign: e.campaignName ?? null,
    targetId: e.targetId ?? null,
    user: e.targetEmail ?? null,
    module: e.moduleTitle ?? null,
    score: e.score ?? null,
    srcIp: e.srcIp ?? null,
    userAgent: e.userAgent ?? null,
  });
}

/** Build the request body + content-type for a config format. Exported for testing. */
export function buildSiemBody(format: string, e: SiemEvent): { body: string; contentType: string } {
  if (format === "cef") return { body: formatCef(e), contentType: "text/plain; charset=utf-8" };
  return { body: formatJson(e), contentType: "application/json" };
}

/**
 * Format one event as a Splunk HTTP Event Collector (HEC) envelope. HEC expects the event payload
 * wrapped as { event, sourcetype, source, time(epoch-seconds) } rather than a bare JSON object, so a
 * generic JSON POST would be ingested as an opaque blob. Pure + tested.
 */
export function formatSplunkHec(e: SiemEvent): string {
  const t = Date.parse(e.at);
  return JSON.stringify({
    event: JSON.parse(formatJson(e)),
    sourcetype: `phishsim:${e.type}`,
    source: "PhishSim AI",
    ...(Number.isFinite(t) ? { time: Math.floor(t / 1000) } : {}),
  });
}

/**
 * PS-SIEM-PRESETS-01 — vendor-aware body builder. Where a selected preset needs specific framing to
 * actually ingest, apply it here keyed off the preset id; otherwise fall back to the generic
 * JSON/CEF path. Today only Splunk HEC needs a wrapper (its event envelope); QRadar/ArcSight ride
 * the generic CEF path because their preset sets format = "cef". Exported for testing.
 */
export function buildVendorBody(vendor: string | null | undefined, format: string, e: SiemEvent): { body: string; contentType: string } {
  if (vendor === "splunk-hec") return { body: formatSplunkHec(e), contentType: "application/json" };
  return buildSiemBody(format, e);
}

/**
 * Fire-and-forget emit. Resolves to true if a delivery was attempted and accepted (2xx), false
 * otherwise (disabled, event not selected, no endpoint, or delivery failed). Never throws.
 */
export async function emitSiemEvent(e: SiemEvent): Promise<boolean> {
  try {
    const cfg = await getSiemConfig(e.orgId);
    if (!cfg || !cfg.enabled || !cfg.endpointUrl) return false;
    if (!Array.isArray(cfg.events) || !cfg.events.includes(e.type)) return false;

    const { body, contentType } = buildVendorBody(cfg.vendor, cfg.format, e);
    const headers: Record<string, string> = { "Content-Type": contentType };
    if (cfg.authHeaderName && cfg.authHeaderEnc) {
      try { headers[cfg.authHeaderName] = decryptSecret(cfg.authHeaderEnc); } catch { /* bad key — send without */ }
    }
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 8000);
    let status: number | null = null;
    let error: string | null = null;
    try {
      const res = await fetch(cfg.endpointUrl, { method: "POST", headers, body, signal: ctl.signal });
      status = res.status;
      if (!res.ok) error = `HTTP ${res.status}`;
    } catch (err) {
      error = err instanceof Error ? err.message.slice(0, 200) : String(err);
    } finally {
      clearTimeout(timer);
    }
    await recordSiemDelivery(e.orgId, status, error).catch(() => {});
    return status != null && status >= 200 && status < 300;
  } catch {
    return false;
  }
}

/** Fire without awaiting — for hot paths that must not block on SIEM. */
export function emitSiemEventAsync(e: SiemEvent): void {
  emitSiemEvent(e).catch(() => {});
}
