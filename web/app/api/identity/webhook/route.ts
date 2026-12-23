import { NextResponse } from 'next/server';
import { db, nowIso } from '@/lib/db';
import { verifyStripeSignature } from '@/lib/integrations/identity';
import { sendEmail, link } from '@/lib/email';

// Stripe Identity results. Only signed events are accepted; the user is found by the session id we stored.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: 'Not configured' }, { status: 503 });
  const raw = await req.text();
  if (!verifyStripeSignature(raw, req.headers.get('stripe-signature'), secret)) return NextResponse.json({ error: 'Bad signature' }, { status: 400 });
  const ev = JSON.parse(raw) as { type: string; data: { object: { id: string; metadata?: { userId?: string }; last_error?: { reason?: string } } } };
  const s = ev.data.object, map: Record<string, 'verified' | 'failed' | 'pending'> = {
    'identity.verification_session.verified': 'verified', 'identity.verification_session.requires_input': 'failed', 'identity.verification_session.processing': 'pending',
  };
  const status = map[ev.type];
  const userId = s.metadata?.userId;
  if (status && userId) {
    const u = await db().get('users', userId);
    if (u && u.kyc?.ref === s.id) {
      await db().patch('users', userId, { kyc: { ...u.kyc, status, at: nowIso(), note: status === 'failed' ? s.last_error?.reason || 'The check needs another try.' : undefined } });
      if (status !== 'pending' && u.kyc.status !== status) await sendEmail({ to: u.email, userId: u.id, kind: status === 'verified' ? 'ID verified' : 'ID check failed', subject: status === 'verified' ? 'Your ID is verified' : 'Your ID check needs another try', lines: [`Hi ${u.name.split(' ')[0]},`, status === 'verified' ? 'Thanks, your identity is verified. That’s one step done on getting set up to invest.' : 'The ID check didn’t go through. You can try again from Get set up.'], button: { label: 'Get set up', url: link('/onboarding') } });
    }
  }
  return NextResponse.json({ received: true });
}
