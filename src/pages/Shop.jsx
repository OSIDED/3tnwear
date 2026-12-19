import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal } from 'lucide-react';
import { useProducts, useCategories } from '../hooks/useData.js';
import { inStock } from '../lib/queries.js';
import ProductCard, { ProductGridSkeleton } from '../components/shop/ProductCard.jsx';
import QuickView from '../components/shop/QuickView.jsx';
import PageHead from '../components/ui/PageHead.jsx';

const PAGE = 12;
const SORTS = {
  new: 'Newest',
  low: 'Price: low to high',
  high: 'Price: high to low',
  az: 'Name A-Z',
};

export default function Shop({ collection }) {
  const { data: products = [], isLoading } = useProducts();
  const { data: categories = [] } = useCategories();
  const [sp, setSp] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [quick, setQuick] = useState(null);
  const [shown, setShown] = useState(PAGE);

  const f = {
    cat: sp.get('cat') || '',
    size: sp.get('size') || '',
    color: sp.get('color') || '',
    max: Number(sp.get('max')) || 0,
    stock: sp.get('stock') === '1',
    sort: sp.get('sort') || 'new',
  };
  const set = (k, v) => {
    const n = new URLSearchParams(sp);
    if (v) n.set(k, v); else n.delete(k);
    setSp(n, { replace: true });
    setShown(PAGE);
  };

  const base = useMemo(
    () => (collection ? products.filter((p) => p.collection_products?.some((c) => c.collection_id === collection.id)) : products),
    [products, collection]
  );
  const sizes = useMemo(() => [...new Set(base.flatMap((p) => p.product_variants.map((v) => v.size)).filter(Boolean))], [base]);
  const colors = useMemo(() => [...new Set(base.flatMap((p) => p.product_variants.map((v) => v.color)).filter(Boolean))], [base]);
  const maxPrice = Math.ceil(Math.max(0, ...base.map((p) => Number(p.price))) / 100) * 100;

  const list = useMemo(() => {
    let r = base.filter((p) => {
      if (f.cat && p.category?.slug !== f.cat) return false;
      if (f.size && !p.product_variants.some((v) => v.size === f.size && v.stock > 0)) return false;
      if (f.color && !p.product_variants.some((v) => v.color === f.color)) return false;
      if (f.max && Number(p.price) > f.max) return false;
      if (f.stock && !inStock(p)) return false;
      return true;
    });
    if (f.sort === 'low') r = [...r].sort((a, b) => a.price - b.price);
    if (f.sort === 'high') r = [...r].sort((a, b) => b.price - a.price);
    if (f.sort === 'az') r = [...r].sort((a, b) => a.name.localeCompare(b.name));
    return r;
  }, [base, f.cat, f.size, f.color, f.max, f.stock, f.sort]); // eslint-disable-line

  const Filters = (
    <div className="space-y-6 text-sm">
      <div>
        <p className="eyebrow mb-2 text-brand-blue">Category</p>
        <div className="flex flex-wrap gap-2">
          <Chip on={!f.cat} onClick={() => set('cat', '')}>All</Chip>
          {categories.map((c) => <Chip key={c.id} on={f.cat === c.slug} onClick={() => set('cat', f.cat === c.slug ? '' : c.slug)}>{c.name}</Chip>)}
        </div>
      </div>
      {sizes.length > 0 && (
        <div>
          <p className="eyebrow mb-2 text-brand-blue">Size</p>
          <div className="flex flex-wrap gap-2">{sizes.map((s) => <Chip key={s} on={f.size === s} onClick={() => set('size', f.size === s ? '' : s)}>{s}</Chip>)}</div>
        </div>
      )}
      {colors.length > 0 && (
        <div>
          <p className="eyebrow mb-2 text-brand-blue">Color</p>
          <div className="flex flex-wrap gap-2">{colors.map((s) => <Chip key={s} on={f.color === s} onClick={() => set('color', f.color === s ? '' : s)}>{s}</Chip>)}</div>
        </div>
      )}
      {maxPrice > 0 && (
        <div>
          <p className="eyebrow mb-2 text-brand-blue">Max price {f.max ? `GHS ${f.max}` : ''}</p>
          <input type="range" min="100" max={maxPrice} step="50" value={f.max || maxPrice} onChange={(e) => set('max', Number(e.target.value) >= maxPrice ? '' : e.target.value)} className="w-full accent-[var(--brand-blue)]" aria-label="Maximum price" />
        </div>
      )}
      <label className="flex items-center gap-2"><input type="checkbox" checked={f.stock} onChange={(e) => set('stock', e.target.checked ? '1' : '')} /> In stock only</label>
    </div>
  );

  return (
    <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8">
      <PageHead title={collection?.name || 'Shop'} description={collection?.description} />
      <p className="eyebrow text-brand-blue">{collection ? 'Collection' : 'The Collection'}</p>
      <h1 className="section-title mt-3">{collection ? collection.name : <>Shop <span className="text-brand-blue">All</span></>}</h1>

      <div className="mt-10 flex items-center justify-between gap-4 border-y border-navy-800/10 py-3">
        <button className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest lg:hidden" onClick={() => setOpen((v) => !v)} aria-expanded={open}><SlidersHorizontal size={14} /> Filters</button>
        <p className="hidden text-xs uppercase tracking-widest text-navy-800/50 lg:block">{list.length} pieces</p>
        <label className="ml-auto flex items-center gap-2 text-xs">
          <span className="sr-only">Sort</span>
          <select className="rounded-pill border border-navy-800/15 bg-white px-4 py-2" value={f.sort} onChange={(e) => set('sort', e.target.value)}>
            {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[220px_1fr]">
        <aside className={`${open ? 'block' : 'hidden'} lg:block`}>{Filters}</aside>
        <div>
          {isLoading ? <ProductGridSkeleton /> : list.length === 0 ? (
            <p className="py-20 text-center text-navy-800/60">No pieces match these filters.</p>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-4 sm:gap-8 md:grid-cols-3">
                {list.slice(0, shown).map((p) => <ProductCard key={p.id} product={p} onQuickView={setQuick} />)}
              </div>
              {shown < list.length && (
                <div className="mt-14 text-center"><button className="btn-outline text-navy-800" onClick={() => setShown((n) => n + PAGE)}>Load more</button></div>
              )}
            </>
          )}
        </div>
      </div>
      <QuickView product={quick} onClose={() => setQuick(null)} />
    </section>
  );
}

function Chip({ on, children, ...p }) {
  return <button {...p} className={`rounded-pill border px-4 py-1.5 text-xs transition ${on ? 'border-brand-blue bg-brand-blue text-white' : 'border-navy-800/15 hover:border-navy-800/40'}`}>{children}</button>;
}
