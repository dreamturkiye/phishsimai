/*
 * PhishSim AI — "Report Phishing" / "Oltalama Bildir" classic Zimlet handler.
 *
 * Zimbra counterpart of client/public/outlook-addin/report.html. It adds a
 * button to the message-reading toolbar; on click it builds the SAME
 * structured payload the Outlook add-in sends and POSTs it to PhishSim's
 * existing report endpoint (<endpointBase><endpointPath>, default
 * https://phishsimai.com/api/phish-report) with source="zimbra-zimlet".
 *
 * The server (server/email/tracker.ts -> routePhishReport) persists every
 * report, classifies simulation vs real phish, and for a real phish opens a
 * PSA ticket — identical handling to the Outlook add-in. Everything here is
 * best-effort with graceful degradation: a missing field never blocks a
 * report, and the honest confirmation ("report received") is only shown when
 * the server actually accepted it.
 */

function com_phishsimai_report() {}
com_phishsimai_report.prototype = new ZmZimletBase();
com_phishsimai_report.prototype.constructor = com_phishsimai_report;

/* ---- defaults (used when config_template.xml was not applied) ------------ */
com_phishsimai_report.prototype._DEFAULT_BASE = "https://phishsimai.com";
com_phishsimai_report.prototype._DEFAULT_PATH = "/api/phish-report";

/* A PhishSim tracking token appears in our simulation emails as a link to our
 * tracking domain. Forwarding it lets the SERVER confirm it maps to a real
 * campaign (it never trusts this alone), so a reported SIMULATION scores as
 * training and never spams the PSA with a ticket. Same regex as the Outlook
 * add-in. */
com_phishsimai_report.prototype._TOKEN_RE =
  /phishsimai\.com\/(?:c|t|landing|api\/report)\/([A-Za-z0-9_-]{16,64})/i;

/* Key internet headers worth forwarding to the analyst. Same set the Outlook
 * add-in parses. */
com_phishsimai_report.prototype._KEY_HEADERS = [
  "From", "Reply-To", "Return-Path", "Message-ID",
  "Authentication-Results", "Received", "Received-SPF", "DKIM-Signature"
];

/* Bilingual strings — kept in JS as a guaranteed fallback for .properties
 * (getMessage returns the key unchanged when a bundle is missing). Turkish
 * uses the correct characters: ç ğ ı İ ö ş ü. */
com_phishsimai_report.prototype._STR = {
  en: {
    btn_label:   "Report Phishing",
    btn_tooltip: "Report this email to your security team as a suspected phishing attempt",
    submitting:  "Submitting phishing report…",
    no_message:  "Please select the email you want to report first.",
    success:     "Report received. Your security team has been notified. Thank you!",
    failure:     "Could not submit the report. Please try again or contact your IT team."
  },
  tr: {
    btn_label:   "Oltalama Bildir",
    btn_tooltip: "Bu e-postayı güvenlik ekibinize oltalama (phishing) şüphesiyle bildirin",
    submitting:  "Oltalama bildirimi gönderiliyor…",
    no_message:  "Lütfen önce bildirmek istediğiniz e-postayı seçin.",
    success:     "Bildiriminiz alındı. Güvenlik ekibiniz bilgilendirildi. Teşekkürler!",
    failure:     "Bildirim gönderilemedi. Lütfen tekrar deneyin veya BT ekibinize bildirin."
  }
};

/* ---- i18n helper: prefer the framework bundle, fall back to _STR -------- */
com_phishsimai_report.prototype._t = function(key) {
  try {
    var m = this.getMessage(key);
    if (m && m !== key) return m;
  } catch (e) { /* no bundle loaded */ }
  var lang = "en";
  try {
    var loc = appCtxt.get(ZmSetting.LOCALE_NAME) || "";
    if (String(loc).toLowerCase().indexOf("tr") === 0) lang = "tr";
  } catch (e) { /* default en */ }
  var bag = this._STR[lang] || this._STR.en;
  return bag[key] != null ? bag[key] : (this._STR.en[key] != null ? this._STR.en[key] : key);
};

com_phishsimai_report.prototype._endpoint = function() {
  var base = this._DEFAULT_BASE, path = this._DEFAULT_PATH;
  try { var b = this.getConfig("endpointBase"); if (b) base = String(b); } catch (e) {}
  try { var p = this.getConfig("endpointPath"); if (p) path = String(p); } catch (e) {}
  return base.replace(/\/+$/, "") + (path.charAt(0) === "/" ? path : "/" + path);
};

