// ─────────────────────────────────────────────────────────────────────────────
//  PS-GOOGLE-DIRSYNC-01 — pure Directory→target mapping and sync planning.
//
//  PURE and DB-free, exactly like server/entra/map.ts and server/lib/complianceGuard.ts: the
//  compliance floor and the cap are enforced here against plain inputs, so the rules are trivially
//  testable and cannot drift. The sync engine (sync.ts) does IO around these functions.
//
//  COMPLIANCE FLOOR (mandatory, identical to CSV/Entra): only users whose e-mail domain is a VERIFIED
//  enrolled domain for the org are importable. Everyone else is reported as skipped and is NEVER
//  written as a target. We reuse domainEnrolled so the predicate is byte-for-byte the same.
// ─────────────────────────────────────────────────────────────────────────────
import { domainEnrolled } from "../lib/complianceGuard";

/** A Google Admin SDK Directory user, trimmed to the fields we read (see directory.ts projection). */
export interface DirectoryUser {
  id: string;
  primaryEmail?: string | null;
  name?: { givenName?: string | null; familyName?: string | null; fullName?: string | null } | null;
  suspended?: boolean | null;
  archived?: boolean | null;
  orgUnitPath?: string | null;
  // organizations[].department is the closest analogue to Entra's `department`.
  organizations?: Array<{ department?: string | null; title?: string | null; primary?: boolean | null }> | null;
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

/** Best-effort e-mail for a Directory user: `primaryEmail` only (Google's canonical addressable id). */
export function directoryEmail(u: DirectoryUser): string | null {
  const mail = (u.primaryEmail ?? "").trim().toLowerCase();
  if (mail && mail.includes("@")) return mail;
  return null;
}

/** The department/org-unit label we map onto a target's department. Prefers the primary organization's
 *  department, then any organization's department, then a trimmed single-segment orgUnitPath. */
export function directoryDepartment(u: DirectoryUser): string | null {
  const orgs = u.organizations ?? [];
  const primary = orgs.find((o) => o?.primary)?.department?.trim();
  if (primary) return primary;
  const any = orgs.map((o) => o?.department?.trim()).find((d) => !!d);
  if (any) return any;
  const ou = (u.orgUnitPath ?? "").trim();
  if (ou && ou !== "/") return ou.replace(/^\//, "").split("/").filter(Boolean).pop() ?? null;
  return null;
}

function directoryTitle(u: DirectoryUser): string | null {
  const orgs = u.organizations ?? [];
  const primary = orgs.find((o) => o?.primary)?.title?.trim();
  if (primary) return primary;
  const any = orgs.map((o) => o?.title?.trim()).find((t) => !!t);
  return any || null;
}

function splitName(u: DirectoryUser, email: string): { firstName: string; lastName: string } {
  const given = (u.name?.givenName ?? "").trim();
  const sur = (u.name?.familyName ?? "").trim();
  if (given || sur) return { firstName: given, lastName: sur };
  const dn = (u.name?.fullName ?? "").trim();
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
 * Map a page-complete list of Directory users to targets, applying the compliance floor, dedupe (by
 * e-mail, keeping the first enabled occurrence), the leaver rule (suspended/archived accounts are not
 * importable) and the plan cap. Deterministic and side-effect-free.
 */
export function mapDirectoryUsersToTargets(users: DirectoryUser[], opts: MapOptions): MappingResult {
  const verified = opts.verifiedDomains ?? [];
  const importable: MappedTarget[] = [];
  const skipped: SkippedUser[] = [];
  const skippedDomains = new Set<string>();
  const seenEmail = new Set<string>();
  let room = opts.remainingCap;

  for (const u of users) {
    const email = directoryEmail(u);
    if (!email) {
      skipped.push({ externalId: u.id, email: null, reason: "no_email" });
      continue;
    }
    if (u.suspended === true || u.archived === true) {
      // A suspended/archived account is a leaver, never a fresh import. sync.ts handles deactivation.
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
      title: directoryTitle(u),
      department: directoryDepartment(u),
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
  /** target ids to deactivate (set isActive=false) — present-but-suspended or vanished leavers. */
  deactivateIds: number[];
}

/**
 * Decide which Google-sourced targets are leavers. A leaver is a Google-owned (source='google')
 * target that is currently active but whose directory id is NO LONGER in the set of currently ACTIVE
 * directory users. We deactivate (never delete) to preserve campaign history / FKs. Rows added
 * manually, by CSV or by Entra (source!='google') are NEVER touched by Google directory sync.
 *
 * @param activeExternalIds external ids of users the directory currently reports as active.
 */
export function planLeavers(existing: ExistingTarget[], activeExternalIds: Set<string>): LeaverPlan {
  const deactivateIds: number[] = [];
  for (const t of existing) {
    if (t.source !== "google") continue;
    if (!t.isActive) continue;
    if (!t.externalId || !activeExternalIds.has(t.externalId)) deactivateIds.push(t.id);
  }
  return { deactivateIds };
}
