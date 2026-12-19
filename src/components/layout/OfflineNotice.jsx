import { useEffect, useState } from 'react';

// Graceful message for slow or dropped mobile connections.
export default function OfflineNotice() {
  const [off, setOff] = useState(typeof navigator !== 'undefined' && !navigator.onLine);
  useEffect(() => {
    const on = () => setOff(false);
    const offf = () => setOff(true);
    window.addEventListener('online', on);
    window.addEventListener('offline', offf);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', offf); };
  }, []);
  if (!off) return null;
  return <div role="status" className="fixed inset-x-0 top-0 z-[120] bg-brand-gold py-2 text-center text-xs font-semibold text-navy-900">You are offline. Some content may not load until you reconnect.</div>;
}
