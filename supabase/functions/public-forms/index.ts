// @ts-nocheck  (plain JavaScript running on Deno)
import { z } from 'https://esm.sh/zod@3.23.8';
import { adminClient, json, preflight, rateLimit, verifyTurnstile } from '../_shared/util.js';
import { sendEmail, contactOwnerEmail } from '../_shared/email.js';
import { ownerEmailAddress } from '../_shared/orders.js';

// Contact form + newsletter signup: server-side Zod validation, per-IP rate limit, Turnstile.
const contact = z.object({ kind: z.literal('contact'), name: z.string().trim().min(2).max(100), email: z.string().trim().email().max(200), message: z.string().trim().min(10).max(2000), captchaToken: z.string().optional().nullable() });
const news = z.object({ kind: z.literal('newsletter'), email: z.string().trim().email().max(200), captchaToken: z.string().optional().nullable() });
const schema = z.discriminatedUnion('kind', [contact, news]);

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  const db = adminClient();
  try {
    const p = schema.safeParse(await req.json().catch(() => null));
    if (!p.success) return json(req, { error: 'Please check the form and try again.' }, 400);
    const b = p.data;
    if (!(await rateLimit(db, req, b.kind, 5, 3600))) return json(req, { error: 'Too many submissions. Please try again later.' }, 429);
    if (!(await verifyTurnstile(b.captchaToken, req))) return json(req, { error: 'Verification failed. Please try again.' }, 400);

    if (b.kind === 'contact') {
      await db.from('contact_messages').insert({ name: b.name, email: b.email.toLowerCase(), message: b.message });
      const owner = await ownerEmailAddress(db);
      if (owner) await sendEmail({ to: owner, ...contactOwnerEmail(b) });
    } else {
      await db.from('newsletter_subscribers').upsert({ email: b.email.toLowerCase() }, { onConflict: 'email', ignoreDuplicates: true });
    }
    return json(req, { ok: true });
  } catch {
    console.error('public-forms error');
    return json(req, { error: 'Something went wrong. Please try again.' }, 500);
  }
});
