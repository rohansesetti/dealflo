import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { siteUrl } from './secret';

/*
 * Identity checks through Stripe Identity (document + selfie), when STRIPE_SECRET_KEY is set.
 * Without it, the team verifies people by hand (video call plus ID) from the Members page.
 * Stripe tells us the result by webhook (STRIPE_WEBHOOK_SECRET) at /api/identity/webhook.
 */
export const identityProvider = () => (process.env.STRIPE_SECRET_KEY ? 'stripe' : 'manual') as 'stripe' | 'manual';

export async function startStripeCheck(userId: string, email: string) {
  const body = new URLSearchParams({
    type: 'document', 'metadata[userId]': userId, 'provided_details[email]': email,
    'options[document][require_matching_selfie]': 'true', return_url: `${siteUrl()}/onboarding?ok=${encodeURIComponent('Thanks. We’ll update this page when the check finishes.')}`,
  });
  const r = await fetch('https://api.stripe.com/v1/identity/verification_sessions', {
    method: 'POST', headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' }, body,
  });
  const j = (await r.json()) as { id?: string; url?: string; error?: { message?: string } };
  if (!r.ok || !j.id || !j.url) throw new Error(j.error?.message || 'Could not start the identity check.');
  return { ref: j.id, url: j.url };
}

/** Check a Stripe webhook signature (header "t=...,v1=...") within 5 minutes. */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, now = Date.now()) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(',').map((p) => p.split('=') as [string, string]));
  const t = Number(parts.t), sig = parts.v1;
  if (!t || !sig || Math.abs(now / 1000 - t) > 300) return false;
  const want = createHmac('sha256', secret).update(`${t}.${payload}`).digest('hex');
  const a = Buffer.from(want), b = Buffer.from(sig);
  return a.length === b.length && timingSafeEqual(a, b);
}
