'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

// "About the project": the first two lines of the description, then "Show more" for the rest
// (and the highlights under it). The full text stays in the page for search engines.
export function ClampText({ children, more }: { children: ReactNode; more?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [overflows, setOverflows] = useState(true);
  const text = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const id = useId();

  // Only offer the button when the text runs past two lines or there is more below it.
  useEffect(() => {
    const el = text.current;
    if (!el) return;
    const check = () => setOverflows(el.scrollHeight > el.clientHeight + 2);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const needed = overflows || Boolean(more);
  const toggle = () => {
    if (open) {
      const top = box.current?.getBoundingClientRect().top ?? 0;
      if (top < 120) window.scrollBy({ top: top - 140 });
    }
    setOpen((o) => !o);
  };

  return (
    <div ref={box}>
      <div id={id}>
        <div ref={text} className={open ? '' : 'line-clamp-2'}>
          {children}
        </div>
        {more && <div className={open ? '' : 'hidden'}>{more}</div>}
      </div>
      {needed && (
        <button
          type="button"
          onClick={toggle}
          aria-expanded={open}
          aria-controls={id}
          className="mt-2 inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-sm font-semibold text-accent-ink transition-colors hover:bg-surface-2"
        >
          {open ? 'Show less' : 'Show more'}
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
