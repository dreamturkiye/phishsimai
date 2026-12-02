import type { VideoScript } from "../../src/types.js";

// GÜVENLİK NOTU: KVKK gerçek bir Türk mevzuatıdır (marka değildir). Örnek kurumlar uydurmadır.
const script: VideoScript = {
  id: "07-kvkk-veri-koruma",
  title: "KVKK ve Veri Koruma",
  topic: "kvkk",
  category: "compliance",
  summary: "Günlük işinizde kişisel verileri KVKK ilkelerine uygun koruyun.",
  scenes: [
    {
      id: "intro",
      layout: "title",
      kicker: "Uyum · 07",
      heading: "KVKK ve veri koruma",
      subheading: "Kişisel veriyi korumak, günlük bir alışkanlıktır.",
      narration:
        "Kişisel Verilerin Korunması Kanunu, yani KVKK, kişisel verilerin nasıl işleneceğini düzenler. Ama uyum yalnızca hukuk ekibinin değil, hepimizin günlük işidir. Bu videoda temel alışkanlıkları ele alacağız.",
      seconds: 9,
    },
    {
      id: "kisisel-veri",
      layout: "statement",
      kicker: "Tanım",
      statement: "Kişisel veri, bir kişiyi belirli ya da belirlenebilir kılan her bilgidir.",
      highlight: "belirlenebilir kılan",
      narration:
        "Kişisel veri; bir kişiyi doğrudan ya da dolaylı olarak tanımlayabilen her bilgidir. Ad, telefon, e-posta, kimlik numarası, hatta bir fotoğraf. Sağlık ve benzeri özel nitelikli veriler ise daha yüksek koruma gerektirir.",
      caption: "Kişisel veri, bir kişiyi tanımlayabilen her bilgidir.",
      seconds: 10,
    },
    {
      id: "ilkeler",
      layout: "bullets",
      kicker: "Temel ilkeler",
      heading: "Veriyle çalışırken",
      bullets: [
        { text: "Amaçla sınırlı toplayın: gereğinden fazlasını isteme", kind: "do" },
        { text: "Yalnızca işi olanın erişmesini sağlayın", kind: "do" },
        { text: "Veriyi şifreli ve güvenli ortamda saklayın", kind: "do" },
        { text: "Gerekli süre dolunca güvenle silin/anonimleştirin", kind: "do" },
        { text: "Onay ve aydınlatma olmadan paylaşmayın", kind: "dont" },
      ],
      narration:
        "KVKK’nın temel ilkeleri gündelik işe çevrilebilir: veriyi amaçla sınırlı toplayın, yalnızca işi olanın erişmesine izin verin, şifreli saklayın, süresi dolunca güvenle silin ve onay olmadan paylaşmayın.",
      caption: "Amaçla sınırlı topla, erişimi kısıtla, şifreli sakla, süresi dolunca sil.",
      seconds: 13,
    },
    {
      id: "gunluk-hatalar",
      layout: "email",
      kicker: "Örnek · sık yapılan hatalar",
      heading: "Veri sızıntısı nasıl olur",
      email: {
        sender: "Örnek senaryo (iç e-posta)",
        subject: "Müşteri listesi — tüm bölüme Cc",
        body: [
          "Yüzlerce müşterinin e-postası “Cc” ile herkese açık gönderilir.",
          "Hassas belge kişisel bir buluta yüklenir.",
          "Ekranda açık veriler toplantıda paylaşılır.",
        ],
        cues: [
          { label: "Bcc yerine Cc", target: "adresler herkese görünür" },
          { label: "Onaysız paylaşım", target: "yetkisiz alıcı" },
          { label: "Gölge BT", target: "kişisel bulut kullanımı" },
          { label: "Gereksiz erişim", target: "amaç dışı veri" },
        ],
      },
      narration:
        "Veri sızıntısı çoğu zaman kötü niyetten değil, dikkatsizlikten doğar. Toplu e-postada Bcc yerine Cc kullanmak, hassas belgeyi kişisel buluta yüklemek ya da veriyi işi olmayan biriyle paylaşmak, en sık yapılan hatalardır.",
      caption: "Çoğu sızıntı dikkatsizliktendir: Cc hatası, kişisel bulut, gereksiz erişim.",
      seconds: 14,
    },
    {
      id: "ihlal-aninda",
      layout: "steps",
      kicker: "İhlal şüphesinde",
      heading: "Bir sızıntı fark ederseniz",
      steps: [
        { n: 1, text: "Paniğe kapılmayın, veriyi daha fazla yaymayın." },
        { n: 2, text: "Durumu hemen amirinize ve KVKK/BT ekibine bildirin." },
        { n: 3, text: "Ne olduğunu, hangi verinin etkilendiğini not edin." },
      ],
      narration:
        "Bir veri ihlali ya da sızıntısı fark ederseniz hızlı davranın: veriyi daha fazla yaymayın; durumu amirinize ve veri koruma ekibine hemen bildirin; ve hangi verinin etkilendiğini not edin. Erken bildirim, yasal yükümlülükler açısından kritiktir.",
      caption: "Yaymayı durdurun, hemen bildirin, etkilenen veriyi not edin.",
      seconds: 13,
    },
    {
      id: "karsilastir",
      layout: "compare",
      kicker: "Karşılaştırma",
      heading: "Riskli mi, uyumlu mu?",
      columns: [
        {
          title: "Riskli davranış",
          tone: "danger",
          items: ["Gereğinden fazla veri toplama", "Herkese açık paylaşım", "Kişisel cihaz/bulut", "Masada açık belge"],
        },
        {
          title: "Uyumlu alışkanlık",
          tone: "safe",
          items: ["Amaçla sınırlı toplama", "Yetkiye göre erişim", "Kurumsal güvenli ortam", "Temiz masa ve ekran kilidi"],
        },
      ],
      narration:
        "Riskli davranış; fazla veri toplamak, herkese açık paylaşmak ve kişisel cihaz kullanmaktır. Uyumlu alışkanlık ise amaçla sınırlı toplamak, yetkiye göre erişim vermek ve temiz masa ile ekran kilidini kural haline getirmektir.",
      caption: "Yetkiye göre erişim, kurumsal ortam, temiz masa ve ekran kilidi.",
      seconds: 12,
    },
    {
      id: "kapanis",
      layout: "outro",
      heading: "Veri bir emanettir.",
      subheading: "Her kişisel veri bir kişiye aittir. Koruma, günlük bir sorumluluktur.",
      narration:
        "Özetle: veri bir emanettir. Her kişisel kayıt gerçek bir kişiye aittir ve onu korumak hepimizin günlük sorumluluğudur.",
      seconds: 8,
    },
  ],
};

export default script;
