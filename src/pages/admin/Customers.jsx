import { useState } from 'react';
import { useAdminList } from '../../hooks/useAdmin.js';
import { adminUpdate } from '../../lib/adminApi.js';
import { downloadCsv } from '../../lib/csv.js';
import { formatPrice } from '../../lib/format.js';

// Customers are derived from orders (guests included), with notes stored in `customers`.
export default function Customers() {
  const { data: orders = [] } = useAdminList('orders', { order: 'created_at', select: 'id,customer_name,customer_email,customer_phone,total,status,order_number,created_at' });
  const { data: records = [] } = useAdminList('customers');
  const [open, setOpen] = useState(null);

  const map = new Map();
  orders.forEach((o) => {
    const k = o.customer_email.toLowerCase();
    const c = map.get(k) ?? { email: k, name: o.customer_name, phone: o.customer_phone, orders: [], spent: 0 };
    c.orders.push(o);
    if (['paid', 'processing', 'packed', 'shipped', 'delivered'].includes(o.status)) c.spent += Number(o.total);
    map.set(k, c);
  });
  const list = [...map.values()].sort((a, b) => b.spent - a.spent);
  const rec = (email) => records.find((r) => r.email?.toLowerCase() === email);

  async function saveNote(c, notes) {
    const r = rec(c.email);
    if (r) await adminUpdate('customers', r.id, { notes });
    else {
      const { adminCreate } = await import('../../lib/adminApi.js');
      await adminCreate('customers', { email: c.email, full_name: c.name, phone: c.phone, notes });
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold uppercase">Customers</h1>
        <button className="btn-outline !py-2 text-navy-800" onClick={() => downloadCsv('customers.csv', list.map((c) => ({ name: c.name, email: c.email, phone: c.phone, orders: c.orders.length, spent: c.spent })))}>Export CSV</button>
      </div>
      <div className="mt-6 overflow-x-auto rounded-card bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-widest text-navy-800/50"><tr><th className="px-5 py-3">Name</th><th>Email</th><th>Phone</th><th>Orders</th><th>Spent</th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.email} className="cursor-pointer border-t border-navy-800/5 hover:bg-offwhite" onClick={() => setOpen(open === c.email ? null : c.email)}>
                <td className="px-5 py-3 font-medium">{c.name}</td><td>{c.email}</td><td>{c.phone}</td><td>{c.orders.length}</td><td>{formatPrice(c.spent)}</td>
              </tr>
            ))}
            {list.length === 0 && <tr><td className="p-5 text-navy-800/50" colSpan={5}>No customers yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {open && (() => {
        const c = map.get(open);
        return (
          <div className="mt-6 rounded-card bg-white p-6">
            <h2 className="font-extrabold uppercase">{c.name}</h2>
            <ul className="mt-3 space-y-1 text-sm">{c.orders.map((o) => <li key={o.id}>{o.order_number} · <span className="capitalize">{o.status}</span> · {formatPrice(o.total)}</li>)}</ul>
            <label className="mt-4 block text-xs font-medium">Notes
              <textarea key={open} className="field mt-1" rows={3} defaultValue={rec(open)?.notes ?? ''} onBlur={(e) => saveNote(c, e.target.value)} />
            </label>
          </div>
        );
      })()}
    </div>
  );
}
