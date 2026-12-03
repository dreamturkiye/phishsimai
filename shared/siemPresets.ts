// ─────────────────────────────────────────────────────────────────────────────
//  PS-SIEM-PRESETS-01 — named-vendor SIEM quick-connect presets.
//
//  WHAT THIS IS (and is NOT)
//    The SIEM export (PS-TIER3-SIEM-01) is a GENERIC webhook: an admin types an endpoint URL, a
//    format (JSON | CEF), an optional auth header, and picks which events stream. These presets are
//    a thin CONVENIENCE layer on top of that same webhook: selecting a vendor prefills the format,
//    the auth-header NAME, an endpoint placeholder and a one-line setup hint so an admin does not
//    have to look up each vendor's ingestion shape. The admin still pastes their OWN endpoint URL
//    and token/secret, and the Test button still verifies it.
//
//    These are preset CONFIGURATIONS over the webhook/CEF integration — they are NOT certified
//    vendor marketplace apps, and nothing here should be described as a "certified integration".
//
//  VENDOR SELECTION (verified 2026-12 against current market + each vendor's ingestion docs)
//    Global top 10: the 2025 Gartner Magic Quadrant for SIEM names Microsoft, Splunk, Google
//    (SecOps), Exabeam and Securonix as Leaders; Google SecOps / Chronicle therefore clearly
//    belongs, so it is included and LogRhythm is dropped (LogRhythm merged into Exabeam in 2024, so
//    the Exabeam preset already covers that lineage) — keeping ten distinct vendors. QRadar and
//    ArcSight default to CEF (ArcSight is the originator of the Common Event Format).
//    Türkiye group: a separate list driven by the 5651 log-retention law and absent from global
//    rankings — Logsign (the clear local standout), CryptTech (CryptoLog / CryptoSIEM), ANET
//    (SureLog SIEM) and Natek, all genuine Turkish SIEM / log-yönetimi vendors.
//    "Custom / Generic" preserves today's behavior (admin configures everything by hand).
//
//  No credential VALUES live here — only header NAMES and placeholder patterns shown in the UI.
// ─────────────────────────────────────────────────────────────────────────────

export type SiemFormat = "json" | "cef";
export type SiemPresetGroup = "global" | "turkey" | "custom";

export interface SiemPreset {
  /** Stable key persisted in siem_configs.vendor. Never reuse an id for a different vendor. */
  id: string;
  group: SiemPresetGroup;
  /** Brand/display name — language-neutral, shown verbatim in every locale. */
  name: string;
  /** Recommended wire format for this vendor's HTTP ingestion. */
  format: SiemFormat;
  /** Default auth header NAME to prefill (null = none / the URL carries the credential). */
  authHeaderName: string | null;
  /** Example of the auth header VALUE shape, shown as a placeholder (never a real secret). */
  authValuePattern: string | null;
  /** Example endpoint shown as the input placeholder. */
  endpointPattern: string | null;
  /**
   * When true, server emit applies vendor-specific body framing (see buildVendorBody in
   * server/siem/emit.ts). Only vendors whose ingestion needs a wrapper beyond the generic
   * JSON/CEF line set this — today that is Splunk HEC's event envelope.
   */
  framed?: boolean;
  /** One-line "where to get the collector URL / token" hint, per locale. */
  hint: { en: string; tr: string };
}

