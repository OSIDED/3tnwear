import { useAdminList } from '../../hooks/useAdmin.js';
import { adminDelete, adminUpdate } from '../../lib/adminApi.js';
import { confirmDialog } from '../../store/uiStore.js';

export default function Reviews() {
  const { data = [] } = useAdminList('reviews');
  return (
    <div>
      <h1 className="text-2xl font-extrabold uppercase">Reviews</h1>
      <p className="mt-2 text-sm text-navy-800/60">Approved reviews appear on product pages. Hidden reviews never show.</p>
      <ul className="mt-6 space-y-3">
        {data.map((r) => (
          <li key={r.id} className="rounded-card bg-white p-5 text-sm">
            <p><strong>{'★'.repeat(r.rating)}</strong> {r.author_name}</p>
            <p className="mt-1 text-navy-800/70">{r.body}</p>
            <div className="mt-3 flex gap-3 text-xs">
              <button className="font-semibold text-brand-blue" onClick={() => adminUpdate('reviews', r.id, { approved: !r.approved })}>{r.approved ? 'Hide' : 'Approve'}</button>
              <button className="text-red-600" onClick={async () => (await confirmDialog('Delete this review?')) && adminDelete('reviews', r.id)}>Delete</button>
              <span className="ml-auto text-navy-800/50">{r.approved ? 'Visible' : 'Hidden'}</span>
            </div>
          </li>
        ))}
        {data.length === 0 && <p className="text-sm text-navy-800/50">No reviews yet.</p>}
      </ul>
    </div>
  );
}
