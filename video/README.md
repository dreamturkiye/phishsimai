# PhishSim AI — Türkçe Güvenlik Farkındalığı Video Pipeline

Bir Türkçe senaryoyu → **1080p animasyonlu-slayt (motion-explainer) MP4**'e çeviren, tekrarlanabilir bir
üretim hattı. Canlı çekim değildir; güvenlik-farkındalığı kütüphaneleri için standart olan
profesyonel animasyonlu anlatım formatıdır. Hedef: "senaryo ekle, render et" diyerek **~100 Türkçe
videoya** ölçeklenmek.

Tasarım dili **Concept A** (abyss-teal / mint-green, Big Shoulders + Geist) — `client/src/index.css`
ile birebir aynı. Türkçe-özeldir; İngilizce eğitim içeriğine dokunmaz.

## Nasıl çalışır

```
senaryo (TS)  →  [sahne başına seslendirme MP3]        (takılabilir; anahtar yoksa sessiz)
              →  sahne → SVG → PNG  (rsvg-convert, Concept A fontları, altyazı gömülü)
              →  sahne klibi  (ffmpeg: fade giriş/çıkış, ses veya sessizlik)
              →  birleştir → <id>.mp4   (1920×1080)
```

Bir **senaryo = sıralı sahneler**. Her sahne ekran-üstü Türkçe metin + bir seslendirme satırı +
basit hareket (fade, vurgulu oltalama ipuçları) taşır. Altyazılar Türkçe ve gömülüdür
(ç ğ ı İ ö ş ü doğru işlenir).

Bağımlılıklar: `rsvg-convert` (librsvg) + `ffmpeg` — ikisi de sistemde mevcut, CI'da kolayca kurulur.
**Headless tarayıcı gerekmez.** Fontlar `assets/fonts/` içinde vendor'lanmıştır (OFL).

## Render

```bash
# Tek video
npm run video:render -- 01-oltalama-tanima

# Tüm videolar
npm run video:render -- all

# Sadece PNG kareler (hızlı görsel kontrol, video yok)
npm run video:render -- 01-oltalama-tanima --png-only
```

Çıktı: `video/out/<id>/<id>.mp4` (+ `render.json`, `narration.json`). `video/out/` git'e dahil
değildir; commit'lenen kanıt `video/sample/` altındadır.

## Seslendirme (TTS) — takılabilir adım

`server/ai/vishing` ile **aynı** ElevenLabs entegrasyonunu kullanır
(`eleven_multilingual_v2` + `ELEVENLABS_VOICE_ID_TR`, `xi-api-key` başlığı).

- `ELEVENLABS_API_KEY` **varsa** → sahne başına gerçek Türkçe MP3 üretilir ve videoya mux'lanır.
- **Yoksa (veya host erişilemezse)** → video **sessiz** render edilir; hiçbir ses uydurulmaz.
  Bunun yerine her senaryo için `narration.json` (metin + SSML) yazılır; sesli render daha sonra
  anahtarla üretilebilir.

Anahtarı yazdırmadan/commit'lemeden sağlamak için:

```bash
vercel env pull .env.render.local --environment=production   # scope: phishsimai / getvelacom
set -a && . ./.env.render.local && set +a
npm run video:render -- all
rm -f .env.render.local
```

> `.env.render.local` zaten `.gitignore`'dadır. Anahtar asla loglanmaz/commit'lenmez.

## Manifest (uygulamanın okuyacağı)

```bash
npm run video:manifest
```

Üretir:
- `video/manifest/awareness-videos.tr.json` — pipeline artefaktı / kaynak gerçek
- `client/src/content/awarenessVideos.tr.ts` — Training bölümünün ileride import edebileceği
  tipli modül (id, başlık, konu, süre, seslendirme durumu, transkript)

MP4'ler operatör tarafından manifestteki `file` yoluna (`/training/videos/tr/<id>.mp4`) / CDN'e
yüklenir.

## 100 videoya ölçeklenmek

1. `video/scripts/tr/` içine yeni bir senaryo dosyası ekleyin (mevcut bir dosyayı kopyalayın).
2. `video/scripts/tr/index.ts` içindeki `SCRIPTS` dizisine ekleyin.
3. `npm run video:lint` (marka güvenliği + yapı), sonra `npm run video:render -- <id>`.
4. `npm run video:manifest`.

Yeni bir layout gerekmez; mevcut sahne tipleri (`title`, `statement`, `bullets`, `email`,
`compare`, `steps`, `outro`) çoğu konuyu karşılar.

## Guardrail

- **Yalnızca uydurma / benzer-marka.** Hiçbir senaryo gerçek bir kurumu/kişiyi taklit edemez.
  `npm run video:lint`, ürünün kendi `scanForRealBrands` listesini kullanarak her senaryoyu tarar
  ve ihlalde build'i düşürür.
- **Sesli klonlama yok.** Seslendirme jenerik, sentetik bir TTS sesidir.
- **Sır yazdırma/commit yok.** ElevenLabs anahtarı yalnızca ortam değişkeninden okunur.

## Dosya haritası

```
video/
  src/
    types.ts        sahne modeli
    theme.ts        Concept A token/font/geometri
    svg.ts          SVG yardımcıları (word-wrap, escape)
    scenes.ts       layout → SVG (+ kalıcı marka/ilerleme alt barı, gömülü altyazı)
    tts.ts          takılabilir ElevenLabs adımı (+ narration/SSML sidecar)
    render.ts       orkestratör (SVG→PNG→klip→birleştir)
    manifest.ts     training manifesti + tipli client modülü
    cli.ts          komut satırı
    lint-scripts.ts marka-güvenliği + yapı denetimi
  scripts/tr/       10 Türkçe senaryo + index.ts
  assets/fonts/     Big Shoulders Display + Geist (OFL) + fonts.conf
  manifest/         awareness-videos.tr.json (commit'li)
  sample/           örnek MP4 + kareler + narration sidecar'ları (commit'li kanıt)
  out/              render çıktıları (git'e dahil değil)
```
