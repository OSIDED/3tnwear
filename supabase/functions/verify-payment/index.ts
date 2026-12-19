// @ts-nocheck  (plain JavaScript running on Deno)
import { z } from 'https://esm.sh/zod@3.23.8';
import { adminClient, json, preflight, rateLimit } from '../_shared/util.js';
import { finalizePayment } from '../_shared/orders.js';

// Called by the confirmation page. Asks Paystack directly for the transaction status
// before the customer is shown "success". Uses the same idempotent finalizer as the webhook.
const schema = z.object({ reference: z.string().min(5).max(80).regex(/^[A-Za-z0-9_-]+$/) });

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  const db = adminClient();
  try {
    const p = schema.safeParse(await req.json().catch(() => null));
    if (!p.success) return json(req, { error: 'Invalid request' }, 400);
    if (!(await rateLimit(db, req, 'verify', 60, 600))) return json(req, { error: 'Too many requests.' }, 429);

    const r = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(p.data.reference)}`, {
      headers: { Authorization: `Bearer ${Deno.env.get('PAYSTACK_SECRET_KEY')}` },
    });
    const body = await r.json().catch(() => ({}));
    if (!r.ok || !body.status) return json(req, { status: 'pending' });
    const d = body.data;

    if (d.status === 'success') {
      const res = await finalizePayment(db, { reference: d.reference, paystackId: d.id, amount: d.amount, currency: d.currency });
      if (res.result === 'paid' || res.result === 'already_paid' || res.result === 'duplicate') {
        const { data: o } = await db.from('orders').select('order_number,total,payment_status').eq('paystack_reference', d.reference).single();
        if (o?.payment_status === 'paid') return json(req, { status: 'success', order_number: o.order_number, total: o.total });
      }
      return json(req, { status: 'pending' });
    }
    if (['failed', 'abandoned', 'reversed'].includes(d.status)) {
      await db.from('orders').update({ payment_status: 'failed' }).eq('paystack_reference', d.reference).eq('payment_status', 'pending');
      return json(req, { status: 'failed' });
    }
    return json(req, { status: 'pending' });
  } catch {
    console.error('verify-payment error');
    return json(req, { status: 'pending' });
  }
});
