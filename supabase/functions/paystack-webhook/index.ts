// @ts-nocheck  (plain JavaScript running on Deno)
import { adminClient } from '../_shared/util.js';
import { finalizePayment } from '../_shared/orders.js';

// SOURCE OF TRUTH for payments.
// 1) verify x-paystack-signature = HMAC-SHA512(raw body, secret key)
// 2) handle charge.success only
// 3) amount + currency must equal the stored order total (checked inside process_paid_order)
// 4) idempotent + replay-protected: processed event ids are stored; duplicates do nothing

async function hmacSha512Hex(secret, message) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Constant-time comparison
function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 });

  const raw = await req.text(); // the RAW body is what Paystack signed
  const signature = req.headers.get('x-paystack-signature') || '';
  const secret = Deno.env.get('PAYSTACK_SECRET_KEY');
  if (!secret) { console.error('PAYSTACK_SECRET_KEY missing'); return new Response('Server error', { status: 500 }); }

  const expected = await hmacSha512Hex(secret, raw);
  if (!signature || !safeEqual(expected, signature.toLowerCase())) {
    return new Response('Invalid signature', { status: 401 }); // forged webhooks are rejected
  }

  let evt;
  try { evt = JSON.parse(raw); } catch { return new Response('Bad request', { status: 400 }); }
  if (evt.event !== 'charge.success' || !evt.data) return new Response('Ignored', { status: 200 });

  const d = evt.data;
  const result = await finalizePayment(adminClient(), {
    reference: d.reference,
    paystackId: d.id,
    amount: d.amount,
    currency: d.currency,
  });

  // 200 for everything we have handled (including duplicates) so Paystack stops retrying.
  // 500 only on infrastructure errors so Paystack retries later.
  return new Response(JSON.stringify({ received: true }), { status: result.result === 'error' ? 500 : 200 });
});
