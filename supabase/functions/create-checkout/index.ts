// @ts-nocheck  (plain JavaScript running on Deno)
import { z } from 'https://esm.sh/zod@3.23.8';
import { adminClient, json, preflight, rateLimit, verifyTurnstile, getUser } from '../_shared/util.js';

// The browser sends ONLY ids, quantities, promo code and customer details.
// Prices, stock, discount, delivery fee and total are all (re)calculated here from the database.

const item = z.object({ productId: z.string().uuid(), variantId: z.string().uuid(), quantity: z.number().int().min(1).max(20) });
const customer = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(200),
  phone: z.string().trim().regex(/^(\+233|0)[235]\d{8}$/),
  deliveryMethod: z.enum(['delivery', 'pickup']),
  region: z.string().trim().min(1).max(100),
  town: z.string().trim().min(1).max(100),
  address: z.string().trim().max(250).optional().nullable(),
  landmark: z.string().trim().max(150).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});
const body = z.object({
  action: z.enum(['quote', 'create']),
  items: z.array(item).min(1).max(30),
  promoCode: z.string().trim().max(40).optional().nullable(),
  deliveryMethod: z.enum(['delivery', 'pickup']).optional(),
  region: z.string().max(100).optional().nullable(),
  town: z.string().max(100).optional().nullable(),
  customer: customer.optional(),
  captchaToken: z.string().optional().nullable(),
});

const round2 = (n) => Math.round(n * 100) / 100;
class UserError extends Error {}

async function price(db, { items, promoCode, deliveryMethod, region, town }) {
  const ids = [...new Set(items.map((i) => i.variantId))];
  const { data: variants, error } = await db
    .from('product_variants')
    .select('id,size,color,stock,price_override,product:products(id,name,price,published,archived)')
    .in('id', ids);
  if (error) throw new Error('variant lookup failed');

  const byId = new Map(variants.map((v) => [v.id, v]));
  const lines = [];
  for (const it of items) {
    const v = byId.get(it.variantId);
    if (!v || !v.product || v.product.id !== it.productId || !v.product.published || v.product.archived) {
      throw new UserError('An item in your bag is no longer available.');
    }
    if (v.stock < it.quantity) throw new UserError(`${v.product.name} (${[v.size, v.color].filter(Boolean).join(' ')}) has only ${v.stock} left.`);
    const unit = Number(v.price_override ?? v.product.price);
    lines.push({ product_id: v.product.id, variant_id: v.id, name: v.product.name, size: v.size, color: v.color, unit_price: unit, quantity: it.quantity });
  }
  const subtotal = round2(lines.reduce((n, l) => n + l.unit_price * l.quantity, 0));

  // Promo code
  let discount = 0;
  let promo = null;
  if (promoCode) {
    const { data: p } = await db.from('promo_codes').select('*').eq('code', promoCode.toUpperCase()).maybeSingle();
    const now = new Date();
    const ok = p && p.active && (!p.starts_at || new Date(p.starts_at) <= now) && (!p.ends_at || new Date(p.ends_at) >= now)
      && (p.usage_limit == null || p.used_count < p.usage_limit) && subtotal >= Number(p.min_order);
    if (!ok) throw new UserError('That promo code is not valid for this order.');
    discount = p.discount_type === 'percentage' ? round2((subtotal * Number(p.discount_value)) / 100) : Math.min(Number(p.discount_value), subtotal);
    promo = p.code;
  }

  // Delivery fee from the admin-controlled zones table
  let fee = 0;
  if (deliveryMethod === 'delivery' && region) {
    const { data: zones } = await db.from('delivery_zones').select('*').eq('active', true).eq('is_pickup', false).eq('region', region);
    if (!zones?.length) throw new UserError('We do not deliver to that region yet.');
    const zone = zones.find((z) => z.town && town && z.town.toLowerCase() === town.toLowerCase()) ?? zones.find((z) => !z.town) ?? zones[0];
    fee = Number(zone.fee);
    if (zone.free_over != null && subtotal - discount >= Number(zone.free_over)) fee = 0;
  }
  const total = round2(subtotal - discount + fee);
  return { lines, subtotal, discount, delivery_fee: fee, total, promo };
}

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  if (req.method !== 'POST') return json(req, { error: 'Method not allowed' }, 405);

  const db = adminClient();
  try {
    const parsed = body.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return json(req, { error: 'Please check your details and try again.' }, 400);
    const b = parsed.data;

    if (b.action === 'quote') {
      if (!(await rateLimit(db, req, 'quote', 120, 600))) return json(req, { error: 'Too many requests.' }, 429);
      const q = await price(db, b);
      return json(req, { subtotal: q.subtotal, discount: q.discount, delivery_fee: q.delivery_fee, total: q.total });
    }

    // ---- create ----
    if (!b.customer) return json(req, { error: 'Please check your details and try again.' }, 400);
    if (!(await rateLimit(db, req, 'checkout', 10, 600))) return json(req, { error: 'Too many attempts. Please wait a few minutes.' }, 429);
    if (!(await verifyTurnstile(b.captchaToken, req))) return json(req, { error: 'Verification failed. Please try again.' }, 400);

    const c = b.customer;
    const q = await price(db, { items: b.items, promoCode: b.promoCode, deliveryMethod: c.deliveryMethod, region: c.region, town: c.town });
    const user = await getUser(db, req);
    const reference = `3TN-${crypto.randomUUID().replace(/-/g, '').slice(0, 18)}`;

    const { data: order, error: oErr } = await db.from('orders').insert({
      user_id: user?.id ?? null,
      customer_name: c.fullName, customer_email: c.email.toLowerCase(), customer_phone: c.phone,
      delivery_method: c.deliveryMethod, region: c.region, town: c.town,
      address: c.address ?? null, landmark: c.landmark ?? null, notes: c.notes ?? null,
      subtotal: q.subtotal, discount: q.discount, delivery_fee: q.delivery_fee, total: q.total,
      currency: 'GHS', promo_code: q.promo, status: 'pending', payment_status: 'pending', paystack_reference: reference,
    }).select('id,order_number').single();
    if (oErr) throw new Error('order insert failed');

    await db.from('order_items').insert(q.lines.map((l) => ({ ...l, order_id: order.id })));
    await db.from('order_events').insert({ order_id: order.id, status: 'pending', note: 'Order created', admin_name: 'system' });

    // Paystack Initialize Transaction (amount in pesewas)
    const ps = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('PAYSTACK_SECRET_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: c.email.toLowerCase(),
        amount: Math.round(q.total * 100),
        currency: 'GHS',
        reference,
        callback_url: `${Deno.env.get('SITE_URL')}/order/confirmation`,
        channels: ['card', 'mobile_money'],
        metadata: { order_id: order.id, order_number: order.order_number },
      }),
    });
    const psJson = await ps.json().catch(() => ({}));
    if (!ps.ok || !psJson.status) {
      await db.from('orders').update({ status: 'cancelled', payment_status: 'failed' }).eq('id', order.id);
      throw new Error('paystack init failed');
    }
    return json(req, {
      access_code: psJson.data.access_code,
      authorization_url: psJson.data.authorization_url,
      reference,
      order_number: order.order_number,
    });
  } catch (e) {
    if (e instanceof UserError) return json(req, { error: e.message }, 400);
    console.error('create-checkout error'); // details stay server-side, no PII
    return json(req, { error: 'We could not process your order. Please try again.' }, 500);
  }
});
