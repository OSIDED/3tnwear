import { useEffect, useMemo, useState } from 'react';
import { useCartStore } from '../../store/cartStore.js';
import { variantPrice } from '../../lib/queries.js';
import { formatPrice } from '../../lib/format.js';
import { toast } from '../../store/uiStore.js';

// Size/color selection + add to cart. Shared by Product page and Quick view.
export default function VariantPicker({ product, onSizeGuide }) {
  const variants = product.product_variants ?? [];
  const sizes = useMemo(() => [...new Set(variants.map((v) => v.size).filter(Boolean))], [variants]);
  const colors = useMemo(() => [...new Set(variants.map((v) => v.color).filter(Boolean))], [variants]);
  const [size, setSize] = useState('');
  const [color, setColor] = useState(colors[0] || '');
  const add = useCartStore((s) => s.add);

  useEffect(() => { setSize(sizes.length === 1 ? sizes[0] : ''); setColor(colors[0] || ''); }, [product.id]); // eslint-disable-line

  const match = variants.find((v) => (!sizes.length || v.size === size) && (!colors.length || v.color === color));
  const sizeStock = (s) => variants.filter((v) => v.size === s && (!colors.length || v.color === color)).reduce((n, v) => n + v.stock, 0);

  const status = !match ? (sizes.length && !size ? 'Select a size' : 'Unavailable')
    : match.stock <= 0 ? 'Sold out'
    : match.stock <= (product.low_stock_threshold ?? 3) ? `Only ${match.stock} left`
    : 'In stock';

  const canAdd = match && match.stock > 0;
  const first = [...(product.product_images ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0];

  const onAdd = () => {
    if (!canAdd) return toast('Please choose an available size.');
    add({
      productId: product.id, variantId: match.id, name: product.name, slug: product.slug,
      size: match.size, color: match.color, price: variantPrice(product, match),
      image: first?.image_url, stock: match.stock, qty: 1,
    });
  };

  return (
    <div className="space-y-6">
      {colors.length > 0 && (
        <div>
          <p className="eyebrow mb-2">Color <span className="ml-2 normal-case tracking-normal text-navy-800/60">{color}</span></p>
          <div className="flex flex-wrap gap-2">
            {colors.map((c) => (
              <button key={c} onClick={() => setColor(c)} aria-pressed={color === c} className={`rounded-pill border px-4 py-1.5 text-xs ${color === c ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-800/20'}`}>{c}</button>
            ))}
          </div>
        </div>
      )}
      {sizes.length > 0 && (
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="eyebrow">Size</p>
            {onSizeGuide && <button className="text-xs text-brand-blue underline" onClick={onSizeGuide}>Size guide</button>}
          </div>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => (
              <button key={s} disabled={sizeStock(s) <= 0} onClick={() => setSize(s)} aria-pressed={size === s}
                className={`min-w-12 rounded-pill border px-4 py-2 text-xs transition ${size === s ? 'border-navy-800 bg-navy-800 text-white' : 'border-navy-800/20'} disabled:cursor-not-allowed disabled:text-navy-800/30 disabled:line-through`}>{s}</button>
            ))}
          </div>
        </div>
      )}
      <p className="text-sm">
        <span className="font-semibold">{formatPrice(variantPrice(product, match))}</span>
        <span className={`ml-3 text-xs ${canAdd ? 'text-green-700' : 'text-navy-800/50'}`}>{status}</span>
      </p>
      <button className="btn-primary w-full" disabled={!canAdd} onClick={onAdd}>{canAdd ? 'Add to bag' : status}</button>
    </div>
  );
}
