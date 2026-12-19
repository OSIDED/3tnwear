import { useEffect, useState } from 'react';
import { useSettings } from '../../hooks/useData.js';

// Loads Google Analytics / Meta Pixel only after the visitor accepts the cookie notice.
// The notice itself appears only when an analytics ID is configured.
export default function Analytics() {
  const { data } = useSettings();
  const ga = data?.analytics?.ga_id;
  const px = data?.analytics?.meta_pixel_id;
  const [consent, setConsent] = useState(() => { try { return localStorage.getItem('3tn-consent'); } catch { return null; } });

  useEffect(() => {
    if (consent !== 'yes') return;
    if (ga && !document.getElementById('ga-s')) {
      const s = document.createElement('script');
      s.id = 'ga-s'; s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga)}`;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function gtag() { window.dataLayer.push(arguments); }; // eslint-disable-line prefer-rest-params
      window.gtag('js', new Date());
      window.gtag('config', ga, { anonymize_ip: true });
    }
    if (px && !window.fbq) {
      const s = document.createElement('script');
      s.async = true; s.src = 'https://connect.facebook.net/en_US/fbevents.js';
      s.onload = () => { window.fbq('init', px); window.fbq('track', 'PageView'); };
      window.fbq = function fbq() { (window.fbq.q = window.fbq.q || []).push(arguments); }; // eslint-disable-line prefer-rest-params
      document.head.appendChild(s);
    }
  }, [consent, ga, px]);

  if ((!ga && !px) || consent) return null;
  const choose = (v) => { try { localStorage.setItem('3tn-consent', v); } catch { /* ignore */ } setConsent(v); };
  return (
    <div role="dialog" aria-label="Cookie notice" className="fixed inset-x-4 bottom-4 z-[80] mx-auto max-w-lg rounded-2xl bg-navy-900 p-5 text-sm text-white shadow-2xl">
      <p>We use analytics cookies to understand how the site is used. See our <a className="underline" href="/privacy">Privacy Policy</a>.</p>
      <div className="mt-4 flex gap-3"><button className="btn-gold !py-2" onClick={() => choose('yes')}>Accept</button><button className="btn-outline !py-2" onClick={() => choose('no')}>Decline</button></div>
    </div>
  );
}
