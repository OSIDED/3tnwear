import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Heart, X } from 'lucide-react';
import { useProduct, useProducts, useReviews, useSettings } from '../hooks/useData.js';
import { useWishlistStore } from '../store/wishlistStore.js';
import { inStock } from '../lib/queries.js';
import VariantPicker from '../components/shop/VariantPicker.jsx';
import ProductCard from '../components/shop/ProductCard.jsx';
import PageHead from '../components/ui/PageHead.jsx';
import Rich from '../components/ui/Rich.jsx';
import NotFound from './NotFound.jsx';
import { SITE_URL } from '../lib/config.js';

function Zoom({ src, alt }) {
  const [pos, setPos] = useState(null);
  return (
    <div
      className="relative aspect-[3/4] cursor-zoom-in overflow-hidden rounded-card bg-offwhite"
      onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setPos(`${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`); }}
      onMouseLeave={() => setPos(null)}
    >
      <img src={src} alt={alt} width="900" height="1200" className="h-full w-full object-cover transition-transform duration-300" style={pos ? { transform: 'scale(2)', transformOrigin: pos } : undefined} />
    </div>
  );
}

function SizeGuide({ onClose }) {
  const rows = [['S', '86-91', '71-76'], ['M', '91-97', '76-81'], ['L', '97-102', '81-86'], ['XL', '102-107', '86-91']];
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-navy-900/60 p-4" role="dialog" aria-modal="true" aria-label="Size guide" onClick={onClose}>
      <div className="w-full max-w-md rounded-card bg-white p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between"><h2 className="text-lg font-extrabold uppercase">Size guide</h2><button onClick={onClose} aria-label="Close"><X /></button></div>
        <table className="mt-5 w-full text-sm">
          <thead><tr className="text-left text-xs uppercase tracking-widest text-navy-800/50"><th className="py-2">Size</th><th>Chest (cm)</th><th>Waist (cm)</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r[0]} className="border-t border-navy-800/10">{r.map((c) => <td key={c} className="py-2">{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const { data: product, isLoading, isFetched } = useProduct(slug);
  const { data: all = [] } = useProducts();
  const { data: reviews = [] } = useReviews(product?.id);
  const { data: settings } = useSettings();
  const liked = useWishlistStore((s) => (product ? s.ids.includes(product.id) : false));
  const toggle = useWishlistStore((s) => s.toggle);
  const [active, setActive] = useState(0);
  const [guide, setGuide] = useState(false);

  if (isLoading) return <div className="mx-auto max-w-7xl px-5 py-20"><div className="skeleton aspect-[4/3]" /></div>;
  if (isFetched && !product) return <NotFound />;

  const images = [...product.product_images].sort((a, b) => a.sort_order - b.sort_order);
  const related = all.filter((p) => p.id !== product.id && p.category?.id === product.category?.id).slice(0, 4);
  const ld = {
    '@context': 'https://schema.org', '@type': 'Product', name: product.name,
    image: images.map((i) => i.image_url), description: product.seo_description || product.name, sku: product.sku,
    offers: { '@type': 'Offer', priceCurrency: 'GHS', price: product.price, availability: inStock(product) ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: `${SITE_URL}/product/${product.slug}` },
  };

  return (
    <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8">
      <PageHead title={product.seo_title || product.name} description={product.seo_description} image={images[0]?.image_url} />
      <Helmet><script type="application/ld+json">{JSON.stringify(ld)}</script></Helmet>

      <div className="grid gap-10 lg:grid-cols-2">
        <div>
          {images[active] ? <Zoom src={images[active].image_url} alt={images[active].alt || product.name} /> : <div className="skeleton aspect-[3/4]" />}
          {images.length > 1 && (
            <ul className="mt-3 flex gap-3 overflow-x-auto">
              {images.map((im, i) => (
                <li key={im.id}><button onClick={() => setActive(i)} aria-label={`Image ${i + 1}`} className={`block h-20 w-16 overflow-hidden rounded-xl border-2 ${i === active ? 'border-brand-blue' : 'border-transparent'}`}><img src={im.image_url} alt="" loading="lazy" className="h-full w-full object-cover" /></button></li>
              ))}
            </ul>
          )}
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          {product.category && <p className="eyebrow text-brand-blue">{product.category.name}</p>}
          <h1 className="mt-2 font-display text-3xl font-extrabold uppercase sm:text-4xl">{product.name}</h1>
          <Rich html={product.description} className="mt-5 text-sm leading-relaxed text-navy-800/75" />
          <div className="mt-8"><VariantPicker product={product} onSizeGuide={() => setGuide(true)} /></div>
          <button onClick={() => toggle(product.id)} aria-pressed={liked} className="mt-4 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest"><Heart size={16} className={liked ? 'fill-brand-blue text-brand-blue' : ''} /> {liked ? 'Saved' : 'Add to wishlist'}</button>

          <div className="mt-10 divide-y divide-navy-800/10 border-y border-navy-800/10 text-sm">
            {product.fabric && <details className="py-4" open><summary className="eyebrow cursor-pointer">Fabric</summary><p className="mt-3 text-navy-800/70">{product.fabric}</p></details>}
            {product.care && <details className="py-4"><summary className="eyebrow cursor-pointer">Care</summary><p className="mt-3 text-navy-800/70">{product.care}</p></details>}
            <details className="py-4"><summary className="eyebrow cursor-pointer">Delivery</summary><p className="mt-3 text-navy-800/70">{settings?.announcement?.text || 'Delivery across Ghana. Pickup available in Kumasi.'}</p></details>
          </div>
          {reviews.length > 0 && (
            <div className="mt-8 space-y-4">
              <p className="eyebrow">Reviews</p>
              {reviews.map((r) => <div key={r.id} className="text-sm"><p className="font-semibold">{'★'.repeat(r.rating)} <span className="ml-1 font-normal text-navy-800/60">{r.author_name}</span></p><p className="mt-1 text-navy-800/75">{r.body}</p></div>)}
            </div>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <div className="mt-24">
          <p className="eyebrow text-brand-blue">You may also like</p>
          <div className="mt-8 grid grid-cols-2 gap-4 sm:gap-8 lg:grid-cols-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </div>
      )}
      {guide && <SizeGuide onClose={() => setGuide(false)} />}
    </section>
  );
}
