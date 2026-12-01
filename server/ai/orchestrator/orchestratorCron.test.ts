// PS-AI-CORE-03 — the orchestrator's daily cron must exist, be a valid daily cron, and run
// AFTER the autonomy chain (Rex→Dex→snapshot→compute→promote→janet@08:00) so it never perturbs
// the ordering guaranteed by cronOrdering.test.ts. Its path also must not collide with any needle
// that test matches on.
import { describe, it, expect } from "vitest";
import fs from "fs";
import path from "path";

const vercel = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "vercel.json"), "utf8"));
const crons: Array<{ path: string; schedule: string }> = vercel.crons;

function minuteOfDay(schedule: string): number {
  const [m, h, dom, mon, dow] = schedule.split(/\s+/);
  expect(dom, `expected a daily cron: ${schedule}`).toBe("*");
  expect(mon).toBe("*");
  expect(dow).toBe("*");
  expect(/^\d+$/.test(m) && /^\d+$/.test(h), `fixed time expected: ${schedule}`).toBe(true);
  return Number(h) * 60 + Number(m);
}

describe("orchestrator daily cron", () => {
  const tick = crons.filter((c) => c.path.includes("/api/ai/orchestrator/tick"));
  const janet = crons.filter((c) => c.path.includes("/api/os/janet"));

  it("is registered exactly once", () => {
    expect(tick).toHaveLength(1);
  });

  it("is a valid daily cron that runs after janet's 08:00 standup", () => {
    const tickMin = minuteOfDay(tick[0].schedule);
    const janetMin = minuteOfDay(janet[0].schedule);
    expect(tickMin).toBeGreaterThan(janetMin);
    expect(tickMin).toBeLessThan(24 * 60);
  });

  it("does not collide with the autonomy-chain ordering needles", () => {
    const needles = ["metrics-snapshot", "autonomy?action=compute", "autonomy-promote", "/api/os/rex", "/api/os/dex"];
    for (const n of needles) expect(tick[0].path.includes(n)).toBe(false);
  });
});
