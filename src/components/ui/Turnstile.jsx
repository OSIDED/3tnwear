import { useEffect, useRef } from 'react';
import { TURNSTILE_SITE_KEY } from '../../lib/config.js';

let scriptPromise;
function loadScript() {
  if (window.turnstile) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve) => {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.async = true;
      s.onload = resolve;
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
}

// Cloudflare Turnstile widget. Renders nothing if no site key is configured.
export default function Turnstile({ onToken }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return undefined;
    let id;
    loadScript().then(() => {
      if (!ref.current || !window.turnstile) return;
      id = window.turnstile.render(ref.current, {
        sitekey: TURNSTILE_SITE_KEY,
        callback: onToken,
        'expired-callback': () => onToken(null),
      });
    });
    return () => { if (id !== undefined && window.turnstile) window.turnstile.remove(id); };
  }, [onToken]);
  if (!TURNSTILE_SITE_KEY) return null;
  return <div ref={ref} className="my-3" />;
}
