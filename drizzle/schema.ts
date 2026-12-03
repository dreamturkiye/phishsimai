import {
  boolean,
  integer,
  serial,
  pgEnum,
  pgTable,
  text,
  timestamp,
  varchar,
  jsonb,
  real,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ─── Enums (Postgres named types — one declaration per distinct value set) ─────
export const userRole = pgEnum("user_role", ["user", "admin"]);
export const memberRole = pgEnum("member_role", ["admin", "member"]);
export const orgPlan = pgEnum("org_plan", ["free", "starter", "growth", "pro", "unlimited", "enterprise"]);
export const language = pgEnum("language", ["en", "es", "tr"]);
export const attackType = pgEnum("attack_type", [
  "credential_harvest", "link_click", "attachment", "vishing", "smishing", "pretexting"
]);
export const templateDifficulty = pgEnum("template_difficulty", ["easy", "medium", "hard"]);
export const campaignStatus = pgEnum("campaign_status", ["draft", "scheduled", "active", "completed", "paused"]);
export const moduleDifficulty = pgEnum("module_difficulty", ["beginner", "intermediate", "advanced"]);
export const orgStatus = pgEnum("org_status", ["active", "suspended", "trial"]);
export const subscriptionPlan = pgEnum("subscription_plan", ["starter", "professional", "enterprise"]);
export const subscriptionStatus = pgEnum("subscription_status", ["active", "suspended", "pending"]);
export const feedbackCategory = pgEnum("feedback_category", ["bug", "ux", "feature", "praise", "other"]);
export const loginPageBrand = pgEnum("login_page_brand", ["microsoft365", "google_workspace", "okta", "generic_it"]);

// ─── Users ───────────────────────────────────────────────────────────────────
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: userRole("role").default("user").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
  lastSignedIn: timestamp("lastSignedIn", { withTimezone: true }).defaultNow().notNull(),
  passwordHash: varchar("passwordHash", { length: 255 }),
  // PS-I18N-APP (2026-12-01): per-account UI locale. Mirrors the APPLIED prod column exactly
  // (docs/migrations/PS-I18N-LOCALE.sql, verified 2026-12-01: udt `language`, NOT NULL, default
  // 'en'). Reuses the existing `language` enum ('en','es','tr'); the app only ever writes en|tr.
  // No new drizzle migration was generated for this column — it was applied by hand through
  // Vercel Storage → phishsim-prod → Query (see CLAUDE.md "Production database").
  locale: language("locale").default("en").notNull(),
  // PS-TIER3-PWPOLICY-01: when the password was last set/changed, for per-org expiry policy. Nullable
  // so pre-existing rows (unknown change time) are never force-expired; set on register and change.
  passwordChangedAt: timestamp("passwordChangedAt", { withTimezone: true }),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// ─── Organizations ────────────────────────────────────────────────────────────
export const organizations = pgTable("organizations", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  slug: varchar("slug", { length: 100 }).notNull().unique(),
  logoUrl: text("logoUrl"),
  gamificationEnabled: boolean("gamificationEnabled").default(false).notNull(),
  trainingEnabled: boolean("trainingEnabled").default(true).notNull(),
  stripeCustomerId: varchar("stripeCustomerId", { length: 64 }),
  stripeSubscriptionId: varchar("stripeSubscriptionId", { length: 64 }),
  stripePriceId: varchar("stripePriceId", { length: 64 }),
  plan: orgPlan("plan").default("free").notNull(),
  planActivatedAt: timestamp("planActivatedAt", { withTimezone: true }),
  planExpiresAt: timestamp("planExpiresAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
});

export type Organization = typeof organizations.$inferSelect;

// ─── Org Members ─────────────────────────────────────────────────────────────
export const orgMembers = pgTable("org_members", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  userId: integer("userId").notNull(),
  role: memberRole("role").default("member").notNull(),
  joinedAt: timestamp("joinedAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("org_members_orgId_idx").on(t.orgId),
  index("org_members_userId_idx").on(t.userId),
]);

export type OrgMember = typeof orgMembers.$inferSelect;

// ─── Invites ──────────────────────────────────────────────────────────────────
export const invites = pgTable("invites", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  token: varchar("token", { length: 128 }).notNull().unique(),
  role: memberRole("role").default("member").notNull(),
  expiresAt: timestamp("expiresAt", { withTimezone: true }).notNull(),
  acceptedAt: timestamp("acceptedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("invites_orgId_idx").on(t.orgId),
  index("invites_token_idx").on(t.token),
]);

export type Invite = typeof invites.$inferSelect;

// ─── Departments ──────────────────────────────────────────────────────────────
export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  name: varchar("name", { length: 100 }).notNull(),
  isDefault: boolean("isDefault").default(false).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("departments_orgId_idx").on(t.orgId),
]);

export type Department = typeof departments.$inferSelect;

// ─── Targets (Employees) ──────────────────────────────────────────────────────
export const targets = pgTable("targets", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  departmentId: integer("departmentId"),
  firstName: varchar("firstName", { length: 100 }).notNull(),
  lastName: varchar("lastName", { length: 100 }).notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  title: varchar("title", { length: 150 }),
  isActive: boolean("isActive").default(true).notNull(),
  // PS-ENTRA-DIRSYNC-01: provenance. 'manual' = added by hand / CSV; 'entra' = pulled from a
  // Microsoft 365 / Entra ID directory sync. externalId is the Entra user object id, so a resync
  // can match, reactivate and (for leavers) deactivate exactly the rows it owns — never the
  // manually-added ones. Both nullable/defaulted so existing rows and the CSV path are untouched.
  source: varchar("source", { length: 16 }).default("manual").notNull(),
  externalId: varchar("externalId", { length: 128 }),
  // PS-SMS-01: optional mobile number for SMS paths (smishing simulation, survey/policy by SMS).
  // Additive + nullable so existing rows and the CSV/directory-sync paths are untouched.
  phone: varchar("phone", { length: 32 }),
  // PS-TIER3-RECYCLE-01: soft-delete. deletedAt set = in the Recycle Bin (Çöp Kutusu), hidden from
  // every normal list but restorable; hard-delete (purge) still removes the row and is admin-gated.
  deletedAt: timestamp("deletedAt", { withTimezone: true }),
  deletedByUserId: integer("deletedByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("targets_orgId_idx").on(t.orgId),
  index("targets_departmentId_idx").on(t.departmentId),
  index("targets_externalId_idx").on(t.orgId, t.externalId),
]);

export type Target = typeof targets.$inferSelect;

