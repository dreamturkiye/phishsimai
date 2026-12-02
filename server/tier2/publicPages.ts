// PS-TIER2 — recipient-facing public page HTML for surveys and policy acknowledgments.
// Pure renderers (no DB), so they are unit-testable. Styling matches the sim landing page
// (Concept A dark card). The survey page collects answers client-side and POSTs JSON; the policy
// page is a plain form POST (no JS needed) exactly like the sim "Report" button.
import type { Survey, PolicyAcknowledgment } from "../../drizzle/schema";

function esc(s: unknown): string { return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }

const HEAD = (title: string, lang: string) =>
  `<!DOCTYPE html><html lang="${lang}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title><style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:-apple-system,Segoe UI,Arial,sans-serif;background:#0f172a;color:#e2e8f0;min-height:100vh;display:flex;align-items:flex-start;justify-content:center;padding:28px}.card{background:#1e293b;border-radius:16px;padding:36px;max-width:640px;width:100%;border:1px solid #334155}h1{font-size:22px;color:#f8fafc;margin-bottom:10px}.desc{font-size:14px;color:#94a3b8;line-height:1.6;margin-bottom:22px}.q{border-top:1px solid #334155;padding:18px 0}.q:first-of-type{border-top:none}.qt{font-size:15px;color:#e2e8f0;margin-bottom:12px;font-weight:600}label{display:flex;align-items:center;gap:10px;font-size:14px;color:#cbd5e1;padding:7px 0;cursor:pointer}textarea,input[type=text]{width:100%;background:#0b1220;border:1px solid #3b4a63;border-radius:8px;padding:10px;color:#e2e8f0;font-size:14px}.btn{background:#6366f1;color:#fff;border:none;padding:14px 32px;border-radius:8px;font-size:16px;font-weight:700;cursor:pointer;margin-top:18px}.ack-btn{background:#16a34a}.anon{display:inline-block;background:#065f46;color:#d1fae5;padding:4px 12px;border-radius:9999px;font-size:12px;margin-bottom:16px}.footer{margin-top:22px;font-size:12px;color:#475569}.policy-body{font-size:15px;line-height:1.7;color:#e2e8f0;background:#0b1220;border:1px solid #3b4a63;border-radius:10px;padding:18px;margin-bottom:18px}</style></head><body><div class="card">`;
const FOOT = `<p class="footer">Powered by PhishSim AI</p></div></body></html>`;

export function renderSurveyPage(survey: Survey, token: string): string {
  const tr = survey.language === "tr";
  const anon = survey.anonymous ? `<div class="anon">${tr ? "Yanıtlarınız anonimdir" : "Your responses are anonymous"}</div>` : "";
  const submitLabel = tr ? "Gönder" : "Submit";
  const qs = (survey.questions ?? []).map((q) => {
    const qt = `<div class="qt">${esc(q.text)}</div>`;
    if (q.type === "text") return `<div class="q" data-qid="${esc(q.id)}" data-type="text">${qt}<textarea rows="3"></textarea></div>`;
    if (q.type === "scale") {
      const opts = ["1", "2", "3", "4", "5"].map((n) => `<label><input type="radio" name="${esc(q.id)}" value="${n}">${n}</label>`).join("");
      return `<div class="q" data-qid="${esc(q.id)}" data-type="scale">${qt}${opts}</div>`;
    }
    const inputType = q.type === "multi" ? "checkbox" : "radio";
    const opts = (q.options ?? []).map((o) => `<label><input type="${inputType}" name="${esc(q.id)}" value="${esc(o)}">${esc(o)}</label>`).join("");
    return `<div class="q" data-qid="${esc(q.id)}" data-type="${q.type}">${qt}${opts}</div>`;
  }).join("");
  const script = `<script>
function collect(){var out={};document.querySelectorAll('.q').forEach(function(el){var id=el.getAttribute('data-qid'),type=el.getAttribute('data-type');if(type==='text'){var ta=el.querySelector('textarea');if(ta&&ta.value.trim())out[id]=ta.value.trim();}else if(type==='multi'){var vals=[];el.querySelectorAll('input:checked').forEach(function(i){vals.push(i.value)});if(vals.length)out[id]=vals;}else{var c=el.querySelector('input:checked');if(c)out[id]=c.value;}});return out;}
function go(){var b=document.getElementById('sb');b.disabled=true;b.textContent='…';fetch('/api/survey/${encodeURIComponent(token)}/submit',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({answers:collect()})}).then(function(r){return r.json()}).then(function(d){document.getElementById('f').innerHTML='<h1>${tr ? "Teşekkürler" : "Thank you"}</h1><p class="desc">${tr ? "Yanıtınız kaydedildi." : "Your response was recorded."}</p>';}).catch(function(){b.disabled=false;b.textContent='${submitLabel}';});}
</script>`;
  return `${HEAD(survey.title, tr ? "tr" : "en")}<div id="f"><h1>${esc(survey.title)}</h1>${anon}${survey.description ? `<p class="desc">${esc(survey.description)}</p>` : ""}${qs}<button class="btn" id="sb" onclick="go()">${submitLabel}</button></div>${script}${FOOT}`;
}

export function renderPolicyPage(policy: PolicyAcknowledgment, token: string): string {
  const tr = policy.language === "tr";
  const ackLabel = tr ? "Okudum, anladım" : "I have read and understood";
  const doc = policy.documentUrl ? `<p class="desc"><a href="${esc(policy.documentUrl)}" style="color:#818cf8">${tr ? "İlgili belgeyi görüntüle" : "View the attached document"}</a></p>` : "";
  return `${HEAD(policy.title, tr ? "tr" : "en")}<h1>${esc(policy.title)}</h1><div class="policy-body">${policy.bodyHtml}</div>${doc}<form method="POST" action="/api/policy/${encodeURIComponent(token)}/ack"><button class="btn ack-btn" type="submit">${ackLabel} &#10003;</button></form>${FOOT}`;
}

export function simpleResultPage(title: string, body: string, lang: "en" | "tr"): string {
  return `${HEAD(title, lang)}<h1>${esc(title)}</h1><p class="desc">${esc(body)}</p>${FOOT}`;
}
