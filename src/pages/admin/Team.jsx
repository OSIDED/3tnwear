import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient.js';
import { useAdminList } from '../../hooks/useAdmin.js';
import { useAuthStore } from '../../store/authStore.js';
import { toast, confirmDialog } from '../../store/uiStore.js';

// Owner only. Role and disable changes go through the admin-actions function (service role,
// re-checks owner + TOTP session, writes the audit log).
export default function Team() {
  const qc = useQueryClient();
  const me = useAuthStore((s) => s.session?.user?.id);
  const { data: people = [] } = useAdminList('profiles', { order: 'created_at', asc: true });
  const [inv, setInv] = useState({ email: '', fullName: '', role: 'staff' });

  const call = async (body, ok) => {
    const { data, error } = await supabase.functions.invoke('admin-actions', { body });
    if (error || data?.error) return toast(data?.error || 'Action failed.', { kind: 'error' });
    toast(ok);
    qc.invalidateQueries({ queryKey: ['admin', 'profiles'] });
  };

  const team = people.filter((p) => p.role !== 'customer');
  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="text-2xl font-extrabold uppercase">Team and roles</h1>

      <form className="grid gap-3 rounded-card bg-white p-6 sm:grid-cols-4" onSubmit={async (e) => { e.preventDefault(); await call({ action: 'invite_staff', ...inv }, 'Invite sent'); setInv({ email: '', fullName: '', role: 'staff' }); }}>
        <input className="field sm:col-span-2" type="email" required placeholder="Email to invite" value={inv.email} onChange={(e) => setInv({ ...inv, email: e.target.value })} />
        <input className="field" placeholder="Full name" value={inv.fullName} onChange={(e) => setInv({ ...inv, fullName: e.target.value })} />
        <select className="field" value={inv.role} onChange={(e) => setInv({ ...inv, role: e.target.value })}><option value="staff">Staff (orders, inventory, messages)</option><option value="admin">Admin</option></select>
        <button className="btn-primary !py-2 sm:col-span-4">Send invite</button>
        <p className="text-[11px] text-navy-800/50 sm:col-span-4">There is no public admin sign-up. Invited people set a password and must enrol two-factor authentication at first sign-in.</p>
      </form>

      <div className="overflow-x-auto rounded-card bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs uppercase tracking-widest text-navy-800/50"><tr><th className="px-5 py-3">Name</th><th>Role</th><th>Status</th><th /></tr></thead>
          <tbody>
            {team.map((p) => {
              const locked = p.role === 'owner' || p.id === me;
              return (
                <tr key={p.id} className="border-t border-navy-800/5">
                  <td className="px-5 py-3">{p.full_name || p.id.slice(0, 8)} {p.id === me && <span className="text-xs text-navy-800/50">(you)</span>}</td>
                  <td><select disabled={locked} className="field !w-28 !py-1.5 capitalize" value={p.role} onChange={(e) => call({ action: 'set_role', userId: p.id, role: e.target.value }, 'Role updated')}>{['staff', 'admin', ...(p.role === 'owner' ? ['owner'] : [])].map((r) => <option key={r}>{r}</option>)}</select></td>
                  <td>{p.disabled ? <span className="text-red-600">Disabled</span> : 'Active'}</td>
                  <td className="px-5 text-right">{!locked && <button className="text-xs underline" onClick={async () => (await confirmDialog(p.disabled ? 'Re-enable this account?' : 'Disable this account? They are signed out and cannot sign in.', { confirmLabel: p.disabled ? 'Enable' : 'Disable' })) && call({ action: 'set_disabled', userId: p.id, disabled: !p.disabled }, p.disabled ? 'Enabled' : 'Disabled')}>{p.disabled ? 'Enable' : 'Disable'}</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