// ─── Templates ────────────────────────────────────────────────────────────────
export const templates = pgTable("templates", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId"),                        // null = built-in/community
  createdByUserId: integer("createdByUserId"),
  name: varchar("name", { length: 255 }).notNull(),
  subject: varchar("subject", { length: 500 }).notNull(),
  senderName: varchar("senderName", { length: 150 }),   // PS-TEMPLATE-SENDER-01: default From display name; campaign inherits it unless overridden
  htmlBody: text("htmlBody").notNull(),
  language: language("language").default("en").notNull(),
  attackType: attackType("attackType").default("credential_harvest").notNull(),
  industry: varchar("industry", { length: 100 }),
  difficulty: templateDifficulty("difficulty").default("medium").notNull(),
  mspTenantId: integer("mspTenantId"),                        // null = not MSP template; set = MSP private template
  isBuiltIn: boolean("isBuiltIn").default(false).notNull(),
  isShared: boolean("isShared").default(false).notNull(),   // shared to community
  moderationStatus: text("moderationStatus").default("pending").notNull(), // PS-MARKETPLACE-GATE-01: pending|approved|rejected — community-visible only when approved
  isMspTemplate: boolean("isMspTemplate").default(false).notNull(), // MSP private template
  tags: jsonb("tags").$type<string[]>().default([]),
  usageCount: integer("usageCount").default(0).notNull(),
  // PS-TIER3-RECYCLE-01: soft-delete (see targets.deletedAt). Built-in templates are never deletable.
  deletedAt: timestamp("deletedAt", { withTimezone: true }),
  deletedByUserId: integer("deletedByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("templates_orgId_idx").on(t.orgId),
  index("templates_isBuiltIn_idx").on(t.isBuiltIn),
  index("templates_isShared_idx").on(t.isShared),
  index("templates_mspTenantId_idx").on(t.mspTenantId),
]);

export type Template = typeof templates.$inferSelect;

// ─── Campaigns ────────────────────────────────────────────────────────────────
export const campaigns = pgTable("campaigns", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  createdByUserId: integer("createdByUserId").notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  templateId: integer("templateId"),
  status: campaignStatus("status").default("draft").notNull(),
  language: language("language").default("en").notNull(),
  targetDepartmentIds: jsonb("targetDepartmentIds").$type<number[]>().default([]),
  targetIds: jsonb("targetIds").$type<number[]>().default([]),
  scheduledAt: timestamp("scheduledAt", { withTimezone: true }),
  completedAt: timestamp("completedAt", { withTimezone: true }),
  isRecurring: boolean("isRecurring").default(false).notNull(),
  cronExpression: varchar("cronExpression", { length: 100 }),
  scheduleCronTaskUid: varchar("scheduleCronTaskUid", { length: 65 }),
  senderName: varchar("senderName", { length: 150 }),
  senderEmail: varchar("senderEmail", { length: 320 }),
  trackingDomain: varchar("trackingDomain", { length: 255 }),
  notes: text("notes"),
  // PS-CAMPAIGN-CREDCAPTURE-01: per-campaign opt-in for showing the simulated credential-harvest
  // landing page on credential_harvest templates. Does not change what /submit/:token records --
  // actual submitted values are still never read or stored (see PS-CREDPAGE-01).
  captureCredentials: boolean("captureCredentials").default(false).notNull(),
  // PS-LOGINPAGE-TEMPLATES-01: which fake login page brand skin to show when captureCredentials is
  // on for a credential_harvest template. Defaults to microsoft365 — the pre-existing hardcoded
  // page — so campaigns created before this feature render exactly as before.
  loginPageBrand: loginPageBrand("loginPageBrand").default("microsoft365").notNull(),
  // PS-USB-DROP-01: campaign delivery channel. 'email' = the classic phishing email (unchanged
  // default, so every existing campaign keeps its exact behaviour); 'usb_drop' = a USB-drop
  // simulation that generates downloadable per-target bait documents instead of sending email. A
  // usb_drop campaign reuses the SAME compliance floor and the SAME tracking token mechanism — the
  // only difference is the artifact is a file the İdare copies onto USB sticks, not an email.
  campaignType: varchar("campaignType", { length: 16 }).default("email").notNull(),
  // PS-TIER3-RECYCLE-01: soft-delete (see targets.deletedAt).
  deletedAt: timestamp("deletedAt", { withTimezone: true }),
  deletedByUserId: integer("deletedByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("campaigns_orgId_idx").on(t.orgId),
  index("campaigns_status_idx").on(t.status),
  index("campaigns_scheduleCronTaskUid_idx").on(t.scheduleCronTaskUid),
]);

export type Campaign = typeof campaigns.$inferSelect;

// ─── Campaign Results ─────────────────────────────────────────────────────────
export const campaignResults = pgTable("campaign_results", {
  id: serial("id").primaryKey(),
  campaignId: integer("campaignId").notNull(),
  targetId: integer("targetId").notNull(),
  orgId: integer("orgId").notNull(),
  trackingToken: varchar("trackingToken", { length: 128 }).notNull().unique(),
  emailSentAt: timestamp("emailSentAt", { withTimezone: true }),
  emailOpenedAt: timestamp("emailOpenedAt", { withTimezone: true }),
  linkClickedAt: timestamp("linkClickedAt", { withTimezone: true }),
  credentialSubmittedAt: timestamp("credentialSubmittedAt", { withTimezone: true }),
  reportedAt: timestamp("reportedAt", { withTimezone: true }),      // user reported as phishing
  trainingCompletedAt: timestamp("trainingCompletedAt", { withTimezone: true }),
  ipAddress: varchar("ipAddress", { length: 45 }),
  userAgent: text("userAgent"),
  // 1b — provider delivery tracking (Resend webhooks). emailSentAt means "the provider ACCEPTED
  // it"; these mean the provider told us what actually happened next. providerMessageId is the
  // Resend email id, the correlation key the webhook matches events against.
  providerMessageId: varchar("providerMessageId", { length: 128 }),
  deliveredAt: timestamp("deliveredAt", { withTimezone: true }),    // email.delivered
  bouncedAt: timestamp("bouncedAt", { withTimezone: true }),        // email.bounced
  bounceType: varchar("bounceType", { length: 64 }),                // hard | soft | suppressed | ...
  complainedAt: timestamp("complainedAt", { withTimezone: true }),  // email.complained (spam)
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("campaign_results_campaignId_idx").on(t.campaignId),
  index("campaign_results_targetId_idx").on(t.targetId),
  index("campaign_results_orgId_idx").on(t.orgId),
  index("campaign_results_trackingToken_idx").on(t.trackingToken),
  index("campaign_results_providerMessageId_idx").on(t.providerMessageId),
]);

export type CampaignResult = typeof campaignResults.$inferSelect;

// ─── Training Modules ─────────────────────────────────────────────────────────
export const trainingModules = pgTable("training_modules", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  category: varchar("category", { length: 100 }).notNull(),
  content: text("content").notNull(),       // markdown content
  quizJson: jsonb("quizJson").$type<QuizQuestion[]>().default([]),
  durationMinutes: integer("durationMinutes").default(5).notNull(),
  difficulty: moduleDifficulty("difficulty").default("beginner").notNull(),
  language: language("language").default("en").notNull(),
  isBuiltIn: boolean("isBuiltIn").default(true).notNull(),
  sortOrder: integer("sortOrder").default(0).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
});