/* ---- toolbar button ----------------------------------------------------- *
 * initializeToolbar is the classic Zimlet hook for adding a toolbar button.
 * We add it to every mail-reading view (single message, conversation, and the
 * traditional/conversation list toolbars) so "Report Phishing" is reachable
 * wherever a message is open or selected. */
com_phishsimai_report.prototype.initializeToolbar =
function(app, toolbar, controller, viewId) {
  var isMailView =
    (viewId == ZmId.VIEW_MSG)      ||
    (viewId == ZmId.VIEW_CONV)     ||
    (viewId == ZmId.VIEW_TRAD)     ||
    (viewId == ZmId.VIEW_CONVLIST);
  if (!isMailView) return;
  if (!toolbar || typeof toolbar.createOp !== "function") return;
  // Guard against double-add when a toolbar is reused.
  if (toolbar.getButton && toolbar.getButton("PHISHSIM_REPORT_BUTTON")) return;

  var button = toolbar.createOp("PHISHSIM_REPORT_BUTTON", {
    text:    this._t("btn_label"),
    tooltip: this._t("btn_tooltip"),
    index:   4,
    image:   "PhishSimReport"
  });
  button.addSelectionListener(new AjxListener(this, this._onReportClicked));
};

/* ---- click handler ------------------------------------------------------ */
com_phishsimai_report.prototype._onReportClicked = function() {
  var self = this;
  var msg = this._currentMsg();
  if (!msg) { this._toast(this._t("no_message"), true); return; }

  this._toast(this._t("submitting"), false);

  var report = this._baseReport(msg);

  // Best-effort enrichment: pull the raw message (same-origin Zimbra REST,
  // authenticated by the session cookie) to parse key headers, a body
  // excerpt, and a tracking token. Any failure just sends the structured
  // fields — the server degrades gracefully.
  this._fetchRaw(msg, function(raw) {
    if (raw) {
      try {
        var split = raw.search(/\r?\n\r?\n/);
        var headBlob = split > -1 ? raw.slice(0, split) : raw;
        report.headers = self._parseHeaders(headBlob);
        if (!report.bodyExcerpt) {
          var bodyBlob = split > -1 ? raw.slice(split).replace(/^\s+/, "") : "";
          if (bodyBlob) report.bodyExcerpt = bodyBlob.slice(0, 4000);
        }
        var tm = raw.match(self._TOKEN_RE);
        if (tm) report.token = tm[1];
      } catch (e) { /* keep structured fields */ }
    }
    self._post(report);
  });
};

/* Resolve the message the user is looking at / has selected. */
com_phishsimai_report.prototype._currentMsg = function() {
  try {
    var ctlr = appCtxt.getCurrentController();
    if (ctlr) {
      if (typeof ctlr.getMsg === "function") {
        var m = ctlr.getMsg();
        if (m) return m;
      }
      if (typeof ctlr.getSelection === "function") {
        var sel = ctlr.getSelection();
        if (sel && sel.length) {
          var item = sel[0];
          if (typeof ZmConv !== "undefined" && (item instanceof ZmConv)) {
            if (typeof item.getFirstHotMsg === "function") {
              var hot = item.getFirstHotMsg();
              if (hot) return hot;
            }
          }
          if (item && (item.id != null)) return item;
        }
      }
    }
  } catch (e) {}
  return null;
};

/* Structured fields straight off the ZmMailMsg — always available. */
com_phishsimai_report.prototype._baseReport = function(msg) {
  var r = {
    messageId: "", subject: "", senderDisplay: "", senderAddress: "",
    reporterEmail: "", reporterName: "", receivedAt: "", bodyExcerpt: "",
    headers: null, token: "", source: "zimbra-zimlet"
  };
  try { r.subject = msg.subject || (msg.getSubject && msg.getSubject()) || ""; } catch (e) {}
  try {
    var from = (typeof AjxEmailAddress !== "undefined" && msg.getAddress)
      ? msg.getAddress(AjxEmailAddress.FROM) : null;
    if (from) {
      r.senderDisplay = (from.getName && from.getName()) || from.name || "";
      r.senderAddress = (from.getAddress && from.getAddress()) || from.address || "";
    }
  } catch (e) {}
  try { r.messageId = msg.messageId || String(msg.id || ""); } catch (e) {}
  try {
    var d = msg.sentDate || msg.date;
    if (d) r.receivedAt = new Date(d).toISOString();
  } catch (e) {}
  try {
    var acct = appCtxt.getActiveAccount();
    if (acct) {
      r.reporterEmail = (acct.getEmail && acct.getEmail()) || acct.name || "";
      r.reporterName  = (acct.getDisplayName && acct.getDisplayName()) || r.reporterEmail;
    }
  } catch (e) {}
  // If the body is already loaded, grab an excerpt now (raw fetch may override).
  try {
    if (typeof msg.getBodyContent === "function") {
      var b = msg.getBodyContent();
      if (b) r.bodyExcerpt = String(b).replace(/<[^>]+>/g, " ").slice(0, 4000);
    }
  } catch (e) {}
  return r;
};

