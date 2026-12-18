'use client';

import Image from 'next/image';
import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Search, Sparkles, X } from 'lucide-react';
import type { Corridor, Property } from '@/lib/data/types';
import { buildIndex, ICON, matchSuggestions } from '@/components/explore/QuickSearch';

export type FilterGroup = { key: string; label: string; value: string; options: { value: string; label: string; count: number }[]; set: (value: string) => void };

type Props = {
  open: boolean;
  onClose: () => void;
  segments: { id: string; label: string }[];
  seg: string;
  onSeg: (id: string) => void;
  query: string;
  onQuery: (text: string) => void;
  placeholder: string;
  properties: Property[];
  corridors: Corridor[];
  groups: FilterGroup[];
  /** What the typed text was read as ("3 BHK", "under ₹1.5 Cr"), when it was read as filters. */
  understood: string[];
  /** The assistant's search questions, offered as one-tap searches. */
  starters: string[];
  count: number;
  noun: [string, string];
  /** Opens a place, park or project link with the chosen filters added. */
  onPick: (href: string) => void;
  onSubmit: () => void;
  onClear: () => void;
};

// Phone search, full screen (in the style of the big property portals): type a place, project or
// a plain question, or tap one of the assistant's questions; every filter is a row of chips; one
// button at the bottom shows the results.
export function MobileSearch({ open, onClose, segments, seg, onSeg, query, onQuery, placeholder, properties, corridors, groups, understood, starters, count, noun, onPick, onSubmit, onClear }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const index = useMemo(() => buildIndex(properties, corridors), [properties, corridors]);
  const typed = query.trim();
  // Read as filters ("3 BHK under 1.5 Cr"): the filter chips already show it, so only places and
  // projects are offered while the text names one.
  const results = useMemo(() => (typed ? matchSuggestions(index, typed).slice(0, 8) : []), [index, typed]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const focus = window.setTimeout(() => input.current?.focus({ preventScroll: true }), 60);
    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(focus);
    };
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;
  const active = groups.filter((g) => g.value && g.value !== g.options[0]?.value).length + (typed ? 1 : 0);

  // On the page body: the hero's animations and stacking would otherwise trap a fixed layer under the header.
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Search properties" className="fixed inset-0 z-[95] flex flex-col bg-bg text-ink">
      <div className="flex items-center gap-2 border-b border-line px-2 py-2">
        <button type="button" onClick={onClose} className="inline-flex h-11 w-11 items-center justify-center rounded-full hover:bg-surface-2" aria-label="Close search">
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button>
        <p className="flex-1 text-base font-semibold">Search</p>
        {active > 0 && (
          <button type="button" onClick={onClear} className="min-h-[44px] px-3 text-sm font-semibold text-accent-ink">
            Clear all
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-3">
        <div role="tablist" aria-label="Property segment" className="flex rounded-[12px] bg-surface-2 p-1">
          {segments.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={seg === s.id}
              onClick={() => onSeg(s.id)}
              className={`min-h-[38px] flex-1 rounded-[9px] text-sm font-semibold transition-colors ${seg === s.id ? 'bg-surface text-ink shadow-[0_1px_2px_rgb(var(--shadow)/0.15)]' : 'text-ink-muted'}`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <form
          role="search"
          className="mt-3 flex items-center gap-2 rounded-[14px] border border-line-strong bg-surface px-3 focus-within:border-accent-ink"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <Search className="h-[18px] w-[18px] shrink-0 text-accent-ink" aria-hidden="true" />
          <input
            ref={input}
            type="search"
            enterKeyHint="search"
            value={query}
            onChange={(e) => onQuery(e.target.value)}
            placeholder={placeholder}
            aria-label="Search by area, project or a question"
            className="h-12 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-ink-muted [&::-webkit-search-cancel-button]:hidden"
          />
          {typed && (
            <button type="button" onClick={() => onQuery('')} className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted hover:bg-surface-2" aria-label="Clear the search text">
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </form>

        {understood.length > 0 && (
          <p className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs text-ink-muted">
            <Sparkles className="h-3.5 w-3.5 text-brass" aria-hidden="true" /> Searching for
            {understood.map((label) => (
              <span key={label} className="rounded-full bg-accent-soft px-2 py-0.5 font-semibold text-accent-ink">
                {label}
              </span>
            ))}
          </p>
        )}

        {/* What was typed matches a place or project: open it straight away. */}
        {results.length > 0 && (
          <ul className="mt-2 divide-y divide-line rounded-[14px] border border-line bg-surface">
            {results.map((s) => {
              const Icon = ICON[s.group];
              return (
                <li key={s.key}>
                  <button type="button" onClick={() => onPick(s.href)} className="flex min-h-[52px] w-full items-center gap-3 px-3 py-2 text-left">
                    {s.img ? (
                      <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-[8px] bg-surface-2">
                        <Image src={s.img} alt="" fill sizes="36px" className="object-cover" />
                      </span>
                    ) : (
                      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-accent-soft text-accent-ink">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    )}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">{s.label}</span>
                      <span className="block truncate text-xs text-ink-muted">
                        {s.group === 'Projects' ? 'Project' : s.group.replace(/s$/, '')} · {s.hint}
                      </span>
                    </span>
                    {s.group === 'Projects' ? <ArrowUpRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" /> : <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {/* The assistant's questions, as one-tap searches. */}
        <div className="mt-4">
          <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink-muted">Try asking</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {starters.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => onQuery(s)}
                className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 text-[13px] font-medium ${query === s ? 'border-accent-ink bg-accent-soft text-accent-ink' : 'border-line bg-surface text-ink'}`}
              >
                <Sparkles className="h-3 w-3 text-brass" aria-hidden="true" />
                {s}
              </button>
            ))}
          </div>
        </div>

        {groups.map((g) => (
          <fieldset key={g.key} className="mt-5">
            <legend className="text-sm font-semibold">{g.label}</legend>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {g.options.map((o) => {
                const on = o.value === g.value;
                const empty = o.count === 0 && !on;
                return (
                  <button
                    key={o.value || 'any'}
                    type="button"
                    aria-pressed={on}
                    disabled={empty}
                    onClick={() => g.set(o.value)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full border px-3 text-[13px] font-semibold transition-colors disabled:opacity-40 ${on ? 'border-accent-ink bg-accent-soft text-accent-ink' : 'border-line bg-surface text-ink'}`}
                  >
                    {o.label}
                    <span className={`text-[11px] font-medium ${on ? 'text-accent-ink/80' : 'text-ink-muted'}`}>{o.count}</span>
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      <div className="safe-bottom border-t border-line bg-bg px-4 pt-3">
        <button type="button" onClick={onSubmit} disabled={count === 0} className="btn-primary min-h-[50px] w-full rounded-[14px] text-[15px] disabled:opacity-50">
          {count === 0 ? 'No projects match: try fewer filters' : `Show ${count} ${count === 1 ? noun[0] : noun[1]}`}
          {count > 0 && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
        </button>
      </div>
    </div>,
    document.body,
  );
}
