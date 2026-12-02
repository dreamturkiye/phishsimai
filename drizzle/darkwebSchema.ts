// PS-DARKWEB-01 — Drizzle table def for the Dark Web Exposure snapshot cache.
//
// ADDITIVE ONLY. Created in prod by migration drizzle/pg/0055_darkweb_exposure.sql AND
// self-healed at runtime by ensureDarkwebTables() (server/darkweb/ensure.ts) with the same
// idempotent `CREATE TABLE IF NOT EXISTS`. Column naming follows the product tables
// (camelCase quoted identifiers: orgId, checkedAt, createdAt).
//
// PRIVACY: this table stores only COUNTS and breach METADATA (name / date / dataClasses).
// It NEVER stores a raw breached password or any credential value. `scope` is either
// 'org' (the panel rollup) or 'target:<id>' (a per-enrolled-target row that feeds the
// Human Risk Score). Those ids/emails are the org's own enrolled users, for whom we hold
// consent — never a third party.
import { integer, jsonb, pgTable, serial, text, timestamp, varchar, index, uniqueIndex } from "drizzle-orm/pg-core";

export interface StoredBreachRef {
  name: string;
  date: string | null;
  dataClasses: string[];
}

export const darkwebExposureSnapshots = pgTable("darkweb_exposure_snapshots", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  scope: varchar("scope", { length: 64 }).default("org").notNull(), // 'org' | 'target:<id>'
  count: integer("count").default(0).notNull(),
  breaches: jsonb("breaches").$type<StoredBreachRef[]>().default([]).notNull(),
  source: varchar("source", { length: 16 }).default("none").notNull(), // xposedornot | hibp | none
  status: varchar("status", { length: 16 }).default("not_checked").notNull(), // checked | not_checked
  note: text("note"),
  checkedAt: timestamp("checkedAt", { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("darkweb_exposure_orgId_idx").on(t.orgId),
  uniqueIndex("darkweb_exposure_org_scope_uniq").on(t.orgId, t.scope),
]);

export type DarkwebExposureSnapshot = typeof darkwebExposureSnapshots.$inferSelect;