/* Parse the KEY_HEADERS out of a raw header blob (unfolds continuation
 * lines), same shape as the Outlook add-in's parser. */
com_phishsimai_report.prototype._parseHeaders = function(raw) {
  var out = {}, lines = String(raw || "").split(/\r?\n/), cur = null, i, line, idx, name, match, self = this;
  for (i = 0; i < lines.length; i++) {
    line = lines[i];
    if (/^\s/.test(line) && cur) { out[cur] += " " + line.replace(/^\s+/, ""); continue; }
    idx = line.indexOf(":");
    if (idx > 0) {
      name = line.slice(0, idx).replace(/\s+$/, "").replace(/^\s+/, "");
      match = null;
      for (var k = 0; k < self._KEY_HEADERS.length; k++) {
        if (self._KEY_HEADERS[k].toLowerCase() === name.toLowerCase()) { match = self._KEY_HEADERS[k]; break; }
      }
      if (match && out[match] === undefined) { cur = match; out[match] = line.slice(idx + 1).replace(/^\s+/, ""); }
      else cur = null;
    }
  }
  return out;
};

/* Fetch the raw MIME source same-origin from the Zimbra mailbox REST servlet.
 * credentials:"same-origin" sends the session auth cookie; this never leaves
 * the customer's Zimbra server. Capped + timed out; any failure yields null. */
com_phishsimai_report.prototype._fetchRaw = function(msg, cb) {
  var id = null;
  try { id = msg.id; } catch (e) {}
  if (id == null) { cb(null); return; }
  var url = "/service/home/~/?auth=co&id=" + encodeURIComponent(id) + "&fmt=raw";
  this._xhr("GET", url, null, null, true, 6000, function(status, text) {
    cb(status >= 200 && status < 300 && text ? String(text).slice(0, 256 * 1024) : null);
  });
};

/* POST the report to PhishSim. credentials:false — the endpoint is public and
 * takes no cookie; it never carries the user's Zimbra session off-origin. */
com_phishsimai_report.prototype._post = function(report) {
  var self = this;
  var url = this._endpoint();
  var body = "";
  try { body = JSON.stringify(report); } catch (e) { body = "{}"; }
  this._xhr("POST", url, { "Content-Type": "application/json", "Accept": "application/json" },
    body, false, 15000, function(status, text) {
      var ok = false;
      if (status >= 200 && status < 300) {
        ok = true;
        try { if (text) { var j = JSON.parse(text); if (j && j.success === false) ok = false; } } catch (e) {}
      }
      self._toast(ok ? self._t("success") : self._t("failure"), !ok);
    });
};

/* Small XHR helper — classic Zimbra runs in a wide range of browsers, so we
 * use XMLHttpRequest with an explicit timeout rather than fetch/AbortController. */
com_phishsimai_report.prototype._xhr = function(method, url, headers, body, withCreds, timeoutMs, cb) {
  var done = false, xhr;
  function finish(status, text) { if (done) return; done = true; try { cb(status, text); } catch (e) {} }
  try {
    xhr = new XMLHttpRequest();
    xhr.open(method, url, true);
    try { xhr.withCredentials = !!withCreds; } catch (e) {}
    if (headers) { for (var h in headers) { if (headers.hasOwnProperty(h)) { try { xhr.setRequestHeader(h, headers[h]); } catch (e) {} } } }
    xhr.timeout = timeoutMs || 15000;
    xhr.onreadystatechange = function() { if (xhr.readyState === 4) finish(xhr.status, xhr.responseText); };
    xhr.ontimeout = function() { finish(0, null); };
    xhr.onerror = function() { finish(0, null); };
    xhr.send(body || null);
  } catch (e) { finish(0, null); }
};

/* Confirmation / error toast via the Zimbra status bar. */
com_phishsimai_report.prototype._toast = function(text, isError) {
  try {
    var level = isError ? ZmStatusView.LEVEL_WARNING : ZmStatusView.LEVEL_INFO;
    appCtxt.setStatusMsg(text, level);
  } catch (e) {
    try { appCtxt.setStatusMsg(text); } catch (e2) {}
  }
};
