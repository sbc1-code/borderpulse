// Sends alert email through Resend's HTTP API (no SDK). Every message carries
// one-click unsubscribe headers (RFC 8058) so mail apps can offer their own
// unsubscribe button.
export function resendMailer(env = process.env, { fetchImpl = fetch } = {}) {
  return {
    async send({ to, subject, text, html, unsubscribeUrl }) {
      const headers = {};
      if (unsubscribeUrl) {
        headers['List-Unsubscribe'] = `<${unsubscribeUrl}>`;
        headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click';
      }
      const res = await fetchImpl('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: env.ALERTS_FROM_EMAIL,
          to: [to],
          reply_to: env.ALERTS_REPLY_TO || undefined,
          subject, text, html, headers,
        }),
        signal: AbortSignal.timeout(8_000),
      });
      if (!res.ok) throw new Error(`Resend returned ${res.status}`);
      return true;
    },
  };
}
