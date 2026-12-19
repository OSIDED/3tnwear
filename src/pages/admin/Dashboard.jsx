import { Link } from 'react-router-dom';
import { useAdminList } from '../../hooks/useAdmin.js';
import { formatPrice } from '../../lib/format.js';
import { ADMIN_PATH } from '../../lib/config.js';

const PAID = ['paid', 'processing', 'packed', 'shipped', 'delivered'];
const STATUSES = ['pending', 'paid', 'processing', 'packed', 'shipped', 'delivered', 'cancelled', 'refunded'];

function Stat({ label, value }) {
  return (
    <div className="rounded-card bg-white p-5">
      <p className="eyebrow text-brand-blue">{label}</p>
      <p className="mt-2 text-2xl font-extrabold">{value}</p>
    </div>
  );
}

export default function Dashboard() {
  const { data: orders = [] } = useAdminList('orders', { order: 'created_at' });
  const { data: items = [] } = useAdminList('order_items');
  const { data: variants = [] } = useAdminList('product_variants', { select: '*, product:products(name,low_stock_threshold)' });

  const paid = orders.filter((o) => PAID.includes(o.status));
  const now = new Date();
  const startDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startWeek = new Date(startDay); startWeek.setDate(startDay.getDate() - ((startDay.getDay() + 6) % 7));
  const startMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const sum = (from) => paid.filter((o) => new Date(o.paid_at || o.created_at) >= from).reduce((n, o) => n + Number(o.total), 0);

  const byStatus = STATUSES.map((s) => [s, orders.filter((o) => o.status === s).length]);

  const paidIds = new Set(paid.map((o) => o.id));
  const sold = {};
  items.filter((i) => paidIds.has(i.order_id)).forEach((i) => { sold[i.name] = (sold[i.name] || 0) + i.quantity; });
  const best = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const low = variants.filter((v) => v.stock <= (v.product?.low_stock_threshold ?? 3)).slice(0, 8);

  // Last 14 days of revenue for a simple bar chart
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(startDay); d.setDate(d.getDate() - (13 - i));
    const next = new Date(d); next.setDate(d.getDate() + 1);
    const total = paid.filter((o) => { const t = new Date(o.paid_at || o.created_at); return t >= d && t < next; }).reduce((n, o) => n + Number(o.total), 0);
    return { label: `${d.getDate()}/${d.getMonth() + 1}`, total };
  });
  const max = Math.max(1, ...days.map((d) => d.total));

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-extrabold uppercase">Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Revenue today" value={formatPrice(sum(startDay))} />
        <Stat label="This week" value={formatPrice(sum(startWeek))} />
        <Stat label="This month" value={formatPrice(sum(startMonth))} />
      </div>

      <section className="rounded-card bg-white p-6">
        <h2 className="eyebrow text-brand-blue">Sales, last 14 days</h2>
        <div className="mt-5 flex h-40 items-end gap-2" role="img" aria-label="Bar chart of daily revenue for the last 14 days">
          {days.map((d) => (
            <div key={d.label} className="flex flex-1 flex-col items-center gap-1">
              <div className="w-full rounded-t-lg bg-brand-blue" style={{ height: `${(d.total / max) * 100}%`, minHeight: d.total ? 4 : 1 }} title={formatPrice(d.total)} />
              <span className="text-[9px] text-navy-800/50">{d.label}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-card bg-white p-6">
          <h2 className="eyebrow text-brand-blue">Orders by status</h2>
          <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">{byStatus.map(([s, n]) => <li key={s} className="flex justify-between rounded-xl bg-offwhite px-3 py-2 capitalize"><span>{s}</span><strong>{n}</strong></li>)}</ul>
        </section>
        <section className="rounded-card bg-white p-6">
          <h2 className="eyebrow text-brand-blue">Best sellers</h2>
          <ol className="mt-4 space-y-2 text-sm">{best.map(([n, q]) => <li key={n} className="flex justify-between"><span>{n}</span><strong>{q} sold</strong></li>)}{best.length === 0 && <li className="text-navy-800/50">No sales yet.</li>}</ol>
        </section>
        <section className="rounded-card bg-white p-6">
          <h2 className="eyebrow text-brand-blue">Low stock</h2>
          <ul className="mt-4 space-y-2 text-sm">{low.map((v) => <li key={v.id} className="flex justify-between"><span>{v.product?.name} {[v.size, v.color].filter(Boolean).join(' / ')}</span><strong className={v.stock === 0 ? 'text-red-600' : ''}>{v.stock}</strong></li>)}{low.length === 0 && <li className="text-navy-800/50">All stocked.</li>}</ul>
        </section>
        <section className="rounded-card bg-white p-6">
          <div className="flex items-center justify-between"><h2 className="eyebrow text-brand-blue">Recent orders</h2><Link className="text-xs underline" to={`${ADMIN_PATH}/orders`}>All</Link></div>
          <ul className="mt-4 space-y-2 text-sm">{orders.slice(0, 6).map((o) => <li key={o.id} className="flex justify-between"><span>{o.order_number} · {o.customer_name}</span><span className="capitalize">{o.status} · {formatPrice(o.total)}</span></li>)}{orders.length === 0 && <li className="text-navy-800/50">No orders yet.</li>}</ul>
        </section>
      </div>
    </div>
  );
}
