-- PS-TIER3-CERT-01: training/exam completion certificates (rendered as Turkish-safe print-to-PDF HTML).
-- ADDITIVE + IDEMPOTENT (also self-healed at runtime by server/db/ensureRuntime.ts).
-- Apply on prod via Vercel Storage → phishsim-prod → Query (Read-only OFF), as ONE block; VERIFY below.

CREATE TABLE IF NOT EXISTS training_certificates (
    id serial PRIMARY KEY,
    "orgId" integer NOT NULL,
    "certId" varchar(40) NOT NULL,
    "targetId" integer,
    "userId" integer,
    "recipientName" varchar(255) NOT NULL,
    "moduleId" integer,
    "moduleTitle" varchar(255) NOT NULL,
    "score" integer NOT NULL,
    "grade" varchar(2) NOT NULL,
    "language" language NOT NULL DEFAULT 'tr',
    "issuedByUserId" integer,
    "issuedAt" timestamptz NOT NULL DEFAULT now()
  );
CREATE INDEX IF NOT EXISTS training_certificates_orgId_idx ON training_certificates ("orgId");
CREATE UNIQUE INDEX IF NOT EXISTS training_certificates_certId_uniq ON training_certificates ("certId");

-- VERIFY (expect 1):
--   SELECT table_name FROM information_schema.tables WHERE table_name = 'training_certificates';
