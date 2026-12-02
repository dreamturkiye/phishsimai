// ─────────────────────────────────────────────────────────────────────────────
//  PS-SMS-01 — İleti Merkezi adapter (v1 JSON API).
//
//  Real API: POST https://api.iletimerkezi.com/v1/send-sms/json  (Content-Type: application/json)
//    Body:
//      { "request": {
//          "authentication": { "key": <API_KEY>, "hash": <API_HASH> },
//          "order": {
//            "sender": <approved originator>,
//            "iys": "0" | "1",            // "1" = ticari/marketing (İYS), "0" = bilgilendirme
//            "iysList": "BIREYSEL"|"TACIR",// required when iys === "1"
//            "message": { "text": <msg>, "receipents": { "number": [<msisdn>, ...] } }
//          } } }
//    NOTE: the field is the vendor's required misspelling "receipents" — "recipients" returns 452.
//    Success: { "response": { "status": { "code": 200, ... }, "order": { "id": "..." } } }
//  Report:  POST https://api.iletimerkezi.com/v1/get-report/json  { request: { authentication, order:{ id } } }
//
//  Credentials (key/hash) are supplied per-call by the dispatcher; never logged, and stripped from
//  any returned `raw`.
// ─────────────────────────────────────────────────────────────────────────────
import { smsFetch } from "./http";
import { normalizePhone } from "./phone";
import type { SmsCredentials, SmsProvider, SmsSendOptions, SmsSendResult, SmsStatusResult, SmsErrorKind, SmsDeliveryStatus } from "./types";

const SEND_URL = "https://api.iletimerkezi.com/v1/send-sms/json";
const REPORT_URL = "https://api.iletimerkezi.com/v1/get-report/json";

function mapCode(code: number | string): { ok: boolean; kind?: SmsErrorKind; msg: string } {
  const c = Number(code);
  switch (c) {
    case 200:
      return { ok: true, msg: "accepted" };
    case 401:
      return { ok: false, kind: "auth", msg: "Authentication failed — invalid key/hash, or API access is disabled in the panel (401)." };
    case 402:
      return { ok: false, kind: "insufficient_balance", msg: "Insufficient SMS credit (402)." };
    case 451:
      return { ok: false, kind: "duplicate", msg: "Duplicate order rejected (451)." };
    case 452:
      return { ok: false, kind: "invalid_number", msg: "Invalid recipients (452)." };
    case 466:
      return { ok: false, kind: "invalid_number", msg: "Invalid number (466)." };
    case 457:
    case 469:
    case 470:
      return { ok: false, kind: "sender_not_approved", msg: `Sender/originator not approved (${c}).` };
    default:
      return { ok: false, kind: "provider_error", msg: `İleti Merkezi rejected the send (code ${c}).` };
  }
}

function mapDeliveryStatus(state: string): SmsDeliveryStatus {
  switch (String(state).trim().toLowerCase()) {
    case "delivered":
    case "iletildi":
      return "delivered";
    case "waiting":
    case "bekliyor":
    case "sent":
    case "gonderildi":
      return "sent";
    case "undelivered":
    case "iletilemedi":
    case "failed":
      return "undelivered";
    default:
      return "unknown";
  }
}

export const iletiMerkeziProvider: SmsProvider = {
  name: "iletimerkezi",

  async send(to, message, creds, opts?: SmsSendOptions): Promise<SmsSendResult> {
    const key = (creds.key ?? "").trim();
    const hash = (creds.hash ?? "").trim();
    const sender = (opts?.senderId ?? creds.senderId ?? "").trim();
    if (!key || !hash) return { ok: false, errorKind: "config", error: "İleti Merkezi key/hash not configured." };
    if (!sender) return { ok: false, errorKind: "config", error: "İleti Merkezi sender id not configured." };
    const no = normalizePhone(to);
    if (!no) return { ok: false, errorKind: "invalid_number", error: "Recipient phone number is invalid." };

    const ticari = opts?.messageType === "ticari";
    const order: Record<string, unknown> = {
      sender,
      iys: ticari ? "1" : "0",
      message: { text: message, receipents: { number: [no] } },
    };
    if (ticari) order.iysList = "BIREYSEL"; // consumer İYS list; commercial sends must carry one
    if (opts?.sendAt) {
      const d = new Date(opts.sendAt);
      if (!Number.isNaN(d.getTime())) {
        const pad = (n: number) => String(n).padStart(2, "0");
        order.sendDateTime = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
      }
    }
    const body = { request: { authentication: { key, hash }, order } };

    const res = await smsFetch(SEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { ok: false, errorKind: "network", error: `Could not reach İleti Merkezi: ${res.error}` };
    if (res.status === 401) return { ok: false, errorKind: "auth", error: "İleti Merkezi rejected the credentials (HTTP 401)." };
    try {
      const j = JSON.parse(res.text);
      const code = j?.response?.status?.code ?? res.status;
      const m = mapCode(code);
      if (m.ok) return { ok: true, messageId: String(j?.response?.order?.id ?? ""), vendorCode: String(code), raw: { code, orderId: j?.response?.order?.id ?? null } };
      return { ok: false, errorKind: m.kind, error: m.msg, vendorCode: String(code), raw: { code } };
    } catch {
      return { ok: false, errorKind: "provider_error", error: `Unparseable İleti Merkezi response (HTTP ${res.status}).`, raw: res.text.slice(0, 200) };
    }
  },

  async checkStatus(messageId, creds): Promise<SmsStatusResult> {
    const key = (creds.key ?? "").trim();
    const hash = (creds.hash ?? "").trim();
    if (!key || !hash) return { ok: false, status: "unknown", errorKind: "config", error: "İleti Merkezi credentials not configured." };
    if (!messageId) return { ok: false, status: "unknown", errorKind: "unknown", error: "No order id." };
    const body = { request: { authentication: { key, hash }, order: { id: messageId } } };
    const res = await smsFetch(REPORT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return { ok: false, status: "unknown", errorKind: "network", error: res.error };
    try {
      const j = JSON.parse(res.text);
      const msgs = j?.response?.order?.message ?? j?.response?.messages ?? [];
      const first = Array.isArray(msgs) ? msgs[0] : msgs;
      const state = String(first?.status ?? first?.state ?? "");
      return { ok: true, status: mapDeliveryStatus(state), vendorCode: state, raw: { state } };
    } catch {
      return { ok: true, status: "unknown", raw: res.text.slice(0, 200) };
    }
  },
};
