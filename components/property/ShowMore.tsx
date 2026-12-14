'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

// Long lists on the property page (amenities, specifications, nearby places) show a few items
// first. Items marked data-extra stay in the page for search engines and are hidden until
// "Show all"; "Show less" hides them again and brings the section back into view.
export function ShowMore({ hidden, size = 'normal', children }: { hidden: number; size?: 'normal' | 'small'; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  if (hidden <= 0) return <>{children}</>;

  const toggle = () => {
    setOpen((o) => !o);
    if (open) {
      // Bring the list back into view if its start has scrolled above the sticky header.
      const top = box.current?.getBoundingClientRect().top ?? 0;
      if (top < 120) window.scrollBy({ top: top - 140 });
    }
  };

  const button = (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={open}
      aria-controls={id}
      className={
        size === 'small'
          ? 'mt-1 inline-flex min-h-[40px] items-center gap-1 text-[13px] font-semibold text-accent-ink hover:underline'
          : 'mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-surface-2'
      }
    >
      {open ? 'Show less' : size === 'small' ? `Show ${hidden} more` : `Show all (${hidden} more)`}
      <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
    </button>
  );

  return (
    <div ref={box}>
      <div id={id} data-collapsed={!open}>
        {children}
      </div>
      {button}
    </div>
  );
}
