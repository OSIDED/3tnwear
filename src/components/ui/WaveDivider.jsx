// Wavy divider placed at the bottom of a section. `color` is the NEXT section's fill.
export default function WaveDivider({ color = 'var(--navy-800)', flip = false, className = '' }) {
  return (
    <svg viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden="true" className={`block h-10 w-full sm:h-16 ${flip ? 'rotate-180' : ''} ${className}`}>
      <path fill={color} d="M0,40 C240,90 480,0 720,40 C960,80 1200,10 1440,45 L1440,80 L0,80 Z" />
    </svg>
  );
}
