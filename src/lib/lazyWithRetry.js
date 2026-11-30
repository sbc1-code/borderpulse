import { lazy } from 'react';

// A route chunk can fail to load on a flaky connection or in a crawler's
// renderer. Try the import once more before giving up, so a single dropped
// request does not end on the error screen.
export function importWithRetry(factory, delayMs = 400) {
  return factory().catch(
    (error) =>
      new Promise((resolve, reject) => {
        setTimeout(() => factory().then(resolve, () => reject(error)), delayMs);
      }),
  );
}

export function lazyWithRetry(factory) {
  return lazy(() => importWithRetry(factory));
}

// Matches the messages browsers use when a dynamic import or its CSS fails.
const CHUNK_ERROR = /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS|ChunkLoadError|Loading chunk \S+ failed/i;

export function isChunkLoadError(error) {
  if (!error) return false;
  return error.name === 'ChunkLoadError' || CHUNK_ERROR.test(String(error.message || error));
}