export type TrainingModule = typeof trainingModules.$inferSelect;

export type QuizQuestion = {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
};

// ─── Training Completions ─────────────────────────────────────────────────────
export const trainingCompletions = pgTable("training_completions", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  targetId: integer("targetId"),       // employee target
  userId: integer("userId"),           // platform user
  moduleId: integer("moduleId").notNull(),
  score: integer("score"),             // quiz score 0-100
  completedAt: timestamp("completedAt", { withTimezone: true }).defaultNow().notNull(),
  timeSpentSeconds: integer("timeSpentSeconds"),
}, (t) => [
  index("training_completions_orgId_idx").on(t.orgId),
  index("training_completions_moduleId_idx").on(t.moduleId),
]);

export const trainingAssignments = pgTable("training_assignments", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  targetId: integer("targetId").notNull(),
  moduleId: integer("moduleId").notNull(),
  attackType: text("attackType"),
  source: text("source").notNull(),                 // 'sim_click' | 'sim_submit'
  campaignResultId: integer("campaignResultId"),
  assignedAt: timestamp("assignedAt", { withTimezone: true }).defaultNow().notNull(),
  completedAt: timestamp("completedAt", { withTimezone: true }),  // NULL = enrolled, not completed
}, (t) => [
  index("training_assignments_org_idx").on(t.orgId, t.assignedAt),
]);
export type TrainingAssignment = typeof trainingAssignments.$inferSelect;

export type TrainingCompletion = typeof trainingCompletions.$inferSelect;

// ─── Gamification Scores ──────────────────────────────────────────────────────
export const gamificationScores = pgTable("gamification_scores", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  targetId: integer("targetId").notNull(),
  riskScore: real("riskScore").default(50).notNull(),    // 0=safe, 100=high risk
  clickCount: integer("clickCount").default(0).notNull(),
  submitCount: integer("submitCount").default(0).notNull(),
  reportCount: integer("reportCount").default(0).notNull(),
  trainingCount: integer("trainingCount").default(0).notNull(),
  lastUpdatedAt: timestamp("lastUpdatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("gamification_scores_orgId_idx").on(t.orgId),
  index("gamification_scores_targetId_idx").on(t.targetId),
]);

export type GamificationScore = typeof gamificationScores.$inferSelect;

// ─── Compliance Records ───────────────────────────────────────────────────────
export const complianceRecords = pgTable("compliance_records", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  frameworkId: varchar("frameworkId", { length: 64 }).notNull(), // e.g. "hipaa", "pci-dss"
  procedureId: varchar("procedureId", { length: 64 }).notNull(), // e.g. "hipaa-1"
  completed: integer("completed").default(0).notNull(),          // 0 or 1
  completedAt: timestamp("completedAt", { withTimezone: true }),
  completedBy: integer("completedBy"),                           // userId
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("compliance_records_orgId_idx").on(t.orgId),
  index("compliance_records_framework_idx").on(t.orgId, t.frameworkId),
]);
export type ComplianceRecord = typeof complianceRecords.$inferSelect;

// ─── Compliance Certificates ──────────────────────────────────────────────────
export const complianceCertificates = pgTable("compliance_certificates", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  frameworkId: varchar("frameworkId", { length: 64 }).notNull(),
  certId: varchar("certId", { length: 64 }).notNull().unique(),  // e.g. PSA-HIPAA-ABC123
  completedCount: integer("completedCount").notNull(),
  totalCount: integer("totalCount").notNull(),
  issuedBy: integer("issuedBy"),                                 // userId
  issuedAt: timestamp("issuedAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("compliance_certs_orgId_idx").on(t.orgId),
]);
export type ComplianceCertificate = typeof complianceCertificates.$inferSelect;

// ─── MSP Tenants ──────────────────────────────────────────────────────────────
export const mspTenants = pgTable("msp_tenants", {
  id: serial("id").primaryKey(),
  ownerUserId: integer("ownerUserId").notNull(),
  companyName: varchar("companyName", { length: 255 }).notNull(),
  contactEmail: varchar("contactEmail", { length: 320 }).notNull(),
  contactPhone: varchar("contactPhone", { length: 32 }),
  website: varchar("website", { length: 255 }),
  // White-label branding
  brandName: varchar("brandName", { length: 128 }),
  brandLogoUrl: text("brandLogoUrl"),
  brandPrimaryColor: varchar("brandPrimaryColor", { length: 16 }).default("#6366f1"),
  brandSupportEmail: varchar("brandSupportEmail", { length: 320 }),
  brandCustomDomain: varchar("brandCustomDomain", { length: 255 }),
  // Status
  status: orgStatus("status").default("trial").notNull(),
  maxCustomers: integer("maxCustomers").default(10).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("msp_tenants_ownerUserId_idx").on(t.ownerUserId),
]);
export type MspTenant = typeof mspTenants.$inferSelect;

// ─── MSP Customer Organizations ───────────────────────────────────────────────
export const mspCustomerOrgs = pgTable("msp_customer_orgs", {
  id: serial("id").primaryKey(),
  mspTenantId: integer("mspTenantId").notNull(),
  orgId: integer("orgId").notNull(),           // FK → organizations.id
  plan: subscriptionPlan("plan").default("starter").notNull(),
  status: subscriptionStatus("status").default("pending").notNull(),
  adminEmail: varchar("adminEmail", { length: 320 }),
  notes: text("notes"),
  // PS-MSP-WL-01: PER-CLIENT white-label. An MSP manages many clients; each client can be
  // delivered under its OWN brand (its logo on its reports/certificates, its name in the app
  // shell when the partner is managing it), not one shared partner brand for all of them.
  // All nullable: unset → the resolver falls back to the MSP tenant's brand, then "PhishSim AI".
  // The BRAND changes; the factual numbers on any report/cert never do (honesty floor).
  brandName: varchar("brandName", { length: 128 }),
  brandLogoUrl: text("brandLogoUrl"),
  brandPrimaryColor: varchar("brandPrimaryColor", { length: 16 }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("msp_customer_orgs_mspId_idx").on(t.mspTenantId),
  index("msp_customer_orgs_orgId_idx").on(t.orgId),
]);
export type MspCustomerOrg = typeof mspCustomerOrgs.$inferSelect;

// ─── MSP Activity Log ─────────────────────────────────────────────────────────
export const mspActivityLog = pgTable("msp_activity_log", {
  id: serial("id").primaryKey(),
  mspTenantId: integer("mspTenantId").notNull(),
  actorUserId: integer("actorUserId").notNull(),
  action: varchar("action", { length: 128 }).notNull(),   // e.g. "provision_customer", "impersonate"
  targetOrgId: integer("targetOrgId"),
  details: text("details"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("msp_activity_log_mspId_idx").on(t.mspTenantId),
]);
export type MspActivityLog = typeof mspActivityLog.$inferSelect;

// ─── Org Verified Domains ─────────────────────────────────────────────────────
export const orgVerifiedDomains = pgTable("org_verified_domains", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  domain: varchar("domain", { length: 253 }).notNull(),
  // Domain-ownership proof. Existing rows default to UNVERIFIED — "we never checked"
  // is not proof (Genesis §2.6). Only verified=true is trusted by the compliance floor.
  verified: boolean("verified").default(false).notNull(),
  verificationToken: varchar("verification_token", { length: 128 }),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("org_verified_domains_orgId_idx").on(t.orgId),
  uniqueIndex("org_verified_domains_orgId_domain_uniq").on(t.orgId, t.domain),
]);
export type OrgVerifiedDomain = typeof orgVerifiedDomains.$inferSelect;

// ─── Mia (in-app customer success) ───────────────────────────────────────────
export const miaMemory = pgTable("mia_memory", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  orgId: integer("orgId").notNull(),
  memory: text("memory").default("").notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("mia_memory_userId_idx").on(t.userId),
  uniqueIndex("mia_memory_user_org_uniq").on(t.userId, t.orgId),
]);

