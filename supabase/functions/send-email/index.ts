// @ts-nocheck  (plain JavaScript running on Deno)
import { z } from 'https://esm.sh/zod@3.23.8';
import { adminClient, json, preflight, getStaff } from '../_shared/util.js';
import { sendEmail, customerReceiptEmail, ownerOrderEmail } from '../_shared/email.js';
import { ownerEmailAddress } from '../_shared/orders.js';

// Staff-only: resend a receipt to the customer, or the new-order notice to the owner.
const schema = z.object({ orderId: z.string().uuid(), kind: z.enum(['receipt', 'owner']) });

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  const db = adminClient();
  const staff = await getStaff(db, req);
  if (!staff) return json(req, { error: 'Not allowed' }, 403);
  const p = schema.safeParse(await req.json().catch(() => null));
  if (!p.success) return json(req, { error: 'Invalid request' }, 400);

  const { data: order } = await db.from('orders').select('*').eq('id', p.data.orderId).maybeSingle();
  if (!order) return json(req, { error: 'Order not found' }, 404);
  const { data: items } = await db.from('order_items').select('*').eq('order_id', order.id);

  const ok = p.data.kind === 'receipt'
    ? await sendEmail({ to: order.customer_email, ...customerReceiptEmail(order, items) })
    : await sendEmail({ to: await ownerEmailAddress(db), ...ownerOrderEmail(order, items) });
  return json(req, { ok });
});
