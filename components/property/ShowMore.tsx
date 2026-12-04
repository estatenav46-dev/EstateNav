'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

// Long lists on the property page (amenities, specifications, nearby places) show a few items
// first. Items marked data-extra stay in the page for search engines and are hidden until
// "Show all"; "Show less" hides them again and brings the section back into view.
export function ShowMore({ hidden, children }: { hidden: number; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  if (hidden <= 0) return <>{children}</>;

  const toggle = () => {
    setOpen((o) => !o);
    if (open) {
      const section = box.current?.closest('section') ?? box.current;
      if (section && section.getBoundingClientRect().top < 0) section.scrollIntoView({ block: 'start' });
    }
  };

  return (
    <div ref={box}>
      <div id={id} data-collapsed={!open}>
        {children}
      </div>
      <button type="button" onClick={toggle} aria-expanded={open} aria-controls={id} className="mt-3 inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-surface-2">
        {open ? 'Show less' : `Show all (${hidden} more)`}
        <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
    </div>
  );
}
