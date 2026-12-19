import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient.js';
import { useAdminList } from '../../hooks/useAdmin.js';
import { useAuthStore } from '../../store/authStore.js';
import { logAction } from '../../lib/audit.js';
import { toast } from '../../store/uiStore.js';

// Bulk stock edit. Staff can read stock; only admins can change it (enforced by RLS).
export default function Inventory() {
  const qc = useQueryClient();
  const isAdmin = useAuthStore((s) => s.isAdmin());
  const uid = useAuthStore((s) => s.session?.user?.id);
  const { data: variants = [] } = useAdminList('product_variants', { select: '*, product:products(name,low_stock_threshold)', order: 'created_at', asc: true });
  const { data: history = [] } = useQuery({ queryKey: ['admin', 'stock_history'], queryFn: async () => (await supabase.from('stock_history').select('*').order('created_at', { ascending: false }).limit(40)).data ?? [] });
  const [edits, setEdits] = useState({});
  const [q, setQ] = useState('');
  const [busy, setBusy] = useState(false);

  const rows = variants.filter((v) => !q || v.product?.name.toLowerCase().includes(q.toLowerCase()));
  const dirty = Object.keys(edits).length;

  async function saveAll() {
    setBusy(true);
    for (const [id, value] of Object.entries(edits)) {
      const v = variants.find((x) => x.id === id);
      const next = Math.max(0, Number(value) || 0);
      if (next === v.stock) continue;
      const { error } = await supabase.from('product_variants').update({ stock: next }).eq('id', id);
      if (error) { toast('Could not update stock.', { kind: 'error' }); continue; }
      await supabase.from('stock_history').insert({ variant_id: id, change: next - v.stock, reason: 'Manual edit', user_id: uid });
      await logAction('stock_edit', 'product_variants', id, { stock: v.stock }, { stock: next });
    }
    setEdits({});
    setBusy(false);
    qc.invalidateQueries();
    toast('Stock updated');
  }

  const name = (id) => { const v = variants.find((x) => x.id === id); return v ? `${v.product?.name} ${[v.size, v.color].filter(Boolean).join('/')}` : 'Removed variant'; };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold uppercase">Inventory</h1>
        {isAdmin && <button className="btn-primary !py-2" disabled={!dirty || busy} onClick={saveAll}>{busy ? 'Saving…' : `Save ${dirty || ''} change${dirty === 1 ? '' : 's'}`}</button>}
      </div>
      <input className="field max-w-xs" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="overflow-x-auto rounded-card bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-widest text-navy-800/50"><tr><th className="px-5 py-3">Product</th><th>Variant</th><th>SKU</th><th>Stock</th></tr></thead>
          <tbody>
            {rows.map((v) => {
              const low = v.stock <= (v.product?.low_stock_threshold ?? 3);
              return (
                <tr key={v.id} className="border-t border-navy-800/5">
                  <td className="px-5 py-2 font-medium">{v.product?.name}</td><td>{[v.size, v.color].filter(Boolean).join(' / ')}</td><td>{v.sku}</td>
                  <td className="py-2">
                    <input type="number" min="0" disabled={!isAdmin} className={`field !w-24 !py-1.5 ${low ? '!border-red-400' : ''}`} value={edits[v.id] ?? v.stock} onChange={(e) => setEdits({ ...edits, [v.id]: e.target.value })} aria-label={`Stock for ${v.product?.name} ${v.size ?? ''}`} />
                    {low && <span className="ml-2 text-xs text-red-600">low</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <section className="rounded-card bg-white p-6">
        <h2 className="eyebrow text-brand-blue">Stock history</h2>
        <ul className="mt-3 space-y-1 text-xs">{history.map((h) => <li key={h.id}>{new Date(h.created_at).toLocaleString()} · {name(h.variant_id)} · <strong className={h.change < 0 ? 'text-red-600' : 'text-green-700'}>{h.change > 0 ? '+' : ''}{h.change}</strong> · {h.reason}</li>)}{history.length === 0 && <li className="text-navy-800/50">No changes yet.</li>}</ul>
      </section>
    </div>
  );
}
