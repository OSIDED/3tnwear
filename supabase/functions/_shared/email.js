// Transactional email through Resend. Never logs recipients, bodies or keys.
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n, cur = 'GHS') => `${cur} ${Number(n).toLocaleString('en-GH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export async function sendEmail({ to, subject, html }) {
  const key = Deno.env.get('RESEND_API_KEY');
  if (!key || !to) return false;
  const from = Deno.env.get('FROM_EMAIL') || '3TN <onboarding@resend.dev>';
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: Array.isArray(to) ? to : [to], subject, html }),
  });
  if (!r.ok) console.error('email send failed', r.status);
  return r.ok;
}

const shell = (title, inner) => `<!doctype html><html><body style="margin:0;background:#F8F8F8;font-family:Poppins,Arial,sans-serif;color:#11183B">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:24px;overflow:hidden">
<tr><td style="background:#11183B;padding:24px 32px;color:#fff;font-size:22px;font-weight:800;letter-spacing:4px">3TN</td></tr>
<tr><td style="padding:32px"><h1 style="margin:0 0 16px;font-size:20px;text-transform:uppercase">${esc(title)}</h1>${inner}</td></tr>
<tr><td style="background:#050D2D;padding:16px 32px;color:#B8B8C8;font-size:11px">3TN. Luxury clothing from Ghana.</td></tr>
</table></td></tr></table></body></html>`;

const itemsTable = (items) => `<table width="100%" cellpadding="6" cellspacing="0" style="font-size:13px;border-collapse:collapse">${items
  .map((i) => `<tr style="border-bottom:1px solid #eee"><td>${esc(i.name)}<br><span style="color:#777">${esc([i.size, i.color].filter(Boolean).join(' / '))}</span></td><td align="center">x${i.quantity}</td><td align="right">${money(i.unit_price * i.quantity)}</td></tr>`)
  .join('')}</table>`;

export const ownerOrderEmail = (o, items) => ({
  subject: `New paid order ${o.order_number} (${money(o.total, o.currency)})`,
  html: shell(`New order ${o.order_number}`, `
    <p style="font-size:14px"><strong>${esc(o.customer_name)}</strong><br>${esc(o.customer_email)}<br>${esc(o.customer_phone)}</p>
    <p style="font-size:13px"><strong>${o.delivery_method === 'pickup' ? 'Pickup' : 'Delivery'}</strong><br>
    ${esc([o.address, o.landmark, o.town, o.region].filter(Boolean).join(', '))}</p>
    ${o.notes ? `<p style="font-size:13px"><em>Note: ${esc(o.notes)}</em></p>` : ''}
    ${itemsTable(items)}
    <p style="text-align:right;font-size:14px;margin-top:16px">Subtotal ${money(o.subtotal)}<br>${o.discount > 0 ? `Discount -${money(o.discount)}<br>` : ''}Delivery ${money(o.delivery_fee)}<br><strong>Total ${money(o.total, o.currency)}</strong></p>`),
});

export const customerReceiptEmail = (o, items) => ({
  subject: `Your 3TN receipt ${o.order_number}`,
  html: shell('Thank you for your order', `
    <p style="font-size:14px">Hi ${esc(o.customer_name)}, we have received your payment. Order <strong>${esc(o.order_number)}</strong>.</p>
    ${itemsTable(items)}
    <p style="text-align:right;font-size:14px;margin-top:16px">Subtotal ${money(o.subtotal)}<br>${o.discount > 0 ? `Discount -${money(o.discount)}<br>` : ''}Delivery ${money(o.delivery_fee)}<br><strong>Total ${money(o.total, o.currency)}</strong></p>
    <p style="font-size:12px;color:#777">Track your order any time with your order number on our website.</p>`),
});

export const statusEmail = (o, status, note) => ({
  subject: `Order ${o.order_number} is now ${status}`,
  html: shell(`Order ${status}`, `
    <p style="font-size:14px">Hi ${esc(o.customer_name)}, your order <strong>${esc(o.order_number)}</strong> is now <strong>${esc(status)}</strong>.</p>
    ${note ? `<p style="background:#F8F8F8;border-radius:12px;padding:12px;font-size:13px">${esc(note)}</p>` : ''}`),
});

export const contactOwnerEmail = (m) => ({
  subject: 'New message from the website',
  html: shell('New contact message', `<p style="font-size:14px"><strong>${esc(m.name)}</strong> (${esc(m.email)})</p><p style="font-size:14px;white-space:pre-line">${esc(m.message)}</p>`),
});
