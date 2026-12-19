import { supabase } from './supabaseClient.js';
import { logAction } from './audit.js';
import { toast } from '../store/uiStore.js';
import { queryClient } from './queryClient.js';

// Every admin write goes through these helpers: it hits Supabase (RLS enforces
// the role), writes an audit_log row, refreshes the cache and offers Undo.

const refresh = (table) => {
  queryClient.invalidateQueries({ queryKey: ['admin', table] });
  queryClient.invalidateQueries({ queryKey: [table] });
  queryClient.invalidateQueries({ queryKey: ['products'] });
  queryClient.invalidateQueries({ queryKey: ['animation'] });
};

export async function adminList(table, { order = 'created_at', asc = false, select = '*', filter } = {}) {
  let q = supabase.from(table).select(select).order(order, { ascending: asc });
  if (filter) q = filter(q);
  const { data, error } = await q;
  if (error) throw error;
  return data ?? [];
}

export async function adminCreate(table, row, { silent = false } = {}) {
  const { data, error } = await supabase.from(table).insert(row).select().single();
  if (error) { toast('Could not save. Please check the fields.', { kind: 'error' }); throw error; }
  await logAction('create', table, data.id, null, sanitizeLog(table, data));
  refresh(table);
  if (!silent) toast('Created', { undo: () => adminDelete(table, data.id, { silent: true, noUndo: true }) });
  return data;
}

export async function adminUpdate(table, id, patch, { pk = 'id', silent = false } = {}) {
  const { data: old } = await supabase.from(table).select('*').eq(pk, id).maybeSingle();
  const { data, error } = await supabase.from(table).update(patch).eq(pk, id).select().single();
  if (error) { toast('Could not save. Please check the fields.', { kind: 'error' }); throw error; }
  await logAction('update', table, id, sanitizeLog(table, old), sanitizeLog(table, data));
  refresh(table);
  if (!silent && old) {
    const restore = Object.fromEntries(Object.keys(patch).map((k) => [k, old[k]]));
    toast('Saved', { undo: () => adminUpdate(table, id, restore, { pk, silent: true }) });
  }
  return data;
}

export async function adminUpsert(table, row, onConflict) {
  const { data, error } = await supabase.from(table).upsert(row, { onConflict }).select().single();
  if (error) { toast('Could not save.', { kind: 'error' }); throw error; }
  await logAction('upsert', table, data?.id ?? data?.key ?? data?.token, null, sanitizeLog(table, data));
  refresh(table);
  return data;
}

export async function adminDelete(table, id, { pk = 'id', silent = false, noUndo = false } = {}) {
  const { data: old } = await supabase.from(table).select('*').eq(pk, id).maybeSingle();
  const { error } = await supabase.from(table).delete().eq(pk, id);
  if (error) { toast('Could not delete.', { kind: 'error' }); throw error; }
  await logAction('delete', table, id, sanitizeLog(table, old), null);
  refresh(table);
  if (!silent) {
    toast('Deleted', { undo: noUndo || !old ? undefined : () => adminCreate(table, old, { silent: true }) });
  }
}

// Keep PII and secrets out of the audit log.
function sanitizeLog(table, row) {
  if (!row) return row;
  if (['customers', 'contact_messages', 'newsletter_subscribers', 'orders', 'profiles', 'addresses'].includes(table)) {
    return { id: row.id, ...(row.status ? { status: row.status } : {}), ...(row.role ? { role: row.role } : {}) };
  }
  return row;
}
