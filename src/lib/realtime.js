import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from './supabaseClient.js';

// Table -> query key prefixes to invalidate. Admin edits appear on the live site immediately.
const MAP = {
  products: ['products', 'collections'],
  product_images: ['products'],
  product_variants: ['products'],
  collection_products: ['products', 'collections'],
  categories: ['categories', 'products'],
  collections: ['collections'],
  pages: ['pages'],
  page_sections: ['pages'],
  site_settings: ['site_settings'],
  nav_items: ['nav_items'],
  theme_settings: ['theme_settings'],
  animation_images: ['animation'],
  animation_settings: ['animation'],
  delivery_zones: ['delivery_zones'],
  reviews: ['reviews'],
};

export function useRealtimeInvalidation() {
  const qc = useQueryClient();
  useEffect(() => {
    if (!supabase) return undefined;
    let ch = supabase.channel('site-content');
    Object.keys(MAP).forEach((table) => {
      ch = ch.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        MAP[table].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
      });
    });
    ch.subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);
}
