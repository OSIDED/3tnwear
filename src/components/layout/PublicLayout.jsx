import { Outlet } from "react-router-dom";
import AnnouncementBar from "./AnnouncementBar.jsx";
import Navbar from "./Navbar.jsx";
import Footer from "./Footer.jsx";
import ComingSoon from "./ComingSoon.jsx";
import MusicPlayer from "./MusicPlayer.jsx";
import Analytics from "./Analytics.jsx";
import LivingBackground from "../animation/LivingBackground.jsx";
import CartDrawer from "../shop/CartDrawer.jsx";
import { useSettings } from "../../hooks/useData.js";
import { useAuthStore } from "../../store/authStore.js";
import { supabaseConfigured } from "../../lib/supabaseClient.js";

export default function PublicLayout() {
  const { data: s } = useSettings();
  const staff = useAuthStore((st) => st.isStaff());

  // Maintenance mode: visitors see Coming Soon; signed-in staff can still preview the site.
  if (s?.maintenance?.enabled && !staff) return <ComingSoon />;

  return (
    <div className="flex min-h-screen flex-col">
      <LivingBackground />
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
