import { sendEmail, ownerOrderEmail, customerReceiptEmail } from './email.js';

// Owner address: editable in admin (site_settings.owner_email), env OWNER_EMAIL as fallback.
export async function ownerEmailAddress(db) {
  const { data } = await db.from('site_settings').select('value').eq('key', 'owner_email').maybeSingle();
  return data?.value?.value || Deno.env.get('OWNER_EMAIL') || null;
}

// Shared by paystack-webhook and verify-payment. All state changes happen inside the
// process_paid_order SQL function (one transaction, idempotent, amount+currency checked).
export async function finalizePayment(db, { reference, paystackId, amount, currency }) {
  const { data, error } = await db.rpc('process_paid_order', {
    p_reference: reference,
    p_event_id: `charge.success:${paystackId}`,
    p_amount: amount,
    p_currency: currency,
  });
  if (error) { console.error('process_paid_order failed'); return { result: 'error' }; }

  if (data.result === 'paid') {
    try {
      const { data: order } = await db.from('orders').select('*').eq('id', data.order_id).single();
      const { data: items } = await db.from('order_items').select('*').eq('order_id', data.order_id);
      const owner = await ownerEmailAddress(db);
      const o = ownerOrderEmail(order, items);
      const c = customerReceiptEmail(order, items);
      await Promise.all([
        owner ? sendEmail({ to: owner, ...o }) : null,
        sendEmail({ to: order.customer_email, ...c }),
      ]);
    } catch {
      console.error('post-payment email failed'); // payment is already recorded; never fail the webhook over email
    }
  }
  if (data.result === 'mismatch') console.error('payment amount/currency mismatch for an order');
  return data;
}
