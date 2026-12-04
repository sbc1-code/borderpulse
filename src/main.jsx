import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '@/App.jsx';
import '@/index.css';
// Registers the install-prompt listener before the browser fires the event.
import '@/lib/installPrompt';
import { trackShareArrival } from '@/lib/shareArrival';

// Owner opt-out: open any page once with ?notrack to stop Umami counting this
// browser (sets Umami's documented umami.disabled flag); ?track undoes it.
// Per browser and per device. Runs before the deferred Umami script.
try {
  const q = new URLSearchParams(window.location.search);
  if (q.has('notrack')) window.localStorage.setItem('umami.disabled', '1');
  if (q.has('track')) window.localStorage.removeItem('umami.disabled');
} catch {
  // Storage blocked: nothing to do.
}

// A crossing or city page served from its staged copy (/_live/crossing/x/,
// api/live-page.js's last fallback) shows its public address, so the router
// opens the right page and shared links stay canonical.
const live = window.location.pathname.match(/^\/_live(\/(?:crossing|cruce|city|ciudad)\/.*)$/);
if (live) window.history.replaceState(window.history.state, '', live[1] + window.location.search + window.location.hash);

ReactDOM.createRoot(document.getElementById('root')).render(<App />);

// A visit from a shared wait link: one event once Umami has loaded.
trackShareArrival();

// Register service worker in production for offline access and faster repeat loads
if ('serviceWorker' in navigator && window.location.hostname !== 'localhost') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Registration failed, app still works without it
    });
  });
}
