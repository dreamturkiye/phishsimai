-- PS-DARKWEB-01 — Dark Web Exposure snapshot cache (additive, idempotent).
-- Stores ONLY counts + breach metadata (name/date/dataClasses). NEVER a raw breached
-- password or credential value. scope = 'org' (panel rollup) | 'target:<id>' (feeds the
-- Human Risk Score). Mirrors server/darkweb/ensure.ts exactly; safe to run more than once.
CREATE TABLE IF NOT EXISTS darkweb_exposure_snapshots (
  id serial PRIMARY KEY,
  "orgId" integer NOT NULL,
  "scope" varchar(64) NOT NULL DEFAULT 'org',
  "count" integer NOT NULL DEFAULT 0,
  "breaches" jsonb NOT NULL DEFAULT '[]'::jsonb,
  "source" varchar(16) NOT NULL DEFAULT 'none',
  "status" varchar(16) NOT NULL DEFAULT 'not_checked',
  "note" text,
  "checkedAt" timestamptz NOT NULL DEFAULT now(),
  "createdAt" timestamptz NOT NULL DEFAULT now(),
  "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS darkweb_exposure_orgId_idx ON darkweb_exposure_snapshots ("orgId");
CREATE UNIQUE INDEX IF NOT EXISTS darkweb_exposure_org_scope_uniq ON darkweb_exposure_snapshots ("orgId", "scope");
