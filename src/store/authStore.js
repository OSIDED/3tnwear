import { create } from 'zustand';
import { supabase } from '../lib/supabaseClient.js';

const STAFF_ROLES = ['staff', 'admin', 'owner'];

export const useAuthStore = create((set, get) => ({
  session: null,
  profile: null,
  aal: null, // 'aal1' = password only, 'aal2' = password + TOTP
  ready: false,

  async init() {
    if (!supabase) return set({ ready: true });
    const { data } = await supabase.auth.getSession();
    await get().load(data.session);
    // setTimeout avoids deadlocks from calling supabase inside this callback.
    supabase.auth.onAuthStateChange((_e, s) => setTimeout(() => get().load(s), 0));
  },

  async load(session) {
    let profile = null;
    let aal = null;
    if (session) {
      const { data } = await supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle();
      profile = data;
      const a = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      aal = a.data?.currentLevel ?? null;
    }
    set({ session, profile, aal, ready: true });
  },

  signIn: (email, password, captchaToken) =>
    supabase.auth.signInWithPassword({ email, password, options: captchaToken ? { captchaToken } : undefined }),
  signUp: (email, password, fullName, captchaToken) =>
    supabase.auth.signUp({ email, password, options: { data: { full_name: fullName }, captchaToken } }),
  signOut: async () => { await supabase?.auth.signOut(); },

  isStaff: () => {
    const p = get().profile;
    return Boolean(p && STAFF_ROLES.includes(p.role) && !p.disabled);
  },
  isAdmin: () => {
    const p = get().profile;
    return Boolean(p && ['admin', 'owner'].includes(p.role) && !p.disabled);
  },
  isOwner: () => get().profile?.role === 'owner' && !get().profile?.disabled,
}));
