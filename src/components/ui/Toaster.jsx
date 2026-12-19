import { useUiStore } from '../../store/uiStore.js';

// Mounted once in App: toast stack plus the confirmation dialog.
export default function Toaster() {
  const { toasts, dismiss, confirmState, resolveConfirm } = useUiStore();
  return (
    <>
      <div className="fixed bottom-4 left-1/2 z-[100] flex w-[92vw] max-w-md -translate-x-1/2 flex-col gap-2" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`flex items-center justify-between gap-4 rounded-2xl px-5 py-3 text-sm shadow-xl ${t.kind === 'error' ? 'bg-red-600 text-white' : 'bg-navy-900 text-white'}`}>
            <span>{t.message}</span>
            <span className="flex gap-3">
              {t.undo && (
                <button className="font-semibold text-brand-gold" onClick={async () => { dismiss(t.id); await t.undo(); }}>Undo</button>
              )}
              <button aria-label="Dismiss" onClick={() => dismiss(t.id)} className="opacity-60 hover:opacity-100">✕</button>
            </span>
          </div>
        ))}
      </div>

      {confirmState && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-navy-900/60 px-5" role="dialog" aria-modal="true" aria-label="Confirm">
          <div className="w-full max-w-sm rounded-card bg-white p-7">
            <p className="text-sm leading-relaxed">{confirmState.message}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button className="btn-outline !py-2 text-navy-800" onClick={() => resolveConfirm(false)}>Cancel</button>
              <button className="btn !bg-red-600 !py-2 text-white" onClick={() => resolveConfirm(true)} autoFocus>{confirmState.confirmLabel}</button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
