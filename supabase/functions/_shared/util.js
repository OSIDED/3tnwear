import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

// SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are injected into every Edge Function by Supabase.
export const adminClient = () =>
  createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false },
  });

// CORS is restricted to the production domain(s): SITE_URL, or ALLOWED_ORIGINS (comma separated).
export function corsHeaders(req) {
  const list = (Deno.env.get('ALLOWED_ORIGINS') || Deno.env.get('SITE_URL') || '')
    .split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean);
  const origin = req.headers.get('origin');
  return {
    'Access-Control-Allow-Origin': origin && list.includes(origin) ? origin : list[0] || '',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

export const preflight = (req) => (req.method === 'OPTIONS' ? new Response('ok', { headers: corsHeaders(req) }) : null);

export const json = (req, body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders(req), 'Content-Type': 'application/json' } });

export const clientIp = (req) =>
  (req.headers.get('x-forwarded-for') || req.headers.get('cf-connecting-ip') || 'unknown').split(',')[0].trim();

const sha256 = async (s) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))]
    .map((b) => b.toString(16).padStart(2, '0')).join('');

// Per-IP rate limit. The key stores a hash of the IP, never the raw address.
export async function rateLimit(db, req, bucket, max, windowSeconds) {
  const key = `${bucket}:${(await sha256(clientIp(req))).slice(0, 32)}`;
  const { data, error } = await db.rpc('check_rate_limit', { p_key: key, p_max: max, p_window_seconds: windowSeconds });
  if (error) return true; // fail open on infrastructure errors, never block customers on our own fault
  return data === true;
}

// Cloudflare Turnstile. Enforced only when TURNSTILE_SECRET_KEY is set.
export async function verifyTurnstile(token, req) {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY');
  if (!secret) return true;
  if (!token) return false;
  const body = new URLSearchParams({ secret, response: token, remoteip: clientIp(req) });
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
  const d = await r.json().catch(() => ({}));
  return d.success === true;
}

const bearer = (req) => (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');

// Returns the signed-in user (or null for anon-key calls).
export async function getUser(db, req) {
  const token = bearer(req);
  if (!token) return null;
  const { data, error } = await db.auth.getUser(token);
  return error ? null : data.user;
}

// For admin functions: signed-in, enabled staff role, and TOTP-verified session (aal2).
export async function getStaff(db, req) {
  const user = await getUser(db, req);
  if (!user) return null;
  try {
    const payload = JSON.parse(atob(bearer(req).split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (payload.aal !== 'aal2') return null;
  } catch { return null; }
  const { data: p } = await db.from('profiles').select('role,disabled,full_name').eq('id', user.id).maybeSingle();
  if (!p || p.disabled || !['staff', 'admin', 'owner'].includes(p.role)) return null;
  return { id: user.id, email: user.email, role: p.role, name: p.full_name || user.email };
}

export async function audit(db, req, userId, action, table, recordId, oldData, newData) {
  await db.from('audit_log').insert({
    user_id: userId, action, table_name: table, record_id: recordId ? String(recordId) : null,
    old_data: oldData ?? null, new_data: newData ?? null, ip: clientIp(req),
  });
}
