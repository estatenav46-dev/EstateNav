'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth/context';
import { shortlistStore } from '@/lib/ui/stores';
import { LogOut, Heart, Calendar, ChevronDown, LogIn, UserRound } from 'lucide-react';

/** `compact`: avatar only (the header has no room for the name; the menu shows it). */
export function UserMenu({ compact = false }: { compact?: boolean }) {
  const { user, loading, logout, setAuthModalOpen } = useAuth();
  const shortlist = shortlistStore.useValue();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', close);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', close);
    };
  }, [open]);

  if (loading) {
    return <div className="w-8 h-8 rounded-full bg-surface-2 animate-pulse" />;
  }

  if (!user) {
    return (
      <button
        type="button"
        onClick={() => setAuthModalOpen(true)}
        className="inline-flex h-8 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-[12px] font-semibold text-ink transition-colors hover:border-ink hover:bg-surface-2 sm:h-11 sm:px-4 sm:text-sm"
      >
        <LogIn className="w-3.5 h-3.5 text-accent-ink" />
        <span className="sm:hidden">Login</span>
        <span className="hidden sm:inline">Sign In</span>
      </button>
    );
  }

  const initial = (user.displayName || user.email || 'U')[0].toUpperCase();

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full border border-line bg-surface pl-1 pr-2 transition-colors hover:border-ink sm:h-11 sm:gap-2 sm:pl-1.5 sm:pr-3"
        aria-expanded={open}
        aria-label={`Account: ${user.displayName || user.email || 'signed in'}`}
      >
        {user.photoURL ? (
          <img
            src={user.photoURL}
            alt={user.displayName || 'User profile'}
            className="w-7 h-7 rounded-full object-cover border border-line"
          />
        ) : (
          <div className="w-7 h-7 rounded-full bg-accent text-on-accent text-xs font-bold flex items-center justify-center">
            {initial}
          </div>
        )}
        <span className={`text-xs font-semibold text-ink max-w-[100px] truncate ${compact ? 'hidden' : 'hidden md:inline-block'}`}>
          {user.displayName || user.email?.split('@')[0]}
        </span>
        <ChevronDown className={`w-3.5 h-3.5 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="pop-in absolute right-0 top-full z-50 mt-2 w-64 rounded-[20px] border border-line bg-surface p-2 shadow-[0_28px_70px_-24px_rgb(var(--shadow)/0.55)]">
          <div className="px-3 py-2 border-b border-line mb-1">
            <p className="text-xs font-bold text-ink truncate">{user.displayName || 'EstateNav User'}</p>
            <p className="text-2xs text-ink-muted font-mono truncate">{user.email}</p>
          </div>

          <Link
            href="/shortlist"
            onClick={() => setOpen(false)}
            className="flex min-h-[44px] items-center justify-between rounded-xl px-3 text-sm font-semibold text-ink transition-colors hover:bg-surface-2"
          >
            <span className="flex items-center gap-2.5">
              <Heart className="h-4 w-4 text-accent-ink" />
              <span>My wishlist</span>
            </span>
            {shortlist.length > 0 && (
              <span className="text-2xs font-semibold px-2 py-0.5 rounded-full bg-accent-soft text-accent-ink">
                {shortlist.length}
              </span>
            )}
          </Link>

          <Link
            href="/contact?intent=site-visit"
            onClick={() => setOpen(false)}
            className="flex min-h-[44px] items-center gap-2.5 rounded-xl px-3 text-sm text-ink transition-colors hover:bg-surface-2"
          >
            <Calendar className="h-4 w-4 text-accent-ink" />
            <span>Book a site visit</span>
          </Link>

          <div className="border-t border-line my-1" />

          <button
            type="button"
            onClick={async () => {
              setOpen(false);
              await logout();
            }}
            className="flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-sm text-danger transition-colors hover:bg-danger/10"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
        </div>
      )}
    </div>
  );
}


/** Top of the phone menu: who is signed in (with sign out), or a Login / sign up button. */
export function AccountPanel() {
  const { user, loading, logout, setAuthModalOpen } = useAuth();
  if (loading) return <div className="h-[68px] animate-pulse rounded-[16px] bg-surface-2" />;
  if (!user) {
    return (
      <button type="button" onClick={() => setAuthModalOpen(true)} className="flex w-full items-center gap-3 rounded-[16px] border border-line bg-surface p-3 text-left">
        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent-ink">
          <UserRound className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-ink">Login / Sign up</span>
          <span className="block text-xs text-ink-muted">Save homes and get price updates</span>
        </span>
        <LogIn className="h-4 w-4 shrink-0 text-accent-ink" aria-hidden="true" />
      </button>
    );
  }
  const name = user.displayName || user.email?.split('@')[0] || 'EstateNav user';
  return (
    <div className="flex items-center gap-3 rounded-[16px] border border-line bg-surface p-3">
      {user.photoURL ? (
        <img src={user.photoURL} alt="" className="h-11 w-11 shrink-0 rounded-full border border-line object-cover" />
      ) : (
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold text-accent-on">{name[0].toUpperCase()}</span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-ink">{name}</span>
        {user.email && <span className="block truncate text-xs text-ink-muted">{user.email}</span>}
      </span>
      <button type="button" onClick={() => logout()} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-danger hover:bg-danger/10">
        <LogOut className="h-3.5 w-3.5" aria-hidden="true" /> Sign out
      </button>
    </div>
  );
}
