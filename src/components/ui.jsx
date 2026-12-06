'use client';
import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';

/* ---- toast ---- */
const ToastCtx = createContext(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }) {
  const [t, setT] = useState(null), timer = useRef();
  const toast = useCallback((text, o = {}) => {
    clearTimeout(timer.current); setT({ text, bad: !!o.bad });
    timer.current = setTimeout(() => setT(null), o.ms || (o.bad ? 5000 : 3000));
  }, []);
  return <ToastCtx.Provider value={toast}>{children}{t && <div className={'toast' + (t.bad ? ' bad' : '')} role="status">{t.text}</div>}</ToastCtx.Provider>;
}

/* ---- loading button ---- */
export const Spinner = () => <span className="spin" aria-hidden="true" />;
export function Btn({ loading, children, className = 'btn', ...p }) {
  return <button className={className} {...p} disabled={loading || p.disabled}>{loading && <Spinner />}{children}</button>;
}

/* ---- run an action once at a time, with a spinner and an error toast ---- */
export function useRun() {
  const [busy, setBusy] = useState(false), toast = useToast();
  const run = async (fn, ok) => {
    if (busy) return undefined;
    setBusy(true);
    try { const r = await fn(); if (ok) toast(typeof ok === 'function' ? ok(r) : ok, { ms: 3500 }); return r === undefined ? true : r; }
    catch (e) { toast(e.message || 'Something went wrong.', { bad: true }); return undefined; }
    finally { setBusy(false); }
  };
  return [run, busy];
}

/* ---- dialog ---- */
export function Modal({ open, onClose, children, className }) {
  const ref = useRef(null);
  useEffect(() => { const d = ref.current; if (!d) return; if (open && !d.open) d.showModal(); if (!open && d.open) d.close(); }, [open]);
  return <dialog ref={ref} className={className} onClose={onClose} onClick={e => { if (e.target === ref.current) onClose(); }}>{open ? children : null}</dialog>;
}

/* ---- status chip ---- */
export const Chip = ({ s }) => <span className={'chip s-' + s}>{s}</span>;
