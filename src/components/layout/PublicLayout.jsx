import { lazy, Suspense, useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import AnnouncementBar from "./AnnouncementBar.jsx";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import ComingSoon from "./ComingSoon.jsx";
import MusicPlayer from "./MusicPlayer.jsx";
import Analytics from "./Analytics.jsx";
// The animated background (and GSAP) loads after the page is usable, not before.
const LivingBackground = lazy(
  () => import("../animation/LivingBackground.jsx"),
);
import CartDrawer from "../shop/CartDrawer.jsx";
import { useSettings } from "../../hooks/useData.js";
import { useAuthStore } from "../../store/authStore.js";
import { supabaseConfigured } from "../../lib/supabaseClient.js";

export default function PublicLayout() {
  const { data: s } = useSettings();
  const staff = useAuthStore((st) => st.isStaff());
  const [bg, setBg] = useState(false);
  useEffect(() => {
    const go = () => setBg(true);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(go, { timeout: 2500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(go, 1200);
    return () => clearTimeout(t);
  }, []);

  // Maintenance mode: visitors see Coming Soon; signed-in staff can still preview the site.
  if (s?.maintenance?.enabled && !staff) return <ComingSoon />;

  return (
    <div className="flex min-h-screen flex-col">
      {bg && (
        <Suspense fallback={null}>
          <LivingBackground />
        </Suspense>
      )}
      {!supabaseConfigured && (
        <div className="bg-brand-gold px-4 py-2 text-center text-xs font-semibold text-navy-900">
          Supabase is not configured yet. Add your keys to .env (see README).
        </div>
      )}
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      <MusicPlayer />
      <Analytics />
    </div>
  );
}
