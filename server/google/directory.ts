// ─────────────────────────────────────────────────────────────────────────────
//  PS-GOOGLE-DIRSYNC-01 — Google OAuth + Admin SDK Directory API IO.
//
//  Thin HTTPS client: OAuth code→token and refresh against Google's token endpoint, and paged
//  Directory reads of /users. No live calls in tests — every function takes an injectable
//  `fetchImpl` defaulting to the global fetch, so the sync tests mock the Directory API entirely.
//  Secrets (client secret, refresh token) are passed in and NEVER logged here.
// ─────────────────────────────────────────────────────────────────────────────
import type { GoogleConfig } from "./config";
import { tokenEndpoint } from "./config";
import type { DirectoryUser } from "./map";

type FetchImpl = typeof fetch;

const DIRECTORY_BASE = "https://admin.googleapis.com/admin/directory/v1";
// projection=full gives name, organizations[].department/title and orgUnitPath; fields trims the rest.
const USER_FIELDS =
  "nextPageToken,users(id,primaryEmail,suspended,archived,orgUnitPath,name(givenName,familyName,fullName),organizations(department,title,primary))";

/** Thrown when the connecting user is not a Workspace admin, so the Directory API refuses the read.
 *  The connect/sync flow surfaces this as a clear "you must be a Google Workspace admin" message
 *  rather than an opaque failure. */
export class NotWorkspaceAdminError extends Error {
  constructor(message = "not_workspace_admin") {
    super(message);
    this.name = "NotWorkspaceAdminError";
  }
}

export interface TokenResult {
  accessToken: string;
  refreshToken: string | null;
  expiresIn: number;
  scope: string;
  /** The Workspace primary domain (hd claim) — our directory label; Google has no "tenant id". */
  hostedDomain: string | null;
  /** The connecting admin's e-mail (from the id_token), for display only. */
  adminEmail: string | null;
}

/** Decode selected claims from an id_token WITHOUT verifying it (Google issued it to us over TLS at
 *  the token endpoint; we use it only as a label, never as an authz decision). */
function claimsFromIdToken(idToken: string | undefined): { hd: string | null; email: string | null } {
  if (!idToken) return { hd: null, email: null };
  try {
    const payload = idToken.split(".")[1];
    if (!payload) return { hd: null, email: null };
    const json = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return {
      hd: typeof json.hd === "string" ? json.hd.toLowerCase() : null,
      email: typeof json.email === "string" ? json.email.toLowerCase() : null,
    };
  } catch {
    return { hd: null, email: null };
  }
}

async function postToken(
  cfg: GoogleConfig,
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
    // Surface Google's error code (e.g. invalid_grant) but never the request body/secret.
    const code = json?.error || `http_${res.status}`;
    const desc = (json?.error_description || "").split("\n")[0]?.slice(0, 200) || "";
    throw new Error(`Google token endpoint error: ${code}${desc ? ` — ${desc}` : ""}`);
  }
  const claims = claimsFromIdToken(json.id_token);
  return {
    accessToken: String(json.access_token ?? ""),
    refreshToken: json.refresh_token ? String(json.refresh_token) : null,
    expiresIn: Number(json.expires_in ?? 3600),
    scope: String(json.scope ?? ""),
    hostedDomain: claims.hd,
    adminEmail: claims.email,
  };
}

/** Exchange an authorization code for tokens (connect flow). */
export async function exchangeCodeForTokens(
  cfg: GoogleConfig,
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
    },
    fetchImpl,
  );
}

/** Refresh an access token (every sync). Google does NOT rotate the refresh token by default, so the
 *  response usually omits it — we keep the stored one. */
export async function refreshAccessToken(
  cfg: GoogleConfig,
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
    },
    fetchImpl,
  );
}

/** True when a Directory API error body/status means the caller lacks directory (admin) access. */
function isNotAuthorized(status: number, json: any): boolean {
  if (status === 401) return true;
  if (status !== 403) return false;
  const reasons: string[] = [];
  const errs = json?.error?.errors;
  if (Array.isArray(errs)) for (const e of errs) if (e?.reason) reasons.push(String(e.reason));
  const msg = String(json?.error?.message ?? "").toLowerCase();
  return (
    reasons.some((r) => /notauthorized|forbidden|insufficientpermissions/i.test(r)) ||
    msg.includes("not authorized to access this resource")
  );
}

/**
 * Read ALL directory users for the connected customer, following nextPageToken. suspended/archived
 * are included so leavers show. Throws NotWorkspaceAdminError when the token lacks directory access
 * (the connecting user was not a Workspace admin), so the caller can say so plainly.
 */
export async function fetchAllUsers(
  accessToken: string,
  fetchImpl: FetchImpl = fetch,
  opts: { pageSize?: number; maxPages?: number } = {},
): Promise<DirectoryUser[]> {
  const pageSize = Math.min(Math.max(opts.pageSize ?? 500, 1), 500); // Directory API max is 500
  const maxPages = opts.maxPages ?? 400; // hard safety bound: up to ~200k users
  const out: DirectoryUser[] = [];
  let pageToken: string | null = null;
  let pages = 0;
  do {
    const q = new URLSearchParams({
      customer: "my_customer",
      maxResults: String(pageSize),
      projection: "full",
      orderBy: "email",
      viewType: "admin_view",
      fields: USER_FIELDS,
    });
    if (pageToken) q.set("pageToken", pageToken);
    const res = await fetchImpl(`${DIRECTORY_BASE}/users?${q.toString()}`, {
      headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
    });
    const text = await res.text();
    let json: any = {};
    try { json = text ? JSON.parse(text) : {}; } catch { json = {}; }
    if (!res.ok) {
      if (isNotAuthorized(res.status, json)) throw new NotWorkspaceAdminError();
      const code = json?.error?.errors?.[0]?.reason || json?.error?.status || `http_${res.status}`;
      throw new Error(`Google Directory /users error: ${code}`);
    }
    for (const u of json.users ?? []) out.push(u as DirectoryUser);
    pageToken = typeof json.nextPageToken === "string" && json.nextPageToken ? json.nextPageToken : null;
    pages += 1;
  } while (pageToken && pages < maxPages);
  return out;
}
