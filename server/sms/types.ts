// ─────────────────────────────────────────────────────────────────────────────
//  PS-SMS-01 — provider-agnostic SMS send contract.
//
//  Each customer (org) chooses ONE provider (Netgsm or İleti Merkezi) and supplies THEIR OWN
//  gateway credentials. There is deliberately NO central/shared SMS account: the platform owns no
//  SMS reputation and never sends on a customer's behalf from its own identity. An adapter is given
//  the org's own credentials at call time and talks to that vendor's real HTTP API.
//
//  NORMALISED RESULTS: every adapter returns the SAME SmsSendResult / SmsStatusResult shape, so the
//  dispatcher and every caller are provider-independent. Vendor codes are mapped to a small set of
//  normalised error kinds — the raw vendor code/body is preserved in `raw` for auditing, never lost.
// ─────────────────────────────────────────────────────────────────────────────

/** The two selectable providers. Mirrors the `sms_provider` pg enum. */
export type SmsProviderName = "netgsm" | "iletimerkezi";

/**
 * Normalised failure kinds. A vendor's own numeric/string code is mapped into one of these so
 * callers can branch on cause without knowing the provider; `vendorCode`/`raw` keep the original.
 */
export type SmsErrorKind =
  | "auth" // bad credentials / API access disabled
  | "sender_not_approved" // msgheader / sender id not registered with the vendor
  | "invalid_number" // malformed or unroutable recipient
  | "insufficient_balance" // not enough credit on the customer's account
  | "rate_limited" // vendor throttled the request
  | "duplicate" // vendor rejected as a duplicate order
  | "iys_rejected" // İYS/consent rejection at the vendor
  | "provider_error" // vendor-side 4xx/5xx we did not map more specifically
  | "network" // transport failure / timeout talking to the vendor
  | "config" // our side: no config / no credentials / no encryption key
  | "unknown";

/** Message classification for Turkish commercial-SMS (İYS) rules. */
export type SmsMessageType = "bilgilendirme" | "ticari";
// bilgilendirme = transactional/informational (no İYS consent needed);
// ticari = commercial/marketing (İYS consent + opt-out required).

export interface SmsSendOptions {
  /** Commercial vs informational. Defaults to 'bilgilendirme' — the safe, consent-free class. */
  messageType?: SmsMessageType;
  /** Override the configured sender id/başlık for this one send (must still be vendor-approved). */
  senderId?: string;
  /** Optional ISO-8601 scheduled send time; omitted = send now. */
  sendAt?: string;
  /** Opaque correlation id echoed into audit/raw for tracing (never sent to the vendor). */
  correlationId?: string;
}

export interface SmsSendResult {
  ok: boolean;
  /** Vendor message/job id on success, for later status lookup. */
  messageId?: string;
  /** Normalised failure kind when !ok. */
  errorKind?: SmsErrorKind;
  /** Human-readable message (vendor text or our own), safe to log — NEVER contains credentials. */
  error?: string;
  /** The original vendor status code/string, preserved for the audit trail. */
  vendorCode?: string;
  /** Minimal raw vendor payload for debugging (credentials already stripped by the adapter). */
  raw?: unknown;
}

export type SmsDeliveryStatus = "queued" | "sent" | "delivered" | "undelivered" | "unknown";

export interface SmsStatusResult {
  ok: boolean;
  status: SmsDeliveryStatus;
  errorKind?: SmsErrorKind;
  error?: string;
  vendorCode?: string;
  raw?: unknown;
}

/** The credentials a single org stores for its chosen provider. Netgsm uses usercode/password; İleti
 *  Merkezi uses key/hash. `senderId` is the approved gönderici başlığı/originator. Only the fields a
 *  provider needs are populated; the whole object is AES-256-GCM encrypted at rest. */
export interface SmsCredentials {
  // Netgsm
  usercode?: string;
  password?: string;
  // İleti Merkezi
  key?: string;
  hash?: string;
  // Both
  senderId?: string;
}

/** The uniform interface every provider adapter implements. */
export interface SmsProvider {
  readonly name: SmsProviderName;
  /** Send one message to one recipient (E.164-normalised). Never throws — returns a normalised result. */
  send(to: string, message: string, creds: SmsCredentials, opts?: SmsSendOptions): Promise<SmsSendResult>;
  /** Look up delivery status for a prior send by its vendor message id. Never throws. */
  checkStatus(messageId: string, creds: SmsCredentials): Promise<SmsStatusResult>;
}
