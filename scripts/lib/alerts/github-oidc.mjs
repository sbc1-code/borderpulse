// Each endpoint accepts its own GitHub Actions workflow on main. No shared
// secret is stored anywhere: GitHub signs the token, the function checks it
// against GitHub's published keys.
import crypto from 'node:crypto';

export const GITHUB_ISSUER = 'https://token.actions.githubusercontent.com';
export const DISPATCH_AUDIENCE = 'https://borderpulse.com/api/alerts';
export const EXPECTED = {
  repository: 'sbc1-code/borderpulse',
  ref: 'refs/heads/main',
  workflowPrefix: 'sbc1-code/borderpulse/.github/workflows/fetch-cbp.yml@',
};

let jwksCache = { at: 0, keys: [] };

async function githubKeys(fetchImpl, now) {
  if (jwksCache.keys.length && now - jwksCache.at < 3600_000) return jwksCache.keys;
  const res = await fetchImpl(`${GITHUB_ISSUER}/.well-known/jwks`, { signal: AbortSignal.timeout(5_000) });
  if (!res.ok) throw new Error(`GitHub JWKS returned ${res.status}`);
  const { keys } = await res.json();
  jwksCache = { at: now, keys: Array.isArray(keys) ? keys : [] };
  return jwksCache.keys;
}

function decodePart(part) {
  return JSON.parse(Buffer.from(part, 'base64url').toString('utf8'));
}

// Returns the verified claims, or throws.
export async function verifyGithubToken(token, { fetchImpl = fetch, now = Date.now(), keys, purpose } = {}) {
  if (typeof token !== 'string') throw new Error('Missing token');
  const parts = token.split('.');
  if (parts.length !== 3) throw new Error('Malformed token');
  const header = decodePart(parts[0]);
  if (header.alg !== 'RS256') throw new Error('Unexpected algorithm');
  const jwks = keys || await githubKeys(fetchImpl, now);
  const jwk = jwks.find((k) => k.kid === header.kid && k.kty === 'RSA');
  if (!jwk) throw new Error('Unknown signing key');
  const publicKey = crypto.createPublicKey({ key: { kty: jwk.kty, n: jwk.n, e: jwk.e }, format: 'jwk' });
  const valid = crypto.verify('sha256', Buffer.from(`${parts[0]}.${parts[1]}`), publicKey, Buffer.from(parts[2], 'base64url'));
  if (!valid) throw new Error('Bad signature');

  const claims = decodePart(parts[1]);
  const seconds = Math.floor(now / 1000);
  if (claims.iss !== GITHUB_ISSUER) throw new Error('Wrong issuer');
  const aud = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
  const adWatch = purpose === 'ad-navigation';
  const audience = adWatch ? 'https://borderpulse.com/api/ad-navigation' : DISPATCH_AUDIENCE;
  const workflow = adWatch ? 'sbc1-code/borderpulse/.github/workflows/ad-navigation.yml@' : EXPECTED.workflowPrefix;
  if (!aud.includes(audience)) throw new Error('Wrong audience');
  if (typeof claims.exp !== 'number' || claims.exp < seconds - 30) throw new Error('Expired');
  if (typeof claims.nbf === 'number' && claims.nbf > seconds + 30) throw new Error('Not yet valid');
  if (claims.repository !== EXPECTED.repository) throw new Error('Wrong repository');
  if (claims.ref !== EXPECTED.ref) throw new Error('Wrong ref');
  if (typeof claims.workflow_ref !== 'string' || !claims.workflow_ref.startsWith(workflow)) throw new Error('Wrong workflow');
  return claims;
}
