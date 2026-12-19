import { useState } from 'react';
import CrudPage, { Yes } from '../../components/admin/CrudPage.jsx';
import { useAdminList } from '../../hooks/useAdmin.js';
import { adminUpdate } from '../../lib/adminApi.js';
import { downloadCsv } from '../../lib/csv.js';
import { useAuthStore } from '../../store/authStore.js';

export default function Messages() {
  const isAdmin = useAuthStore((s) => s.isAdmin());
  const { data: messages = [] } = useAdminList('contact_messages');
  const { data: subs = [] } = useAdminList('newsletter_subscribers');
  const [tab, setTab] = useState('messages');
  const [open, setOpen] = useState(null);

  return (
    <div>
      <div className="flex items-center gap-6 text-xs font-semibold uppercase tracking-widest">
        <button className={tab === 'messages' ? 'text-brand-blue' : 'text-navy-800/50'} onClick={() => setTab('messages')}>Messages ({messages.length})</button>
        {isAdmin && <button className={tab === 'subs' ? 'text-brand-blue' : 'text-navy-800/50'} onClick={() => setTab('subs')}>Newsletter ({subs.length})</button>}
      </div>

      {tab === 'messages' && (
        <ul className="mt-6 space-y-3">
          {messages.map((m) => (
            <li key={m.id} className={`rounded-card bg-white p-5 ${m.is_read ? 'opacity-70' : ''}`}>
              <button className="flex w-full justify-between text-left text-sm" onClick={() => { setOpen(open === m.id ? null : m.id); if (!m.is_read && isAdmin) adminUpdate('contact_messages', m.id, { is_read: true }, { silent: true }); }}>
                <span><strong>{m.name}</strong> · {m.email}</span><span className="text-xs text-navy-800/50">{new Date(m.created_at).toLocaleString()}</span>
              </button>
              {open === m.id && <p className="mt-3 whitespace-pre-line text-sm">{m.message}</p>}
            </li>
          ))}
          {messages.length === 0 && <p className="text-sm text-navy-800/50">No messages yet.</p>}
        </ul>
      )}

      {tab === 'subs' && isAdmin && (
        <div className="mt-6">
          <button className="btn-outline mb-4 !py-2 text-navy-800" onClick={() => downloadCsv('subscribers.csv', subs.map((s) => ({ email: s.email, joined: s.created_at })))}>Export CSV</button>
          <ul className="rounded-card bg-white p-5 text-sm">{subs.map((s) => <li key={s.id} className="border-b border-navy-800/5 py-2">{s.email}</li>)}</ul>
        </div>
      )}
    </div>
  );
}
