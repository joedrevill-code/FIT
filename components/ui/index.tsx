'use client';
import { useEffect, useRef, useState, type FormEvent, type MouseEvent, type ReactNode } from 'react';
import { Dumbbell, X } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { errorMessage } from '@/lib/utils/fitness';
export function Logo() { return <div className="brand"><span className="brand-icon"><Dumbbell size={22}/></span><span>Fitness Tracker</span></div>; }
export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  const reduceMotion = useReducedMotion();
  return <motion.section initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .24 }} className={`panel ${className}`}>{children}</motion.section>;
}
export function SectionTitle({ icon, children, end }: { icon?: ReactNode; children: ReactNode; end?: ReactNode }) {
  return <div className="section-title"><h2>{icon && <span className="accent">{icon}</span>}{children}</h2>{end}</div>;
}
export function Empty({ children, action }: { children: ReactNode; action?: ReactNode }) { return <div className="empty"><span>{children}</span>{action}</div>; }
export function Feedback({ message, success = false }: { message?: string; success?: boolean }) { return message ? <p role={success ? 'status' : 'alert'} className={success ? 'feedback good' : 'feedback error'}>{message}</p> : null; }
export function Skeleton() { return <div className="skeletons" role="status" aria-label="Loading"><div/><div/><div/></div>; }
function clickedBackdrop(event: MouseEvent<HTMLDialogElement>) {
  if (event.target !== event.currentTarget) return false;
  const { top, right, bottom, left } = event.currentTarget.getBoundingClientRect();
  return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
}

export function Modal({ title, close, children, dismissOnBackdrop = false }: {
  title: string; close: () => void; children: ReactNode; dismissOnBackdrop?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pressedBackdrop = useRef(false);
  const reduceMotion = useReducedMotion();
  useEffect(() => { const element = dialog.current; element?.showModal(); return () => element?.close(); }, []);
  return <dialog
    ref={dialog}
    className="dialog"
    aria-label={title}
    onCancel={event => { event.preventDefault(); close(); }}
    onPointerDown={event => { pressedBackdrop.current = dismissOnBackdrop && clickedBackdrop(event); }}
    onClick={event => { if (dismissOnBackdrop && pressedBackdrop.current && clickedBackdrop(event)) close(); }}
  >
    <motion.div className="dialog-content" initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
      <SectionTitle end={<button className="icon-button" onClick={close} aria-label="Close dialog"><X size={19}/></button>}>{title}</SectionTitle>{children}
    </motion.div>
  </dialog>;
}
export function useSubmit() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [success, setSuccess] = useState(false);
  async function run(action: () => Promise<void>, notice = '') {
    if (busy) return;
    setBusy(true); setMessage(''); setSuccess(false);
    try { await action(); setSuccess(true); setMessage(notice); }
    catch (error) { setMessage(errorMessage(error)); }
    finally { setBusy(false); }
  }
  return { busy, message, success, run };
}
export function formValues(event: FormEvent<HTMLFormElement>) { event.preventDefault(); return new FormData(event.currentTarget); }
export function fieldNumber(data: FormData, key: string) {
  const value = data.get(key);
  return value == null || value === '' ? null : Number(value);
}
export function DeleteDialog({ title, remove, close }: { title: string; remove: () => Promise<void>; close: () => void }) {
  const status = useSubmit();
  return <Modal title={title} close={close}><p className="muted">This will permanently delete the record.</p><Feedback message={status.message}/><div className="actions mt-5"><button className="button secondary" onClick={close}>Cancel</button><button className="button danger" disabled={status.busy} onClick={() => status.run(async () => { await remove(); close(); })}>Delete</button></div></Modal>;
}
