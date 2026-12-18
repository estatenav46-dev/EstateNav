'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

// Every 2 minutes: each check is a server call, and 15 seconds per open tab added up on Vercel.
const POLL_MS = 120_000;

// Keeps open pages current: when the data version changes (an admin save), the page refreshes in
// place: same URL, scroll and filters, new data. Checks every 2 minutes while the tab is visible
// and straight away when the visitor comes back to the tab. Waits while someone is typing in a form
// or has a dialog open.
export function LiveRefresh({ version }: { version: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const known = useRef(version);
  const pending = useRef(false);
  const [notice, setNotice] = useState(false);

  // A refreshed page brings its own (newer) version.
  useEffect(() => {
    known.current = version;
  }, [version]);

  useEffect(() => {
    if (pathname?.startsWith('/admin')) return;
    let stopped = false;
    const busy = () => {
      const el = document.activeElement as HTMLElement | null;
      const typing = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable);
      return Boolean(typing || document.querySelector('[role="dialog"][aria-modal="true"]'));
    };
    const refresh = () => {
      if (busy()) {
        pending.current = true;
        return;
      }
      pending.current = false;
      router.refresh();
      setNotice(true);
      window.setTimeout(() => setNotice(false), 3500);
    };
    const check = async () => {
      if (document.visibilityState !== 'visible') return;
      if (pending.current) return refresh();
      try {
        const res = await fetch('/api/data-version', { cache: 'no-store' });
        if (!res.ok) return;
        const { generation } = (await res.json()) as { generation?: string };
        if (stopped || !generation || generation === 'unavailable' || generation === known.current) return;
        known.current = generation;
        refresh();
      } catch {
        // Offline or a hiccup: try again on the next tick.
      }
    };
    const timer = window.setInterval(check, POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && check();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      stopped = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [pathname, router]);

  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-[85] flex justify-center px-4 md:bottom-6">
      {notice && (
        <p className="animate-fade-up rounded-full bg-ink px-4 py-2 text-xs font-semibold text-bg shadow-[0_12px_30px_-12px_rgb(0_0_0/0.5)]">
          Updated with the latest listings
        </p>
      )}
    </div>
  );
}
