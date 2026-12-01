// PS-AI-UI — typed client for the /api/ai/* endpoints (server/ai/http.ts).
//
// Shapes mirror the server modules 1:1 (server/ai/*, drizzle/aiSchema.ts). Every call sends the
// session cookie and the UI locale as `language`, so generated content and audit reasons come
// back in the language the admin is looking at. Errors are surfaced as the server's plain-language
// `error` string (401/403/412/422/429 all carry one).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Locale } from "@/i18n";

export type AiLanguage = "en" | "tr";
export type Posture = "gentle" | "standard" | "aggressive";

export interface AutopilotSettings {
  id: number; orgId: number; enabled: boolean; posture: Posture; language: AiLanguage;
  dailyCap: number; weeklyCap: number; cooldownDays: number;
  autoLaunchBuilder: boolean; microTrainingOnClick: boolean; microTrainingOnSubmit: boolean;
  reportToSimAuto: boolean; vishingRequiresApproval: boolean;
  enabledAt: string | null; pausedAt: string | null; updatedAt: string;
}
export interface BilingualReason { en: string; tr: string }
export interface AuditEntry {
  id: number; orgId: number; actor: "autopilot" | "admin" | "system";
  capability: "autopilot" | "risk" | "builder" | "orchestrator" | "micro_training" | "report_to_sim" | "vishing";
  action: string; subjectType: string | null; subjectId: number | null;
  reason: BilingualReason; payload: Record<string, unknown> | null; createdAt: string;
}
export interface RiskProfile {
  id: number; orgId: number; targetId: number; riskScore: number; predictedClickProbability: number;
  susceptibilityFactors: Record<string, number> | null; rationale: string[] | null;
  lastEventType: string | null; autoEnqueued: boolean; language: AiLanguage; lastRecalculatedAt: string;
}
export interface AdaptivePlan {
  id: number; orgId: number; targetId: number; recommendedAttackType: string; recommendedDifficulty: "easy" | "medium" | "hard";
  recommendedChannel: "email" | "sms" | "vishing"; reason: string | null;
  status: "planned" | "enqueued" | "launching" | "launched" | "awaiting_approval" | "skipped";
  language: AiLanguage; riskScoreAtPlan: number | null; scheduledFor: string | null;
  campaignId: number | null; templateId: number | null; launchedAt: string | null; skipReason: string | null; vishingId: number | null; createdAt: string;
}
export interface MicroTrainingMoment {
  id: number; orgId: number; targetId: number; campaignResultId: number | null; trigger: "click" | "credential_submit";
  language: AiLanguage; cuesMissed: string[] | null; title: string; bodyMarkdown: string; estimatedSeconds: number;
  deliveredAt: string | null; acknowledgedAt: string | null; createdAt: string;
}
export interface ReportedTemplate {
  id: number; orgId: number; phishReportId: number | null; language: AiLanguage;
  extractedTtps: { tactics?: string[]; techniques?: string[]; impersonatedType?: string | null; attackType?: string } | null;
  threatIntelTags: string[] | null; generatedTemplateId: number | null; status: string; confidence: number | null; createdAt: string;
  template: { id: number; name: string; subject: string; senderName: string | null; attackType: string; difficulty: string; language: string } | null;
}
export interface VishingSim {
  id: number; orgId: number; campaignId: number | null; targetId: number | null; language: AiLanguage; scenario: string;
  scriptText: string; callerPretext: string | null; voiceId: string | null; audioUrl: string | null; durationSeconds: number | null;
  status: "draft" | "script_ready" | "audio_ready" | "awaiting_approval" | "approved" | "rejected" | "failed"; createdAt: string;
}
export interface BuiltCampaign {
  name: string; emailSubject: string; emailSenderName: string; emailHtml: string; landingPageHtml: string;
  lookalikeBrand: string; lookalikeDomain: string; difficulty: "easy" | "medium" | "hard"; attackType: string;
  sms?: string; vishingScript?: string; meta: { provider: string; model: string; language: AiLanguage };
}
export interface EnrolledTarget { id: number; firstName: string; lastName: string; email: string; departmentId: number | null; title: string | null }

export interface Overview {
  settings: AutopilotSettings;
  enrollment: { ok: boolean; domains: string[] };
  counts: { today: number; week: number };
  usage: { calls: number; cap: number; day: string };
  actions24h: number;
  recent: AuditEntry[];
  nextDailyRunAt: string;
  risk: { profiles: number; avgScore: number | null; topRisk: number; autoEnqueued: number };
  orchestrator: { open: number; launched: number; awaitingApproval: number };
  microTraining: { total: number; acknowledged: number; last7d: number };
  reportToSim: { total: number; generated: number; converted: number };
  vishing: { total: number; awaitingApproval: number; approved: number };
}

