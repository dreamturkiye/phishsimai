import type { VideoScript } from "../../src/types.js";

// GÜVENLİK NOTU: tüm markalar uydurmadır (BordroPlus). Gerçek bir kurum değildir.
const script: VideoScript = {
  id: "04-tehlikeli-ek-makro",
  title: "Tehlikeli Ek Dosya ve Makrolar",
  topic: "ek-dosya",
  category: "security",
  summary: "Zararlı ekleri ve “içeriği etkinleştir” makro tuzağını tanıyın.",
  scenes: [
    {
      id: "intro",
      layout: "title",
      kicker: "Ekler · 04",
      heading: "Tehlikeli ek dosya ve makrolar",
      subheading: "Bir ek, tek tıkla cihazınıza zararlı yazılım taşıyabilir.",
      narration:
        "E-posta ekleri işimizin bir parçası; ama aynı zamanda zararlı yazılımın en sık giriş yoludur. Bu videoda tehlikeli ekleri ve makro tuzağını tanıyacağız.",
      seconds: 8,
    },
    {
      id: "risk",
      layout: "statement",
      kicker: "Neden önemli",
      statement: "Beklemediğiniz bir ek, açtığınız anda zararlı yazılım çalıştırabilir.",
      highlight: "açtığınız anda",
      narration:
        "Beklemediğiniz bir ek, açtığınız anda arka planda zararlı kod çalıştırabilir. En büyük soru şudur: Bu dosyayı gerçekten bekliyor muydum?",
      caption: "Beklenmedik bir ek, açılır açılmaz zararlı olabilir.",
      seconds: 8,
    },
    {
      id: "riskli-turler",
      layout: "bullets",
      kicker: "Riskli dosya türleri",
      heading: "Bu uzantılara dikkat",
      bullets: [
        { text: "Çalıştırılabilir: .exe, .scr, .bat, .js", kind: "dont" },
        { text: "Makro içerebilen ofis belgesi: .docm, .xlsm", kind: "dont" },
        { text: "Parola korumalı .zip / .rar (taramayı atlatmak için)", kind: "dont" },
        { text: "Çift uzantı: fatura.pdf.exe", kind: "dont" },
      ],
      narration:
        "Bazı dosya türleri özellikle risklidir: çalıştırılabilir dosyalar, makro içerebilen ofis belgeleri, taramayı atlatmak için parola konmuş arşivler ve çift uzantılı dosyalar. Fatura-nokta-pdf-nokta-exe gördüğünüzde durun.",
      caption: ".exe, .docm/.xlsm, parolalı arşiv ve çift uzantıya dikkat.",
      seconds: 13,
    },
    {
      id: "makro-tuzagi",
      layout: "email",
      kicker: "Örnek · makro tuzağı",
      heading: "“İçeriği etkinleştir” tuzağı",
      email: {
        sender: "BordroPlus <bordro@bordroplus-ik.co>",
        subject: "Aralık bordronuz ektedir (bordro.xlsm)",
        body: [
          "Bordronuzu görüntülemek için ekteki dosyayı açın.",
          "Belge açıldığında şu uyarı çıkar:",
          "“İçeriği görüntülemek için Düzenlemeyi ve İçeriği Etkinleştir’e tıklayın.”",
        ],
        cues: [
          { label: "Makro dosyası", target: "bordro.xlsm" },
          { label: "Sahte alan adı", target: "bordroplus-ik.co" },
          { label: "Makro çağrısı", target: "“İçeriği Etkinleştir”" },
          { label: "Beklenmeyen dosya", target: "talep etmediğiniz bordro" },
        ],
      },
      narration:
        "Bu örnek klasik makro tuzağıdır. Dosya bir xlsm, yani makro içerebilen bir tablodur. Açıldığında sizden içeriği etkinleştirmenizi ister. O butona basmak, belgedeki gizli makronun çalışmasına izin vermek demektir. Meşru belgeler sizden makro açmanızı istemez.",
      caption: "“İçeriği Etkinleştir” demek, gizli makroyu çalıştırmak demektir.",
      seconds: 15,
    },
    {
      id: "ne-yap",
      layout: "steps",
      kicker: "Doğru davranış",
      heading: "Bir ek geldiğinde",
      steps: [
        { n: 1, text: "Beklemiyorsanız açmayın; göndereni ayrı kanaldan doğrulayın." },
        { n: 2, text: "Makro uyarısı çıkarsa “İçeriği Etkinleştir”e asla basmayın." },
        { n: 3, text: "Şüpheliyse açmadan BT güvenlik ekibine iletin." },
      ],
      narration:
        "Bir ek geldiğinde üç kural: beklemiyorsanız açmayın ve göndereni ayrı bir kanaldan doğrulayın; makro uyarısı çıkarsa etkinleştir butonuna asla basmayın; ve şüpheliyse dosyayı açmadan güvenlik ekibine iletin.",
      caption: "Beklemiyorsanız açmayın, makroyu etkinleştirmeyin, şüpheliyse iletin.",
      seconds: 13,
    },
    {
      id: "karsilastir",
      layout: "compare",
      kicker: "Karşılaştırma",
      heading: "Güvenli mi, riskli mi?",
      columns: [
        {
          title: "Riskli ek",
          tone: "danger",
          items: ["Beklenmedik dosya", "Makro etkinleştirme isteği", "Çalıştırılabilir/çift uzantı", "Parolalı arşiv"],
        },
        {
          title: "Güvenli davranış",
          tone: "safe",
          items: ["Göndereni doğrulayın", "Makroyu kapalı tutun", "Önizleme/korumalı görünüm", "Şüphede güvenliğe iletin"],
        },
      ],
      narration:
        "Riskli ek; beklenmedik bir dosya, makro isteği ya da parolalı bir arşivle gelir. Güvenli davranış ise göndereni doğrulamak, makroları kapalı tutmak ve korumalı görünümden çıkmamaktır.",
      caption: "Makroları kapalı tutun; korumalı görünümden çıkmayın.",
      seconds: 12,
    },
    {
      id: "kapanis",
      layout: "outro",
      heading: "Beklemiyorsan, açma.",
      subheading: "Hiçbir gerçek belge sizden makroyu etkinleştirmenizi istemez.",
      narration:
        "Özetle: beklemediğiniz bir eki açmayın. Ve hiçbir gerçek belge sizden içeriği etkinleştir demenizi istemez.",
      seconds: 7,
    },
  ],
};

export default script;
