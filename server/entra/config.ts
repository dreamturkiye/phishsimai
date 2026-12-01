// ─────────────────────────────────────────────────────────────────────────────
//  PS-ENTRA-DIRSYNC-01 — Microsoft identity-platform app configuration.
//
//  ONE multi-tenant app, registered once by the operator (Kaan) in the Microsoft Entra admin center.
//  Its credentials come ONLY from env — never hardcoded, never in the repo. When they are absent the
//  whole feature renders a clean "not configured yet" state and does nothing, so production stays
//  safe until the operator sets them (see docs/OPEN-COMMITMENTS.md, owner Kaan).
//
//  Env vars:
//    MS_ENTRA_CLIENT_ID      — the app (client) id
//    MS_ENTRA_CLIENT_SECRET  — a client secret value
//    MS_ENTRA_REDIRECT_URI   — the registered redirect, e.g. https://phishsimai.com/api/integrations/microsoft/callback
//    MS_ENTRA_AUTHORITY      — optional; default https://login.microsoftonline.com/organizations (multi-tenant, work/school only)
//    MS_ENTRA_SCOPES         — optional; default the Graph read scopes below
//    MS_ENTRA_TOKEN_KEY      — optional; token-at-rest key (see crypto.ts; falls back to JWT_SECRET)
// ─────────────────────────────────────────────────────────────────────────────

/** Graph read scopes we request. offline_access yields a refresh token for unattended resync. */
export const DEFAULT_SCOPES = [
  "offline_access",
  "https://graph.microsoft.com/User.Read.All",
  "https://graph.microsoft.com/Group.Read.All",
  "https://graph.microsoft.com/Directory.Read.All",
];

export interface EntraConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  authority: string;
  scopes: string[];
}

/** True only when the operator has set all three required app credentials. */
export function entraConfigured(): boolean {
  return (
    !!process.env.MS_ENTRA_CLIENT_ID?.trim() &&
    !!process.env.MS_ENTRA_CLIENT_SECRET?.trim() &&
    !!process.env.MS_ENTRA_REDIRECT_URI?.trim()
  );
}

/** Resolve the config, or null when not configured. Never throws. */
export function getEntraConfig(): EntraConfig | null {
  if (!entraConfigured()) return null;
  const authority =
    process.env.MS_ENTRA_AUTHORITY?.trim() || "https://login.microsoftonline.com/organizations";
  const scopes = process.env.MS_ENTRA_SCOPES?.trim()
    ? process.env.MS_ENTRA_SCOPES.trim().split(/[\s,]+/).filter(Boolean)
    : DEFAULT_SCOPES;
  return {
    clientId: process.env.MS_ENTRA_CLIENT_ID!.trim(),
    clientSecret: process.env.MS_ENTRA_CLIENT_SECRET!.trim(),
    redirectUri: process.env.MS_ENTRA_REDIRECT_URI!.trim(),
    authority: authority.replace(/\/+$/, ""),
    scopes,
  };
}

/** The Microsoft authorize URL the admin is sent to. `state` is our signed CSRF+org token. */
export function buildAuthorizeUrl(cfg: EntraConfig, state: string): string {
  const q = new URLSearchParams({
    client_id: cfg.clientId,
    response_type: "code",
    redirect_uri: cfg.redirectUri,
    response_mode: "query",
    scope: cfg.scopes.join(" "),
    state,
    // Force the admin-consent prompt so tenant-wide Graph read is granted in one step.
    prompt: "consent",
  });
  return `${cfg.authority}/oauth2/v2.0/authorize?${q.toString()}`;
}

/** The token endpoint for the configured authority. */
export function tokenEndpoint(cfg: EntraConfig): string {
  return `${cfg.authority}/oauth2/v2.0/token`;
}