export type MiaMemory = typeof miaMemory.$inferSelect;

export const productFeedback = pgTable("product_feedback", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  orgId: integer("orgId").notNull(),
  page: varchar("page", { length: 255 }),
  message: text("message").notNull(),
  category: feedbackCategory("category").default("other").notNull(),
  rating: integer("rating"),
  plan: varchar("plan", { length: 32 }),
  trialDay: integer("trialDay"),
  source: varchar("source", { length: 32 }).default("mia").notNull(),
  // PS-MIA-HONEST-01. The surrounding exchange, so a bug report is actionable rather than a
  // fragment. Nullable: rows written before 0019 predate it, and absence must read as "not
  // captured", never as "no context".
  conversationContext: text("conversationContext"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("product_feedback_orgId_idx").on(t.orgId),
  index("product_feedback_createdAt_idx").on(t.createdAt),
]);

export type ProductFeedback = typeof productFeedback.$inferSelect;

// ─── PSA ticketing integrations (PS-PSA-01) ──────────────────────────────────
//
//  MSP sales parity with Phin: a non-simulation phishing report routes to a real PSA ticket
//  (ConnectWise Manage, Halo) in the reporting org's PSA. A SIMULATION report never creates a
//  ticket — it scores as today. Integrations are configured at the MSP/partner level
//  (msp_tenants), and a per-org company mapping (psa_company_mappings) is REQUIRED before any
//  ticket flows for that client. Every ticket create is scoped to the mapped external company —
//  no cross-tenant leakage.

export const psaProvider = pgEnum("psa_provider", ["connectwise_manage", "halo"]);

// One connection per (MSP tenant, provider). Credentials are stored ENCRYPTED (AES-256-GCM,
// server/psa/crypto.ts) in secretEnc and are NEVER returned to the client. Non-secret config
// (base URL, board id, defaults) lives in config as JSON. lastError/lastSuccessAt make the
// honesty state visible to the MSP admin: we record what actually happened, never an optimistic
// "connected".
export const psaConnections = pgTable("psa_connections", {
  id: serial("id").primaryKey(),
  mspTenantId: integer("mspTenantId").notNull(),          // FK → msp_tenants.id (partner scope)
  provider: psaProvider("provider").notNull(),
  enabled: boolean("enabled").default(false).notNull(),
  // Non-secret provider config, provider-shaped. CW: { baseUrl, companyId, serviceBoardId, priorityId?, ticketType? }
  // Halo: { baseUrl, tenant?, ticketTypeId?, teamId? }
  config: jsonb("config").notNull().default({}),
  // AES-256-GCM ciphertext of the credential JSON. Never selected into any client response.
  secretEnc: text("secretEnc"),
  // Last connection-test / ticket outcome. Null lastTestOk = never tested. These are the ONLY
  // signals the admin UI trusts — we never claim connected without a real test.
  lastTestOk: boolean("lastTestOk"),
  lastTestAt: timestamp("lastTestAt", { withTimezone: true }),
  lastError: text("lastError"),
  lastSuccessAt: timestamp("lastSuccessAt", { withTimezone: true }),
  ticketsCreated: integer("ticketsCreated").default(0).notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("psa_connections_mspTenantId_idx").on(t.mspTenantId),
  uniqueIndex("psa_connections_msp_provider_uniq").on(t.mspTenantId, t.provider),
]);
export type PsaConnection = typeof psaConnections.$inferSelect;

