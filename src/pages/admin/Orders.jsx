import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Download, Printer } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient.js';
import { useAdminList } from '../../hooks/useAdmin.js';
import { formatPrice } from '../../lib/format.js';
import { downloadCsv } from '../../lib/csv.js';
import { toast } from '../../store/uiStore.js';

const STATUSES = ['pending', 'paid', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'];

function OrderDetail({ order, onClose }) {
  const qc = useQueryClient();
  const [status, setStatus] = useState(order.status);
  const [note, setNote] = useState('');
  const [tracking, setTracking] = useState(order.tracking_note || '');
  const [notify, setNotify] = useState(true);
  const [busy, setBusy] = useState(false);

  const { data: items = [] } = useQuery({ queryKey: ['admin', 'order_items', order.id], queryFn: async () => (await supabase.from('order_items').select('*').eq('order_id', order.id)).data ?? [] });
  const { data: events = [] } = useQuery({ queryKey: ['admin', 'order_events', order.id, order.status], queryFn: async () => (await supabase.from('order_events').select('*').eq('order_id', order.id).order('created_at', { ascending: false })).data ?? [] });

  async function save() {
    setBusy(true);
    const { data, error } = await supabase.functions.invoke('admin-actions', { body: { action: 'update_order_status', orderId: order.id, status, note: note || null, trackingNote: tracking || null, notify } });
    setBusy(false);
    if (error || data?.error) return toast(data?.error || 'Could not update the order.', { kind: 'error' });
    toast('Order updated');
    qc.invalidateQueries({ queryKey: ['admin', 'orders'] });
    setNote('');
  }

  async function resend(kind) {
    const { data } = await supabase.functions.invoke('send-email', { body: { orderId: order.id, kind } });
    toast(data?.ok ? 'Email sent' : 'Email could not be sent', { kind: data?.ok ? 'info' : 'error' });
  }

  // Printable packing slip / invoice in a new window (all values escaped).
  function print() {
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(`<!doctype html><title>${esc(order.order_number)}</title><body style="font-family:Arial;padding:32px;color:#11183B">
      <h1 style="letter-spacing:4px">3TN</h1><h2>Order ${esc(order.order_number)}</h2>
      <p><strong>${esc(order.customer_name)}</strong><br>${esc(order.customer_phone)}<br>${esc(order.customer_email)}</p>
      <p>${esc(order.delivery_method)}: ${esc([order.address, order.landmark, order.town, order.region].filter(Boolean).join(', '))}</p>
      <table width="100%" style="border-collapse:collapse" cellpadding="8">${items.map((i) => `<tr style="border-bottom:1px solid #ddd"><td>${esc(i.name)} ${esc([i.size, i.color].filter(Boolean).join(' / '))}</td><td>x${i.quantity}</td><td align="right">${formatPrice(i.unit_price * i.quantity)}</td></tr>`).join('')}</table>
      <p align="right">Subtotal ${formatPrice(order.subtotal)}<br>Discount -${formatPrice(order.discount)}<br>Delivery ${formatPrice(order.delivery_fee)}<br><strong>Total ${formatPrice(order.total)}</strong></p>
      ${order.notes ? `<p><em>Note: ${esc(order.notes)}</em></p>` : ''}</body>`);
    w.document.close();
    w.print();
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-navy-900/60 p-4" role="dialog" aria-modal="true">
      <div className="my-8 w-full max-w-2xl space-y-5 rounded-card bg-white p-7">
        <div className="flex items-start justify-between">
          <div><h2 className="text-xl font-extrabold uppercase">{order.order_number}</h2><p className="text-xs text-navy-800/50">{new Date(order.created_at).toLocaleString()} · payment {order.payment_status}</p></div>
          <button onClick={onClose} aria-label="Close">✕</button>
        </div>
        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <p><strong>{order.customer_name}</strong><br />{order.customer_email}<br />{order.customer_phone}</p>
          <p><strong className="capitalize">{order.delivery_method}</strong><br />{[order.address, order.landmark, order.town, order.region].filter(Boolean).join(', ')}{order.notes && <><br /><em>“{order.notes}”</em></>}</p>
        </div>
        <ul className="divide-y divide-navy-800/10 text-sm">{items.map((i) => <li key={i.id} className="flex justify-between py-2"><span>{i.name} <span className="text-navy-800/50">{[i.size, i.color].filter(Boolean).join(' / ')} × {i.quantity}</span></span><span>{formatPrice(i.unit_price * i.quantity)}</span></li>)}</ul>
        <p className="text-right text-sm">Subtotal {formatPrice(order.subtotal)} · Discount -{formatPrice(order.discount)} · Delivery {formatPrice(order.delivery_fee)}<br /><strong className="text-base">Total {formatPrice(order.total)}</strong></p>

        <div className="space-y-3 rounded-2xl bg-offwhite p-4">
          <label className="block text-xs font-medium">Status
            <select className="field mt-1 capitalize" value={status} onChange={(e) => setStatus(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <label className="block text-xs font-medium">Tracking note (customer can see this)<input className="field mt-1" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="e.g. Dispatched with rider, call 024…" /></label>
          <label className="block text-xs font-medium">Internal note / refund note<input className="field mt-1" value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> Email the customer about this change</label>
          {status === 'refunded' && <p className="text-xs text-navy-800/60">This records the refund only. Send the money from your Paystack dashboard.</p>}
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary !py-2" onClick={save} disabled={busy}>{busy ? 'Saving…' : 'Update order'}</button>
            <button className="btn-outline !py-2 text-navy-800" onClick={print}><Printer size={14} /> Packing slip / invoice</button>
            <button className="btn-outline !py-2 text-navy-800" onClick={() => resend('receipt')}>Resend receipt</button>
          </div>
        </div>

        <div>
          <p className="eyebrow text-brand-blue">History</p>
          <ul className="mt-3 space-y-1 text-xs">{events.map((e) => <li key={e.id}>{new Date(e.created_at).toLocaleString()} · <strong className="capitalize">{e.status}</strong> · {e.admin_name}{e.note ? ` · ${e.note}` : ''}</li>)}</ul>
        </div>
      </div>
    </div>
  );
}

export default function Orders() {
  const [sp] = useSearchParams();
  const { data = [], isLoading } = useAdminList('orders', { order: 'created_at' });
  const [q, setQ] = useState(sp.get('q') || '');
  const [filter, setFilter] = useState('');
  const [open, setOpen] = useState(null);

  const term = q.trim().toLowerCase();
  const rows = data.filter((o) => (!filter || o.status === filter)
    && (!term || [o.order_number, o.customer_name, o.customer_email, o.customer_phone].some((v) => String(v).toLowerCase().includes(term))));
  const current = open && data.find((o) => o.id === open);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold uppercase">Orders</h1>
        <button className="btn-outline !py-2 text-navy-800" onClick={() => downloadCsv('orders.csv', rows.map((o) => ({ order: o.order_number, date: o.created_at, status: o.status, payment: o.payment_status, customer: o.customer_name, email: o.customer_email, phone: o.customer_phone, region: o.region, town: o.town, total: o.total })))}><Download size={14} /> CSV</button>
      </div>
      <div className="mt-5 flex flex-wrap gap-3">
        <input className="field max-w-xs" placeholder="Search number, name, email, phone" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="field max-w-[180px] capitalize" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      </div>
      <div className="mt-5 overflow-x-auto rounded-card bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-widest text-navy-800/50"><tr><th className="px-5 py-3">Order</th><th>Date</th><th>Customer</th><th>Status</th><th className="pr-5 text-right">Total</th></tr></thead>
          <tbody>
            {isLoading && <tr><td className="p-5" colSpan={5}>Loading…</td></tr>}
            {rows.map((o) => (
              <tr key={o.id} className="cursor-pointer border-t border-navy-800/5 hover:bg-offwhite" onClick={() => setOpen(o.id)}>
                <td className="px-5 py-3 font-semibold">{o.order_number}</td><td>{new Date(o.created_at).toLocaleDateString()}</td><td>{o.customer_name}</td><td className="capitalize">{o.status}</td><td className="pr-5 text-right">{formatPrice(o.total)}</td>
              </tr>
            ))}
            {!isLoading && rows.length === 0 && <tr><td className="p-5 text-navy-800/50" colSpan={5}>No orders found.</td></tr>}
          </tbody>
        </table>
      </div>
      {current && <OrderDetail key={current.id} order={current} onClose={() => setOpen(null)} />}
    </div>
  );
}
