'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {useEffect, useRef, useState} from 'react';

export default function PublicNav() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  return <nav className="navlinks publicNav" aria-label="Main" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === 'Escape' && open) {
      setOpen(false);
      toggle.current?.focus();
    }
  }}>
    <button ref={toggle} type="button" className="menuToggle secondary"
      aria-expanded={open} aria-controls="public-links" onClick={() => setOpen(!open)}>
      {open ? 'Close' : 'Menu'}
    </button>
    <div id="public-links" className={open ? 'menuLinks expanded' : 'menuLinks'}
      onClick={() => setOpen(false)}>
      <Link href="/#discover">Discover</Link>
      <Link href="/#visits">Manage a booking</Link>
      <Link href="/#business">For businesses</Link>
      <Link href="/login">Business sign in</Link>
      <Link className="button" href="/login?customer=1">Customer sign in</Link>
    </div>
  </nav>;
}
