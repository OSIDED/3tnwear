import { useEffect, useRef } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore.js';
import { ADMIN_PATH, INACTIVITY_MS } from '../../lib/config.js';

// Client-side guard (for UX only). Real protection is RLS + role checks in Postgres.
// Requires: signed in, staff role, TOTP verified (aal2). Auto sign-out after 30 min idle.
export default function AdminGuard({ roles }) {
  const { ready, session, aal, profile, isStaff, signOut } = useAuthStore();
  const timer = useRef();

  useEffect(() => {
    if (!session) return undefined;
    const reset = () => {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => signOut(), INACTIVITY_MS);
    };
    const events = ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'];
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();
    return () => {
      clearTimeout(timer.current);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [session, signOut]);

  if (!ready) return <div className="min-h-screen bg-navy-900" aria-busy="true" />;
  if (!session || !isStaff() || aal !== 'aal2') return <Navigate to={`${ADMIN_PATH}/login`} replace />;
  if (roles && !roles.includes(profile.role)) return <Navigate to={`${ADMIN_PATH}/orders`} replace />;
  return <Outlet />;
}
