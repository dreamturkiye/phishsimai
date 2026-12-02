// ─────────────────────────────────────────────────────────────────────────────
//  PS-GOOGLE-DIRSYNC-01 — Google Workspace OAuth app configuration.
//
//  ONE OAuth client, registered once by the operator (Kaan) in a Google Cloud project (OAuth consent
//  screen: External). Its credentials come ONLY from env — never hardcoded, never in the repo. When
//  they are absent the whole feature renders a clean "not configured yet" state and does nothing, so
//  production stays safe until the operator sets them (see docs/OPEN-COMMITMENTS.md, owner Kaan).
//
//  Env vars:
//    GOOGLE_WS_CLIENT_ID      — the OAuth client id
//    GOOGLE_WS_CLIENT_SECRET  — the OAuth client secret
//    GOOGLE_WS_REDIRECT_URI   — the registered redirect, e.g. https://phishsimai.com/api/integrations/google/callback
//    GOOGLE_WS_SCOPES         — optional; default the directory read-only scopes below
//    GOOGLE_WS_TOKEN_KEY      — optional; token-at-rest key (see crypto.ts; falls back to JWT_SECRET)
//
//  Unlike the Microsoft/Entra app, NO legal entity or D-U-N-S number is required to register this one.
// ─────────────────────────────────────────────────────────────────────────────

const AUTH_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";

/** Read scopes we request. The two sensitive directory.readonly scopes read the Workspace roster;
 *  openid/email/profile identify the admin who connected. No write scope is ever requested. */
export const DEFAULT_SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/admin.directory.user.readonly",
  "https://www.googleapis.com/auth/admin.directory.group.readonly",
];

export interface GoogleConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string[];
}

/** True only when the operator has set all three required app credentials. */
export function googleConfigured(): boolean {
  return (
    !!process.env.GOOGLE_WS_CLIENT_ID?.trim() &&
    !!process.env.GOOGLE_WS_CLIENT_SECRET?.trim() &&
    !!process.env.GOOGLE_WS_REDIRECT_URI?.trim()
  );
}

/** Resolve the config, or null when not configured. Never throws. */
export function getGoogleConfig(): GoogleConfig | null {
  if (!googleConfigured()) return null;
  const scopes = process.env.GOOGLE_WS_SCOPES?.trim()
    ? process.env.GOOGLE_WS_SCOPES.trim().split(/[\s,]+/).filter(Boolean)
    : DEFAULT_SCOPES;
  return {
    clientId: process.env.GOOGLE_WS_CLIENT_ID!.trim(),
    clientSecret: process.env.GOOGLE_WS_CLIENT_SECRET!.trim(),
    redirectUri: process.env.GOOGLE_WS_REDIRECT_URI!.trim(),
    scopes,
  };
}

/**
 * The Google authorize URL the admin is sent to. `state` is our signed CSRF+org token.
 * access_type=offline + prompt=consent is what makes Google return a refresh_token (and re-issue one
 * even on a repeat connect) so unattended resync is possible.
 */
export function buildAuthorizeUrl(cfg: GoogleConfig, state: string): string {
  const q = new URLSearchParams({
    client_id: cfg.clientId,
    response_type: "code",
    redirect_uri: cfg.redirectUri,
    scope: cfg.scopes.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
  });
  return `${AUTH_ENDPOINT}?${q.toString()}`;
}

/** The OAuth token endpoint. */
export function tokenEndpoint(_cfg: GoogleConfig): string {
  return TOKEN_ENDPOINT;
}