// PhishSim org ↔ external PSA company. Required before tickets flow for that org. Unique per
// (connection, org) so an org maps to exactly one external company per provider. The mspTenantId
// is denormalised here so every ticket-create lookup is partner-scoped in one query.
export const psaCompanyMappings = pgTable("psa_company_mappings", {
  id: serial("id").primaryKey(),
  connectionId: integer("connectionId").notNull(),        // FK → psa_connections.id
  mspTenantId: integer("mspTenantId").notNull(),          // partner scope (matches the connection's)
  orgId: integer("orgId").notNull(),                      // FK → organizations.id (PhishSim client)
  externalCompanyId: varchar("externalCompanyId", { length: 128 }).notNull(),
  externalCompanyName: varchar("externalCompanyName", { length: 255 }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("psa_company_mappings_orgId_idx").on(t.orgId),
  uniqueIndex("psa_company_mappings_conn_org_uniq").on(t.connectionId, t.orgId),
]);
export type PsaCompanyMapping = typeof psaCompanyMappings.$inferSelect;

// Every report from the Outlook add-in / API is persisted here FIRST, always, before any
// classification or ticket attempt — so a PSA outage never loses the report. classification is
// 'sim' or 'non_sim'. psaTicketId is set ONLY when the PSA API returned a real id; psaError holds
// the honest failure reason otherwise. idempotencyKey (messageId+reporter+org) dedupes retries.
export const phishReports = pgTable("phish_reports", {
  id: serial("id").primaryKey(),
  // Nullable on purpose: a report we cannot attribute to an org (no verified-domain match, no sim
  // token) is STILL persisted so it is never lost — it simply cannot be ticketed until attributed.
  orgId: integer("orgId"),
  mspTenantId: integer("mspTenantId"),                    // resolved from the org's MSP, null if none
  reporterEmail: varchar("reporterEmail", { length: 320 }),
  reporterName: varchar("reporterName", { length: 255 }),
  subject: text("subject"),
  senderDisplay: varchar("senderDisplay", { length: 320 }),
  senderAddress: varchar("senderAddress", { length: 320 }),
  receivedAt: timestamp("receivedAt", { withTimezone: true }),
  bodyExcerpt: text("bodyExcerpt"),                       // truncated, size-capped upstream
  headers: jsonb("headers"),                              // key headers or full set, when supplied
  classification: varchar("classification", { length: 16 }).notNull(),  // 'sim' | 'non_sim'
  simToken: varchar("simToken", { length: 64 }),          // the tracking token when it was a sim
  source: varchar("source", { length: 32 }).default("api").notNull(),   // 'outlook-addin' | 'api'
  idempotencyKey: varchar("idempotencyKey", { length: 512 }),
  psaProvider: psaProvider("psaProvider"),
  psaTicketId: varchar("psaTicketId", { length: 128 }),
  psaTicketUrl: text("psaTicketUrl"),
  psaError: text("psaError"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("phish_reports_orgId_idx").on(t.orgId),
  index("phish_reports_createdAt_idx").on(t.createdAt),
  uniqueIndex("phish_reports_idempotency_uniq").on(t.idempotencyKey),
]);
export type PhishReport = typeof phishReports.$inferSelect;

// ─── Microsoft Entra ID / Microsoft 365 directory integration (PS-ENTRA-DIRSYNC-01) ──
//
//  One multi-tenant Microsoft identity-platform app (credentials from env only) connects an org's
//  own Microsoft 365 tenant and keeps its employee roster (`targets`) current from Microsoft Graph.
//  Standard enterprise directory sync (KnowBe4/Proofpoint-class), and it respects the SAME product
//  authorization controls as every other import: ONLY users on an org's verified/enrolled domain are
//  imported; anyone else is reported as skipped, never a target. The simulation-authorization model
//  is unchanged — this only populates `targets`, it grants no new send authority.
//
//  One connection per org. The Graph refresh token is a secret: it is stored AES-256-GCM encrypted
//  (server/entra/crypto.ts) in refreshTokenEnc and NEVER returned to the client or logged. tenantId
//  and non-secret sync state are plain. lastError keeps the honesty state visible to the admin.
export const entraConnections = pgTable("entra_connections", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  tenantId: varchar("tenantId", { length: 64 }).notNull(),      // Entra directory (tenant) id
  tenantDisplayName: varchar("tenantDisplayName", { length: 255 }),
  connectedByUserId: integer("connectedByUserId"),
  // AES-256-GCM ciphertext of the Graph refresh token. Never selected into any client response.
  refreshTokenEnc: text("refreshTokenEnc"),
  scopes: text("scopes"),                                       // space-joined granted scopes
  status: varchar("status", { length: 16 }).default("connected").notNull(), // connected | error | disconnected
  // Last-sync summary (also the per-run detail lives in entra_sync_runs). importedCount is the
  // running roster size attributable to this directory; the others are the last run's deltas.
  lastSyncAt: timestamp("lastSyncAt", { withTimezone: true }),
  lastSyncTrigger: varchar("lastSyncTrigger", { length: 16 }),  // initial | manual | scheduled
  lastImported: integer("lastImported").default(0).notNull(),
  lastSkipped: integer("lastSkipped").default(0).notNull(),
  lastRemoved: integer("lastRemoved").default(0).notNull(),
  lastError: text("lastError"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  uniqueIndex("entra_connections_orgId_uniq").on(t.orgId),
]);
export type EntraConnection = typeof entraConnections.$inferSelect;

// Per-sync audit so "last sync" counts are real, not inferred. One row per sync attempt.
export const entraSyncRuns = pgTable("entra_sync_runs", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  trigger: varchar("trigger", { length: 16 }).notNull(),        // initial | manual | scheduled
  status: varchar("status", { length: 16 }).notNull(),          // ok | error
  imported: integer("imported").default(0).notNull(),           // new targets created
  reactivated: integer("reactivated").default(0).notNull(),     // previously-deactivated, now re-enabled
  skipped: integer("skipped").default(0).notNull(),             // unverified domain / over cap
  removed: integer("removed").default(0).notNull(),             // leavers deactivated
  scanned: integer("scanned").default(0).notNull(),             // directory users read
  skippedDomains: jsonb("skippedDomains").$type<string[]>().default([]),
  error: text("error"),
  startedAt: timestamp("startedAt", { withTimezone: true }).defaultNow().notNull(),
  finishedAt: timestamp("finishedAt", { withTimezone: true }),
}, (t) => [
  index("entra_sync_runs_orgId_idx").on(t.orgId),
  index("entra_sync_runs_startedAt_idx").on(t.startedAt),
]);
export type EntraSyncRun = typeof entraSyncRuns.$inferSelect;

// ─── Google Workspace directory sync (PS-GOOGLE-DIRSYNC-01) ───────────────────
//  The Google counterpart to the Entra tables above. ONE Google Cloud OAuth client (credentials from
//  env only) connects an org's own Google Workspace and keeps its employee roster (`targets`) current
//  from the Admin SDK Directory API. Standard enterprise directory sync; it respects the SAME product
//  authorization controls as every other import: ONLY users on an org's verified/enrolled domain are
//  imported; anyone else is reported as skipped, never a target. This only populates `targets`; it
//  grants no new send authority. Provenance columns (targets.source='google', externalId = the Google
//  user object id) are shared with Entra and come from migration 0042.
//
//  One connection per org. The OAuth refresh token is a secret: stored AES-256-GCM encrypted
//  (server/google/crypto.ts) in refreshTokenEnc and NEVER returned to the client or logged. The
//  hostedDomain (hd claim) and adminEmail are plain labels; customerId defaults to 'my_customer'.
export const googleConnections = pgTable("google_connections", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  customerId: varchar("customerId", { length: 64 }).default("my_customer").notNull(), // Directory API customer
  hostedDomain: varchar("hostedDomain", { length: 255 }),       // Workspace primary domain (hd claim)
  adminEmail: varchar("adminEmail", { length: 255 }),           // connecting admin, for display
  connectedByUserId: integer("connectedByUserId"),
  // AES-256-GCM ciphertext of the Google refresh token. Never selected into any client response.
  refreshTokenEnc: text("refreshTokenEnc"),
  scopes: text("scopes"),                                       // space-joined granted scopes
  status: varchar("status", { length: 16 }).default("connected").notNull(), // connected | error | disconnected
  lastSyncAt: timestamp("lastSyncAt", { withTimezone: true }),
  lastSyncTrigger: varchar("lastSyncTrigger", { length: 16 }),  // initial | manual | scheduled
  lastImported: integer("lastImported").default(0).notNull(),
  lastSkipped: integer("lastSkipped").default(0).notNull(),
  lastRemoved: integer("lastRemoved").default(0).notNull(),
  lastError: text("lastError"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  uniqueIndex("google_connections_orgId_uniq").on(t.orgId),
]);
export type GoogleConnection = typeof googleConnections.$inferSelect;

// Per-sync audit so "last sync" counts are real, not inferred. One row per sync attempt.
export const googleSyncRuns = pgTable("google_sync_runs", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  trigger: varchar("trigger", { length: 16 }).notNull(),        // initial | manual | scheduled
  status: varchar("status", { length: 16 }).notNull(),          // ok | error
  imported: integer("imported").default(0).notNull(),           // new targets created
  reactivated: integer("reactivated").default(0).notNull(),     // previously-deactivated, now re-enabled
  skipped: integer("skipped").default(0).notNull(),             // unverified domain / over cap
  removed: integer("removed").default(0).notNull(),             // leavers deactivated
  scanned: integer("scanned").default(0).notNull(),             // directory users read
  skippedDomains: jsonb("skippedDomains").$type<string[]>().default([]),
  error: text("error"),
  startedAt: timestamp("startedAt", { withTimezone: true }).defaultNow().notNull(),
  finishedAt: timestamp("finishedAt", { withTimezone: true }),
}, (t) => [
  index("google_sync_runs_orgId_idx").on(t.orgId),
  index("google_sync_runs_startedAt_idx").on(t.startedAt),
]);
export type GoogleSyncRun = typeof googleSyncRuns.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER2 — Turkish-government tender Tier-2 gaps (2026-12-02)
//  Three new simulation/training surfaces, all additive and self-healed at runtime:
//    • USB-drop bait artifacts (PS-USB-DROP-01)
//    • Surveys / Anket (PS-SURVEY-01)
//    • Policy-acknowledgment flow (PS-POLICY-ACK-01)
//  Every send/enrol path reuses the SAME compliance floor (checkSendAllowed) and
//  verified-domain gate as campaigns. No credential or free-text PII beyond what the
//  feature needs; survey anonymization is a first-class data-model choice (see below).
// ─────────────────────────────────────────────────────────────────────────────

