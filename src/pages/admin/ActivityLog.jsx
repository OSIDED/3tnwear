import { Fragment, useState } from 'react';
import { useAdminList } from '../../hooks/useAdmin.js';

export default function ActivityLog() {
  const { data = [] } = useAdminList('audit_log', { order: 'created_at' });
  const { data: people = [] } = useAdminList('profiles', { order: 'created_at' });
  const [open, setOpen] = useState(null);
  const who = (id) => people.find((p) => p.id === id)?.full_name || (id ? id.slice(0, 8) : 'system');
  return (
    <div>
      <h1 className="text-2xl font-extrabold uppercase">Activity log</h1>
      <p className="mt-2 text-sm text-navy-800/60">Every admin create, update and delete, plus logins and role changes. Append-only.</p>
      <div className="mt-6 overflow-x-auto rounded-card bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-widest text-navy-800/50"><tr><th className="px-5 py-3">When</th><th>Who</th><th>Action</th><th>Table</th><th /></tr></thead>
          <tbody>
            {data.slice(0, 300).map((r) => (
              <Fragment key={r.id}>
                <tr className="border-t border-navy-800/5">
                  <td className="px-5 py-3 whitespace-nowrap">{new Date(r.created_at).toLocaleString()}</td><td>{who(r.user_id)}</td><td>{r.action}</td><td>{r.table_name}</td>
                  <td>{(r.old_data || r.new_data) && <button className="text-xs text-brand-blue" onClick={() => setOpen(open === r.id ? null : r.id)}>{open === r.id ? 'Hide' : 'Before / after'}</button>}</td>
                </tr>
                {open === r.id && (
                  <tr><td colSpan={5} className="bg-offwhite px-5 py-3"><div className="grid gap-4 md:grid-cols-2 text-xs"><pre className="overflow-auto whitespace-pre-wrap">Before: {JSON.stringify(r.old_data, null, 2)}</pre><pre className="overflow-auto whitespace-pre-wrap">After: {JSON.stringify(r.new_data, null, 2)}</pre></div></td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
