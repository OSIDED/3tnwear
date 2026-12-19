import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { supabase } from '../lib/supabaseClient.js';
import { useAuthStore } from './authStore.js';

// Guests: localStorage. Signed-in customers: also mirrored to the wishlists table.
export const useWishlistStore = create(
  persist(
    (set, get) => ({
      ids: [],
      has: (id) => get().ids.includes(id),
      async toggle(id) {
        const on = get().ids.includes(id);
        set({ ids: on ? get().ids.filter((x) => x !== id) : [...get().ids, id] });
        const uid = useAuthStore.getState().session?.user?.id;
        if (!uid || !supabase) return;
        if (on) await supabase.from('wishlists').delete().eq('user_id', uid).eq('product_id', id);
        else await supabase.from('wishlists').insert({ user_id: uid, product_id: id });
      },
    }),
    { name: '3tn-wishlist' }
  )
);
