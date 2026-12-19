import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import VariantPicker from './VariantPicker.jsx';

export default function QuickView({ product, onClose }) {
  useEffect(() => {
    if (!product) return undefined;
    const esc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [product, onClose]);
  if (!product) return null;
  const img = [...(product.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0];
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-navy-900/60 p-4" role="dialog" aria-modal="true" aria-label={`Quick view: ${product.name}`} onClick={onClose}>
      <div className="grid max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-card bg-white sm:grid-cols-2" onClick={(e) => e.stopPropagation()}>
        {img && <img src={img.image_url} alt={img.alt || product.name} className="aspect-[3/4] h-full w-full object-cover" />}
        <div className="relative p-7">
          <button className="absolute right-4 top-4" onClick={onClose} aria-label="Close"><X /></button>
          <h2 className="pr-8 text-xl font-extrabold uppercase">{product.name}</h2>
          <div className="mt-6"><VariantPicker product={product} /></div>
          <Link to={`/product/${product.slug}`} onClick={onClose} className="mt-5 inline-block text-xs font-semibold uppercase tracking-widest text-brand-blue">Full details</Link>
        </div>
      </div>
    </div>
  );
}
