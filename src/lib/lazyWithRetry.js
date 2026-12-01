import { lazy } from 'react';

// A route chunk can fail to load on a flaky connection or in a crawler's
// renderer. Try the import once more before giving up, so a single dropped
// request does not end on the error screen.
export function importWithRetry(factory, delayMs = 400) {
  return factory().catch(
    () => new Promise((resolve) => setTimeout(resolve, delayMs)).then(factory),
  );
}

export function lazyWithRetry(factory) {
  return lazy(() => importWithRetry(factory));
}

// Matches the messages Chrome, Firefox and Safari use for a failed dynamic import.
const CHUNK_ERROR = /dynamically imported module|Importing a module script failed|ChunkLoadError/i;

export function isChunkLoadError(error) {
  return !!error && CHUNK_ERROR.test(`${error.name} ${error.message}`);
}
