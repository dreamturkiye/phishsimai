// PS-DARKWEB-01 — provider dispatch. ONE place decides which breach source runs, so the
// UI and service layer never know or care which one answered.
//
//   • HIBP_API_KEY present  → HIBP (Pro): verified-DOMAIN search. Drop-in, zero code change.
//   • otherwise             → XposedOrNot (free): per-ENROLLED-EMAIL check, aggregated.
//   • ALWAYS, alongside     → the free Pwned Passwords k-anonymity signal (no key).
//
// The free password signal always "runs" in that dispatch always exposes it; with no stored
// credentials to check it reports checked:0 honestly (see pwnedPasswords.ts).
import type { BreachProvider } from "./types";
import { xposedOrNotProvider } from "./xposedornot";
import { hibpProvider, hibpApiKey } from "./hibp";
import { runPasswordSignal } from "./pwnedPasswords";
import type { PasswordSignal } from "./types";

export type DispatchMode = "domain" | "email";

/** The active breach provider and the scope it works at. */
export function selectProvider(): { provider: BreachProvider; mode: DispatchMode } {
  if (hibpApiKey()) return { provider: hibpProvider, mode: "domain" };
  return { provider: xposedOrNotProvider, mode: "email" };
}

/** The free password-reuse signal, always available (no key). */
export function passwordSignal(candidates: string[] = []): Promise<PasswordSignal> {
  return runPasswordSignal(candidates);
}
