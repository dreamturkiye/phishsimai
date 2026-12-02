# PhishSim AI — SIEM Olay Dışa Aktarımı / SIEM Event Export

Kuruluş bazında, güvenlik/kampanya olaylarını bir **webhook**'a **CEF** veya **JSON** biçiminde
iletir. Bulut-uygun biçim: syslog yerinde (on-prem) bir taşımadır; bulutta doğru karşılık bir
webhook + CEF'tir. Configured under **Settings → SIEM**.

## Yapılandırma / Configuration
- **Webhook URL** — olayların POST edileceği adres.
- **Biçim / Format** — `json` (varsayılan) veya `cef`.
- **Kimlik başlığı / Auth header** — isteğe bağlı ad + değer (ör. `Authorization: Bearer …`). Değer
  **AES-256-GCM ile şifreli** saklanır, istemciye asla dönmez.
- **Olaylar / Events** — dışa aktarılacak olay türleri seçilir.
- "**Send test event**" düğmesi uç noktayı sentetik bir olayla doğrular; son durum kaydedilir.

## Olay türleri / Event types
| type | Ne zaman / When | CEF severity |
|---|---|---|
| `sent` | Simülasyon e-postası gönderim onayı | 2 |
| `click` | Simülasyon bağlantısı tıklandı | 6 |
| `credential` | Kimlik bilgisi gönderildi (yalnızca olay — **değer asla**) | 9 |
| `report` | Kullanıcı oltalama olarak raporladı | 1 |
| `training_complete` | Eğitim tamamlandı | 1 |

## JSON şeması / JSON schema
Her olay tek bir JSON nesnesidir:
```json
{
  "vendor": "PhishSim AI",
  "product": "PhishSim",
  "event": "credential",
  "orgId": 12,
  "time": "2026-12-02T10:00:00.000Z",
  "campaignId": 5,
  "campaign": "Q4 Payroll",
  "targetId": 88,
  "user": "alice@corp.com",
  "module": null,
  "score": null,
  "srcIp": "203.0.113.9",
  "userAgent": "Mozilla/5.0"
}
```
- `module` ve `score` yalnızca `training_complete` için dolar. `campaign*` yalnızca kampanya
  olayları için dolar. **Hiçbir zaman** bir parola/kimlik değeri alanı yoktur.

## CEF biçimi / CEF format
ArcSight CEF:0 satırı:
```
CEF:0|PhishSim AI|PhishSim|1.0|phishsim.credential|Credentials submitted (simulation)|9|rt=2026-12-02T10:00:00.000Z duser=alice@corp.com cs1Label=campaign cs1=Q4 Payroll src=203.0.113.9 requestClientApplication=Mozilla/5.0 externalId=5
```
Uzantı anahtarları / extension keys: `rt` (zaman), `duser` (hedef e-posta), `cs1`/`cs1Label`
(kampanya), `cn1`/`cn1Label` (puan), `cs2`/`cs2Label` (modül), `src` (IP),
`requestClientApplication` (user-agent), `externalId` (kampanya id). CEF kaçışı: başlıkta `|` ve
uzantı değerlerinde `=` kaçırılır.

## Teslimat / Delivery
- İstek 8 saniye zaman aşımına sahiptir; başarısızlık simülasyonu/eğitimi **asla etkilemez**
  (ateşle-unut). Son durum (HTTP kodu + hata) Ayarlar → SIEM'de görünür.
- 2xx = başarılı; diğer her şey son-durumda hata olarak kaydedilir.
