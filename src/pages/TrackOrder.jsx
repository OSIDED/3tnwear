import { useState } from 'react';
import { supabase } from '../lib/supabaseClient.js';
import { formatPrice } from '../lib/format.js';
import PageHead from '../components/ui/PageHead.jsx';

const STEPS = ['paid', 'processing', 'packed', 'shipped', 'delivered'];

// Guests look up an order by order number + email or phone via the `track-order` function
// (RLS keeps the orders table private).
export default function TrackOrder() {
  const [orderNumber, setOrderNumber] = useState('');
  const [contact, setContact] = useState('');
  const [order, setOrder] = useState(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErr(''); setOrder(null); setBusy(true);
    const { data, error } = await supabase.functions.invoke('track-order', { body: { orderNumber: orderNumber.trim(), contact: contact.trim() } });
    setBusy(false);
    if (error || data?.error) return setErr(data?.error || 'We could not find that order. Check the details and try again.');
    setOrder(data.order);
  }
  const idx = order ? STEPS.indexOf(order.status) : -1;

  return (
    <section className="mx-auto max-w-xl px-5 py-16">
      <PageHead title="Track my order" />
      <p className="eyebrow text-brand-blue">Where is it?</p>
      <h1 className="section-title mt-3">Track <span className="text-brand-blue">order</span></h1>
      <form onSubmit={submit} className="mt-8 space-y-4">
        <input className="field" placeholder="Order number (e.g. 3TN-1001)" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} required />
        <input className="field" placeholder="Email or phone used at checkout" value={contact} onChange={(e) => setContact(e.target.value)} required />
        {err && <p role="alert" className="text-sm text-red-600">{err}</p>}
        <button className="btn-primary" disabled={busy}>{busy ? 'Looking…' : 'Track'}</button>
      </form>
      {order && (
        <div className="mt-10 rounded-card border border-navy-800/10 bg-white/90 p-6">
          <p className="text-sm">Order <strong>{order.order_number}</strong> · <span className="capitalize">{order.status}</span></p>
          {idx >= 0 && (
            <ol className="my-5 flex justify-between text-[10px] uppercase tracking-widest">
              {STEPS.map((s, i) => <li key={s} className={i <= idx ? 'font-bold text-brand-blue' : 'text-navy-800/40'}>{s}</li>)}
            </ol>
          )}
          {order.tracking_note && <p className="rounded-xl bg-offwhite p-3 text-sm">{order.tracking_note}</p>}
          <ul className="mt-4 space-y-1 text-sm">
            {order.items.map((i, n) => <li key={n}>{i.name} {[i.size, i.color].filter(Boolean).join(' · ')} × {i.quantity}</li>)}
          </ul>
          <p className="mt-4 text-sm font-semibold">Total {formatPrice(order.total)}</p>
        </div>
      )}
    </section>
  );
}
