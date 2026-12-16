// Unverified diagnostic signal only. No visitor-supplied data in logs, no
// notification credentials here, no changes to ad delivery or site state.
export default function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const { host, origin } = req.headers;
  if (req.method !== 'POST' || !['borderpulse.com', 'www.borderpulse.com'].includes(host) ||
      origin !== `https://${host}` || req.headers['sec-fetch-site'] !== 'same-origin' ||
      req.headers['x-borderpulse-event'] !== 'ad-navigation-v1' ||
      req.url.includes('?') || req.headers['transfer-encoding'] ||
      Number(req.headers['content-length'] ?? 0) !== 0) {
    return res.status(400).end();
  }
  console.warn('BP_AD_NAVIGATION_V1');
  return res.status(204).end();
}
