// PS-SMS-01 — shared HTTP helper for SMS vendor calls. Mirrors the timeout discipline in
// server/os/llmChat.ts: an AbortSignal.timeout so a hung vendor becomes a bounded 'network' failure
// rather than an open socket. Never throws — returns a discriminated result the adapters map.
const SMS_TIMEOUT_MS = 20_000;

export type SmsHttpResult =
  | { ok: true; status: number; text: string }
  | { ok: false; kind: "network"; error: string };

export async function smsFetch(
  url: string,
  init: { method: "GET" | "POST"; headers?: Record<string, string>; body?: string },
  timeoutMs = SMS_TIMEOUT_MS,
): Promise<SmsHttpResult> {
  try {
    const res = await fetch(url, {
      method: init.method,
      headers: init.headers,
      body: init.body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    const text = await res.text();
    return { ok: true, status: res.status, text };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { ok: false, kind: "network", error: msg.slice(0, 200) };
  }
}
