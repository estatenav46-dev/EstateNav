'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Briefcase, Building2, KeyRound, LayoutGrid, LocateFixed, Map, Rocket } from 'lucide-react';
import { locate, locateError } from '@/lib/near';
import { startNavProgress } from '@/components/ui/NavProgress';

const LINKS = [
  { label: 'By region', href: '#regions', icon: Map },
  { label: 'By tech park', href: '#tech-parks', icon: Briefcase },
  { label: 'By need', href: '#needs', icon: LayoutGrid },
  { label: 'Builders', href: '#partners', icon: Building2 },
  { label: 'Ready to move', href: '/properties?pos=ready', icon: KeyRound },
  { label: 'New launches', href: '/properties?status=pre-launch,new-launch', icon: Rocket },
];

const tile = 'flex w-[5.25rem] shrink-0 snap-start flex-col items-center gap-1.5 rounded-[14px] border border-line bg-surface px-1 py-2.5 text-center text-[11.5px] font-semibold leading-tight text-ink';
const icon = 'inline-flex h-9 w-9 items-center justify-center rounded-full bg-accent-soft text-accent-ink';

// Phones: one row of shortcuts above the region cards: projects near you, or jump to a way of browsing.
export function HomeShortcuts() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const nearMe = async () => {
    setBusy(true);
    setMessage('');
    try {
      await locate();
      startNavProgress();
      router.push('/properties?near=me');
    } catch (error) {
      setMessage(locateError(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <nav aria-label="Browse shortcuts" className="mx-auto max-w-container px-4 pt-9 sm:hidden">
      <p className="text-sm font-medium text-ink-muted">Quick browse</p>
      <div className="no-scrollbar -mx-4 mt-2.5 flex snap-x gap-2 overflow-x-auto scroll-px-4 px-4 pb-1">
        <button type="button" onClick={nearMe} disabled={busy} className={`${tile} border-accent-ink/40`} aria-label="Show projects near me">
          <span className={`${icon} bg-forest text-forest-on`}>
            <LocateFixed className={`h-[18px] w-[18px] ${busy ? 'animate-pulse' : ''}`} aria-hidden="true" />
          </span>
          {busy ? 'Locating…' : 'Near me'}
        </button>
        {LINKS.map(({ label, href, icon: Icon }) => (
          <Link key={href} href={href} className={tile}>
            <span className={icon}>
              <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
            </span>
            {label}
          </Link>
        ))}
      </div>
      {message && (
        <p role="status" className="mt-2 text-xs text-danger">
          {message}
        </p>
      )}
    </nav>
  );
}
