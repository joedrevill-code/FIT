'use client';

import { useState, type ReactNode } from 'react';
import { signOut } from 'firebase/auth';
import { Feedback, Modal, useSubmit } from '@/components/ui';
import { firebase } from '@/lib/firebase/client';

export function LogoutButton({ className = 'button secondary', children = 'Log out' }: {
  className?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const status = useSubmit();
  function cancel() {
    if (!status.busy) setOpen(false);
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>{children}</button>
      {open && (
        <Modal title="Log out?" close={cancel}>
          <p className="muted">Are you sure you want to log out?</p>
          <Feedback message={status.message}/>
          <div className="actions mt-5">
            <button type="button" className="button secondary" disabled={status.busy} onClick={cancel}>Cancel</button>
            <button type="button" className="button primary" disabled={status.busy} onClick={() => status.run(async () => {
              await signOut(firebase().auth);
              setOpen(false);
            })}>{status.busy ? 'Logging out…' : 'Log out'}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
