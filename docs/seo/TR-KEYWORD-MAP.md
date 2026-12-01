# PhishSim AI — Turkish keyword map (PS-SEO-TR-01, 2026-12-01)

Scope: the Turkish public surface (`/tr` and every `/tr/...` page). Market: Türkiye, retail-first
(direct SMEs / KOBİ, IT managers, HR, general managers) with MSSP/MSP as the secondary segment.

## How this map was grounded (and its limits)

- The Turkish SERP landscape was reviewed with live web searches on 2026-12-01 for the primary
  terms below and for the vendor pages that rank for them. What Turkish vendors and researchers
  actually write was used to pick vocabulary:
  - Turkish telco/MSSP service pages describe the offer as **"oltalama hizmeti"**, name the threat
    **"Phishing (Kimlik Avı)"**, use **"sosyal mühendislik"** throughout, call the deliverable
    **"raporlama"** and the content **"eğitim ve farkındalık içerikleri"**, and list **ISO 27001,
    KVKK, PCI-DSS** as the compliance frame (İşNet oltalama hizmeti brochure).
  - Academic/industry writing (DergiPark, Düzce Üniversitesi journal, Hostragons blog) uses
    **"oltalama simülasyonu"**, **"phishing simülasyonları ile çalışan farkındalığını artırma"**,
    **"siber güvenlik farkındalık eğitimi"** and **"bilgi güvenliği farkındalığı"**.
  - International vendors with Turkish presence: **Keepnet Labs** (Turkish-founded; "Phishing
    Simülatörü", "Oltalama Simülasyonu", "Güvenlik Farkındalığı Eğitimi"), **Lucy Security**
    (Turkish whitepaper: "oltalama simülasyonu", "farkındalık eğitimi"), **Trend Micro TR**
    ("Güvenlik Farkındalığı"), **KnowBe4** (mostly English content for TR). **Picus Security**
    ranks for "simülasyon" terms but is Breach & Attack Simulation, not awareness — a different
    intent; it is listed as a *term collision* below, not as a competitor to copy.
  - The regulatory anchor for the KVKK pages is the Kurul's **Kişisel Veri Güvenliği Rehberi
    (Teknik ve İdari Tedbirler)**, section 2.2 "Çalışanların Eğitilmesi ve Farkındalık
    Çalışmaları", which frames user carelessness/malicious attachments as the risk and asks that
    controls be documented ("yapılan kontroller belgelenmeli"). This is why every KVKK page says
    *evidence, not certification*.
- **No paid keyword tool was available** (Google Keyword Planner / Ahrefs / Semrush). Volume is
  therefore given as a qualitative tier (H / M / L) from SERP density, autocomplete and vendor
  coverage, not as a number. Validate with Search Console impressions after 4–6 weeks (see the
  audit's measurement section) and re-rank.

## Vocabulary decisions

| Decision | Why |
|---|---|
| Use **both** "oltalama" and "phishing" | Turkish searchers use both; vendors title with "phishing" and explain with "oltalama". Titles lead with the slug term; body text pairs them once early ("oltalama (phishing)"). |
| "Phishing testi" = single campaign; "oltalama simülasyonu" = ongoing program | Matches how buyers phrase it; two separate pages, two intents. |
| "Siber güvenlik farkındalık eğitimi" over "bilgi güvenliği farkındalık eğitimi" | Broader and more commercial; "bilgi güvenliği" appears as a secondary term. |
| "KVKK farkındalık eğitimi" page is an *evidence* page | Searchers want compliance; the honest, defensible answer is a documented program. Never "KVKK sertifikalı". |
| "MSSP" before "MSP" in Turkish | Turkish market says MSSP for security providers; MSP is kept as secondary. |
| "KnowBe4 alternatifi" page is honest-comparison | No invented KnowBe4 prices/win rates (same rule as the EN cluster). |

## Page → keyword map

| Page (internal route) | Primary keyword | Secondary / long-tail | Intent | Title (≤60) | H1 | Meta description (≤155) |
|---|---|---|---|---|---|---|
| `/tr` (home + `#pricing`) | oltalama simülasyonu (H) | phishing simülasyonu, güvenlik farkındalık eğitimi, phishing simülasyonu fiyat, çalışan phishing eğitimi | Commercial / brand | Oltalama Simülasyonu ve Farkındalık Eğitimi \| PhishSim AI | (hero) Bir veri ihlali, yalnızca tek bir tık uzakta. | İzinli oltalama (phishing) simülasyonu ve Türkçe siber güvenlik farkındalık eğitimi. 10 dakikada kurulum, 30 gün ücretsiz deneme, kredi kartı gerekmez. |
| `/tr/oltalama-simulasyonu` | oltalama simülasyonu (H) | phishing simülasyonu, oltalama simülasyon yazılımı, phishing simülasyon platformu, oltalama simülasyonu fiyatları | Commercial | Oltalama Simülasyonu: Çalışanları Test Edin \| PhishSim AI | Oltalama simülasyonu: çalışanlarınızı saldırganlardan önce siz test edin | İzinli oltalama (phishing) simülasyonu: Türkçe şablonlar, tıklayana anında mikro-eğitim, denetime hazır rapor. 30 gün ücretsiz, kredi kartı gerekmez. |
| `/tr/phishing-testi` | phishing testi (M) | oltalama testi, çalışan phishing testi, phishing tıklama oranı, sahte phishing e-postası testi | Commercial / how-to | Phishing Testi: Ekibinizin Kaçı Tıklar? \| PhishSim AI | Phishing testi: ekibinizin yüzde kaçı sahte bir e-postaya tıklar? | İzinli phishing (oltalama) testi: Türkçe senaryolar, departman bazlı tıklama ve bildirme oranı, anında eğitim. 10 dakikada kurulum, 30 gün ücretsiz. |
| `/tr/siber-guvenlik-farkindalik-egitimi` | siber güvenlik farkındalık eğitimi (H) | çalışan siber güvenlik eğitimi, bilgi güvenliği farkındalık eğitimi, güvenlik farkındalığı programı, e-posta güvenliği eğitimi | Commercial / informational | Siber Güvenlik Farkındalık Eğitimi (Çalışan) \| PhishSim AI | Çalışan siber güvenlik farkındalık eğitimi: yılda bir video değil, ölçülen bir program | Çalışanlar için siber güvenlik farkındalık eğitimi: oltalama simülasyonuyla ölçün, tıklayanı anında eğitin, kayıtları belgeleyin. 30 gün ücretsiz. |
| `/tr/kvkk-farkindalik-egitimi` | KVKK farkındalık eğitimi (M) | KVKK çalışan eğitimi, KVKK idari tedbirler eğitim, KVKK veri güvenliği eğitimi, KVKK farkındalık eğitimi zorunlu mu | Compliance / commercial | KVKK Farkındalık Eğitimi ve Kanıtı \| PhishSim AI | KVKK farkındalık eğitimi: idari tedbiri yürütün, denetimde gösterebileceğiniz kanıtı üretin | KVKK idari tedbirleri çalışan eğitimi ve farkındalık bekler. Oltalama simülasyonuyla programı yürütün, tarihli kanıt üretin. Sertifika değil, belge. |
| `/tr/sosyal-muhendislik-testi` | sosyal mühendislik testi (M) | sosyal mühendislik saldırısı testi, smishing simülasyonu, vishing testi, sosyal mühendislik farkındalık eğitimi | Commercial | Sosyal Mühendislik Testi: E-posta, SMS, Sesli \| PhishSim AI | Sosyal mühendislik testi: e-postadan SMS'e ve sesli aramaya, aynı program | İzinli sosyal mühendislik testi: oltalama e-postası, SMS (smishing) ve sentetik sesli arama (vishing) senaryoları, anında eğitim ve rapor. 30 gün ücretsiz. |
| `/tr/mssp-icin-oltalama-egitimi` | MSSP oltalama eğitimi (L–M) | MSP phishing simülasyonu, MSSP farkındalık eğitimi platformu, çok kiracılı phishing simülasyonu, iş ortağı farkındalık eğitimi | Commercial (partner) | MSSP ve MSP için Oltalama Eğitimi Platformu \| PhishSim AI | MSSP ve MSP'ler için oltalama eğitimi: tüm müşterilerinizi tek portaldan, kendi markanızla | MSSP ve MSP'ler için çok kiracılı oltalama simülasyonu: müşteri başına ayrı kiracı, kendi markanız, birleşik raporlama, Türkçe senaryolar. 30 gün ücretsiz. |
| `/tr/knowbe4-alternatifi` | KnowBe4 alternatifi (L–M) | KnowBe4 Türkçe, KnowBe4 fiyat, Keepnet alternatifi, phishing simülasyon platformu karşılaştırma | Commercial (competitor) | KnowBe4 Alternatifi: Türkçe, KOBİ'ye Uygun \| PhishSim AI | KnowBe4 alternatifi arayan Türk şirketleri için: Türkçe, açık fiyatlı, aynı gün yayında | KOBİ ve MSSP'ler için KnowBe4 alternatifi: Türkçe oltalama simülasyonu, Türkçe panel, açık USD fiyat, 10 dakikada kurulum. 30 gün ücretsiz, kart gerekmez. |
| `/tr/blog` | oltalama rehberi (L) | phishing farkındalık blog, siber güvenlik farkındalık rehberi | Informational hub | Türkçe Oltalama ve Farkındalık Rehberleri \| PhishSim AI | Oltalama simülasyonu ve farkındalık rehberleri | Oltalama simülasyonu, KVKK çalışan farkındalığı ve e-posta güvenliği üzerine Türkçe, uygulamalı rehberler. KOBİ'ler, BT ekipleri ve MSSP'ler için. |
| `/tr/blog/oltalama-simulasyonu-nasil-yapilir` | oltalama simülasyonu nasıl yapılır (M) | phishing simülasyonu adımları, phishing testi nasıl yapılır, Microsoft 365 phishing simülasyonu izin listesi | Informational → commercial | Oltalama Simülasyonu Nasıl Yapılır? Adım Adım \| PhishSim AI | Oltalama Simülasyonu Nasıl Yapılır? KOBİ'ler İçin Adım Adım Rehber (2026) | İlk oltalama (phishing) simülasyonunuzu doğru kurmak için 8 adım: izin, hedef kitle, Türkçe senaryo, izin listesi, ölçüm, eğitim ve raporlama. |
| `/tr/blog/kvkk-calisan-farkindalik-egitimi-rehberi` | KVKK çalışan farkındalık eğitimi (M) | KVKK eğitimi zorunlu mu, KVKK sertifikası var mı, KVKK idari tedbirler belgeleme | Informational / compliance | KVKK Farkındalık Eğitimi: Hangi Kanıt Yeterli? \| PhishSim AI | KVKK ve Çalışan Farkındalık Eğitimi: Hangi Kanıt Yeterli? (Rehber) | KVKK idari tedbirleri çalışan eğitimi ve farkındalık bekler. Hangi kayıtlar tutulmalı, oltalama simülasyonu nasıl kanıt olur, neden sertifika yoktur? |
| `/tr/blog/e-posta-guvenligi-egitimi-7-oltalama-senaryosu` | e-posta güvenliği eğitimi (M) | oltalama saldırısı örnekleri, phishing e-postası nasıl anlaşılır, oltalama saldırısı eğitimi, çalışanlar için e-posta güvenliği | Informational | E-posta Güvenliği: En Sık 7 Oltalama Senaryosu \| PhishSim AI | Çalışanlar İçin E-posta Güvenliği Eğitimi: 2026'da En Sık Görülen 7 Oltalama Senaryosu | Çalışanların en çok kandığı 7 oltalama (phishing) senaryosu, her birinde aranacak ipuçları ve 5 dakikalık bir e-posta güvenliği kontrol listesi. |

Volume tiers: **H** = dense SERP, multiple vendors bidding/ranking, clear autocomplete; **M** = steady
vendor/academic coverage; **L** = niche, few dedicated pages (easier to rank, lower traffic).

## Term collisions and negatives

- **"simülasyon"** alone pulls BAS (Picus) and general simulation results → always pair with
  "oltalama"/"phishing".
- **"phishing testi"** can mean *checking a single suspicious email* → page copy opens with the
  employee-test meaning in the first sentence.
- **"KVKK eğitimi"** is dominated by law-firm/training-company pages selling classroom KVKK
  training → our page targets the narrower "KVKK **farkındalık** eğitimi" + evidence angle.
- **"sertifika"** queries (KVKK sertifikası) are answered honestly (there is none) — do not chase
  them with a certification page.

## Internal linking rules (implemented)

- Every `/tr` footer carries the "Çözümler ve Rehberler" column linking all 7 landings + `/tr/blog`.
- Every TR landing links ≥3 related TR pages + 2 cluster fill-ins; every TR post links ≥3 TR pages.
- `/tr` nav has "Rehberler" → `/tr/blog`.
- EN pages are not linked *into* from TR copy except the shared `/privacy`, `/terms`, `/msp`.

## Next keyword work (backlog — see audit)

1. Read Search Console queries for `/tr/*` after 4–6 weeks; promote any query with impressions
   >100 and no dedicated page into a landing or post.
2. Candidate pages not yet built: `/tr/e-posta-guvenligi-egitimi` (currently served by the blog
   post), `/tr/siber-sigorta-kanit-paketi` (cyber-insurance evidence — the EN post exists),
   `/tr/microsoft-365-oltalama-simulasyonu-izin-listesi` (how-to with real screenshots).
3. Competitor-term pages only if impressions justify: "Keepnet alternatifi", "Lucy alternatifi".
