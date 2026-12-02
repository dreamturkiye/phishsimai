-- PS-SMS-01: per-org SMS send path — customer-selectable gateway (Netgsm | İleti Merkezi), each org
-- with its OWN encrypted credentials; no central/shared SMS account. ADDITIVE + IDEMPOTENT (also
-- self-healed at runtime by server/db/ensureRuntime.ts + server/sms/ensure.ts).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

-- Mobile number on targets (the SMS recipient). Nullable; existing rows untouched.
ALTER TABLE targets ADD COLUMN IF NOT EXISTS "phone" varchar(32);

-- Per-org SMS gateway config. credentialsEnc = AES-256-GCM ciphertext of the credential object.
-- provider is a typed varchar (not a pg enum) so this self-heals without an enum-type dependency.
CREATE TABLE IF NOT EXISTS sms_configs (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "provider" varchar(16) NOT NULL DEFAULT 'netgsm',
    "credentialsEnc" text,
    "senderId" varchar(32),
    "enabled" boolean NOT NULL DEFAULT false,
    "lastStatus" varchar(32),
    "lastError" text,
    "lastSendAt" timestamptz,
    "updatedByUserId" integer,
    "createdAt" timestamptz NOT NULL DEFAULT now(),
    "updatedAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE UNIQUE INDEX IF NOT EXISTS sms_configs_orgId_uniq ON sms_configs ("orgId");

-- Per-org do-not-sms (ret) suppression list, honoured by the shared SMS compliance floor.
CREATE TABLE IF NOT EXISTS org_do_not_sms (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "phone" varchar(32) NOT NULL,
    "reason" varchar(255),
    "source" varchar(16) NOT NULL DEFAULT 'manual',
    "createdByUserId" integer,
    "createdAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE INDEX IF NOT EXISTS org_do_not_sms_orgId_idx ON org_do_not_sms ("orgId");
CREATE UNIQUE INDEX IF NOT EXISTS org_do_not_sms_org_phone_uniq ON org_do_not_sms ("orgId", "phone");

-- VERIFY (expect 3):
--   SELECT count(*) FROM information_schema.tables  WHERE table_name IN ('sms_configs','org_do_not_sms');   -- expect 2
--   SELECT count(*) FROM information_schema.columns WHERE table_name = 'targets' AND column_name = 'phone';  -- expect 1
