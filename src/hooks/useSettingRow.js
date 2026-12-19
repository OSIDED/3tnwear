import { useEffect, useState } from 'react';
import { useAdminList } from './useAdmin.js';
import { adminUpsert } from '../lib/adminApi.js';
import { toast } from '../store/uiStore.js';

// Read/write one site_settings row (jsonb). Private rows (isPublic=false) are never sent to visitors.
export function useSettingRow(key, defaults = {}, isPublic = true) {
  const { data = [] } = useAdminList('site_settings', { order: 'key', asc: true });
  const row = data.find((r) => r.key === key);
  const [value, setValue] = useState({ ...defaults });
  useEffect(() => { if (row) setValue({ ...defaults, ...row.value }); }, [row?.updated_at]); // eslint-disable-line

  const set = (k, v) => setValue((x) => ({ ...x, [k]: v }));
  const save = async () => {
    await adminUpsert('site_settings', { key, value, is_public: isPublic }, 'key');
    toast('Saved. The live site updates immediately.');
  };
  return { value, set, save, setValue };
}
