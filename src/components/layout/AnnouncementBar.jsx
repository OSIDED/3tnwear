import { useState } from 'react';
import { X } from 'lucide-react';
import { useSettings } from '../../hooks/useData.js';

// Editable in admin (site_settings.announcement).
export default function AnnouncementBar() {
  const { data } = useSettings();
  const a = data?.announcement;
  const [hidden, setHidden] = useState(() => {
    try { return sessionStorage.getItem('3tn-announce') === 'x'; } catch { return false; }
  });
  if (hidden || !a?.enabled || !a?.text) return null;

  const dismiss = () => {
    try { sessionStorage.setItem('3tn-announce', 'x'); } catch { /* ignore */ }
    setHidden(true);
  };
  return (
    <div className="relative bg-navy-900 px-10 py-2 text-center text-[11px] font-medium uppercase tracking-[0.2em] text-brand-gold">
      {a.text}
      <button onClick={dismiss} aria-label="Dismiss announcement" className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-white"><X size={14} /></button>
    </div>
  );
}
