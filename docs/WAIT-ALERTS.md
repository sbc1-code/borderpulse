# Wait alerts

People pick a crossing lane and a level (10, 15, 20, 30, 45 or 60 minutes) on a
crossing page and get a notice when the CBP-reported northbound wait drops from
above that level to at or under it. Three ways, in order of what they need:

| Way | Reaches a closed page | Needs | State |
|---|---|---|---|
| Watch while the page is open | No | Nothing | Live on merge |
| Notify this device (web push) | Yes | Private Vercel Blob store + 4 env vars | Hidden until set |
| Email (double opt-in) | Yes | The above + a Resend account and DNS records | Hidden until set |

The card only shows a way that works right now (`GET /api/alerts?action=config`,
asked only after the visitor taps or tabs into the card, so page views never call
the function).
No form asks for an email address until email can actually be delivered
(ROADMAP rule). The open-tab watch is never called an alert in the UI.

## How it works

- `src/lib/waitAlerts.js` holds the rules shared by the card, the function and
  the collector: what counts as a drop, lane names, message text in EN and ES.
- The card (`src/components/dashboard/WaitAlert.jsx`) sits in `#wait-alerts` on
  crossing pages: under the answer card and the action buttons, above the ad. It
  is one line ("Watch this wait") until tapped, and stays open while an alert is
  running, fired or half set up. The open-tab watch lives in
  `localStorage`, checks each 5-minute live refresh, fires once, and ends after
  12 hours.
- The 15-minute collector (`fetch-cbp.yml`) runs `scripts/alert-events.mjs`
  after it publishes a new snapshot. It compares the new `crossings.json` with
  the previous commit and posts any lane drops to `/api/alerts?action=dispatch`.
  It authenticates with the workflow's own GitHub OIDC token (audience
  `https://borderpulse.com/api/alerts`); the function only accepts tokens from
  `sbc1-code/borderpulse`, `refs/heads/main`, workflow `fetch-cbp.yml`. No
  shared secret exists for this. The step never fails the collector.
- Readings more than 45 minutes apart, undated, or with a lane not reporting
  produce no drop.
- `api/alerts.js` stores alerts in a private Vercel Blob store, one JSON file
  per alert, path `alerts/v1/a/<port>/<lane>/<level>/<id>.json`. Dispatch lists
  that prefix once per run and reads only matching files.
- Web push is implemented with `node:crypto` (RFC 8291 payload encryption, RFC
  8292 VAPID); no web-push dependency.
- Email goes through Resend's HTTP API with `List-Unsubscribe` and one-click
  `List-Unsubscribe-Post` headers. Confirmation and stop links are signed
  tokens; the GET page shows a button and only the POST acts, so mail scanners
  that open links do not confirm or stop anything.

Limits that protect the free tiers and inboxes:

- Push: at most one notice per alert every 3 hours.
- Email: at most one email per alert per day; at most 3 confirmation emails per
  address per day; unconfirmed signups expire after 48 hours; all email stops
  for the day at `ALERTS_EMAIL_DAILY_CAP` (default 90, under Resend's free 100
  a day). Over the cap, signups get "try later" and alerts are skipped and
  counted as `capped`.
- At most 300 sends per collector run.
- Dead push addresses (404/410) are deleted on first failure.

## Switching on push (no new account, no spend)

1. Vercel dashboard, project `borderpulse`: Storage, create a Blob store with
   **private** access, connect it to Production. This sets `BLOB_READ_WRITE_TOKEN`
   (or `BLOB_STORE_ID` with OIDC; both work).
2. Run `node scripts/alerts-keys.mjs` and add its four lines to Production env:
   `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `ALERTS_SECRET`.
   Keep the private key and secret out of chat and git. Changing `ALERTS_SECRET`
   later breaks existing stop links; changing the VAPID keys orphans existing
   push alerts.
3. Redeploy. `https://borderpulse.com/api/alerts?action=config` should return
   `"push":true`, and crossing pages show "Notify this device, even when closed".

On iPhone, web push works only after the site is added to the Home Screen; the
button does not appear in plain Safari.

## Switching on email (needs a free Resend account)

1. Create a Resend account (free plan), add the domain `borderpulse.com`, and
   add the DNS records Resend lists (SPF and DKIM TXT records, plus its MX
   record for the sending subdomain) at the domain's DNS host. Wait for
   "Verified".
2. Create an API key with sending access only.
3. Add to Production env: `RESEND_API_KEY`,
   `ALERTS_FROM_EMAIL` = `Border Pulse <alerts@borderpulse.com>`,
   `ALERTS_REPLY_TO` = `hello@borderpulse.com`, and optionally
   `ALERTS_POSTAL_ADDRESS` (the business mailing address, printed in the email
   footer) and `ALERTS_EMAIL_DAILY_CAP`.
4. Redeploy and check `?action=config` returns `"email":true`. Send yourself a
   test alert: confirm, wait for a drop (or lower a level), press the stop link.

Before scaling email past the pilot: add Resend's bounce and complaint webhook
and suppress those addresses (not built yet).

## Measuring it

Umami events (cookieless, enums and slugs only):

- `wait-alert-set` (slug, lane, threshold, method = tab, push or email)
- `wait-alert-fired` (open-tab notice shown), `wait-alert-stop`
- `wait-alert-confirmed` (server, email confirmed), `wait-alert-sent` (server,
  push and email counts per collector run)

Every collector run with drops prints `[alerts] N lane drop(s)` and the
function's counts (`matched`, `push`, `email`, `cooling`, `capped`, `removed`,
`failed`) in the "Send wait alerts" step log. The function logs the same line
in Vercel runtime logs.

`node scripts/alert-events.mjs <commit> --dry` prints the drops a data commit
would have produced.
