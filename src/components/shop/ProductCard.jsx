import { Link } from 'react-router-dom';
import { ArrowRight, Heart, Eye } from 'lucide-react';
import { formatPrice } from '../../lib/format.js';
import { inStock } from '../../lib/queries.js';
import { useWishlistStore } from '../../store/wishlistStore.js';

const imgs = (p) => [...(p.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order);

export default function ProductCard({ product, onQuickView, dark = false }) {
  const liked = useWishlistStore((s) => s.ids.includes(product.id));
  const toggle = useWishlistStore((s) => s.toggle);
  const [a, b] = imgs(product);
  const sold = !inStock(product);
  const badges = sold ? ['SOLD OUT'] : product.badges ?? [];

  return (
    <article className="group">
      <div className="relative overflow-hidden rounded-card bg-offwhite">
        <Link to={`/product/${product.slug}`} aria-label={product.name}>
          <div className="aspect-[3/4]">
            {a ? (
              <>
                <img src={a.image_url} alt={a.alt || product.name} width="600" height="800" loading="lazy" className="h-full w-full object-cover transition duration-700 ease-luxe group-hover:scale-105" />
                {b && <img src={b.image_url} alt="" width="600" height="800" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-700 group-hover:opacity-100" />}
              </>
            ) : <div className="flex h-full items-center justify-center text-xs text-muted">No image</div>}
          </div>
        </Link>
        <div className="absolute left-3 top-3 flex flex-col gap-1">
          {badges.map((t) => (
            <span key={t} className={`rounded-pill px-3 py-1 text-[10px] font-bold uppercase tracking-widest ${t === 'SOLD OUT' ? 'bg-navy-900 text-white' : 'bg-brand-gold text-navy-900'}`}>{t}</span>
          ))}
        </div>
        <button onClick={() => toggle(product.id)} aria-pressed={liked} aria-label="Add to wishlist" className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-navy-800 transition hover:scale-110">
          <Heart size={16} className={liked ? 'fill-brand-blue text-brand-blue' : ''} />
        </button>
        {onQuickView && (
          <button onClick={() => onQuickView(product)} className="absolute inset-x-3 bottom-3 flex translate-y-3 items-center justify-center gap-2 rounded-pill bg-white/95 py-2 text-[11px] font-semibold uppercase tracking-widest opacity-0 transition duration-500 group-hover:translate-y-0 group-hover:opacity-100">
            <Eye size={14} /> Quick view
          </button>
        )}
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h3 className={`text-sm font-semibold uppercase tracking-wide ${dark ? 'text-white' : ''}`}>{product.name}</h3>
          <p className="mt-1 text-sm">
            <span className={dark ? 'text-brand-gold' : 'text-navy-800'}>{formatPrice(product.price)}</span>
            {product.compare_at_price > product.price && <span className="ml-2 text-xs text-muted line-through">{formatPrice(product.compare_at_price)}</span>}
          </p>
        </div>
        <Link to={`/product/${product.slug}`} aria-label={`View ${product.name}`} className="mt-1 text-brand-blue transition group-hover:translate-x-1"><ArrowRight size={18} /></Link>
      </div>
    </article>
  );
}

export function ProductGridSkeleton({ n = 8 }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:gap-8 lg:grid-cols-4">
      {Array.from({ length: n }, (_, i) => <div key={i} className="skeleton aspect-[3/4]" />)}
    </div>
  );
}
