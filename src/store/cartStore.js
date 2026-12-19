import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Cart lives in localStorage. Prices here are for display only: the
// create-checkout Edge Function re-reads real prices from the database.
const keyOf = (i) => `${i.productId}:${i.variantId}`;

export const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      promoCode: '',
      open: () => set({ isOpen: true }),
      close: () => set({ isOpen: false }),
      setPromo: (promoCode) => set({ promoCode }),
      add(item) {
        const items = [...get().items];
        const i = items.findIndex((x) => keyOf(x) === keyOf(item));
        const max = item.stock ?? 99;
        if (i >= 0) items[i] = { ...items[i], qty: Math.min(items[i].qty + (item.qty || 1), max) };
        else items.push({ ...item, qty: Math.min(item.qty || 1, max) });
        set({ items, isOpen: true });
      },
      setQty(productId, variantId, qty) {
        const items = get()
          .items.map((x) =>
            keyOf(x) === `${productId}:${variantId}` ? { ...x, qty: Math.min(qty, x.stock ?? 99) } : x
          )
          .filter((x) => x.qty > 0);
        set({ items });
      },
      remove(productId, variantId) {
        set({ items: get().items.filter((x) => keyOf(x) !== `${productId}:${variantId}`) });
      },
      clear: () => set({ items: [], promoCode: '' }),
      count: () => get().items.reduce((n, x) => n + x.qty, 0),
      subtotal: () => get().items.reduce((n, x) => n + x.qty * x.price, 0),
    }),
    { name: '3tn-cart', partialize: (s) => ({ items: s.items, promoCode: s.promoCode }) }
  )
);
