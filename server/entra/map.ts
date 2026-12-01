// ─────────────────────────────────────────────────────────────────────────────
//  PS-ENTRA-DIRSYNC-01 — pure Graph→target mapping and sync planning.
//
//  PURE and DB-free, exactly like server/lib/complianceGuard.ts: the compliance floor and the cap
//  are enforced here against plain inputs, so the rules are trivially testable and cannot drift. The
//  sync engine (sync.ts) does IO around these functions; the decisions live here.
//
//  COMPLIANCE FLOOR (mandatory, identical to CSV/bulk import): only users whose e-mail domain is a
//  VERIFIED enrolled domain for the org are importable. Everyone else is reported as skipped and is
//  NEVER written as a target. We reuse domainEnrolled so the predicate is byte-for-byte the same.
// ─────────────────────────────────────────────────────────────────────────────
import { domainEnrolled } from "../lib/complianceGuard";

/** A Microsoft Graph user, trimmed to the fields we read (see graph.ts $select). */
export interface GraphUser {
  id: string;
  mail?: string | null;
  userPrincipalName?: string | null;
  displayName?: string | null;
  givenName?: string | null;
  surname?: string | null;
  jobTitle?: string | null;
  department?: string | null;
  accountEnabled?: boolean | null;
}

/** A target as the directory sync wants to write it. */
export interface MappedTarget {
  externalId: string;
  email: string;
  firstName: string;
  lastName: string;
  title: string | null;
  department: string | null;
  accountEnabled: boolean;
}

export type SkipReason = "no_email" | "unverified_domain" | "disabled" | "over_cap";

export interface SkippedUser {
  externalId: string;
  email: string | null;
  reason: SkipReason;
}

export interface MappingResult {
  importable: MappedTarget[];      // enabled, verified-domain, deduped, within cap
  skipped: SkippedUser[];
  skippedDomains: string[];        // distinct unverified domains seen (for the admin's status line)
}

/** Best-effort e-mail for a Graph user: `mail` first, else a mail-shaped `userPrincipalName`. */
export function graphEmail(u: GraphUser): string | null {
  const mail = (u.mail ?? "").trim().toLowerCase();
  if (mail && mail.includes("@")) return mail;
  const upn = (u.userPrincipalName ?? "").trim().toLowerCase();
  // UPNs can be non-routable (#EXT#, onmicrosoft guests). Only accept a plain addressable one.
  if (upn && upn.includes("@") && !upn.includes("#")) return upn;
  return null;
}

function splitName(u: GraphUser, email: string): { firstName: string; lastName: string } {
  const given = (u.givenName ?? "").trim();
  const sur = (u.surname ?? "").trim();
  if (given || sur) return { firstName: given, lastName: sur };
  const dn = (u.displayName ?? "").trim();
  if (dn) {
    const parts = dn.split(/\s+/);
    if (parts.length === 1) return { firstName: parts[0], lastName: "" };
    return { firstName: parts.slice(0, -1).join(" "), lastName: parts[parts.length - 1] };
  }
  // Last resort: derive something human from the local part so the row is never blank.
  const local = email.split("@")[0] ?? email;
  return { firstName: local, lastName: "" };
}

export interface MapOptions {
  /** Verified/enrolled domains for the org (the compliance floor). */
  verifiedDomains: string[];
  /**
   * Remaining target headroom for a non-full (free/expired) org, or null for unlimited (paid).
   * Imports beyond this are reported as skipped:"over_cap" — never written — matching PS-GATE-01.
   */
  remainingCap: number | null;
}

/**
 * Map a page-complete list of Graph users to targets, applying the compliance floor, dedupe (by
 * e-mail, keeping the first enabled occurrence), the leaver rule (disabled accounts are not
 * importable) and the plan cap. Deterministic and side-effect-free.
 */
export function mapGraphUsersToTargets(users: GraphUser[], opts: MapOptions): MappingResult {
  const verified = opts.verifiedDomains ?? [];
  const importable: MappedTarget[] = [];
  const skipped: SkippedUser[] = [];
  const skippedDomains = new Set<string>();
  const seenEmail = new Set<string>();
  let room = opts.remainingCap;

  for (const u of users) {
    const email = graphEmail(u);
    if (!email) {
      skipped.push({ externalId: u.id, email: null, reason: "no_email" });
      continue;
    }
    if (u.accountEnabled === false) {
      // A disabled account is a leaver, never a fresh import. sync.ts handles deactivation.
      skipped.push({ externalId: u.id, email, reason: "disabled" });
      continue;
    }
    const domain = email.split("@")[1]?.toLowerCase() ?? "";
    if (!domain || !domainEnrolled(domain, verified)) {
      if (domain) skippedDomains.add(domain);
      skipped.push({ externalId: u.id, email, reason: "unverified_domain" });
      continue;
    }
    if (seenEmail.has(email)) continue; // de-dupe within the directory page set
    if (room !== null && room <= 0) {
      skipped.push({ externalId: u.id, email, reason: "over_cap" });
      continue;
    }
    seenEmail.add(email);
    if (room !== null) room -= 1;
    const { firstName, lastName } = splitName(u, email);
    importable.push({
      externalId: u.id,
      email,
      firstName,
      lastName,
      title: (u.jobTitle ?? "").trim() || null,
      department: (u.department ?? "").trim() || null,
      accountEnabled: true,
    });
  }

  return { importable, skipped, skippedDomains: Array.from(skippedDomains).sort() };
}

/** An existing target row, as the leaver planner needs it. */
export interface ExistingTarget {
  id: number;
  email: string;
  source: string;
  externalId: string | null;
  isActive: boolean;
}

export interface LeaverPlan {
  /** target ids to deactivate (set isActive=false) — present-but-disabled or vanished leavers. */
  deactivateIds: number[];
}

/**
 * Decide which Entra-sourced targets are leavers. A leaver is an Entra-owned (source='entra')
 * target that is currently active but whose directory id is NO LONGER in the set of currently
 * ENABLED directory users. We deactivate (never delete) to preserve campaign history / FKs. Rows
 * added manually or by CSV (source!='entra') are NEVER touched by directory sync.
 *
 * @param enabledExternalIds external ids of users the directory currently reports as enabled.
 */
export function planLeavers(existing: ExistingTarget[], enabledExternalIds: Set<string>): LeaverPlan {
  const deactivateIds: number[] = [];
  for (const t of existing) {
    if (t.source !== "entra") continue;
    if (!t.isActive) continue;
    if (!t.externalId || !enabledExternalIds.has(t.externalId)) deactivateIds.push(t.id);
  }
  return { deactivateIds };
}
