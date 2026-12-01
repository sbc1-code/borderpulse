#!/usr/bin/env node
// Prints fresh values for the wait-alert environment variables. Paste them into
// Vercel (Production). Keep ALERTS_SECRET and VAPID_PRIVATE_KEY private; the
// public key is meant to be public. See docs/WAIT-ALERTS.md.
import crypto from 'node:crypto';
import { generateVapidKeys } from './lib/alerts/webpush.mjs';

const { publicKey, privateKey } = generateVapidKeys();
console.log(`VAPID_PUBLIC_KEY=${publicKey}`);
console.log(`VAPID_PRIVATE_KEY=${privateKey}`);
console.log('VAPID_SUBJECT=mailto:hello@borderpulse.com');
console.log(`ALERTS_SECRET=${crypto.randomBytes(32).toString('base64url')}`);
