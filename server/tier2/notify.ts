// PS-TIER2 — a plain (non-phishing) notice email sender for surveys and policy acknowledgments.
// Distinct from server/email/sender.ts (which injects a phishing tracking pixel + click rewrite):
// these are LEGITIMATE internal notices to employees, so they carry a plain call-to-action link and
// the brand footer, never a hidden pixel. Returns the outcome; never throws (one bad recipient must
// not abort the batch). The COMPLIANCE FLOOR is applied by the caller before calling this, exactly
// like campaigns — we never put mail on the wire for an unverified domain.
import { Resend } from "resend";
import { captureServerError } from "../os/sentryServer";

let _resend: Resend | null = null;
function resend(): Resend { return (_resend ??= new Resend(process.env.RESEND_API_KEY ?? "re_missing")); }

export type NotifyResult = { ok: true; id: string } | { ok: false; error: string };

export async function sendNoticeEmail(params: {
  to: string; fromName: string; fromEmail: string; subject: string; html: string;
}): Promise<NotifyResult> {
  try {
    const { data, error } = await resend().emails.send({
      from: `${params.fromName} <${params.fromEmail}>`,
      to: params.to, subject: params.subject, html: params.html,
    });
    if (error) {
      const msg = (error as any)?.message ? String((error as any).message) : JSON.stringify(error);
      captureServerError(new Error("Resend rejected notice email: " + msg), { scope: "sendNoticeEmail" });
      return { ok: false, error: msg };
    }
    if (!data?.id) return { ok: false, error: "provider returned no message id" };
    return { ok: true, id: data.id };
  } catch (err) {
    captureServerError(err, { scope: "sendNoticeEmail" });
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/** Default notice sender identity — env-overridable, verified apex by default. */
export function noticeSender(): { fromName: string; fromEmail: string } {
  return {
    fromName: process.env.NOTICE_FROM_NAME ?? "PhishSim AI",
    fromEmail: process.env.NOTICE_FROM_EMAIL ?? "notice@phishsimai.com",
  };
}
