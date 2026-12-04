# Security policy

## Reporting a vulnerability

If you find a security issue in BorderPulse (borderpulse.com) or this repository, please report it privately before opening a public issue.

**Channel:** email **hello@borderpulse.com** with:

- A clear description of the issue
- Steps to reproduce
- Potential impact
- Any proposed fix (optional)

Please do NOT open a public GitHub issue for vulnerabilities. Public issues get indexed by search engines within minutes.

## Scope

In scope:
- `borderpulse.com` (live site, hosted on Vercel)
- The Vercel functions in `api/`
- Build pipeline and GitHub Actions workflows in this repository
- Client-side code: `src/`, `public/`, `scripts/`
- Data files under `public/data/`

Out of scope:
- Third-party services BorderPulse depends on (report those to the upstream vendor):
  - U.S. Customs and Border Protection feeds
  - Vercel (hosting and functions)
  - GitHub (source, Actions, and the Pages copy kept for manual recovery)
  - Umami Cloud analytics
  - Adsterra ad network
  - Camera providers shown on crossing pages (YouTube, IPCamLive, Caltrans, City of Laredo)
  - Google Maps Platform (used only when the southbound fetch or the atlas map is switched on; both are off today)
- Denial of service via the public CBP feed (upstream)
- Attacks requiring physical access to the maintainer's machine

## What to expect

- Acknowledgement within 72 hours
- Status update within 7 days
- Coordinated disclosure after a fix ships

BorderPulse is a solo project maintained by Sebastian Becerra. Response time reflects that.

## Data handling

- BorderPulse has no user accounts and no database.
- The site is static files plus a few Vercel functions in `api/`: a cached copy of the official CBP feed, shared-wait links with their preview images, and the wait-alert endpoint.
- Favorites, preferences and on-device wait alerts are stored in the browser's `localStorage`.
- Wait alerts by push or email are built but switched off in production: `/api/alerts?action=config` reports both as off and no form asks for an address. `docs/WAIT-ALERTS.md` describes what is stored once they are switched on.
- Page analytics use Umami Cloud, which sets no cookies.
- Pages with an ad slot load a script from Adsterra, an ad network. That script runs inside the page, not in a sandboxed frame.
- Border wait time data is sourced from the public CBP feed; see [cbp.gov copyright notice](https://www.cbp.gov/site-policy-notices/copyright-notice).
- The privacy page (`/privacy`) is the visitor-facing description of what the site and these services collect.

## Browser security headers

Declared in `vercel.json` and checked by `scripts/test-security-headers.mjs`:

- `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` on every response.
- `Permissions-Policy` turns off camera, microphone, screen capture, payment requests and USB, serial, HID, Bluetooth and MIDI access for the page and everything it loads, the ad script included. Location stays available to the site itself for "Near me".
- Pages can only be framed by borderpulse.com (`Content-Security-Policy: frame-ancestors 'self'` and `X-Frame-Options: SAMEORIGIN`). The widget pages under `/embed/` are the exception: they exist to be framed by other sites. The service worker's offline copy of the app shell follows the same rule.
- A fuller `Content-Security-Policy` covering scripts, connections and frames is sent in report-only mode. It blocks nothing; browsers log to the console what it would have blocked. It is not enforced because the ad script loads further scripts from hosts that are not listed.
- `Strict-Transport-Security` is added by Vercel.

## Credentials and secrets

- API keys and deploy credentials are kept in GitHub Actions secrets or Vercel environment settings, not in code or committed files.
- No `.env` files are tracked; see `.gitignore`.
- Secret scanning and push protection are enabled on this repository.
