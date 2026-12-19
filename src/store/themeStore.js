import { create } from 'zustand';

export const DEFAULT_THEME = {
  '--brand-blue': '#2a5fe4',
  '--brand-gold': '#f4d21c',
  '--navy-800': '#11183b',
  '--navy-700': '#192350',
  '--navy-900': '#050d2d',
  '--white': '#ffffff',
  '--offwhite': '#f8f8f8',
  '--muted': '#b8b8c8',
  '--radius-card': '24px',
};

// Applies theme tokens to :root so every Tailwind color updates live.
export const useThemeStore = create((set, get) => ({
  tokens: DEFAULT_THEME,
  applyTokens(next) {
    const tokens = { ...get().tokens, ...next };
    Object.entries(tokens).forEach(([k, v]) =>
      document.documentElement.style.setProperty(k, v)
    );
    set({ tokens });
  },
  reset() {
    get().applyTokens(DEFAULT_THEME);
  },
}));
