import { createClient } from '@supabase/supabase-js';

// Only the URL and anon key live in the browser. Writes to orders, payments
// and stock are done by Edge Functions with the service role key.
const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabaseConfigured = Boolean(url && anonKey);

export const supabase = supabaseConfigured
  ? createClient(url, anonKey, { auth: { persistSession: true, autoRefreshToken: true } })
  : null;
