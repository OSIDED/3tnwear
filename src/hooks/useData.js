import { useQuery } from '@tanstack/react-query';
import * as q from '../lib/queries.js';

// Query keys start with the table name so realtime can invalidate them (lib/realtime.js).
export const useProducts = () => useQuery({ queryKey: ['products', 'list'], queryFn: q.fetchProducts });
export const useProduct = (slug) => useQuery({ queryKey: ['products', 'one', slug], queryFn: () => q.fetchProduct(slug), enabled: !!slug });
export const useCategories = () => useQuery({ queryKey: ['categories'], queryFn: q.fetchCategories });
export const useCollections = () => useQuery({ queryKey: ['collections'], queryFn: q.fetchCollections });
export const usePage = (slug) => useQuery({ queryKey: ['pages', slug], queryFn: () => q.fetchPage(slug), enabled: !!slug });
export const useSettings = () => useQuery({ queryKey: ['site_settings'], queryFn: q.fetchSettings });
export const useNav = () => useQuery({ queryKey: ['nav_items'], queryFn: q.fetchNav });
export const useTheme = () => useQuery({ queryKey: ['theme_settings'], queryFn: q.fetchTheme });
export const useAnimation = () => useQuery({ queryKey: ['animation'], queryFn: q.fetchAnimation });
export const useDeliveryZones = () => useQuery({ queryKey: ['delivery_zones'], queryFn: q.fetchDeliveryZones });
export const useReviews = (id) => useQuery({ queryKey: ['reviews', id], queryFn: () => q.fetchReviews(id), enabled: !!id });