// ─── USB-drop bait artifacts (PS-USB-DROP-01) ───────────────────────────────────
// One row per (usb_drop campaign, target). It carries the per-target tracking token (the SAME
// token minted on the campaign_results enqueue row, so the open callback reuses the normal
// tracking/landing machinery) and the enticing file name the İdare copies onto a USB stick. The
// bait file itself is a tracking DOCUMENT only — NO real payload, NO macro, NO credential capture.
// openedAt is stamped by the /u/:token callback when a user opens the file.
export const usbCampaignArtifacts = pgTable("usb_campaign_artifacts", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  campaignId: integer("campaignId").notNull(),
  targetId: integer("targetId").notNull(),
  campaignResultId: integer("campaignResultId"),               // FK → campaign_results.id (token owner)
  trackingToken: varchar("trackingToken", { length: 128 }).notNull(),
  fileName: varchar("fileName", { length: 255 }).notNull(),    // e.g. "Maas_Bordrosu_Aralik.html"
  openedAt: timestamp("openedAt", { withTimezone: true }),     // stamped on first file-open callback
  openIp: varchar("openIp", { length: 45 }),
  openUa: text("openUa"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("usb_campaign_artifacts_orgId_idx").on(t.orgId),
  index("usb_campaign_artifacts_campaignId_idx").on(t.campaignId),
  uniqueIndex("usb_campaign_artifacts_token_uniq").on(t.trackingToken),
]);
export type UsbCampaignArtifact = typeof usbCampaignArtifacts.$inferSelect;

// ─── Surveys / Anket (PS-SURVEY-01) ─────────────────────────────────────────────
// A security-awareness survey: own questions + ready Turkish templates. Delivered by EMAIL to
// enrolled targets (SMS is out of scope — no SMS gateway; tracked as a deferral). Reporting is a
// percentage distribution per question. `anonymous` is the privacy switch: when true, a response
// is NEVER linked to the recipient (survey_responses.recipientId stays null and recipient.respondedAt
// is NOT stamped), so answers cannot be traced to an individual.
export const surveys = pgTable("surveys", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  createdByUserId: integer("createdByUserId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  description: text("description"),
  // questions: [{ id, text, type: 'single'|'multi'|'scale'|'text', options?: string[] }]
  questions: jsonb("questions").$type<SurveyQuestion[]>().default([]).notNull(),
  anonymous: boolean("anonymous").default(false).notNull(),
  status: varchar("status", { length: 16 }).default("draft").notNull(), // draft|active|closed
  language: language("language").default("tr").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
  closedAt: timestamp("closedAt", { withTimezone: true }),
}, (t) => [
  index("surveys_orgId_idx").on(t.orgId),
  index("surveys_status_idx").on(t.orgId, t.status),
]);
export type Survey = typeof surveys.$inferSelect;

export type SurveyQuestionType = "single" | "multi" | "scale" | "text";
export type SurveyQuestion = {
  id: string;
  text: string;
  type: SurveyQuestionType;
  options?: string[];   // for single/multi; scale uses 1..5; text has none
};

// One per (survey, invited target). Holds the per-recipient token for the email link. respondedAt
// is stamped ONLY for a non-anonymous survey — for an anonymous survey we keep no per-person
// response trace at all (only an aggregate count via survey_responses).
export const surveyRecipients = pgTable("survey_recipients", {
  id: serial("id").primaryKey(),
  surveyId: integer("surveyId").notNull(),
  orgId: integer("orgId").notNull(),
  targetId: integer("targetId").notNull(),
  token: varchar("token", { length: 128 }).notNull(),
  sentAt: timestamp("sentAt", { withTimezone: true }),
  respondedAt: timestamp("respondedAt", { withTimezone: true }),  // non-anonymous only
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("survey_recipients_surveyId_idx").on(t.surveyId),
  index("survey_recipients_orgId_idx").on(t.orgId),
  uniqueIndex("survey_recipients_token_uniq").on(t.token),
]);
export type SurveyRecipient = typeof surveyRecipients.$inferSelect;