export async function aiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(path, { ...init, credentials: "include", headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) } });
  const text = await r.text();
  let d: any = {};
  try { d = text ? JSON.parse(text) : {}; } catch { d = {}; }
  if (!r.ok) throw new Error(d.error || `Request failed (${r.status})`);
  return d as T;
}
const post = <T,>(path: string, body: unknown) => aiFetch<T>(path, { method: "POST", body: JSON.stringify(body) });

export const aiKeys = {
  overview: (orgId: number) => ["ai", "overview", orgId] as const,
  autopilot: (orgId: number) => ["ai", "autopilot", orgId] as const,
  audit: (orgId: number, cap?: string) => ["ai", "audit", orgId, cap ?? "all"] as const,
  risk: (orgId: number) => ["ai", "risk", orgId] as const,
  queue: (orgId: number) => ["ai", "queue", orgId] as const,
  history: (orgId: number) => ["ai", "history", orgId] as const,
  moments: (orgId: number) => ["ai", "moments", orgId] as const,
  reported: (orgId: number) => ["ai", "reported", orgId] as const,
  vishing: (orgId: number) => ["ai", "vishing", orgId] as const,
  enrolled: (orgId: number) => ["ai", "enrolled", orgId] as const,
};

export function useAiOverview(orgId?: number) {
  return useQuery({ queryKey: aiKeys.overview(orgId ?? 0), enabled: !!orgId, queryFn: () => aiFetch<{ ok: true } & Overview>(`/api/ai/overview?orgId=${orgId}`), staleTime: 15_000 });
}
export function useAiAudit(orgId?: number, capability?: AuditEntry["capability"], limit = 50) {
  return useQuery({
    queryKey: aiKeys.audit(orgId ?? 0, capability), enabled: !!orgId,
    queryFn: () => aiFetch<{ items: AuditEntry[] }>(`/api/ai/audit?orgId=${orgId}&limit=${limit}${capability ? `&capability=${capability}` : ""}`).then((d) => d.items),
  });
}
export function useRiskProfiles(orgId?: number) {
  return useQuery({ queryKey: aiKeys.risk(orgId ?? 0), enabled: !!orgId, queryFn: () => aiFetch<{ profiles: RiskProfile[] }>(`/api/ai/risk/profiles?orgId=${orgId}`).then((d) => d.profiles) });
}
export function useAdaptiveQueue(orgId?: number) {
  return useQuery({ queryKey: aiKeys.queue(orgId ?? 0), enabled: !!orgId, queryFn: () => aiFetch<{ queue: AdaptivePlan[] }>(`/api/ai/orchestrator/queue?orgId=${orgId}`).then((d) => d.queue) });
}
export function useAdaptiveHistory(orgId?: number) {
  return useQuery({ queryKey: aiKeys.history(orgId ?? 0), enabled: !!orgId, queryFn: () => aiFetch<{ items: AdaptivePlan[] }>(`/api/ai/orchestrator/history?orgId=${orgId}`).then((d) => d.items) });
}
export function useMicroTrainingMoments(orgId?: number) {
  return useQuery({ queryKey: aiKeys.moments(orgId ?? 0), enabled: !!orgId, queryFn: () => aiFetch<{ items: MicroTrainingMoment[] }>(`/api/ai/micro-training/list?orgId=${orgId}`).then((d) => d.items) });
}
export function useReportedTemplates(orgId?: number) {
  return useQuery({ queryKey: aiKeys.reported(orgId ?? 0), enabled: !!orgId, queryFn: () => aiFetch<{ items: ReportedTemplate[] }>(`/api/ai/report-to-sim/templates?orgId=${orgId}`).then((d) => d.items) });
}
export function useVishingList(orgId?: number) {
  return useQuery({ queryKey: aiKeys.vishing(orgId ?? 0), enabled: !!orgId, queryFn: () => aiFetch<{ items: VishingSim[] }>(`/api/ai/vishing/list?orgId=${orgId}`).then((d) => d.items) });
}
export function useEnrolledTargets(orgId?: number) {
  return useQuery({ queryKey: aiKeys.enrolled(orgId ?? 0), enabled: !!orgId, queryFn: () => aiFetch<{ verifiedDomains: string[]; targets: EnrolledTarget[] }>(`/api/ai/targets/enrolled?orgId=${orgId}`) });
}

/** Invalidate everything AI after an action; cheap and keeps every screen's "did/doing/next" honest. */
export function useInvalidateAi(orgId?: number) {
  const qc = useQueryClient();
  return () => { if (orgId) qc.invalidateQueries({ queryKey: ["ai"] }); };
}

