/**
 * Product API routes for Vercel serverless (lazy-loaded from api/handler.ts).
 */
import type { Express } from 'express'
import { createExpressMiddleware } from '@trpc/server/adapters/express'
import { appRouter } from './routers'
import { createContext } from './_core/context'
import { registerOAuthRoutes } from './_core/oauth'
import { registerEntraRoutes } from './entra/routes'
import { registerGoogleRoutes } from './google/routes'
import { registerTrackingRoutes } from './email/tracker'
import { registerTier2Routes, policyAckRepeatHandler } from './tier2/routes'
import { scheduledCampaignHandler } from './scheduledHandlers'
import { miaSpeak, miaFeedbackDigest } from './mia/routes'
import { miaHttpChat, miaHttpActivation, miaHttpFeedback } from './mia/http'
import { mountAiApi } from './ai/http'
import { mountDarkwebApi } from './darkweb/http'
import { registerProductApiV1 } from './api/productApiV1'
import { registerExportRoutes } from './reports/exportRoutes'
import { initSentry } from './os/sentryServer'
import { sentryErrorMiddleware } from './os/sentryExpress'

// PS-SENTRY-01 (2026-07-22): this is the path that actually runs in production (Vercel
// serverless via api/handler.ts), and it never initialised Sentry — initSentry() had no
// production caller anywhere, so every captureServerError() in the codebase was a no-op and
// Sentry had never transmitted a single event. Init at module load, once per cold start.
const sentryOn = initSentry()
console.log(`[sentry] server capture ${sentryOn ? 'ENABLED' : 'disabled (SENTRY_DSN unset)'}`)

export function mountProductApi(app: Express): void {
  registerTrackingRoutes(app)
  // PS-TIER2: USB-drop open beacon, survey page+submit, policy notice+acknowledge.
  registerTier2Routes(app)
  registerOAuthRoutes(app)
  // PS-ENTRA-DIRSYNC-01: Microsoft 365 / Entra ID OAuth callback + scheduled directory resync.
  registerEntraRoutes(app)
  // PS-GOOGLE-DIRSYNC-01: Google Workspace OAuth callback + scheduled directory resync.
  registerGoogleRoutes(app)

  app.post('/api/scheduled/campaign', scheduledCampaignHandler)
  // PS-POLICY-ACK-01: DB-driven repeat cron for policy acknowledgments (3/6/12-month cycles).
  // GET + POST so a Vercel cron GET and a manual Bearer POST both reach it (both still secret-gated).
  app.get('/api/scheduled/policy-ack', policyAckRepeatHandler)
  app.post('/api/scheduled/policy-ack', policyAckRepeatHandler)
  app.post('/api/mia/speak', miaSpeak)
  app.post('/api/mia/chat', miaHttpChat)
  app.get('/api/mia/activation', miaHttpActivation)
  app.post('/api/mia/feedback', miaHttpFeedback)
  app.get('/api/scheduled/mia-feedback-digest', miaFeedbackDigest)

  // PS-AI-CORE — the six new AI capabilities (risk, campaign builder, orchestrator,
  // micro-training, report-to-sim, vishing). Bilingual, consent-gated, guarded.
  mountAiApi(app)

  // PS-DARKWEB-01 — Dark Web Exposure panel. Free to all tiers, consent-gated, provenance-honest.
  mountDarkwebApi(app)

  // PS-TIER3-APITOKEN-01 — the customer READ API (v1), bearer-token auth, org-scoped, rate-limited.
  registerProductApiV1(app)

  // PS-TIER3 PR-B — certificate (print-to-PDF HTML) + report exports (CSV/XLSX/PDF), session-authed.
  registerExportRoutes(app)

  app.use(
    '/api/trpc',
    createExpressMiddleware({
      router: appRouter,
      createContext,
    }),
  )

  // Must be registered AFTER every route — Express only routes errors to a 4-arg handler
  // that comes after the handlers which threw.
  app.use(sentryErrorMiddleware)
}
