# PhishSim AI — Zimbra "Report Phishing" Zimlet

The Zimbra counterpart of the Outlook report add-in (`../outlook-addin/`). It
adds a **Report Phishing / Oltalama Bildir** button to the Zimbra web-client
message toolbar. On click it submits the selected message to PhishSim's
existing report endpoint and shows a confirmation in the status bar.

- **Package format:** classic Zimlet (definition XML + JS + CSS + config +
  `.properties`), the most broadly compatible format across Zimbra
  Collaboration deployments that run the legacy web client.
- **Report flow (reused, not reinvented):** the Zimlet POSTs the **same
  structured JSON payload** the Outlook add-in sends, to the same backend —
  `POST <endpointBase><endpointPath>`, default
  `https://phishsimai.com/api/phish-report`. The server
  (`server/email/tracker.ts` → `routePhishReport`) persists the report,
  classifies simulation vs real phish, and opens a PSA ticket for a real
  phish, exactly as it does for the Outlook add-in. `source` is
  `"zimbra-zimlet"`. No new backend route.
- **Languages:** English + Turkish (correct characters: ç ğ ı İ ö ş ü),
  selected by the account's locale.

## Payload

Identical shape to the Outlook add-in (every field best-effort; a missing one
never blocks the report):

```json
{
  "messageId": "...", "subject": "...",
  "senderDisplay": "...", "senderAddress": "...",
  "reporterEmail": "...", "reporterName": "...",
  "receivedAt": "ISO-8601", "bodyExcerpt": "... (<=4000 chars)",
  "headers": { "From": "...", "Message-ID": "...", "Authentication-Results": "...", "...": "..." },
  "token": "<PhishSim tracking token if found>",
  "source": "zimbra-zimlet"
}
```

Key internet headers and the body excerpt are read best-effort from the raw
message via the **same-origin** Zimbra REST servlet
(`/service/home/~/?id=<id>&fmt=raw`, authenticated by the session cookie); it
never leaves the customer's Zimbra server. The report POST to PhishSim is sent
**without credentials** (the endpoint is public and takes no cookie), so the
user's Zimbra session is never carried off-origin.

## Build

```sh
./build.sh          # produces com_phishsimai_report.zip
```

A prebuilt `com_phishsimai_report.zip` is checked in next to this README.

## Admin install (Zimbra Collaboration)

Run on a Zimbra mailbox node as the `zimbra` user:

```sh
# 1. Deploy the Zimlet to the cluster
zmzimletctl deploy com_phishsimai_report.zip

# 2. (optional) point it at a white-labelled / self-hosted PhishSim.
#    Edit config_template.xml (endpointBase / endpointPath) then apply:
zmzimletctl configure config_template.xml

# 3. Enable it (deploy enables by default; to grant on a Class of Service):
zmzimletctl acl com_phishsimai_report default grant

# 4. Flush the cache so clients pick it up
zmprov flushCache zimlet
```

Users then see **Report Phishing / Oltalama Bildir** on the toolbar when a
message is open or selected. To remove: `zmzimletctl undeploy com_phishsimai_report`.

### Cross-origin note

The report endpoint `/api/phish-report` is served with permissive, credential-
less CORS, so the Zimlet's browser POST to `https://phishsimai.com` works out
of the box from any Zimbra origin — no per-customer server configuration.

For locked-down deployments that prefer the mail server to make the outbound
call instead of the browser, you may route the POST through the Zimbra proxy
servlet; allow the PhishSim host first:

```sh
zmprov mcf +zimbraProxyAllowedDomains '*.phishsimai.com'
```

(The default direct-POST path needs neither this nor any PhishSim-side change.)
