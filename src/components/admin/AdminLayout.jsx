import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  LayoutDashboard, ShoppingCart, Shirt, Tags, Boxes, Users, Percent, Truck, Sparkles, PenSquare,
  Images, Mail, Star, Settings, UserCog, ScrollText, Menu, LogOut, Search,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore.js';
import { ADMIN_PATH } from '../../lib/config.js';
import { logAction } from '../../lib/audit.js';

// roles: which roles may see the item (staff are limited to orders + inventory + messages).
const NAV = [
  { to: '', label: 'Dashboard', icon: LayoutDashboard, end: true, roles: ['admin', 'owner'] },
  { to: 'orders', label: 'Orders', icon: ShoppingCart },
  { to: 'products', label: 'Products', icon: Shirt, roles: ['admin', 'owner'] },
  { to: 'categories', label: 'Categories & Collections', icon: Tags, roles: ['admin', 'owner'] },
  { to: 'inventory', label: 'Inventory', icon: Boxes },
  { to: 'customers', label: 'Customers', icon: Users, roles: ['admin', 'owner'] },
  { to: 'discounts', label: 'Discounts', icon: Percent, roles: ['admin', 'owner'] },
  { to: 'delivery', label: 'Delivery', icon: Truck, roles: ['admin', 'owner'] },
  { to: 'animation', label: 'Animation', icon: Sparkles, roles: ['admin', 'owner'] },
  { to: 'editor', label: 'Website Editor', icon: PenSquare, roles: ['admin', 'owner'] },
  { to: 'media', label: 'Media Library', icon: Images, roles: ['admin', 'owner'] },
  { to: 'messages', label: 'Messages', icon: Mail },
  { to: 'reviews', label: 'Reviews', icon: Star, roles: ['admin', 'owner'] },
  { to: 'settings', label: 'Settings', icon: Settings, roles: ['admin', 'owner'] },
  { to: 'team', label: 'Team & Roles', icon: UserCog, roles: ['owner'] },
  { to: 'activity', label: 'Activity Log', icon: ScrollText, roles: ['admin', 'owner'] },
];

export default function AdminLayout() {
  const { profile, session, signOut } = useAuthStore();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const items = NAV.filter((n) => !n.roles || n.roles.includes(profile?.role));

  return (
    <div className="flex min-h-screen bg-offwhite text-navy-800">
      <Helmet><title>Admin</title><meta name="robots" content="noindex,nofollow" /></Helmet>

      <aside className={`fixed inset-y-0 left-0 z-50 w-64 transform overflow-y-auto bg-navy-900 p-5 text-muted transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <p className="font-display text-2xl font-extrabold tracking-[0.18em] text-white">3TN</p>
        <p className="eyebrow mb-6 text-brand-gold">Admin</p>
        <nav className="space-y-1" aria-label="Admin">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={label} to={`${ADMIN_PATH}/${to}`} end={end} onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${isActive ? 'bg-brand-blue text-white' : 'hover:bg-navy-700 hover:text-white'}`}>
              <Icon size={16} /> {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      {open && <button aria-label="Close menu" className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-navy-800/10 bg-white px-4 py-3">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Open menu"><Menu /></button>
          <form className="relative max-w-md flex-1" onSubmit={(e) => { e.preventDefault(); nav(`${ADMIN_PATH}/orders?q=${encodeURIComponent(q)}`); }}>
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input className="field !rounded-pill !py-2 pl-9" placeholder="Search orders by number, name or email" value={q} onChange={(e) => setQ(e.target.value)} />
          </form>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden sm:block">{profile?.full_name || session?.user?.email} <span className="text-xs text-navy-800/50">({profile?.role})</span></span>
            <button onClick={async () => { await logAction('logout', 'auth', null); await signOut(); nav(`${ADMIN_PATH}/login`); }} aria-label="Sign out" className="rounded-full p-2 hover:bg-offwhite"><LogOut size={18} /></button>
          </div>
        </header>
        <main className="flex-1 p-4 sm:p-8"><Outlet /></main>
      </div>
    </div>
  );
}
