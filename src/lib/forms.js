import { supabase } from './supabaseClient.js';

// Contact and newsletter go through the `public-forms` Edge Function so that
// rate limiting (per IP) and Turnstile checks happen on the server.
export async function submitPublicForm(kind, values, captchaToken) {
  if (!supabase) return { ok: false, error: 'The site is not connected yet.' };
  const { data, error } = await supabase.functions.invoke('public-forms', {
    body: { kind, ...values, captchaToken },
  });
  if (error || data?.error) return { ok: false, error: data?.error || 'Something went wrong. Please try again.' };
  return { ok: true };
}
