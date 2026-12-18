'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { ChevronDown, FileText, Plus } from 'lucide-react';
import { WhatsAppGlyph } from '@/components/contact/WhatsAppGlyph';
import { LIST_PROPERTY_PATH, listPropertyWhatsApp } from '@/lib/contact';

// Dark green "List your property" button in the header, always in view. It opens a small menu:
// the contact form or WhatsApp. Phones get a shorter label to fit beside the wishlist and menu.
export function ListPropertyButton({ whatsapp }: { whatsapp: string }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrap} className="relative shrink-0">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        data-testid="list-property"
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-8 items-center gap-1 whitespace-nowrap rounded-[10px] bg-forest px-2.5 dark:ring-1 dark:ring-inset dark:ring-white/20 text-[12px] font-semibold text-forest-on transition-[transform,filter] hover:brightness-110 active:scale-[0.97] sm:h-11 sm:gap-1.5 sm:px-4 sm:text-sm"
      >
        <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={2.2} aria-hidden="true" />
        <span className="sm:hidden">List<span className="max-[359px]:sr-only"> property</span></span>
        {/* Phones: a small "Free" tag on the corner, so owners know listing costs nothing. */}
        <span className="absolute -right-1.5 -top-1.5 rounded bg-brass px-1 text-[8.5px] font-bold uppercase leading-[14px] tracking-wide text-white ring-2 ring-bg sm:hidden">Free</span>
        <span className="hidden sm:inline">List your property</span>
        <ChevronDown className={`hidden h-3.5 w-3.5 transition-transform sm:block ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div id={menuId} className="pop-in absolute right-0 top-full z-[70] mt-2 w-[17rem] rounded-card border border-line bg-surface p-1.5 text-ink shadow-[0_24px_48px_-24px_rgb(var(--shadow)/0.5)]">
          <Link href={LIST_PROPERTY_PATH} onClick={() => setOpen(false)} className="flex min-h-[48px] items-center gap-3 rounded-[10px] px-3 hover:bg-surface-2">
            <FileText className="h-[18px] w-[18px] text-accent-ink" aria-hidden="true" />
            <span>
              <span className="block text-sm font-semibold">Fill a short form</span>
              <span className="block text-xs text-ink-muted">Your advisor calls you back</span>
            </span>
          </Link>
          <a
            href={listPropertyWhatsApp(whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            data-track="cta"
            data-track-kind="whatsapp-list-property"
            onClick={() => setOpen(false)}
            className="flex min-h-[48px] items-center gap-3 rounded-[10px] px-3 hover:bg-surface-2"
          >
            <WhatsAppGlyph size={18} />
            <span>
              <span className="block text-sm font-semibold">Message on WhatsApp</span>
              <span className="block text-xs text-ink-muted">Send the details in a chat</span>
            </span>
          </a>
        </div>
      )}
    </div>
  );
}
