// @ts-nocheck  (plain JavaScript running on Deno)
import { z } from 'https://esm.sh/zod@3.23.8';
import { adminClient, json, preflight, getStaff, audit } from '../_shared/util.js';
import { sendEmail, statusEmail } from '../_shared/email.js';

// Privileged admin operations that need the service role. Every call re-checks the
// caller's role and TOTP-verified session (aal2) and writes to audit_log.

const STATUSES = ['pending', 'paid', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'];
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('update_order_status'), orderId: z.string().uuid(), status: z.enum(STATUSES), note: z.string().max(500).optional().nullable(), trackingNote: z.string().max(500).optional().nullable(), notify: z.boolean().optional() }),
  z.object({ action: z.literal('invite_staff'), email: z.string().email(), fullName: z.string().max(100).optional(), role: z.enum(['staff', 'admin']) }),
  z.object({ action: z.literal('set_role'), userId: z.string().uuid(), role: z.enum(['customer', 'staff', 'admin']) }),
  z.object({ action: z.literal('set_disabled'), userId: z.string().uuid(), disabled: z.boolean() }),
]);

Deno.serve(async (req) => {
  const pre = preflight(req);
  if (pre) return pre;
  const db = adminClient();
  try {
    const staff = await getStaff(db, req);
    if (!staff) return json(req, { error: 'Not allowed' }, 403);
    const p = schema.safeParse(await req.json().catch(() => null));
    if (!p.success) return json(req, { error: 'Invalid request' }, 400);
    const b = p.data;

    if (b.action === 'update_order_status') {
      const { data: old } = await db.from('orders').select('*').eq('id', b.orderId).maybeSingle();
      if (!old) return json(req, { error: 'Order not found' }, 404);
      const patch = { status: b.status };
      if (b.trackingNote != null) patch.tracking_note = b.trackingNote;
      if (b.status === 'refunded') patch.payment_status = 'refunded'; // record only; refund the money in the Paystack dashboard
      const { data: updated, error } = await db.from('orders').update(patch).eq('id', b.orderId).select().single();
      if (error) throw error;
      await db.from('order_events').insert({ order_id: b.orderId, status: b.status, note: b.note ?? null, admin_name: staff.name });
      await audit(db, req, staff.id, 'order_status', 'orders', b.orderId, { status: old.status }, { status: b.status });
      if (b.notify !== false && b.status !== 'pending') await sendEmail({ to: updated.customer_email, ...statusEmail(updated, b.status, b.note || b.trackingNote) });
      return json(req, { ok: true });
    }

    // Everything below is owner-only.
    if (staff.role !== 'owner') return json(req, { error: 'Only the owner can do this' }, 403);

    if (b.action === 'invite_staff') {
      const { data, error } = await db.auth.admin.inviteUserByEmail(b.email, {
        data: { full_name: b.fullName ?? '' },
        redirectTo: `${Deno.env.get('SITE_URL')}${Deno.env.get('ADMIN_PATH') || '/admin'}/login`,
      });
      if (error) return json(req, { error: 'Could not send the invite.' }, 400);
      // service role: auth.uid() is null, so the role-protection trigger allows this change
      await db.from('profiles').update({ role: b.role, full_name: b.fullName ?? null }).eq('id', data.user.id);
      await audit(db, req, staff.id, 'invite_staff', 'profiles', data.user.id, null, { role: b.role });
      return json(req, { ok: true });
    }

    if (b.userId === staff.id) return json(req, { error: 'You cannot change your own account here.' }, 400);
    const { data: target } = await db.from('profiles').select('role,disabled').eq('id', b.userId).maybeSingle();
    if (!target) return json(req, { error: 'User not found' }, 404);
    if (target.role === 'owner') return json(req, { error: 'The owner account cannot be changed.' }, 400);

    if (b.action === 'set_role') {
      await db.from('profiles').update({ role: b.role }).eq('id', b.userId);
      await audit(db, req, staff.id, 'role_change', 'profiles', b.userId, { role: target.role }, { role: b.role });
    } else {
      await db.from('profiles').update({ disabled: b.disabled }).eq('id', b.userId);
      await db.auth.admin.updateUserById(b.userId, { ban_duration: b.disabled ? '876000h' : 'none' });
      await audit(db, req, staff.id, b.disabled ? 'disable_user' : 'enable_user', 'profiles', b.userId, { disabled: target.disabled }, { disabled: b.disabled });
    }
    return json(req, { ok: true });
  } catch {
    console.error('admin-actions error');
    return json(req, { error: 'Something went wrong.' }, 500);
  }
});
