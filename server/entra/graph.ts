// ─────────────────────────────────────────────────────────────────────────────
//  PS-ENTRA-DIRSYNC-01 — Microsoft identity-platform + Graph IO.
//
//  Thin HTTPS client: OAuth code→token and refresh against the configured authority, and paged
//  Graph reads of /users (and optionally /groups). No live calls in tests — every function takes an
//  injectable `fetchImpl` defaulting to the global fetch, so the sync tests mock Graph entirely.
//  Secrets (client secret, refresh token) are passed in and NEVER logged here.
// ─────────────────────────────────────────────────────────────────────────────
import type { EntraConfig } from "./config";
import { tokenEndpoint } from "./config";
import type { GraphUser } from "./map";

type FetchImpl = typeof fetch;

const GRAPH_BASE = "https://graph.microsoft.com/v1.0";
// $select keeps the payload small and the mapping honest about what it reads.
const USER_SELECT = "id,mail,userPrincipalName,displayName,givenName,surname,jobTitle,department,accountEnabled";

export interface TokenResult {
  accessToken: string;
  refreshToken: string | null;
  expiresIn: number;
  scope: string;
  tenantId: string | null;
  tenantDisplayName: string | null;
}

/** Decode the `tid` (tenant id) claim from an id_token WITHOUT verifying it (Microsoft issued it to
 *  us over TLS at the token endpoint; we use it only as a label, never as an authz decision). */
function tenantFromIdToken(idToken: string | undefined): string | null {
  if (!idToken) return null;
  try {
    const payload = idToken.split(".")[1];
    if (!payload) return null;
    const json = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return typeof json.tid === "string" ? json.tid : null;
  } catch {
    return null;
  }
}

async function postToken(
  cfg: EntraConfig,
  body: Record<string, string>,
  fetchImpl: FetchImpl,
): Promise<TokenResult> {
  const res = await fetchImpl(tokenEndpoint(cfg), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body).toString(),
  });
  const text = await res.text();
  let json: any = {};
  try { json = text ? JSON.parse(text) : {}; } catch { /* leave {} */ }
  if (!res.ok) {
    // Surface Microsoft's error code (e.g. invalid_grant) but never the request body/secret.
    const code = json?.error || `http_${res.status}`;
    const desc = (json?.error_description || "").split("\n")[0]?.slice(0, 200) || "";
    throw new Error(`Microsoft token endpoint error: ${code}${desc ? ` — ${desc}` : ""}`);
  }
  return {
    accessToken: String(json.access_token ?? ""),
    refreshToken: json.refresh_token ? String(json.refresh_token) : null,
    expiresIn: Number(json.expires_in ?? 3600),
    scope: String(json.scope ?? ""),
    tenantId: tenantFromIdToken(json.id_token),
    tenantDisplayName: null,
  };
}

/** Exchange an authorization code for tokens (connect flow). */
export async function exchangeCodeForTokens(
  cfg: EntraConfig,
  code: string,
  fetchImpl: FetchImpl = fetch,
): Promise<TokenResult> {
  return postToken(
    cfg,
    {
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      grant_type: "authorization_code",
      code,
      redirect_uri: cfg.redirectUri,
      scope: cfg.scopes.join(" "),
    },
    fetchImpl,
  );
}

/** Refresh an access token (every sync). Microsoft may rotate the refresh token — persist the new one. */
export async function refreshAccessToken(
  cfg: EntraConfig,
  refreshToken: string,
  fetchImpl: FetchImpl = fetch,
): Promise<TokenResult> {
  return postToken(
    cfg,
    {
      client_id: cfg.clientId,
      client_secret: cfg.clientSecret,
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      scope: cfg.scopes.join(" "),
    },
    fetchImpl,
  );
}

/** Read ALL directory users, following @odata.nextLink. accountEnabled is included so leavers show. */
export async function fetchAllUsers(
  accessToken: string,
  fetchImpl: FetchImpl = fetch,
  opts: { pageSize?: number; maxPages?: number } = {},
): Promise<GraphUser[]> {
  const pageSize = opts.pageSize ?? 999;
  const maxPages = opts.maxPages ?? 200; // hard safety bound: up to ~200k users
  const out: GraphUser[] = [];
  let url: string | null = `${GRAPH_BASE}/users?$select=${USER_SELECT}&$top=${pageSize}`;
  let pages = 0;
  while (url && pages < maxPages) {
    const res = await fetchImpl(url, {
      headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
    });
    const text = await res.text();
    let json: any = {};
    try { json = text ? JSON.parse(text) : {}; } catch { json = {}; }
    if (!res.ok) {
      const code = json?.error?.code || `http_${res.status}`;
      throw new Error(`Microsoft Graph /users error: ${code}`);
    }
    for (const u of json.value ?? []) out.push(u as GraphUser);
    url = typeof json["@odata.nextLink"] === "string" ? json["@odata.nextLink"] : null;
    pages += 1;
  }
  return out;
}