// One per submitted response. `answers` maps questionId → value (string | string[] | number).
// recipientId is null when the survey is anonymous — the deliberate severing of the person↔answer
// link. Never stores name/email; only answer values the respondent chose.
export const surveyResponses = pgTable("survey_responses", {
  id: serial("id").primaryKey(),
  surveyId: integer("surveyId").notNull(),
  orgId: integer("orgId").notNull(),
  recipientId: integer("recipientId"),                            // null = anonymous
  answers: jsonb("answers").$type<Record<string, string | string[] | number>>().default({}).notNull(),
  submittedAt: timestamp("submittedAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("survey_responses_surveyId_idx").on(t.surveyId),
  index("survey_responses_orgId_idx").on(t.orgId),
]);
export type SurveyResponse = typeof surveyResponses.$inferSelect;

// ─── Policy-acknowledgment flow (PS-POLICY-ACK-01) ──────────────────────────────
// Send an HTML notice to targets; the user clicks "Okudum, anladım"; the acknowledgment is recorded
// with a timestamp. Supports repeat scheduling (once / every 3 / 6 / 12 months) via the same
// heartbeat cron mechanism campaigns use, an optional attached training module (before/after), and
// an optional attached document URL. Reporting: who acknowledged / who has not.
export const policyAcknowledgments = pgTable("policy_acknowledgments", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  createdByUserId: integer("createdByUserId").notNull(),
  title: varchar("title", { length: 255 }).notNull(),
  bodyHtml: text("bodyHtml").notNull(),                           // the notice shown to the user
  documentUrl: text("documentUrl"),                              // optional attached document
  trainingModuleId: integer("trainingModuleId"),                 // optional attached training/test
  trainingWhen: varchar("trainingWhen", { length: 8 }),          // 'before' | 'after' | null
  repeatInterval: varchar("repeatInterval", { length: 8 }).default("once").notNull(), // once|3m|6m|12m
  scheduleCronTaskUid: varchar("scheduleCronTaskUid", { length: 65 }),
  // Repeat-cycle bookkeeping (DB-driven cron, like scheduled campaigns). currentCycle is the
  // cycle number of the LATEST send; nextRunAt is when the next repeat is due (null = no repeat
  // pending); lastSentAt stamps the most recent send.
  currentCycle: integer("currentCycle").default(0).notNull(),
  lastSentAt: timestamp("lastSentAt", { withTimezone: true }),
  nextRunAt: timestamp("nextRunAt", { withTimezone: true }),
  status: varchar("status", { length: 16 }).default("draft").notNull(),  // draft|active|closed
  language: language("language").default("tr").notNull(),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  index("policy_acknowledgments_orgId_idx").on(t.orgId),
  index("policy_acknowledgments_status_idx").on(t.orgId, t.status),
]);
export type PolicyAcknowledgment = typeof policyAcknowledgments.$inferSelect;

// One per (policy, target). token drives the /ack/:token page. acknowledgedAt is stamped when the
// user clicks "Okudum, anladım". On a repeat run a fresh set of records is created (acknowledgedAt
// null) so each cycle's acknowledgment is tracked independently.
export const policyAckRecords = pgTable("policy_ack_records", {
  id: serial("id").primaryKey(),
  policyId: integer("policyId").notNull(),
  orgId: integer("orgId").notNull(),
  targetId: integer("targetId").notNull(),
  token: varchar("token", { length: 128 }).notNull(),
  cycle: integer("cycle").default(1).notNull(),                  // which repeat cycle this record belongs to
  sentAt: timestamp("sentAt", { withTimezone: true }),
  acknowledgedAt: timestamp("acknowledgedAt", { withTimezone: true }),
  ip: varchar("ip", { length: 45 }),
  ua: text("ua"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("policy_ack_records_policyId_idx").on(t.policyId),
  index("policy_ack_records_orgId_idx").on(t.orgId),
  uniqueIndex("policy_ack_records_token_uniq").on(t.token),
]);
export type PolicyAckRecord = typeof policyAckRecords.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3 — Turkish-government tender Tier-3 gaps (2026-12-02), PR-A: account security.
//  All additive, self-healed at runtime (server/auth/ensureSecurity.ts). No secret is ever stored
//  in plaintext: TOTP secrets + recovery codes are AES-256-GCM encrypted / SHA-256 hashed; API
//  tokens are SHA-256 hashed (shown once at creation).
// ─────────────────────────────────────────────────────────────────────────────

// ─── Per-org security settings: 2FA mode + password policy (PS-TIER3-2FA / PWPOLICY) ─────────────
// One row per org. twoFactorMode: 'disabled' = 2FA not offered; 'optional' = admins MAY enroll;
// 'required' = an admin with 2FA unconfigured is prompted to set it up (İdare's discretion). The
// pw* columns are the configurable password policy enforced on password set/change for members of
// this org. Absent row = product defaults (2FA optional-off, 8-char minimum, no expiry).
export const orgSecuritySettings = pgTable("org_security_settings", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  twoFactorMode: varchar("twoFactorMode", { length: 16 }).default("optional").notNull(), // disabled|optional|required
  pwMinLength: integer("pwMinLength").default(8).notNull(),
  pwRequireUppercase: boolean("pwRequireUppercase").default(false).notNull(),
  pwRequireLowercase: boolean("pwRequireLowercase").default(false).notNull(),
  pwRequireNumber: boolean("pwRequireNumber").default(false).notNull(),
  pwRequireSymbol: boolean("pwRequireSymbol").default(false).notNull(),
  pwExpiryDays: integer("pwExpiryDays").default(0).notNull(),                              // 0 = never
  updatedByUserId: integer("updatedByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  uniqueIndex("org_security_settings_orgId_uniq").on(t.orgId),
]);
export type OrgSecuritySettings = typeof orgSecuritySettings.$inferSelect;

// ─── Per-user TOTP 2FA enrollment (PS-TIER3-2FA-01) ──────────────────────────────────────────────
// One row per user. secretEnc is the AES-256-GCM-encrypted base32 TOTP secret (NEVER plaintext,
// NEVER logged). enabled flips true only AFTER the user proves possession with a first valid code.
// recoveryCodesHashed holds SHA-256 hashes of single-use recovery codes (the plaintext is shown
// once at generation and never stored). usedRecoveryCodes records which hashes have been spent.
export const userTwofa = pgTable("user_twofa", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull(),
  secretEnc: text("secretEnc").notNull(),
  enabled: boolean("enabled").default(false).notNull(),
  recoveryCodesHashed: jsonb("recoveryCodesHashed").$type<string[]>().default([]).notNull(),
  usedRecoveryCodes: jsonb("usedRecoveryCodes").$type<string[]>().default([]).notNull(),
  enrolledAt: timestamp("enrolledAt", { withTimezone: true }),
  lastUsedAt: timestamp("lastUsedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  uniqueIndex("user_twofa_userId_uniq").on(t.userId),
]);
export type UserTwofa = typeof userTwofa.$inferSelect;

// ─── Per-org API tokens for the customer READ API (PS-TIER3-APITOKEN-01) ─────────────────────────
// A customer-created bearer token scoped to ONE org. tokenHash is a SHA-256 hash (with app pepper)
// — the plaintext is shown ONCE at creation and never stored, so a leaked DB row yields no usable
// token. prefix is the first few chars of the plaintext, kept to identify a token in the list UI.
// scopes is a string list (currently only 'read'); revokedAt set = token no longer accepted.
export const apiTokens = pgTable("api_tokens", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  name: varchar("name", { length: 120 }).notNull(),
  tokenHash: varchar("tokenHash", { length: 128 }).notNull(),
  prefix: varchar("prefix", { length: 16 }).notNull(),
  scopes: jsonb("scopes").$type<string[]>().default(["read"]).notNull(),
  createdByUserId: integer("createdByUserId").notNull(),
  lastUsedAt: timestamp("lastUsedAt", { withTimezone: true }),
  revokedAt: timestamp("revokedAt", { withTimezone: true }),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("api_tokens_orgId_idx").on(t.orgId),
  uniqueIndex("api_tokens_tokenHash_uniq").on(t.tokenHash),
]);
export type ApiToken = typeof apiTokens.$inferSelect;

