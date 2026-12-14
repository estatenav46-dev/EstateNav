'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, ChevronRight, Menu, Search, X } from 'lucide-react';

// "Browse by area": a panel on the left edge of project and area pages, so any project is a few
// taps away without going back to Explore. A slim tab (three lines) opens it on click; on screens
// with a mouse, resting the pointer on the left edge opens it too, and it closes when the pointer
// leaves (unless it was opened with a click). Region → area → projects, plus a quick search.

export type PanelZone = { id: string; name: string; short: string; areas: string };
export type PanelArea = { id: string; name: string; zone: string };
export type PanelProject = { slug: string; title: string; locality: string; area: string; price: string; cover: string; developer: string };
export type AreasPanelData = { zones: PanelZone[]; areas: PanelArea[]; projects: PanelProject[] };

const CLOSE_DELAY = 250;
const OPEN_DELAY = 120;

export function AreasPanel({ data, currentSlug, initialArea, initialZone }: { data: AreasPanelData; currentSlug?: string; initialArea?: string; initialZone?: string }) {
  const [open, setOpen] = useState(false);
  // Opened with a click (or keyboard): stays open until closed. Opened by hover: closes on leave.
  const [pinned, setPinned] = useState(false);
  const [zone, setZone] = useState<string | null>(initialZone ?? null);
  const [area, setArea] = useState<string | null>(initialArea ?? null);
  const [q, setQ] = useState('');
  // Rendered at the end of <body>: the page's fade-in wrapper would otherwise keep it under the header.
  const [mounted, setMounted] = useState(false);
  const timer = useRef<number>();
  const panel = useRef<HTMLDivElement>(null);
  const tab = useRef<HTMLButtonElement>(null);

  const counts = useMemo(() => {
    const byArea = new Map<string, number>();
    for (const p of data.projects) byArea.set(p.area, (byArea.get(p.area) ?? 0) + 1);
    const zoneOf = new Map(data.areas.map((a) => [a.id, a.zone]));
    const byZone = new Map<string, number>();
    for (const [id, n] of Array.from(byArea)) byZone.set(zoneOf.get(id) ?? 'other', (byZone.get(zoneOf.get(id) ?? 'other') ?? 0) + n);
    return { byArea, byZone };
  }, [data]);

  const show = (withClick: boolean) => {
    window.clearTimeout(timer.current);
    setOpen(true);
    if (withClick) setPinned(true);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setOpen(false);
    setPinned(false);
  };
  const hoverIn = () => {
    window.clearTimeout(timer.current);
    if (!open) timer.current = window.setTimeout(() => setOpen(true), OPEN_DELAY);
  };
  const hoverOut = () => {
    window.clearTimeout(timer.current);
    if (!pinned) timer.current = window.setTimeout(() => setOpen(false), CLOSE_DELAY);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        hide();
        tab.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!panel.current?.contains(e.target as Node) && !tab.current?.contains(e.target as Node)) hide();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  useEffect(() => {
    setMounted(true);
    return () => window.clearTimeout(timer.current);
  }, []);

  const query = q.trim().toLowerCase();
  const matches = query
    ? data.projects.filter((p) => [p.title, p.locality, p.developer, data.areas.find((a) => a.id === p.area)?.name ?? ''].some((v) => v.toLowerCase().includes(query))).slice(0, 40)
    : [];
  const zoneInfo = data.zones.find((z) => z.id === zone) ?? null;
  const areaInfo = data.areas.find((a) => a.id === area) ?? null;
  const zoneAreas = zoneInfo ? data.areas.filter((a) => a.zone === zoneInfo.id && counts.byArea.get(a.id)) : [];
  const areaProjects = areaInfo ? data.projects.filter((p) => p.area === areaInfo.id) : [];

  const row = 'flex min-h-[48px] w-full items-center gap-3 rounded-[12px] px-2.5 py-2 text-left text-sm transition-colors hover:bg-surface-2';

  if (!mounted) return null;
  return createPortal(
    <>
      {/* Pointer on the left edge opens the panel (screens with a mouse only). */}
      <div aria-hidden="true" className="fixed inset-y-0 left-0 z-[44] hidden w-2.5 [@media(hover:hover)]:block" onMouseEnter={hoverIn} onMouseLeave={hoverOut} />

      <button
        ref={tab}
        type="button"
        aria-expanded={open}
        aria-controls="areas-panel"
        onClick={() => (open && pinned ? hide() : show(true))}
        onMouseEnter={hoverIn}
        onMouseLeave={hoverOut}
        data-track="cta"
        data-track-kind="areas-panel"
        className={`fixed left-0 top-[42%] z-[45] flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-r-[12px] border border-l-0 border-line bg-surface px-1.5 py-2.5 text-ink shadow-[0_10px_24px_-14px_rgb(var(--shadow)/0.6)] transition-[opacity,transform] duration-base hover:bg-surface-2 ${open ? 'pointer-events-none -translate-x-full opacity-0' : ''}`}
      >
        <Menu className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
        <span className="text-[10.5px] font-semibold uppercase tracking-[0.12em] [writing-mode:vertical-rl] rotate-180">Areas</span>
        <span className="sr-only">Browse projects by area</span>
      </button>

      <div
        ref={panel}
        id="areas-panel"
        role="dialog"
        aria-modal="false"
        aria-label="Browse projects by area"
        onMouseEnter={hoverIn}
        onMouseLeave={hoverOut}
        className={`fixed inset-y-0 left-0 z-[85] flex w-[min(340px,88vw)] flex-col border-r border-line bg-bg shadow-[24px_0_48px_-30px_rgb(var(--shadow)/0.7)] transition-transform duration-base ease-out ${open ? 'translate-x-0' : 'pointer-events-none -translate-x-full'}`}
        {...(open ? {} : { inert: '' as unknown as boolean })}
      >
        <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div>
            <p className="text-2xs font-semibold uppercase tracking-[0.14em] text-ink-muted">Browse by area</p>
            <p className="font-serif text-lg leading-tight">{areaInfo ? areaInfo.name : zoneInfo ? zoneInfo.name : 'All of Bengaluru'}</p>
          </div>
          <button type="button" onClick={hide} className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-surface-2" aria-label="Close">
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <label className="relative mx-4 mt-3 block">
          <span className="sr-only">Find a project</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" strokeWidth={1.75} aria-hidden="true" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Project, area or builder…" className="field min-h-[42px] pl-9 text-sm" />
        </label>

        <div className="no-scrollbar mt-2 flex-1 overflow-y-auto overscroll-contain px-2 pb-6">
          {query ? (
            matches.length ? (
              <ul>
                {matches.map((p) => (
                  <li key={p.slug}>
                    <ProjectRow project={p} current={p.slug === currentSlug} className={row} onPick={hide} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="px-3 py-6 text-sm text-ink-muted">No project matches “{q.trim()}”.</p>
            )
          ) : areaInfo ? (
            <>
              <button type="button" onClick={() => setArea(null)} className="flex min-h-[44px] items-center gap-1.5 px-2.5 text-sm font-semibold text-accent-ink hover:text-ink">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> {zoneInfo ? `Areas in ${zoneInfo.short}` : 'All areas'}
              </button>
              <ul>
                {areaProjects.map((p) => (
                  <li key={p.slug}>
                    <ProjectRow project={p} current={p.slug === currentSlug} className={row} onPick={hide} />
                  </li>
                ))}
              </ul>
              <Link href={`/properties?zone=${areaInfo.zone}&corridor=${encodeURIComponent(areaInfo.id)}`} onClick={hide} className="mx-2.5 mt-2 inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent-ink hover:text-ink">
                See {areaInfo.name} in Explore <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </>
          ) : zoneInfo ? (
            <>
              <button type="button" onClick={() => setZone(null)} className="flex min-h-[44px] items-center gap-1.5 px-2.5 text-sm font-semibold text-accent-ink hover:text-ink">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" /> All regions
              </button>
              <ul>
                <li>
                  <Link href={`/properties?zone=${zoneInfo.id}`} onClick={hide} className={row}>
                    <span className="min-w-0 flex-1 font-semibold">All {zoneInfo.short}</span>
                    <span className="tabular text-xs text-ink-muted">{counts.byZone.get(zoneInfo.id) ?? 0}</span>
                  </Link>
                </li>
                {zoneAreas.map((a) => (
                  <li key={a.id}>
                    <button type="button" onClick={() => setArea(a.id)} className={row}>
                      <span className="min-w-0 flex-1 truncate">{a.name}</span>
                      <span className="tabular text-xs text-ink-muted">{counts.byArea.get(a.id)}</span>
                      <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <ul>
              <li>
                <Link href="/properties" onClick={hide} className={row}>
                  <span className="min-w-0 flex-1 font-semibold">All Bengaluru</span>
                  <span className="tabular text-xs text-ink-muted">{data.projects.length}</span>
                </Link>
              </li>
              {data.zones.map((z) => (
                <li key={z.id}>
                  <button type="button" onClick={() => setZone(z.id)} className={row}>
                    <span className="min-w-0 flex-1">
                      <span className="block">{z.name}</span>
                      <span className="block truncate text-xs text-ink-muted">{z.areas}</span>
                    </span>
                    <span className="tabular text-xs text-ink-muted">{counts.byZone.get(z.id) ?? 0}</span>
                    <ChevronRight className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>,
    document.body,
  );
}

function ProjectRow({ project, current, className, onPick }: { project: PanelProject; current: boolean; className: string; onPick: () => void }) {
  return (
    <Link href={`/properties/${project.slug}`} onClick={onPick} aria-current={current ? 'page' : undefined} className={`${className} ${current ? 'bg-surface ring-1 ring-line' : ''}`}>
      <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-[10px] bg-surface-2">
        {project.cover && <Image src={project.cover} alt="" fill sizes="40px" quality={40} className="object-cover" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className={`block truncate ${current ? 'font-bold' : 'font-medium'}`}>{project.title}</span>
        <span className="block truncate text-xs text-ink-muted">
          {project.locality} · {project.price}
        </span>
      </span>
    </Link>
  );
}
