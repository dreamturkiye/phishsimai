-- PS-I18N-APP — per-account UI locale column. READY TO APPLY, NOT YET APPLIED.
--
-- ⚠️ BLOCKED: the PhishSim prod DB (Neon project `phishsim-prod` / endpoint `ep-spring-leaf`,
-- per repo CLAUDE.md) is NOT reachable from the Neon connection available to the agent — only
-- `ugc-agency` (ScrollFuel, the DB CLAUDE.md explicitly warns is the WRONG one: ep-purple-surf)
-- and `VellaChat` are visible. Applying this to a reachable-but-wrong DB is exactly the hazard
-- CLAUDE.md documents, so the migration was deliberately NOT run. A human/operator with
-- phishsim-prod access must apply it against ep-spring-leaf and verify, THEN a follow-up wires
-- `users.locale` into the Drizzle schema + a tRPC setter (see OPEN-COMMITMENTS PS-I18N-APP).
--
-- Additive + safe: reuses the existing `language` enum ('en','es','tr'); default 'en' backfills
-- every existing row to 'en', so nothing changes for current English customers.

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "locale" "language" NOT NULL DEFAULT 'en';

-- Verify (per CLAUDE.md: check the object, not the journal):
--   SELECT column_name, data_type, column_default, is_nullable
--   FROM information_schema.columns
--   WHERE table_name = 'users' AND column_name = 'locale';
-- Expected: one row, udt=language, default 'en'::language, NOT NULL.
