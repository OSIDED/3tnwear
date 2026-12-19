import { Link } from 'react-router-dom';
import { useCartStore } from '../store/cartStore.js';
import { CartLines } from '../components/shop/CartDrawer.jsx';
import { formatPrice } from '../lib/format.js';
import PageHead from '../components/ui/PageHead.jsx';

export default function Cart() {
  const { items, subtotal, promoCode, setPromo } = useCartStore();
  return (
    <section className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
      <PageHead title="Your bag" />
      <h1 className="section-title">Your <span className="text-brand-blue">Bag</span></h1>
      {items.length === 0 ? (
        <div className="py-20 text-center"><p className="text-navy-800/60">Your bag is empty.</p><Link to="/shop" className="btn-primary mt-8">Continue shopping</Link></div>
      ) : (
        <>
          <div className="mt-8"><CartLines /></div>
          <div className="mt-8 rounded-card border border-navy-800/10 bg-white/80 p-6">
            <label className="block text-xs font-medium">Promo code
              <input className="field mt-1 uppercase" value={promoCode} onChange={(e) => setPromo(e.target.value.toUpperCase())} placeholder="Enter code (applied at checkout)" />
            </label>
            <p className="mt-5 flex justify-between text-sm"><span>Subtotal</span><span className="font-semibold">{formatPrice(subtotal())}</span></p>
            <p className="mt-1 text-xs text-navy-800/50">Delivery and discounts are calculated at checkout.</p>
            <Link to="/checkout" className="btn-primary mt-6 w-full">Checkout</Link>
          </div>
        </>
      )}
    </section>
  );
}
