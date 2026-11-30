// PS-SEO-02 (P2): post-build prerender. Reads the built SPA shell (dist/public/index.html), renders
// each marketing route to static HTML via the SSR bundle, injects the per-route <head> meta + body,
// and writes a static file per route. App routes are never touched — they keep serving the shell.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { assertPrerenderRewrites, stripStaticHead } from "./assert-prerender-rewrites.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "dist", "public");
const ssrEntry = path.join(root, "dist", "prerender", "prerender.js");

const shellPath = path.join(publicDir, "index.html");
const shell = fs.readFileSync(shellPath, "utf8");

// Vercel serves the filesystem index.html for `/` BEFORE any rewrite, so the root can't be
// rewritten away — it must BE the prerendered home. Copy the pristine shell to app.html first; the
// SPA catch-all points app routes there, so /dashboard etc. still get a clean shell (no flash).
fs.writeFileSync(path.join(publicDir, "app.html"), shell, "utf8");
console.log("[prerender] app.html <- pristine SPA shell (app-route fallback)");

const { render, PRERENDER_ROUTES } = await import(pathToFileURL(ssrEntry).href);

const vercel = JSON.parse(fs.readFileSync(path.join(root, "vercel.json"), "utf8"));
assertPrerenderRewrites(vercel, PRERENDER_ROUTES);

let written = 0;
for (const route of PRERENDER_ROUTES) {
  const { html, head, lang } = render(route);
  let out = stripStaticHead(shell);
  // PS-TR-01: the shell is <html lang="en">; a Turkish route must say so in the raw HTML.
  if (lang && lang !== "en") out = out.replace(/<html lang="en">/, `<html lang="${lang}">`);
  // Inject per-route head just before </head>
  out = out.replace("</head>", `    ${head}\n  </head>`);
  // Inject the prerendered body into the root div (hydration replaces it client-side)
  out = out.replace('<div id="root"></div>', `<div id="root">${html}</div>`);

  // Root overwrites index.html (Vercel serves it for `/` from the filesystem). app.html above is the
  // untouched shell app routes fall back to, so this doesn't affect /dashboard etc.
  const file = route === "/" ? path.join(publicDir, "index.html") : path.join(publicDir, route.replace(/^\//, ""), "index.html");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, out, "utf8");
  written++;
  console.log(`[prerender] ${route.padEnd(10)} -> ${path.relative(root, file)}`);
}
console.log(`[prerender] done — ${written} marketing routes prerendered (app routes untouched)`);
