'use client';

import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, Settings, UserRound } from 'lucide-react';

export function AccountMenu({ initials }: { initials: string }) {
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function dismissOutside(event: Event) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    return () => {
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
    };
  }, [open]);

  return (
    <div
      ref={container}
      className="relative"
      onKeyDown={event => {
        if (event.key !== 'Escape' || !open) return;
        event.preventDefault();
        setOpen(false);
        trigger.current?.focus();
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="account-trigger"
        aria-label="Account menu"
        aria-controls={menuId}
        aria-expanded={open}
        onClick={() => setOpen(current => !current)}
      >
        <span className="avatar" aria-hidden="true">{initials}</span>
        <ChevronDown size={14} aria-hidden="true"/>
      </button>
      <nav id={menuId} aria-label="Account" hidden={!open} className="account-dropdown">
        <Link href="/profile" onClick={() => setOpen(false)}><UserRound size={17} aria-hidden="true"/>Profile</Link>
        <Link href="/account-settings" onClick={() => setOpen(false)}><Settings size={17} aria-hidden="true"/>Account Settings</Link>
      </nav>
    </div>
  );
}
