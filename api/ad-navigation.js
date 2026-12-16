import { getCache } from '@vercel/functions';
import { verifyGithubToken } from '../scripts/lib/alerts/github-oidc.mjs';

// Both operations run in this same regional function. The only incident
// data is the time of the most recent warning, never supplied by the browser.
const key = 'borderpulse-ad-navigation-v1';
const ttl = 55 * 60;

export default async function handler(req, res) {
  return handleNavigation(req, res, getCache(), verifyGithubToken);
}

export async function handleNavigation(req, res, cache, verify) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method === 'GET') {
    const bearer = req.headers.authorization?.match(/^Bearer (\S+)$/i);
    if (!bearer) return res.status(401).end();
    try {
      await verify(bearer[1], { purpose: 'ad-navigation' });
    } catch {
      return res.status(403).end();
    }
    // On-demand checks can test a separate short-lived key across two
    // requests without faking a visitor incident or changing a real alert.
    const probe = req.headers['x-borderpulse-probe'];
    if (probe === 'start') {
      const marker = Date.now();
      await cache.set(key + '-probe', marker, { ttl: 90 });
      return res.status(200).json({ marker });
    }
    if (probe === 'read') {
      const marker = await cache.get(key + '-probe');
      return res.status(200).json({ marker: marker ?? null });
    }
    const latest = await cache.get(key);
    if (latest != null && !Number.isFinite(latest)) return res.status(503).end();
    return res.status(200).json({ latest: latest > Date.now() - ttl * 1000 ? latest : 0 });
  }
  const { host, origin } = req.headers;
  if (req.method !== 'POST' || !['borderpulse.com', 'www.borderpulse.com'].includes(host) ||
      origin !== `https://${host}` || req.headers['sec-fetch-site'] !== 'same-origin' ||
      req.headers['x-borderpulse-event'] !== 'ad-navigation-v1' ||
      req.url.includes('?') || req.headers['transfer-encoding'] ||
      Number(req.headers['content-length'] ?? 0) !== 0) {
    return res.status(400).end();
  }
  await cache.set(key, Date.now(), { ttl });
  return res.status(204).end();
}
