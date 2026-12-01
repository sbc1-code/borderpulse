// Private Vercel Blob storage for alert records. JSON in, JSON out. Credentials
// come from BLOB_READ_WRITE_TOKEN, or BLOB_STORE_ID with the function's OIDC
// token (api/alerts.js copies the request's OIDC header into the env).
import { del, get, list, put } from '@vercel/blob';

async function listAll(prefix) {
  const blobs = [];
  let cursor;
  do {
    const page = await list({ prefix, cursor, limit: 1000 });
    blobs.push(...page.blobs);
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return blobs;
}

export function blobStore() {
  return {
    async put(pathname, value) {
      await put(pathname, JSON.stringify(value), {
        access: 'private',
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: 'application/json',
        cacheControlMaxAge: 60,
      });
    },
    async get(pathname) {
      try {
        const result = await get(pathname, { access: 'private', useCache: false });
        if (!result || result.statusCode !== 200 || !result.stream) return null;
        return JSON.parse(await new Response(result.stream).text());
      } catch (error) {
        if (error?.name === 'BlobNotFoundError') return null;
        throw error;
      }
    },
    async list(prefix) {
      return (await listAll(prefix)).map((b) => b.pathname);
    },
    async listDetailed(prefix) {
      return (await listAll(prefix)).map((b) => ({ pathname: b.pathname, uploadedAt: b.uploadedAt }));
    },
    async del(pathnames) {
      const items = pathnames.filter(Boolean);
      if (!items.length) return;
      try { await del(items); } catch (error) {
        if (error?.name !== 'BlobNotFoundError') throw error;
      }
    },
  };
}

// In-memory store with the same shape, for tests.
export function memoryStore(initial = {}) {
  const data = new Map(Object.entries(initial).map(([k, v]) => [k, { value: v, uploadedAt: new Date() }]));
  return {
    data,
    async put(pathname, value) { data.set(pathname, { value: JSON.parse(JSON.stringify(value)), uploadedAt: new Date() }); },
    async get(pathname) { return data.has(pathname) ? JSON.parse(JSON.stringify(data.get(pathname).value)) : null; },
    async list(prefix) { return [...data.keys()].filter((k) => k.startsWith(prefix)).sort(); },
    async listDetailed(prefix) {
      return [...data.entries()].filter(([k]) => k.startsWith(prefix)).map(([pathname, v]) => ({ pathname, uploadedAt: v.uploadedAt }));
    },
    async del(pathnames) { for (const p of pathnames) data.delete(p); },
  };
}