// ─────────────────────────────────────────────────────────────────────────────
//  PS-TIER3 PR-B — do-not-email suppression, SIEM export config, training certificates.
//  Additive, self-healed at runtime (server/db/ensureRuntime.ts). No secret in plaintext: the SIEM
//  webhook auth header is AES-256-GCM encrypted (reuses server/auth/secretBox.ts).
// ─────────────────────────────────────────────────────────────────────────────

// ─── Do-not-email list (PS-TIER3-DNE-01) ────────────────────────────────────────
// Explicit per-org exclusion list. An address here is refused by the SHARED compliance floor
// (checkSendAllowed), so NOTHING can send to it — phishing, survey, policy, USB — it only ever
// strengthens the gate, never widens it. kind distinguishes a single person from a group label
// (informational; both suppress by exact lowercased email). Never stores anything but the address.
export const orgDoNotEmail = pgTable("org_do_not_email", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  email: varchar("email", { length: 320 }).notNull(),
  kind: varchar("kind", { length: 16 }).default("person").notNull(), // person | group
  reason: varchar("reason", { length: 255 }),
  createdByUserId: integer("createdByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("org_do_not_email_orgId_idx").on(t.orgId),
  uniqueIndex("org_do_not_email_org_email_uniq").on(t.orgId, t.email),
]);
export type OrgDoNotEmail = typeof orgDoNotEmail.$inferSelect;

// ─── SMS gateway config + do-not-sms suppression (PS-SMS-01) ─────────────────────
// Per-org, customer-selectable SMS. Each org chooses ONE provider (Netgsm | İleti Merkezi) and
// stores ITS OWN gateway credentials — there is no central/shared SMS account. The credentials are
// a secret → the whole credential object is AES-256-GCM encrypted (server/sms/crypto.ts) in
// `credentialsEnc` and NEVER returned to the client. `provider` is a typed varchar (same convention
// as siem.format / do-not-email.kind) so the runtime self-heal DDL needs no pre-existing pg enum.
// Additive + self-healed at runtime (server/sms/ensure.ts + server/db/ensureRuntime.ts).
export const smsConfigs = pgTable("sms_configs", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  provider: varchar("provider", { length: 16 }).$type<"netgsm" | "iletimerkezi">().default("netgsm").notNull(),
  credentialsEnc: text("credentialsEnc"),               // AES-256-GCM ciphertext of the credential object
  senderId: varchar("senderId", { length: 32 }),        // approved gönderici başlığı / originator
  enabled: boolean("enabled").default(false).notNull(),
  lastStatus: varchar("lastStatus", { length: 32 }),    // honest last-send outcome (never an optimistic "connected")
  lastError: text("lastError"),
  lastSendAt: timestamp("lastSendAt", { withTimezone: true }),
  updatedByUserId: integer("updatedByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  uniqueIndex("sms_configs_orgId_uniq").on(t.orgId),
]);
export type SmsConfig = typeof smsConfigs.$inferSelect;

// Per-org do-not-sms (ret) suppression list. An entry here is refused by the SHARED SMS floor
// (checkSmsSendAllowed) on every path. `source` = 'manual' (added by an admin) | 'optout' (added by
// an inbound RET/İPTAL keyword). Numbers stored normalised (MSISDN) for an exact suppression match.
export const orgDoNotSms = pgTable("org_do_not_sms", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  phone: varchar("phone", { length: 32 }).notNull(),
  reason: varchar("reason", { length: 255 }),
  source: varchar("source", { length: 16 }).default("manual").notNull(), // manual | optout
  createdByUserId: integer("createdByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("org_do_not_sms_orgId_idx").on(t.orgId),
  uniqueIndex("org_do_not_sms_org_phone_uniq").on(t.orgId, t.phone),
]);
export type OrgDoNotSms = typeof orgDoNotSms.$inferSelect;

// ─── SIEM event export config (PS-TIER3-SIEM-01) ────────────────────────────────
// One row per org. Emits security/campaign events to a configurable webhook in CEF or JSON. The
// optional auth header value is a secret → stored AES-256-GCM encrypted in authHeaderEnc, never
// returned to the client. `events` is the set of event types to emit. last* columns keep the honesty
// state visible (what actually happened on the last delivery), never an optimistic "connected".
export const siemConfigs = pgTable("siem_configs", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  enabled: boolean("enabled").default(false).notNull(),
  vendor: varchar("vendor", { length: 48 }),                          // PS-SIEM-PRESETS-01 — preset id (shared/siemPresets.ts), null = custom/generic
  endpointUrl: text("endpointUrl"),
  format: varchar("format", { length: 8 }).default("json").notNull(), // json | cef
  authHeaderName: varchar("authHeaderName", { length: 64 }),           // e.g. Authorization
  authHeaderEnc: text("authHeaderEnc"),                                // AES-256-GCM ciphertext of the value
  events: jsonb("events").$type<string[]>().default(["sent", "click", "credential", "report", "training_complete"]).notNull(),
  lastStatus: integer("lastStatus"),
  lastError: text("lastError"),
  lastDeliveryAt: timestamp("lastDeliveryAt", { withTimezone: true }),
  updatedByUserId: integer("updatedByUserId"),
  createdAt: timestamp("createdAt", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updatedAt", { withTimezone: true }).defaultNow().$onUpdate(() => new Date()).notNull(),
}, (t) => [
  uniqueIndex("siem_configs_orgId_uniq").on(t.orgId),
]);
export type SiemConfig = typeof siemConfigs.$inferSelect;

// ─── Training / exam certificates (PS-TIER3-CERT-01) ────────────────────────────
// A per-user completion certificate issued by score, rendered as Turkish-safe HTML print-to-PDF.
// Stored so it can be re-opened/verified by its certId. score 0–100; grade is the A–F mapping.
export const trainingCertificates = pgTable("training_certificates", {
  id: serial("id").primaryKey(),
  orgId: integer("orgId").notNull(),
  certId: varchar("certId", { length: 40 }).notNull().unique(),  // e.g. PS-CERT-ABC12345
  targetId: integer("targetId"),                                 // employee, if issued for one
  userId: integer("userId"),                                     // platform user, if issued for one
  recipientName: varchar("recipientName", { length: 255 }).notNull(),
  moduleId: integer("moduleId"),
  moduleTitle: varchar("moduleTitle", { length: 255 }).notNull(),
  score: integer("score").notNull(),
  grade: varchar("grade", { length: 2 }).notNull(),
  language: language("language").default("tr").notNull(),
  issuedByUserId: integer("issuedByUserId"),
  issuedAt: timestamp("issuedAt", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
  index("training_certificates_orgId_idx").on(t.orgId),
  uniqueIndex("training_certificates_certId_uniq").on(t.certId),
]);
export type TrainingCertificate = typeof trainingCertificates.$inferSelect;
