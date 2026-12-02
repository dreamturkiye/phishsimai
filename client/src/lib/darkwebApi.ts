// PS-DARKWEB-01 — typed client for /api/darkweb/* (server/darkweb/http.ts).
// Sends the session cookie. Errors surface the server's plain-language `error` string.
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type ExposureStatus = "checked" | "not_checked";
export type ExposureSource = "xposedornot" | "hibp" | "none";

export interface BreachRef {
  name: string;
  date: string | null;
  dataClasses: string[];
}
export interface NormalizedExposure {
  count: number;
  breaches: BreachRef[];
  source: ExposureSource;
  checkedAt: string;
  status: ExposureStatus;
  note?: string;
}
export interface DarkwebResponse {
  ok: true;
  enabled: boolean;
  exposure: NormalizedExposure | null;
  targets: { scope: string; count: number; breaches: BreachRef[]; status: ExposureStatus }[];
}
export interface RefreshResponse {
  ok: true;
  enabled: boolean;
  exposure: NormalizedExposure;
  scopeSize: number;
  passwordSignal: { available: boolean; checked: number; pwned: number; status: ExposureStatus; note?: string };
}

async function dwFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(path, { ...init, credentials: "include", headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const text = await r.text();
  let d: any = {};
  try { d = text ? JSON.parse(text) : {}; } catch { /* non-JSON */ }
  if (!r.ok) throw new Error(d?.error || `HTTP ${r.status}`);
  return d as T;
}

export const darkwebKeys = {
  exposure: (orgId: number) => ["darkweb", "exposure", orgId] as const,
};

export function useDarkwebExposure(orgId?: number) {
  return useQuery({
    queryKey: darkwebKeys.exposure(orgId ?? 0),
    enabled: !!orgId,
    queryFn: () => dwFetch<DarkwebResponse>(`/api/darkweb/exposure?orgId=${orgId}`),
    staleTime: 60_000,
  });
}

export function useRefreshDarkweb(orgId?: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => dwFetch<RefreshResponse>(`/api/darkweb/refresh`, { method: "POST", body: JSON.stringify({ orgId }) }),
    onSuccess: () => { if (orgId) qc.invalidateQueries({ queryKey: darkwebKeys.exposure(orgId) }); },
  });
}
