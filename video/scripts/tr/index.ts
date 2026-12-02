// Registry of Turkish security-awareness scripts. Add a new script by dropping a
// file in this folder and adding it here — the renderer and manifest pick it up.
import type { VideoScript } from "../../src/types.js";
import s01 from "./01-oltalama-tanima.js";
import s02 from "./02-supheli-baglanti.js";
import s03 from "./03-sahte-gonderen.js";
import s04 from "./04-tehlikeli-ek-makro.js";
import s05 from "./05-parola-mfa.js";
import s06 from "./06-sosyal-muhendislik.js";
import s07 from "./07-kvkk-veri-koruma.js";
import s08 from "./08-usb-cikarilabilir-medya.js";
import s09 from "./09-smishing-mobil-oltalama.js";
import s10 from "./10-supheli-eposta-bildirme.js";

export const SCRIPTS: VideoScript[] = [s01, s02, s03, s04, s05, s06, s07, s08, s09, s10];

export function getScript(id: string): VideoScript | undefined {
  return SCRIPTS.find((s) => s.id === id);
}
