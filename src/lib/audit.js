import { supabase } from './supabaseClient.js';
import { useAuthStore } from '../store/authStore.js';

// Append to audit_log (RLS: staff may insert rows for themselves only).
// Never pass secrets or personal data in old/new payloads.
export async function logAction(action, tableName, recordId, oldData = null, newData = null) {
  const uid = useAuthStore.getState().session?.user?.id;
  if (!supabase || !uid) return;
  const { error } = await supabase.from('audit_log').insert({
    user_id: uid,
    action,
    table_name: tableName,
    record_id: recordId ? String(recordId) : null,
    old_data: oldData,
    new_data: newData,
  });
  if (error) console.error('audit failed'); // generic message only
}
