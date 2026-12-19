import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Archive, Plus, Trash2 } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient.js';
import { useAdminList } from '../../hooks/useAdmin.js';
import { adminCreate, adminDelete, adminUpdate } from '../../lib/adminApi.js';
import { uploadImage } from '../../lib/image.js';
import { formatPrice } from '../../lib/format.js';
import { toast, confirmDialog } from '../../store/uiStore.js';
import RichTextEditor from '../../components/admin/RichTextEditor.jsx';
import { slugify } from '../../components/admin/CrudPage.jsx';

const BADGES = ['NEW', 'LIMITED', 'SOLD OUT'];
const EMPTY = { name: '', slug: '', description: '', category_id: '', price: '', compare_at_price: '', sku: '', fabric: '', care: '', badges: [], seo_title: '', seo_description: '', published: true, featured: false, low_stock_threshold: 3 };

function Editor({ product, categories, collections, onClose }) {
  const qc = useQueryClient();
  const isNew = !product?.id;
  const [f, setF] = useState({ ...EMPTY, ...product });
  const [images, setImages] = useState([]);
  const [variants, setVariants] = useState([]);
  const [colIds, setColIds] = useState([]);
  const [busy, setBusy] = useState(false);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));

  useEffect(() => {
    if (isNew) return;
    (async () => {
      const [i, v, c] = await Promise.all([
        supabase.from('product_images').select('*').eq('product_id', product.id).order('sort_order'),
        supabase.from('product_variants').select('*').eq('product_id', product.id).order('created_at'),
        supabase.from('collection_products').select('collection_id').eq('product_id', product.id),
      ]);
      setImages(i.data ?? []); setVariants(v.data ?? []); setColIds((c.data ?? []).map((x) => x.collection_id));
    })();
  }, [product?.id]); // eslint-disable-line

  async function addImages(files) {
    for (const file of Array.from(files)) {
      try { const { url } = await uploadImage(file, 'product-images'); setImages((l) => [...l, { image_url: url, alt: '', sort_order: l.length, _new: true }]); }
      catch (e) { toast(e.message, { kind: 'error' }); }
    }
  }
  const moveImg = (i, d) => setImages((l) => { const a = [...l]; const j = i + d; if (j < 0 || j >= a.length) return a; [a[i], a[j]] = [a[j], a[i]]; return a; });
  const setVar = (i, k, v) => setVariants((l) => l.map((x, n) => (n === i ? { ...x, [k]: v } : x)));

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const payload = {
        name: f.name, slug: f.slug || slugify(f.name), description: f.description || null,
        category_id: f.category_id || null, price: Number(f.price), compare_at_price: f.compare_at_price === '' || f.compare_at_price == null ? null : Number(f.compare_at_price),
        sku: f.sku || null, fabric: f.fabric || null, care: f.care || null, badges: f.badges ?? [],
        seo_title: f.seo_title || null, seo_description: f.seo_description || null,
        published: !!f.published, featured: !!f.featured, low_stock_threshold: Number(f.low_stock_threshold) || 3,
      };
      const saved = isNew ? await adminCreate('products', payload, { silent: true }) : await adminUpdate('products', product.id, payload, { silent: true });
      const pid = saved.id;

      // images: replace set, keep order
      await supabase.from('product_images').delete().eq('product_id', pid);
      if (images.length) await supabase.from('product_images').insert(images.map((im, i) => ({ product_id: pid, image_url: im.image_url, alt: im.alt || null, sort_order: i })));

      // variants: upsert existing, insert new, delete removed
      const { data: existing } = await supabase.from('product_variants').select('id').eq('product_id', pid);
      const keep = new Set(variants.filter((v) => v.id).map((v) => v.id));
      for (const old of existing ?? []) if (!keep.has(old.id)) await supabase.from('product_variants').delete().eq('id', old.id);
      for (const v of variants) {
        const row = { product_id: pid, size: v.size || null, color: v.color || null, sku: v.sku || null, price_override: v.price_override === '' || v.price_override == null ? null : Number(v.price_override), stock: Math.max(0, Number(v.stock) || 0) };
        if (v.id) await supabase.from('product_variants').update(row).eq('id', v.id); else await supabase.from('product_variants').insert(row);
      }

      // collections
      await supabase.from('collection_products').delete().eq('product_id', pid);
      if (colIds.length) await supabase.from('collection_products').insert(colIds.map((c) => ({ collection_id: c, product_id: pid })));

      qc.invalidateQueries();
      toast('Product saved');
      onClose();
    } catch { toast('Could not save the product. Check the fields (slug and SKU must be unique).', { kind: 'error' }); }
    setBusy(false);
  }

  const Field = ({ label, children }) => <label className="block text-xs font-medium">{label}{children}</label>;
  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-navy-900/60 p-4" role="dialog" aria-modal="true">
      <form onSubmit={save} className="mx-auto my-6 w-full max-w-3xl space-y-6 rounded-card bg-white p-7">
        <div className="flex items-center justify-between"><h2 className="text-xl font-extrabold uppercase">{isNew ? 'New product' : 'Edit product'}</h2><button type="button" onClick={onClose} aria-label="Close">✕</button></div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name"><input className="field mt-1" required value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
          <Field label="Slug (auto if empty)"><input className="field mt-1" value={f.slug} onChange={(e) => set('slug', e.target.value)} /></Field>
          <Field label="Price (GHS)"><input className="field mt-1" type="number" step="0.01" min="0" required value={f.price} onChange={(e) => set('price', e.target.value)} /></Field>
          <Field label="Compare-at price"><input className="field mt-1" type="number" step="0.01" min="0" value={f.compare_at_price ?? ''} onChange={(e) => set('compare_at_price', e.target.value)} /></Field>
          <Field label="SKU"><input className="field mt-1" value={f.sku ?? ''} onChange={(e) => set('sku', e.target.value)} /></Field>
          <Field label="Category"><select className="field mt-1" value={f.category_id ?? ''} onChange={(e) => set('category_id', e.target.value)}><option value="">None</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
        </div>

        <Field label="Description"><div className="mt-1"><RichTextEditor value={f.description} onChange={(v) => set('description', v)} /></div></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Fabric"><input className="field mt-1" value={f.fabric ?? ''} onChange={(e) => set('fabric', e.target.value)} /></Field>
          <Field label="Care"><input className="field mt-1" value={f.care ?? ''} onChange={(e) => set('care', e.target.value)} /></Field>
        </div>

        <div className="flex flex-wrap items-center gap-5 text-xs">
          {BADGES.map((b) => <label key={b} className="flex items-center gap-1"><input type="checkbox" checked={(f.badges ?? []).includes(b)} onChange={(e) => set('badges', e.target.checked ? [...(f.badges ?? []), b] : f.badges.filter((x) => x !== b))} /> {b}</label>)}
          <label className="flex items-center gap-1"><input type="checkbox" checked={!!f.published} onChange={(e) => set('published', e.target.checked)} /> Visible</label>
          <label className="flex items-center gap-1"><input type="checkbox" checked={!!f.featured} onChange={(e) => set('featured', e.target.checked)} /> Featured</label>
        </div>

        <section>
          <p className="eyebrow text-brand-blue">Images (first is the main photo)</p>
          <ul className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-5">
            {images.map((im, i) => (
              <li key={im.image_url + i} className="rounded-xl bg-offwhite p-1.5">
                <img src={im.image_url} alt="" className="aspect-[3/4] w-full rounded-lg object-cover" />
                <div className="mt-1 flex justify-between"><button type="button" aria-label="Move earlier" onClick={() => moveImg(i, -1)}><ArrowUp size={13} /></button><button type="button" aria-label="Move later" onClick={() => moveImg(i, 1)}><ArrowDown size={13} /></button><button type="button" aria-label="Remove image" className="text-red-600" onClick={() => setImages((l) => l.filter((_, n) => n !== i))}><Trash2 size={13} /></button></div>
              </li>
            ))}
          </ul>
          <input className="mt-3 text-xs" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => { addImages(e.target.files); e.target.value = ''; }} />
        </section>

        <section>
          <div className="flex items-center justify-between"><p className="eyebrow text-brand-blue">Variants and stock</p><button type="button" className="text-xs font-semibold text-brand-blue" onClick={() => setVariants((l) => [...l, { size: '', color: '', sku: '', price_override: '', stock: 0 }])}><Plus size={12} className="inline" /> Add variant</button></div>
          <div className="mt-3 space-y-2">
            {variants.map((v, i) => (
              <div key={v.id || i} className="grid grid-cols-[1fr_1fr_1fr_80px_80px_28px] items-center gap-2">
                <input className="field !py-1.5" placeholder="Size" value={v.size ?? ''} onChange={(e) => setVar(i, 'size', e.target.value)} />
                <input className="field !py-1.5" placeholder="Color" value={v.color ?? ''} onChange={(e) => setVar(i, 'color', e.target.value)} />
                <input className="field !py-1.5" placeholder="SKU" value={v.sku ?? ''} onChange={(e) => setVar(i, 'sku', e.target.value)} />
                <input className="field !py-1.5" type="number" placeholder="Price" value={v.price_override ?? ''} onChange={(e) => setVar(i, 'price_override', e.target.value)} />
                <input className="field !py-1.5" type="number" min="0" placeholder="Stock" value={v.stock} onChange={(e) => setVar(i, 'stock', e.target.value)} />
                <button type="button" aria-label="Remove variant" className="text-red-600" onClick={() => setVariants((l) => l.filter((_, n) => n !== i))}><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
          <p className="mt-2 text-[11px] text-navy-800/50">Columns: size, color, SKU, price override (optional), stock.</p>
        </section>

        <section>
          <p className="eyebrow text-brand-blue">Collections</p>
          <div className="mt-2 flex flex-wrap gap-4 text-xs">{collections.map((c) => <label key={c.id} className="flex items-center gap-1"><input type="checkbox" checked={colIds.includes(c.id)} onChange={(e) => setColIds((l) => (e.target.checked ? [...l, c.id] : l.filter((x) => x !== c.id)))} /> {c.name}</label>)}</div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="SEO title"><input className="field mt-1" value={f.seo_title ?? ''} onChange={(e) => set('seo_title', e.target.value)} /></Field>
          <Field label="Low-stock threshold"><input className="field mt-1" type="number" min="0" value={f.low_stock_threshold} onChange={(e) => set('low_stock_threshold', e.target.value)} /></Field>
        </div>
        <Field label="SEO description"><textarea className="field mt-1" rows={2} value={f.seo_description ?? ''} onChange={(e) => set('seo_description', e.target.value)} /></Field>

        <div className="flex justify-end gap-3"><button type="button" className="btn-outline !py-2 text-navy-800" onClick={onClose}>Cancel</button><button className="btn-primary !py-2" disabled={busy}>{busy ? 'Saving…' : 'Save product'}</button></div>
      </form>
    </div>
  );
}

export default function Products() {
  const qc = useQueryClient();
  const { data: products = [], isLoading } = useAdminList('products', { order: 'created_at' });
  const { data: categories = [] } = useAdminList('categories', { order: 'sort_order', asc: true });
  const { data: collections = [] } = useAdminList('collections', { order: 'sort_order', asc: true });
  const { data: variants = [] } = useAdminList('product_variants');
  const [editing, setEditing] = useState(null);
  const [showArchived, setShowArchived] = useState(false);
  const [q, setQ] = useState('');

  const stock = (id) => variants.filter((v) => v.product_id === id).reduce((n, v) => n + v.stock, 0);
  const rows = products.filter((p) => p.archived === showArchived && (!q || p.name.toLowerCase().includes(q.toLowerCase())));

  async function duplicate(p) {
    const { id, created_at, updated_at, ...rest } = p; // eslint-disable-line
    const copy = await adminCreate('products', { ...rest, name: `${p.name} (copy)`, slug: `${p.slug}-copy-${Math.random().toString(36).slice(2, 6)}`, sku: null, published: false }, { silent: true });
    const [imgs, vars] = await Promise.all([supabase.from('product_images').select('*').eq('product_id', id), supabase.from('product_variants').select('*').eq('product_id', id)]);
    if (imgs.data?.length) await supabase.from('product_images').insert(imgs.data.map(({ id: _i, created_at: _c, updated_at: _u, ...r }) => ({ ...r, product_id: copy.id })));
    if (vars.data?.length) await supabase.from('product_variants').insert(vars.data.map(({ id: _i, created_at: _c, updated_at: _u, sku: _s, ...r }) => ({ ...r, product_id: copy.id })));
    qc.invalidateQueries();
    toast('Duplicated as a hidden draft');
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold uppercase">Products</h1>
        <button className="btn-primary !py-2" onClick={() => setEditing({})}><Plus size={14} /> New product</button>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <input className="field max-w-xs" placeholder="Search products" value={q} onChange={(e) => setQ(e.target.value)} />
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Show archived</label>
      </div>
      <div className="mt-5 overflow-x-auto rounded-card bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-widest text-navy-800/50"><tr><th className="px-5 py-3">Product</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
          <tbody>
            {isLoading && <tr><td className="p-5" colSpan={5}>Loading…</td></tr>}
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-navy-800/5">
                <td className="px-5 py-3 font-medium">{p.name}{p.featured && <span className="ml-2 text-xs text-brand-blue">★</span>}</td>
                <td>{formatPrice(p.price)}</td><td>{stock(p.id)}</td><td>{p.published ? 'Visible' : 'Hidden'}</td>
                <td className="whitespace-nowrap px-5 text-right">
                  <button className="mr-3 text-xs font-semibold text-brand-blue" onClick={() => setEditing(p)}>Edit</button>
                  <button aria-label="Duplicate" className="mr-3" onClick={() => duplicate(p)}><Copy size={14} /></button>
                  <button aria-label={p.archived ? 'Restore' : 'Archive'} className="mr-3" onClick={() => adminUpdate('products', p.id, { archived: !p.archived })}><Archive size={14} /></button>
                  <button aria-label="Delete" className="text-red-600" onClick={async () => (await confirmDialog('Delete this product permanently? Past orders keep their item snapshots.')) && adminDelete('products', p.id)}><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
            {!isLoading && rows.length === 0 && <tr><td className="p-5 text-navy-800/50" colSpan={5}>No products.</td></tr>}
          </tbody>
        </table>
      </div>
      {editing && <Editor product={editing.id ? editing : null} categories={categories} collections={collections} onClose={() => setEditing(null)} />}
    </div>
  );
}
