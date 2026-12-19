import { useSettings } from '../../hooks/useData.js';

// Shown to visitors when maintenance mode is on (Settings > Maintenance).
export default function ComingSoon() {
  const { data } = useSettings();
  const name = data?.brand?.name || '3TN';
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-navy-800 px-5 text-center text-white">
      <p className="eyebrow text-brand-gold">Coming soon</p>
      <h1 className="mt-4 font-display text-7xl font-extrabold tracking-[0.12em] sm:text-9xl">{name}</h1>
      <p className="mt-6 max-w-md text-muted">{data?.maintenance?.message || 'We are preparing something special. Please check back shortly.'}</p>
    </div>
  );
}
