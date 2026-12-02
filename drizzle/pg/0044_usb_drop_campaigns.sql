-- PS-USB-DROP-01: USB-drop simulation campaign type + per-target bait artifacts.
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/tier2/ensure.ts → ensureTier2Tables).
--
-- Apply on prod via Vercel → phishsimai → Storage → phishsim-prod → Query (Read-only OFF), as ONE
-- block. Then VERIFY against information_schema (see the SELECT at the bottom).

-- Delivery channel on the shared campaigns table. 'email' default keeps every existing campaign
-- behaving exactly as before; 'usb_drop' generates downloadable bait documents instead of email.
ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS "campaignType" varchar(16) NOT NULL DEFAULT 'email';

CREATE TABLE IF NOT EXISTS usb_campaign_artifacts (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "campaignId" integer NOT NULL,
    "targetId" integer NOT NULL,
    "campaignResultId" integer,
    "trackingToken" varchar(128) NOT NULL,
    "fileName" varchar(255) NOT NULL,
    "openedAt" timestamptz,
    "openIp" varchar(45),
    "openUa" text,
    "createdAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE INDEX IF NOT EXISTS usb_campaign_artifacts_orgId_idx ON usb_campaign_artifacts ("orgId");
CREATE INDEX IF NOT EXISTS usb_campaign_artifacts_campaignId_idx ON usb_campaign_artifacts ("campaignId");
CREATE UNIQUE INDEX IF NOT EXISTS usb_campaign_artifacts_token_uniq ON usb_campaign_artifacts ("trackingToken");

-- VERIFY (expect the column + 1 table):
--   SELECT column_name FROM information_schema.columns
--    WHERE table_name='campaigns' AND column_name='campaignType';
--   SELECT table_name FROM information_schema.tables WHERE table_name='usb_campaign_artifacts';
