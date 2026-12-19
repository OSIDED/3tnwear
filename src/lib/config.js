// Admin lives at a configurable path (default /admin). Never linked publicly.
export const ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH || '/admin').replace(/\/$/, '');
export const SITE_URL = import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '');
export const PAYSTACK_PUBLIC_KEY = import.meta.env.VITE_PAYSTACK_PUBLIC_KEY || '';
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY || '';
export const INACTIVITY_MS = 30 * 60 * 1000;
