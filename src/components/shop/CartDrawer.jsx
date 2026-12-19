import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, X } from 'lucide-react';
import { useCartStore } from '../../store/cartStore.js';
import { formatPrice } from '../../lib/format.js';

export function CartLines({ compact }) {
  const { items, setQty, remove } = useCartStore();
  return (
    <ul className="divide-y divide-navy-800/10">
      {items.map((i) => (
        <li key={`${i.productId}:${i.variantId}`} className="flex gap-4 py-4">
          {i.image && <img src={i.image} alt="" className={`${compact ? 'h-24 w-20' : 'h-32 w-24'} rounded-xl object-cover`} />}
          <div className="flex-1 text-sm">
            <Link to={`/product/${i.slug}`} className="font-semibold uppercase tracking-wide">{i.name}</Link>
            <p className="text-xs text-navy-800/60">{[i.size, i.color].filter(Boolean).join(' · ')}</p>
            <p className="mt-1">{formatPrice(i.price)}</p>
            <div className="mt-2 flex items-center gap-3">
              <div className="flex items-center rounded-pill border border-navy-800/15">
                <button className="p-2" aria-label="Decrease" onClick={() => setQty(i.productId, i.variantId, i.qty - 1)}><Minus size={12} /></button>
                <span className="w-6 text-center text-xs">{i.qty}</span>
                <button className="p-2" aria-label="Increase" disabled={i.qty >= (i.stock ?? 99)} onClick={() => setQty(i.productId, i.variantId, i.qty + 1)}><Plus size={12} /></button>
              </div>
              <button className="text-xs text-navy-800/50 underline" onClick={() => remove(i.productId, i.variantId)}>Remove</button>
            </div>
            {i.qty >= (i.stock ?? 99) && <p className="mt-1 text-[11px] text-navy-800/50">Maximum available in stock</p>}
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function CartDrawer() {
  const { items, isOpen, close, subtotal } = useCartStore();
  useEffect(() => {
    if (!isOpen) return undefined;
    const esc = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [isOpen, close]);
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <button className="absolute inset-0 bg-navy-900/50" aria-label="Close bag" onClick={close} />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col bg-white p-6">
        <div className="flex items-center justify-between"><h2 className="font-extrabold uppercase">Your bag</h2><button onClick={close} aria-label="Close"><X /></button></div>
        <div className="mt-4 flex-1 overflow-y-auto">
          {items.length === 0 ? <p className="py-16 text-center text-sm text-navy-800/60">Your bag is empty.</p> : <CartLines compact />}
        </div>
        {items.length > 0 && (
          <div className="border-t border-navy-800/10 pt-4">
            <p className="mb-4 flex justify-between text-sm"><span>Subtotal</span><span className="font-semibold">{formatPrice(subtotal())}</span></p>
            <Link to="/checkout" onClick={close} className="btn-primary w-full">Checkout</Link>
            <Link to="/cart" onClick={close} className="mt-3 block text-center text-xs uppercase tracking-widest text-navy-800/60">View bag</Link>
          </div>
        )}
      </aside>
    </div>
  );
}
