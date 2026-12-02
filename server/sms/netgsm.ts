// ─────────────────────────────────────────────────────────────────────────────
//  PS-SMS-01 — Netgsm adapter (REST v2).
//
//  Real API: POST https://api.netgsm.com.tr/sms/rest/v2/send
//    Auth: HTTP Basic (usercode:password) — the customer's OWN Netgsm API sub-user.
//    Body: { msgheader, encoding, iysfilter?, messages:[{ msg, no }] }
//    Success: { "code": "00", "jobid": "..." }. Any other `code` is a vendor error.
//  Status:  POST https://api.netgsm.com.tr/sms/rest/v2/report  { "jobids": ["..."] }
//
//  Credentials are supplied per-call by the dispatcher (decrypted from the org's row). This adapter
//  NEVER logs or echoes usercode/password, and strips them before returning any `raw` payload.
// ─────────────────────────────────────────────────────────────────────────────
import { smsFetch } from "./http";
import { normalizePhone } from "./phone";
import type { SmsCredentials, SmsProvider, SmsSendOptions, SmsSendResult, SmsStatusResult, SmsErrorKind, SmsDeliveryStatus } from "./types";

const SEND_URL = "https://api.netgsm.com.tr/sms/rest/v2/send";
const REPORT_URL = "https://api.netgsm.com.tr/sms/rest/v2/report";

function basicAuth(usercode: string, password: string): string {
  return "Basic " + Buffer.from(`${usercode}:${password}`).toString("base64");
}

// Netgsm numeric result codes → normalised kind. "00"/"0" = accepted.
function mapCode(code: string): { ok: boolean; kind?: SmsErrorKind; msg: string } {
  const c = String(code).trim();
  switch (c) {
    case "00":
    case "0":
      return { ok: true, msg: "accepted" };
    case "20":
      return { ok: false, kind: "provider_error", msg: "Message text problem or exceeds char/credit limit (20)." };
    case "30":
      return { ok: false, kind: "auth", msg: "Invalid usercode/password, or API access / IP not permitted (30)." };
    case "40":
      return { ok: false, kind: "sender_not_approved", msg: "msgheader (sender id) is not defined/approved on this account (40)." };
    case "50":
      return { ok: false, kind: "iys_rejected", msg: "İYS-controlled send rejected for this recipient (50)." };
    case "51":
      return { ok: false, kind: "iys_rejected", msg: "İYS brand/consent configuration error (51)." };
    case "60":
      return { ok: false, kind: "provider_error", msg: "Account/query problem (60)." };
    case "70":
      return { ok: false, kind: "invalid_number", msg: "Invalid parameters or recipient number (70)." };
    case "80":
      return { ok: false, kind: "rate_limited", msg: "Sending limit exceeded (80)." };
    case "85":
      return { ok: false, kind: "duplicate", msg: "Duplicate send blocked (85)." };
    default:
      return { ok: false, kind: "provider_error", msg: `Netgsm rejected the send (code ${c}).` };
  }
}

/** Parse Netgsm's response: JSON { code, jobid } preferred; tolerate a legacy "code jobid" string. */
function parseSend(status: number, text: string): SmsSendResult {
  const raw = text.slice(0, 300);
  try {
    const j = JSON.parse(text);
    const code = String(j.code ?? j.Code ?? "");
    const m = mapCode(code);
    if (m.ok) return { ok: true, messageId: String(j.jobid ?? j.jobId ?? j.bulkid ?? ""), vendorCode: code, raw: { code, jobid: j.jobid ?? j.jobId ?? null } };
    return { ok: false, errorKind: m.kind, error: m.msg, vendorCode: code, raw: { code } };
  } catch {
    // Legacy plain-text: "<code> <jobid>" or just "<code>".
    const parts = raw.split(/\s+/).filter(Boolean);
    const code = parts[0] ?? String(status);
    const m = mapCode(code);
    if (m.ok) return { ok: true, messageId: parts[1] ?? "", vendorCode: code, raw };
    return { ok: false, errorKind: m.kind, error: m.msg, vendorCode: code, raw };
  }
}

function mapDeliveryStatus(code: string): SmsDeliveryStatus {
  // Netgsm report status: 0=waiting, 1=delivered, 2=not delivered, 3=timeout, 4=rejected, etc.
  switch (String(code).trim()) {
    case "1":
      return "delivered";
    case "0":
      return "queued";
    case "2":
    case "3":
    case "4":
      return "undelivered";
    default:
      return "unknown";
  }
}

export const netgsmProvider: SmsProvider = {
  name: "netgsm",

  async send(to, message, creds, opts?: SmsSendOptions): Promise<SmsSendResult> {
    const usercode = (creds.usercode ?? "").trim();
    const password = (creds.password ?? "").trim();
    const header = (opts?.senderId ?? creds.senderId ?? "").trim();
    if (!usercode || !password) return { ok: false, errorKind: "config", error: "Netgsm usercode/password not configured." };
    if (!header) return { ok: false, errorKind: "config", error: "Netgsm sender id (msgheader) not configured." };
    const no = normalizePhone(to);
    if (!no) return { ok: false, errorKind: "invalid_number", error: "Recipient phone number is invalid." };

    // Declare TR encoding so accented Turkish copy (ç ğ ı İ ö ş ü) renders correctly.
    const body: Record<string, unknown> = {
      msgheader: header,
      encoding: "TR",
      messages: [{ msg: message, no }],
    };
    // İYS filtering: for a commercial (ticari) message, ask Netgsm to apply İYS control ("11").
    if (opts?.messageType === "ticari") body.iysfilter = "11";
    if (opts?.sendAt) {
      const d = new Date(opts.sendAt);
      if (!Number.isNaN(d.getTime())) {
        const pad = (n: number) => String(n).padStart(2, "0");
        body.startdate = `${pad(d.getDate())}${pad(d.getMonth() + 1)}${d.getFullYear()}${pad(d.getHours())}${pad(d.getMinutes())}`;
      }
    }

    const res = await smsFetch(SEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: basicAuth(usercode, password) },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { ok: false, errorKind: "network", error: `Could not reach Netgsm: ${res.error}` };
    if (res.status === 401 || res.status === 403) return { ok: false, errorKind: "auth", error: "Netgsm rejected the credentials (HTTP " + res.status + ")." };
    return parseSend(res.status, res.text);
  },

  async checkStatus(messageId, creds): Promise<SmsStatusResult> {
    const usercode = (creds.usercode ?? "").trim();
    const password = (creds.password ?? "").trim();
    if (!usercode || !password) return { ok: false, status: "unknown", errorKind: "config", error: "Netgsm credentials not configured." };
    if (!messageId) return { ok: false, status: "unknown", errorKind: "unknown", error: "No message id." };
    const res = await smsFetch(REPORT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: basicAuth(usercode, password) },
      body: JSON.stringify({ jobids: [messageId] }),
    });
    if (!res.ok) return { ok: false, status: "unknown", errorKind: "network", error: res.error };
    try {
      const j = JSON.parse(res.text);
      const rows = j.jobs ?? j.report ?? j.messages ?? [];
      const first = Array.isArray(rows) ? rows[0] : rows;
      const statusCode = String(first?.status ?? first?.statusCode ?? "");
      return { ok: true, status: mapDeliveryStatus(statusCode), vendorCode: statusCode, raw: { statusCode } };
    } catch {
      return { ok: true, status: "unknown", raw: res.text.slice(0, 200) };
    }
  },
};