export const SIEM_PRESETS: SiemPreset[] = [
  // ─── Global top 10 ──────────────────────────────────────────────────────────
  {
    id: "splunk-hec",
    group: "global",
    name: "Splunk (HEC)",
    format: "json",
    authHeaderName: "Authorization",
    authValuePattern: "Splunk <HEC-token>",
    endpointPattern: "https://<host>:8088/services/collector/event",
    framed: true,
    hint: {
      en: "Create an HTTP Event Collector (HEC) token under Settings → Data inputs → HTTP Event Collector, then paste the collector URL and token.",
      tr: "Ayarlar → Veri girişleri → HTTP Event Collector altında bir HEC belirteci oluşturun, ardından toplayıcı URL'sini ve belirteci yapıştırın.",
    },
  },
  {
    id: "microsoft-sentinel",
    group: "global",
    name: "Microsoft Sentinel",
    format: "json",
    authHeaderName: "Authorization",
    authValuePattern: "Bearer <token>",
    endpointPattern: "https://<dce>.<region>.ingest.monitor.azure.com/dataCollectionRules/<dcr-id>/streams/<stream>?api-version=2023-01-01",
    hint: {
      en: "Logs Ingestion API: create a Data Collection Endpoint (DCE) and Rule (DCR) in Azure Monitor, then supply a Microsoft Entra bearer token.",
      tr: "Logs Ingestion API: Azure Monitor'da bir Veri Toplama Uç Noktası (DCE) ve Kuralı (DCR) oluşturun, ardından bir Microsoft Entra bearer belirteci girin.",
    },
  },
  {
    id: "ibm-qradar",
    group: "global",
    name: "IBM QRadar",
    format: "cef",
    authHeaderName: null,
    authValuePattern: null,
    endpointPattern: "https://<qradar-host>/ (HTTP receiver / collector)",
    hint: {
      en: "Point at a QRadar HTTP receiver or a syslog-to-HTTP collector; events are sent as CEF.",
      tr: "Bir QRadar HTTP alıcısına veya syslog-HTTP toplayıcısına yönlendirin; olaylar CEF olarak gönderilir.",
    },
  },
  {
    id: "opentext-arcsight",
    group: "global",
    name: "OpenText ArcSight",
    format: "cef",
    authHeaderName: null,
    authValuePattern: null,
    endpointPattern: "https://<arcsight-connector-host>/ (SmartConnector / Collector)",
    hint: {
      en: "Send CEF to an ArcSight SmartConnector or Collector HTTP endpoint (CEF is ArcSight's native format).",
      tr: "CEF'i bir ArcSight SmartConnector veya Collector HTTP uç noktasına gönderin (CEF, ArcSight'ın yerel biçimidir).",
    },
  },
  {
    id: "elastic-security",
    group: "global",
    name: "Elastic Security",
    format: "json",
    authHeaderName: "Authorization",
    authValuePattern: "ApiKey <base64-key>",
    endpointPattern: "https://<elastic-host>:9200/<data-stream>/_doc",
    hint: {
      en: "Create an API key in Kibana → Stack Management → API keys, then post to an Elasticsearch data stream or index.",
      tr: "Kibana → Stack Management → API keys bölümünde bir API anahtarı oluşturun, ardından bir Elasticsearch veri akışına veya dizinine gönderin.",
    },
  },
  {
    id: "sumo-logic",
    group: "global",
    name: "Sumo Logic",
    format: "json",
    authHeaderName: null,
    authValuePattern: null,
    endpointPattern: "https://endpoint<N>.collection.<deployment>.sumologic.com/receiver/v1/http/<unique>",
    hint: {
      en: "Create an HTTP Logs & Metrics Source in Sumo Logic; its unique URL is the credential — no auth header is needed.",
      tr: "Sumo Logic'te bir HTTP Logs & Metrics Source oluşturun; benzersiz URL kimlik bilgisidir — kimlik başlığı gerekmez.",
    },
  },
  {
    id: "google-secops",
    group: "global",
    name: "Google SecOps (Chronicle)",
    format: "json",
    authHeaderName: "Authorization",
    authValuePattern: "Bearer <token>",
    endpointPattern: "https://<region>-chronicle.googleapis.com/v1alpha/.../logs:import",
    hint: {
      en: "Use the Chronicle ingestion API with a Google Cloud service-account bearer token (or a configured feed/webhook).",
      tr: "Chronicle alım (ingestion) API'sini bir Google Cloud hizmet hesabı bearer belirteciyle (veya yapılandırılmış bir feed/webhook ile) kullanın.",
    },
  },
  {
    id: "securonix",
    group: "global",
    name: "Securonix",
    format: "json",
    authHeaderName: "Authorization",
    authValuePattern: "Bearer <token>",
    endpointPattern: "https://<tenant>.securonix.net/Snypr/ingester/ (Cloud ingestion)",
    hint: {
      en: "Securonix Cloud ingestion — use your tenant ingestion URL and an API token.",
      tr: "Securonix Cloud alımı — kiracı (tenant) alım URL'nizi ve bir API belirtecini kullanın.",
    },
  },
  {
    id: "exabeam",
    group: "global",
    name: "Exabeam",
    format: "json",
    authHeaderName: "Authorization",
    authValuePattern: "Bearer <token>",
    endpointPattern: "https://<tenant>.exabeam.cloud/ (Collector / ingest)",
    hint: {
      en: "Exabeam Security Operations Platform — send to a Collector / ingest endpoint with a bearer token.",
      tr: "Exabeam Security Operations Platform — bir Collector / alım uç noktasına bearer belirteciyle gönderin.",
    },
  },
  {
    id: "rapid7-insightidr",
    group: "global",
    name: "Rapid7 InsightIDR",
    format: "json",
    authHeaderName: "x-api-key",
    authValuePattern: "<log-token>",
    endpointPattern: "https://<region>.rest.logs.insight.rapid7.com/log/<log-token>",
    hint: {
      en: "Create a log (REST API log source) in InsightIDR; its endpoint carries the log token.",
      tr: "InsightIDR'de bir günlük (REST API günlük kaynağı) oluşturun; uç noktası günlük belirtecini taşır.",
    },
  },

  // ─── Türkiye (5651 log-yönetimi / yerli SIEM) ────────────────────────────────
  {
    id: "logsign",
    group: "turkey",
    name: "Logsign",
    format: "json",
    authHeaderName: null,
    authValuePattern: null,
    endpointPattern: "https://<logsign-host>/ (HTTP veri kaynağı)",
    hint: {
      en: "Logsign (log management / SIEM) — send to an HTTP/webhook data source on your Logsign collector.",
      tr: "Logsign (log yönetimi / SIEM) — Logsign toplayıcınızdaki bir HTTP/webhook veri kaynağına gönderin.",
    },
  },
  {
    id: "crypttech-cryptolog",
    group: "turkey",
    name: "CryptTech CryptoLog / CryptoSIEM",
    format: "json",
    authHeaderName: null,
    authValuePattern: null,
    endpointPattern: "https://<cryptolog-host>/ (HTTP/syslog toplayıcı)",
    hint: {
      en: "CryptTech CryptoLog / CryptoSIEM (5651-compliant log management) — point at its HTTP/syslog collector.",
      tr: "CryptTech CryptoLog / CryptoSIEM (5651 uyumlu log yönetimi) — HTTP/syslog toplayıcısına yönlendirin.",
    },
  },
  {
    id: "anet-surelog",
    group: "turkey",
    name: "ANET SureLog",
    format: "json",
    authHeaderName: null,
    authValuePattern: null,
    endpointPattern: "https://<surelog-host>/ (HTTP/syslog toplayıcı)",
    hint: {
      en: "ANET SureLog SIEM — send to its HTTP/syslog collector endpoint.",
      tr: "ANET SureLog SIEM — HTTP/syslog toplayıcı uç noktasına gönderin.",
    },
  },
  {
    id: "natek",
    group: "turkey",
    name: "Natek",
    format: "json",
    authHeaderName: null,
    authValuePattern: null,
    endpointPattern: "https://<natek-host>/ (HTTP/syslog toplayıcı)",
    hint: {
      en: "Natek — send to its log collector HTTP/syslog endpoint.",
      tr: "Natek — günlük toplayıcı HTTP/syslog uç noktasına gönderin.",
    },
  },

  // ─── Custom / Generic (today's behavior) ─────────────────────────────────────
  {
    id: "custom",
    group: "custom",
    name: "Custom / Generic",
    format: "json",
    authHeaderName: null,
    authValuePattern: null,
    endpointPattern: "https://siem.example.com/collect",
    hint: {
      en: "Generic webhook — configure the endpoint, format and auth header yourself.",
      tr: "Genel webhook — uç noktayı, biçimi ve kimlik başlığını kendiniz yapılandırın.",
    },
  },
];

/** Stable ids, for a zod enum / validation on the server. */
export const SIEM_PRESET_IDS = SIEM_PRESETS.map((p) => p.id) as [string, ...string[]];

export function getSiemPreset(id: string | null | undefined): SiemPreset | null {
  if (!id) return null;
  return SIEM_PRESETS.find((p) => p.id === id) ?? null;
}

/** True if `id` names a known preset (any group, including "custom"). */
export function isSiemVendor(id: string | null | undefined): boolean {
  return getSiemPreset(id) != null;
}

/** Presets bucketed by group, in display order (global → türkiye → custom). */
export function siemPresetsByGroup(): Record<SiemPresetGroup, SiemPreset[]> {
  return {
    global: SIEM_PRESETS.filter((p) => p.group === "global"),
    turkey: SIEM_PRESETS.filter((p) => p.group === "turkey"),
    custom: SIEM_PRESETS.filter((p) => p.group === "custom"),
  };
}
