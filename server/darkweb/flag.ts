// PS-DARKWEB-01 — the feature flag. Dark Web Exposure is ON by default for ALL tiers
// (the data sources are free; founder-confirmed it is NOT gated, no paywall). The flag
// exists only so the panel can be switched OFF org-wide in an incident, never to gate by
// plan. Set DARKWEB_EXPOSURE_ENABLED to a falsey value ("0" | "false" | "off" | "no") to
// disable; anything else (including unset) means ON.
export function isDarkwebEnabled(): boolean {
  const v = (process.env.DARKWEB_EXPOSURE_ENABLED ?? "").trim().toLowerCase();
  if (v === "0" || v === "false" || v === "off" || v === "no") return false;
  return true; // default ON
}
