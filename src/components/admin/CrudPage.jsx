import { useState } from 'react';
import { Pencil, Plus, Trash2, Download } from 'lucide-react';
import { useAdminList } from '../../hooks/useAdmin.js';
import { adminCreate, adminDelete, adminUpdate } from '../../lib/adminApi.js';
import { confirmDialog } from '../../store/uiStore.js';
import { downloadCsv } from '../../lib/csv.js';
import ImageUpload from './ImageUpload.jsx';
import RichTextEditor from './RichTextEditor.jsx';

// Generic admin list + modal editor, configured per table. Used by most admin pages.
// fields: [{ key, label, type: text|number|textarea|rich|checkbox|select|image|datetime|tags|json, options, bucket, required }]
export default function CrudPage({ title, table, columns, fields, defaults = {}, order = 'created_at', asc = false, readOnly, canDelete = true, exportName, transform, hint }) {
  const { data = [], isLoading } = useAdminList(table, { order, asc });
  const [editing, setEditing] = useState(null);

  const open = (row) => setEditing({ ...defaults, ...row, __new: !row });
  const set = (k, v) => setEditing((e) => ({ ...e, [k]: v }));

  async function save(e) {
    e.preventDefault();
    const { __new, id, created_at, updated_at, ...rest } = editing; // eslint-disable-line
    let payload = Object.fromEntries(fields.map((f) => {
      let v = rest[f.key];
      if (f.type === 'number') v = v === '' || v == null ? null : Number(v);
      if (f.type === 'tags') v = Array.isArray(v) ? v : String(v || '').split(',').map((s) => s.trim()).filter(Boolean);
      if (f.type === 'json') { try { v = typeof v === 'string' ? JSON.parse(v) : v; } catch { v = {}; } }
      if (f.type === 'datetime') v = v ? new Date(v).toISOString() : null;
      if (v === '' && f.type !== 'checkbox') v = null;
      return [f.key, v];
    }));
    if (transform) payload = transform(payload);
    if (__new) await adminCreate(table, payload);
    else await adminUpdate(table, id, payload);
    setEditing(null);
  }

  async function del(row) {
    if (await confirmDialog('Delete this item? You can undo right after.')) await adminDelete(table, row.id);
  }

  const dt = (v) => (v ? new Date(v).toISOString().slice(0, 16) : '');

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold uppercase">{title}</h1>
        <div className="flex gap-2">
          {exportName && <button className="btn-outline !py-2 text-navy-800" onClick={() => downloadCsv(`${exportName}.csv`, data)}><Download size={14} /> CSV</button>}
          {!readOnly && <button className="btn-primary !py-2" onClick={() => open(null)}><Plus size={14} /> New</button>}
        </div>
      </div>
      {hint && <p className="mt-2 text-sm text-navy-800/60">{hint}</p>}

      <div className="mt-6 overflow-x-auto rounded-card bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-widest text-navy-800/50"><tr>{columns.map((c) => <th key={c.key} className="px-5 py-3">{c.label}</th>)}<th /></tr></thead>
          <tbody>
            {isLoading && <tr><td className="p-5" colSpan={columns.length + 1}>Loading…</td></tr>}
            {!isLoading && data.length === 0 && <tr><td className="p-5 text-navy-800/50" colSpan={columns.length + 1}>Nothing here yet.</td></tr>}
            {data.map((r) => (
              <tr key={r.id} className="border-t border-navy-800/5">
                {columns.map((c) => <td key={c.key} className="px-5 py-3">{c.render ? c.render(r[c.key], r) : String(r[c.key] ?? '')}</td>)}
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  {!readOnly && <button aria-label="Edit" className="mr-3" onClick={() => open(r)}><Pencil size={15} /></button>}
                  {canDelete && <button aria-label="Delete" className="text-red-600" onClick={() => del(r)}><Trash2 size={15} /></button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {editing && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto bg-navy-900/60 p-4" role="dialog" aria-modal="true">
          <form onSubmit={save} className="my-8 w-full max-w-lg space-y-4 rounded-card bg-white p-7">
            <h2 className="font-extrabold uppercase">{editing.__new ? 'New' : 'Edit'} {title}</h2>
            {fields.map((f) => (
              <label key={f.key} className="block text-xs font-medium">
                {f.label}
                {f.type === 'textarea' && <textarea className="field mt-1" rows={3} value={editing[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} required={f.required} />}
                {f.type === 'rich' && <div className="mt-1"><RichTextEditor value={editing[f.key]} onChange={(v) => set(f.key, v)} /></div>}
                {f.type === 'checkbox' && <input type="checkbox" className="ml-3" checked={!!editing[f.key]} onChange={(e) => set(f.key, e.target.checked)} />}
                {f.type === 'select' && <select className="field mt-1" value={editing[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)}>{f.options.map((o) => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}</select>}
                {f.type === 'image' && <div className="mt-1"><ImageUpload value={editing[f.key]} bucket={f.bucket || 'site-media'} onChange={(v) => set(f.key, v)} /></div>}
                {f.type === 'datetime' && <input type="datetime-local" className="field mt-1" value={dt(editing[f.key])} onChange={(e) => set(f.key, e.target.value)} />}
                {f.type === 'tags' && <input className="field mt-1" placeholder="comma, separated" value={Array.isArray(editing[f.key]) ? editing[f.key].join(', ') : editing[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} />}
                {f.type === 'json' && <textarea className="field mt-1 font-mono" rows={5} value={typeof editing[f.key] === 'string' ? editing[f.key] : JSON.stringify(editing[f.key] ?? {}, null, 2)} onChange={(e) => set(f.key, e.target.value)} />}
                {['text', 'number', undefined].includes(f.type) && <input className="field mt-1" type={f.type === 'number' ? 'number' : 'text'} step="any" value={editing[f.key] ?? ''} onChange={(e) => set(f.key, e.target.value)} required={f.required} />}
              </label>
            ))}
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className="btn-outline !py-2 text-navy-800" onClick={() => setEditing(null)}>Cancel</button>
              <button className="btn-primary !py-2">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export const Yes = (v) => (v ? '✓' : '—');
export const slugify = (s) => String(s || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
