# PhishSim AI — Okuma API'si (v1) / Read API (v1)

Salt-okunur, kuruluşa özel bir API. Kampanya sonuçlarını ve insan-riski puanlarını kendi
araçlarınıza (SIEM, rapor panosu, veri ambarı) çekmek içindir. **Read-only, org-scoped API** to pull
campaign results and human-risk scores into your own tools.

## Kimlik doğrulama / Authentication
Ayarlar → API'den bir jeton oluşturun. Jeton **yalnızca bir kez** gösterilir; özetlenerek (hash)
saklanır. Her istekte taşıyıcı (bearer) başlığıyla gönderin / Create a token under **Settings → API**.
It is shown **once** and stored hashed. Send it on every request:

```
Authorization: Bearer psk_xxxxxxxxxxxxxxxxxxxxxxxx
```

- Jeton tek bir kuruluşa bağlıdır (`read` kapsamı). Başka kuruluşun verisine erişemez.
- **Oran sınırı / rate limit:** jeton başına dakikada `PS_API_RATE_LIMIT` istek (varsayılan 120).
  Aşımda `429` + `Retry-After`. `X-RateLimit-Remaining` her yanıtta döner.
- Yalnızca **GET** uç noktaları vardır; yazma yoktur.

## Uç noktalar / Endpoints

### `GET /api/v1/ping`
Jeton kontrolü. Returns `{ ok, orgId, scopes, name }`.

### `GET /api/v1/campaigns`
Kuruluşun kampanyaları ve aşama sayıları / campaigns with per-stage counts.
```json
{ "orgId": 12, "count": 2, "campaigns": [
  { "id": 5, "name": "...", "status": "completed", "campaignType": "email",
    "recipients": 50, "sent": 50, "opened": 31, "clicked": 9, "submitted": 2, "reported": 14 } ] }
```

### `GET /api/v1/campaigns/:id/results`
Tek bir kampanyanın hedef-bazlı olay zaman damgaları / per-target outcome timestamps (org-scoped).
```json
{ "orgId": 12, "campaignId": 5, "count": 50, "results": [
  { "targetId": 88, "email": "...", "sentAt": "...", "openedAt": "...", "clickedAt": null,
    "submittedAt": null, "reportedAt": "...", "trainingCompletedAt": null } ] }
```

### `GET /api/v1/risk-scores`
Hedef-bazlı insan-riski puanı + **A–F notu** / per-target human-risk score + A–F grade.
```json
{ "orgId": 12, "count": 50, "riskScores": [
  { "targetId": 88, "name": "...", "email": "...", "riskScore": 72, "grade": "D",
    "clickCount": 3, "reportCount": 1, "trainingCount": 2 } ] }
```

A–F eşlemesi / grade mapping: `≤20 A · ≤40 B · ≤60 C · ≤80 D · >80 F` (düşük risk = iyi not).

## Örnek / Example
```sh
curl -H "Authorization: Bearer psk_..." https://phishsimai.com/api/v1/campaigns
```

## Güvenlik notları / Security notes
- Jeton sızarsa: Ayarlar → API'den **iptal edin** (anında reddedilir). If a token leaks, revoke it in
  Settings → API (rejected immediately).
- API hiçbir kimlik bilgisi değeri döndürmez; yalnızca simülasyon olayları ve ölçülen risk.
