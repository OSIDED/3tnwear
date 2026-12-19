import { Link } from 'react-router-dom';
import { useNav, useSettings } from '../../hooks/useData.js';

export default function Footer() {
  const { data: nav = [] } = useNav();
  const { data: s } = useSettings();
  const footer = nav.filter((n) => n.area === 'footer');
  const header = nav.filter((n) => n.area === 'header');
  const social = Object.entries(s?.social ?? {}).filter(([, u]) => u);
  const contact = s?.contact ?? {};

  return (
    <footer className="bg-navy-900 text-muted">
      <div className="mx-auto grid max-w-7xl gap-6 px-5 py-16 sm:px-8 md:grid-cols-4">
        <div className="md:col-span-1">
          <p className="font-display text-3xl font-extrabold tracking-[0.18em] text-white">{s?.brand?.name || '3TN'}</p>
          <p className="mt-4 max-w-xs text-sm leading-relaxed">{s?.brand?.tagline}</p>
        </div>
        <div className="rounded-card bg-navy-800 p-6">
          <p className="eyebrow text-brand-gold">Explore</p>
          <ul className="mt-4 space-y-3 text-sm">
            {header.map((l) => <li key={l.id}><Link to={l.href} className="transition hover:text-white">{l.label}</Link></li>)}
            <li><Link to="/track" className="transition hover:text-white">Track order</Link></li>
          </ul>
        </div>
        <div className="rounded-card bg-navy-800 p-6">
          <p className="eyebrow text-brand-gold">Help</p>
          <ul className="mt-4 space-y-3 text-sm">
            {footer.map((l) => <li key={l.id}><Link to={l.href} className="transition hover:text-white">{l.label}</Link></li>)}
            <li><Link to="/faq" className="transition hover:text-white">FAQ</Link></li>
          </ul>
        </div>
        <div className="rounded-card bg-navy-800 p-6 text-sm">
          <p className="eyebrow text-brand-gold">Reach us</p>
          <ul className="mt-4 space-y-3">
            {contact.address && <li>{contact.address}</li>}
            {contact.email && <li>{contact.email}</li>}
            {social.map(([k, u]) => <li key={k}><a href={u} target="_blank" rel="noopener noreferrer" className="capitalize transition hover:text-white">{k}</a></li>)}
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10 px-5 py-6 text-center text-xs sm:px-8">
        © {new Date().getFullYear()} {s?.brand?.name || '3TN'}. All rights reserved.
      </div>
    </footer>
  );
}
