// PhishSim AI — Turkish security-awareness video pipeline.
// Scene model: a script is an ordered list of scenes. Each scene carries on-screen
// Turkish text, a narration line (TTS), and a layout the renderer knows how to draw.
//
// GUARDRAIL: any brand named in a script MUST be invented / lookalike (benzer-marka).
// Never a real company, bank, government agency or product. This mirrors the product
// guardrail in server/ai/_core/guardrails.ts and is re-checked by lint-scripts.ts.

export type SceneLayout =
  | "title" // opening: kicker + big headline + subtitle
  | "statement" // one large sentence, optional accented word
  | "bullets" // heading + up to 5 bullet rows (do / dont / neutral)
  | "email" // a mock lookalike e-mail card with highlighted phishing cues
  | "compare" // two columns, "sahte" (danger) vs "güvenli" (safe)
  | "steps" // numbered steps
  | "outro"; // closing takeaway + PhishSim AI wordmark

export interface Bullet {
  text: string;
  /** do = green check, dont = pink cross, neutral = dot. Defaults to neutral. */
  kind?: "do" | "dont" | "neutral";
}

/** A highlighted red flag inside a mock e-mail (the "spot the phish" moment). */
export interface EmailCue {
  /** Short label shown on the pink callout, e.g. "Sahte alan adı". */
  label: string;
  /** The exact on-screen string the cue points at, e.g. "destek@guvenli-giris.co". */
  target: string;
}

export interface EmailModel {
  /** Invented lookalike sender, e.g. "BulutPosta Güvenlik <uyari@bulutposta-destek.co>". */
  sender: string;
  subject: string;
  /** Body lines (kept short; wrapped by the renderer). */
  body: string[];
  /** Red flags, rendered as pink-highlighted callouts beside the card. */
  cues: EmailCue[];
}

export interface CompareColumn {
  title: string;
  tone: "danger" | "safe";
  items: string[];
}

export interface Step {
  n: number;
  text: string;
}

export interface Scene {
  id: string;
  layout: SceneLayout;
  /** Small uppercase tag, e.g. "OLTALAMA · 01". */
  kicker?: string;
  heading?: string;
  subheading?: string;
  /** For the "statement" layout. */
  statement?: string;
  /** A substring of `statement` to accent in the lure colour. */
  highlight?: string;
  bullets?: Bullet[];
  email?: EmailModel;
  columns?: CompareColumn[];
  steps?: Step[];
  /** Turkish narration read by the voiceover. Required. */
  narration: string;
  /** Burned-in subtitle. Defaults to `narration`. */
  caption?: string;
  /** Optional SSML override emitted for the voiced render. */
  ssml?: string;
  /** Fallback/min on-screen duration in seconds when there is no narration audio. */
  seconds: number;
}

export type VideoTopic =
  | "oltalama"
  | "baglanti"
  | "gonderen"
  | "ek-dosya"
  | "parola-mfa"
  | "sosyal-muhendislik"
  | "kvkk"
  | "usb"
  | "smishing"
  | "bildirme";

export type VideoCategory = "awareness" | "security" | "compliance" | "technical";

export interface VideoScript {
  /** Slug; matches the filename and the render output name. */
  id: string;
  title: string;
  topic: VideoTopic;
  category: VideoCategory;
  /** One-line Turkish summary for the training catalogue. */
  summary: string;
  scenes: Scene[];
}