export function useSetAutopilot(orgId?: number) {
  const invalidate = useInvalidateAi(orgId);
  return useMutation({
    mutationFn: (patch: Partial<Pick<AutopilotSettings, "enabled" | "posture" | "language" | "autoLaunchBuilder" | "microTrainingOnClick" | "microTrainingOnSubmit" | "reportToSimAuto" | "vishingRequiresApproval">>) =>
      post<{ settings: AutopilotSettings }>("/api/ai/autopilot", { orgId, ...patch }),
    onSuccess: invalidate,
  });
}
export function useRunOrchestrator(orgId?: number, locale?: Locale) {
  const invalidate = useInvalidateAi(orgId);
  return useMutation({ mutationFn: () => post<{ summary: any }>("/api/ai/orchestrator/run", { orgId, language: locale }), onSuccess: invalidate });
}
export function useRecomputeRisk(orgId?: number, locale?: Locale) {
  const invalidate = useInvalidateAi(orgId);
  return useMutation({ mutationFn: () => post<{ recomputed: number }>("/api/ai/risk/recompute", { orgId, language: locale }), onSuccess: invalidate });
}
export function useEnqueueTopRisk(orgId?: number) {
  const invalidate = useInvalidateAi(orgId);
  return useMutation({ mutationFn: () => post<{ enqueued: RiskProfile[] }>("/api/ai/risk/enqueue", { orgId }), onSuccess: invalidate });
}
export function useBuildCampaign(orgId?: number, locale?: Locale) {
  return useMutation({
    mutationFn: (input: { sentence: string; includeSms: boolean; includeVishing: boolean; department?: string }) =>
      post<{ campaign: BuiltCampaign }>("/api/ai/campaign/build", { orgId, language: locale, ...input }).then((d) => d.campaign),
  });
}
export interface CreateCampaignInput {
  built?: BuiltCampaign; templateId?: number; name?: string;
  targetMode: "top_risk" | "all_enrolled" | "ids"; targetIds?: number[]; scheduledAt?: number | null; launch: boolean;
}
export interface CreateCampaignResult { templateId: number; campaignId: number; targetCount: number; status: string; launched: boolean; sent?: number; rejected?: number; message?: string; lookalikeBrand?: string }
export function useCreateCampaign(orgId?: number, locale?: Locale) {
  const invalidate = useInvalidateAi(orgId);
  return useMutation({ mutationFn: (input: CreateCampaignInput) => post<{ result: CreateCampaignResult }>("/api/ai/campaign/create", { orgId, language: locale, ...input }).then((d) => d.result), onSuccess: invalidate });
}
export function useReportToSim(orgId?: number, locale?: Locale) {
  const invalidate = useInvalidateAi(orgId);
  return useMutation({
    mutationFn: (report: { subject?: string; senderDisplay?: string; senderAddress?: string; bodyExcerpt?: string }) =>
      post<{ result: { reportedPhishTemplate: ReportedTemplate | null; generatedTemplateId: number | null; threatIntelTags: string[]; extractedTtps: Record<string, unknown> } }>("/api/ai/report-to-sim", { orgId, language: locale, report }).then((d) => d.result),
    onSuccess: invalidate,
  });
}
export function useConvertReported(orgId?: number) {
  const invalidate = useInvalidateAi(orgId);
  return useMutation({ mutationFn: (id: number) => post<{ item: ReportedTemplate }>("/api/ai/report-to-sim/convert", { orgId, id }), onSuccess: invalidate });
}
export function useVishingScript(orgId?: number, locale?: Locale) {
  const invalidate = useInvalidateAi(orgId);
  return useMutation({ mutationFn: (input: { scenario: string; targetId?: number }) => post<{ vishing: VishingSim }>("/api/ai/vishing/script", { orgId, language: locale, ...input }).then((d) => d.vishing), onSuccess: invalidate });
}
export function useVishingDecide(orgId?: number) {
  const invalidate = useInvalidateAi(orgId);
  return useMutation({ mutationFn: (input: { vishingId: number; decision: "approve" | "reject" }) => post<{ vishing: VishingSim }>("/api/ai/vishing/decide", { orgId, ...input }).then((d) => d.vishing), onSuccess: invalidate });
}
/** Synthesize returns audio bytes; we turn them into an object URL for the <audio> preview. */
export function useVishingSynthesize(orgId?: number) {
  const invalidate = useInvalidateAi(orgId);
  return useMutation({
    mutationFn: async (vishingId: number) => {
      const r = await fetch("/api/ai/vishing/synthesize", { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orgId, vishingId }) });
      if (!r.ok) { let msg = `Synthesis failed (${r.status})`; try { msg = (await r.json()).error || msg; } catch { /* keep */ } throw new Error(msg); }
      const blob = await r.blob();
      return { url: URL.createObjectURL(blob), audioUrl: r.headers.get("X-Audio-Url") };
    },
    onSuccess: invalidate,
  });
}

/** Evidence export: opens the bilingual-safe HTML in a new tab for print-to-PDF. */
export function openEvidenceExport(orgId: number, locale: Locale) {
  window.open(`/api/ai/risk/evidence?orgId=${orgId}&language=${locale}`, "_blank", "noopener");
}

export function reasonFor(e: { reason: BilingualReason }, locale: Locale): string {
  return locale === "tr" ? e.reason.tr || e.reason.en : e.reason.en || e.reason.tr;
}
