import { create } from 'zustand';

let id = 0;

// Toasts (with optional Undo action) and a promise-based confirm dialog.
export const useUiStore = create((set, get) => ({
  toasts: [],
  confirmState: null,

  toast(message, { undo, kind = 'info', ms = 6000 } = {}) {
    const t = { id: ++id, message, undo, kind };
    set({ toasts: [...get().toasts, t] });
    setTimeout(() => get().dismiss(t.id), ms);
  },
  dismiss: (tid) => set({ toasts: get().toasts.filter((t) => t.id !== tid) }),

  confirm(message, { confirmLabel = 'Delete' } = {}) {
    return new Promise((resolve) => set({ confirmState: { message, confirmLabel, resolve } }));
  },
  resolveConfirm(ok) {
    get().confirmState?.resolve(ok);
    set({ confirmState: null });
  },
}));

export const toast = (m, o) => useUiStore.getState().toast(m, o);
export const confirmDialog = (m, o) => useUiStore.getState().confirm(m, o);
