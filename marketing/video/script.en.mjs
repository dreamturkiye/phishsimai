// PhishSim AI — keynote v3 ENGLISH. Same visuals/timing/structure as TR; English text + US VO.
const F = { black: "Big Shoulders Display Black", disp: "Big Shoulders Display", bodyMed: "Geist Medium" };
const G = "#7CF2D8";

export const SCRIPT = [
  { id: "headliner", type: "headliner", seconds: 6.6, min: 6.6, audio: null, bg: "hook", scrim: "center",
    tagline: "Simulate the phish. Protect your team." },

  { id: "problem", type: "statement", audio: "problem.mp3", min: 5.5, lead: 0.3, tail: 0.8, bg: "emails", scrim: "left",
    kicker: "THE THREAT", x: 154, y: 612,
    lines: [ { text: "A data breach is", font: F.black, size: 92 },
             { text: "just one click away.", font: F.black, size: 92, hi: "one click", hiFill: "#FF3D7F" } ] },

  { id: "cost", type: "stat", audio: "cost.mp3", min: 5, lead: 0.3, tail: 0.8, bg: "email3d", scrim: "center",
    kicker: "AVERAGE COST", countTo: 4.9, fmt: (v) => "$" + v.toFixed(1) + "M",
    label: "the average cost of a phishing breach" },

  { id: "promise", type: "shot", audio: "promise.mp3", min: 6, lead: 0.35, tail: 0.8, bg: "man", scrim: "left",
    img: "r-hero-en.jpg", dim: [1860, 814], box: { x: 772, y: 300, w: 1010 },
    kb: { s0: 1.12, s1: 1.0, fy0: 0.32, fy1: 0.52 },
    kicker: "PHISHSIM AI", textX: 154, ty: 416,
    lines: [ { text: "Find your risk", font: F.black, size: 76 },
             { text: "before attackers do.", font: F.black, size: 62, fill: G } ] },

  { id: "dashboard", type: "shot", audio: "dashboard.mp3", min: 6, lead: 0.35, tail: 0.8, bg: "sphere", scrim: "left",
    img: "r-mockup-en.jpg", dim: [1760, 492], box: { x: 744, y: 414, w: 1070 },
    kb: { s0: 1.2, s1: 1.2, fx0: 0.24, fx1: 0.74, fy0: 0.5, fy1: 0.5 },
    kicker: "ONE DASHBOARD", textX: 154, ty: 420,
    lines: [ { text: "Risk, exposure,", font: F.black, size: 72 },
             { text: "progress.", font: F.black, size: 72, fill: G } ] },

  { id: "templates", type: "templates", audio: "templates.mp3", min: 6.5, lead: 0.35, tail: 0.8, bg: "render", scrim: "center",
    logos: ["microsoft", "apple", "amazon", "google", "paypal", "netflix", "linkedin", "slack", "stripe", "adobe", "github", "spotify"],
    big: "500+ templates",
    lines: [ { text: "Hundreds of templates,", font: F.black, size: 60 },
             { text: "limitless with AI.", font: F.black, size: 60, fill: G } ] },

  { id: "autopilot", type: "shot", audio: "autopilot.mp3", min: 6.5, lead: 0.35, tail: 0.8, bg: "wave", scrim: "left",
    img: "r-ai6-en.jpg", dim: [1760, 1278], box: { x: 744, y: 164, w: 1038 },
    kb: { s0: 1.06, s1: 1.0, fy0: 0.28, fy1: 0.55 },
    kicker: "AI AUTOPILOT", textX: 154, ty: 356,
    lines: [ { text: "Autonomous campaigns.", font: F.black, size: 60 },
             { text: "AI works for you.", font: F.black, size: 62, fill: G } ] },

  { id: "training", type: "shot", audio: "training.mp3", min: 6, lead: 0.35, tail: 0.9, bg: "desk", scrim: "left",
    img: "r-ai6-en.jpg", dim: [1760, 1278], box: { x: 744, y: 200, w: 1038 },
    kb: { s0: 1.65, s1: 1.65, fx0: 0.2, fx1: 0.34, fy0: 0.82, fy1: 0.82 },
    kicker: "INSTANT MICRO-TRAINING", textX: 154, ty: 376,
    lines: [ { text: "A mistake becomes", font: F.black, size: 66 },
             { text: "a lesson.", font: F.black, size: 84, fill: G } ] },

  { id: "risk", type: "gauge", audio: "risk.mp3", min: 6, lead: 0.35, tail: 0.8, target: 73, bg: "sphere", scrim: "right",
    kicker: "HUMAN RISK SCORE",
    lines: [ { text: "Measure risk.", font: F.black, size: 82 },
             { text: "Person by person.", font: F.black, size: 66, fill: G } ],
    chips: ["0–100 score", "Click probability", "A–F grade"] },

  { id: "darkweb", type: "panel", panel: "darkweb", audio: "darkweb.mp3", min: 6.5, lead: 0.35, tail: 0.8, bg: "emails", scrim: "left",
    kicker: "DARK WEB", textX: 154, ty: 300, textW: 600,
    lines: [ { text: "See leaked", font: F.black, size: 76 },
             { text: "credentials.", font: F.black, size: 76, fill: G } ],
    badge: "Free on every plan" },

  { id: "channels", type: "panel", panel: "channels", audio: "channels.mp3", min: 7, lead: 0.35, tail: 0.8, bg: "desk", scrim: "left",
    kicker: "REAL CHANNELS", textX: 154, ty: 320, textW: 600,
    lines: [ { text: "Email, SMS, voice.", font: F.black, size: 60 },
             { text: "Report in one click.", font: F.black, size: 60, fill: G } ] },

  { id: "integrate", type: "shot", audio: "integrate.mp3", min: 7, lead: 0.35, tail: 0.8, bg: "laptop", scrim: "left",
    img: "r-toolkit-en.jpg", dim: [1760, 1048], box: { x: 744, y: 180, w: 1038 },
    kb: { s0: 1.65, s1: 1.65, fx0: 0.3, fx1: 0.62, fy0: 0.56, fy1: 0.56 },
    kicker: "INTEGRATE & COMPLY", textX: 154, ty: 356,
    lines: [ { text: "Directory sync.", font: F.black, size: 66 },
             { text: "Surveys, certificates.", font: F.black, size: 54, fill: G } ] },

  { id: "export", type: "shot", audio: "export.mp3", min: 6, lead: 0.35, tail: 0.8, bg: "laptop", scrim: "left",
    img: "r-toolkit-en.jpg", dim: [1760, 1048], box: { x: 744, y: 180, w: 1038 },
    kb: { s0: 1.65, s1: 1.65, fx0: 0.82, fx1: 0.2, fy0: 0.56, fy1: 0.8 },
    kicker: "EXPORT & CONNECT", textX: 154, ty: 356,
    lines: [ { text: "SIEM and export.", font: F.black, size: 60 },
             { text: "2FA and API.", font: F.black, size: 76, fill: G } ] },

  { id: "toolkit", type: "shot", audio: "toolkit.mp3", min: 6, lead: 0.35, tail: 0.8, bg: "email3d", scrim: "left",
    img: "r-toolkit-en.jpg", dim: [1760, 1048], box: { x: 720, y: 180, w: 1060 },
    kb: { s0: 1.5, s1: 1.02, fx0: 0.5, fx1: 0.5, fy0: 0.56, fy1: 0.5 },
    kicker: "THE WHOLE TOOLKIT", textX: 154, ty: 400,
    lines: [ { text: "Everything,", font: F.black, size: 80 },
             { text: "one platform.", font: F.black, size: 80, fill: G } ] },

  { id: "mia", type: "panel", panel: "mia", audio: "mia.mp3", min: 6.5, lead: 0.35, tail: 0.8, bg: "crowd", scrim: "left",
    kicker: "MIA & GAMIFICATION", textX: 154, ty: 320, textW: 600,
    lines: [ { text: "Mia at your side.", font: F.black, size: 72 },
             { text: "Engage with play.", font: F.black, size: 60, fill: G } ] },

  { id: "pricing", type: "shot", audio: "pricing.mp3", min: 6.5, lead: 0.35, tail: 0.8, bg: "hook", scrim: "left",
    img: "r-pricing-en.jpg", dim: [1760, 733], box: { x: 744, y: 320, w: 1056 },
    kb: { s0: 1.08, s1: 1.0, fy0: 0.38, fy1: 0.52 },
    kicker: "LIVE IN 10 MINUTES", textX: 154, ty: 416,
    lines: [ { text: "Simple pricing.", font: F.black, size: 78 },
             { text: "No card needed.", font: F.black, size: 60, fill: G } ] },

  { id: "close", type: "endcard", audio: "close.mp3", min: 6, lead: 0.4, tail: 1.3, bg: "crowd", scrim: "center",
    cta: "Don't wait. Test.",
    button: "Start Free Trial",
    foot: "phishsimai.com   ·   30 days free   ·   no credit card" },
];
