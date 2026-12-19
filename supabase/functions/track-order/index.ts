// @ts-nocheck  (plain JavaScript running on Deno)
import { z } from 'https://esm.sh/zod@3.23.8';
import { adminClient, json, preflight, rateLimit } from '../_shared/util.js';

// Guest order lookup: order number + (email or phone). Returns a minimal, non-sensitive view.
const schema = z.object({ orderNumber: z.string().trim().min(4).max(30), contact: z.string().trim().min(5).max(200) });
const digits = (s) => String(s).replace(/\D/g, '').slice(-9);
const NOT_FOUND = { error: 'We could not find that order. Check the details and try again.' };

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  const db = adminClient();
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return json(req, NOT_FOUND, 404);
  if (!(await rateLimit(db, req, 'track', 15, 600))) return json(req, { error: 'Too many attempts. Please wait a few minutes.' }, 429);

  const { data: o } = await db.from('orders').select('id,order_number,status,total,tracking_note,customer_email,customer_phone')
    .eq('order_number', p.data.orderNumber.toUpperCase()).maybeSingle();
  const c = p.data.contact.toLowerCase();
  const match = o && (o.customer_email.toLowerCase() === c || (digits(c).length >= 9 && digits(o.customer_phone) === digits(c)));
  if (!match) return json(req, NOT_FOUND, 404); // same answer for "no such order" and "wrong contact"

  const { data: items } = await db.from('order_items').select('name,size,color,quantity').eq('order_id', o.id);
  return json(req, { order: { order_number: o.order_number, status: o.status, total: o.total, tracking_note: o.tracking_note, items: items ?? [] } });
});
