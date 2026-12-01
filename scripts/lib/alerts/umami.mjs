// Server-side Umami events for counts the browser cannot see (confirmed email
// alerts, alerts sent). Best-effort: a failure never blocks an alert. Data is
// limited to enums, slugs and counts.
export const UMAMI_WEBSITE_ID = '5ffb319b-ea3b-45da-96bb-ef45814f852d';

export async function umamiEvent(name, data = {}, { fetchImpl = fetch, url = '/' } = {}) {
  try {
    await fetchImpl('https://cloud.umami.is/api/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 (compatible; borderpulse-alerts/1.0)' },
      body: JSON.stringify({
        type: 'event',
        payload: { website: UMAMI_WEBSITE_ID, hostname: 'borderpulse.com', language: 'en-US', url, name, data },
      }),
      signal: AbortSignal.timeout(3_000),
    });
  } catch {
    // Analytics never blocks alerts.
  }
}
