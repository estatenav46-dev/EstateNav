'use client';

import { useEffect, useState } from 'react';
import { Building2, GraduationCap, HeartPulse, TrainFront, Trees } from 'lucide-react';
import { GUIDE_LABEL, type GuideKind, type PlaceGuide } from '@/lib/placeGuides';

const ICON: Record<GuideKind, typeof Building2> = { work: Building2, transit: TrainFront, schools: GraduationCap, health: HeartPulse, leisure: Trees };
const DWELL_MS = 5000;

// "What's around" banner beside the explore headline: one line on what the region, area or
// location is like, then one topic at a time (work hubs, transport, schools, hospitals…) from
// lib/placeGuides.ts. Topics rotate on their own, with a thin bar showing when the next comes;
// hovering or focusing the banner pauses it, and the icon tabs jump to a topic. It stays about
// as tall as the headline, so the filters and listings sit right under it.
// Every topic is also in the page as a visually hidden list, for screen readers and search engines.
export function PlaceSnapshot({ place, guide, className = '' }: { place: string; guide: PlaceGuide | null; className?: string }) {
  const groups = guide?.groups.slice(0, 5) ?? [];
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(false);

  // A new place starts on its first topic. Rotation only runs when motion is welcome.
  useEffect(() => setActive(0), [place]);
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setAuto(!media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  if (!guide || !groups.length) return null;
  const current = groups[Math.min(active, groups.length - 1)];
  const Icon = ICON[current.kind];
  const rotating = auto && groups.length > 1;

  return (
    <section
      aria-label={`What’s around ${place}`}
      className={`group/snap relative isolate overflow-hidden rounded-card border border-line bg-surface px-5 pb-3.5 pt-3 ${className}`}
    >
      {/* Banner art: the topic's icon, large and faint, plus a soft wash from the corner. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(120%_140%_at_100%_100%,rgb(var(--accent)/0.10),transparent_55%)]" />
      <Icon
        key={`art-${place}-${current.kind}`}
        aria-hidden="true"
        strokeWidth={1}
        className="snap-art pointer-events-none absolute -bottom-6 -right-4 -z-10 h-36 w-36 text-accent-ink/[0.08]"
      />

      <div className="flex items-center justify-between gap-3">
        <p className="sheet-label truncate">What’s around {place}</p>
        {groups.length > 1 && (
          <div className="flex shrink-0 gap-1" role="group" aria-label="Topics">
            {groups.map((g, i) => {
              const TabIcon = ICON[g.kind];
              const on = g === current;
              return (
                <button
                  key={g.kind}
                  type="button"
                  onClick={() => {
                    setActive(i);
                    setAuto(false);
                  }}
                  aria-pressed={on}
                  aria-label={GUIDE_LABEL[g.kind]}
                  title={GUIDE_LABEL[g.kind]}
                  className={`inline-flex h-7 w-7 items-center justify-center rounded-full transition-colors ${on ? 'bg-accent text-accent-on' : 'bg-accent-soft/60 text-accent-ink hover:bg-accent-soft'}`}
                >
                  <TabIcon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
                </button>
              );
            })}
          </div>
        )}
      </div>

      <p className="mt-1 line-clamp-2 text-sm leading-snug text-ink">
        {guide.intro}
      </p>

      {/* The topic on show; two lines are reserved so the banner never jumps in height. */}
      <div aria-hidden="true" className="mt-2 min-h-[2.6rem] border-t border-line pt-2">
        <div key={`${place}-${current.kind}`} className="snap-in flex min-w-0 gap-2.5">
          <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] bg-accent-soft text-accent-ink">
            <Icon className="h-3.5 w-3.5" strokeWidth={2} />
          </span>
          <p className="min-w-0 text-[13px] leading-snug">
            <span className="mr-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-ink-muted">{GUIDE_LABEL[current.kind]}</span>
            <span className="line-clamp-2 inline text-ink" title={current.items.join(' · ')}>
              {current.items.slice(0, 4).join(' · ')}
            </span>
          </p>
        </div>
      </div>

      <dl className="sr-only">
        {groups.map((g) => (
          <div key={g.kind}>
            <dt>{GUIDE_LABEL[g.kind]}</dt>
            <dd>{g.items.join(', ')}</dd>
          </div>
        ))}
      </dl>

      {/* Time to the next topic. Its end moves the banner on; hover or focus pauses it. */}
      {rotating && (
        <span
          key={`bar-${place}-${active}`}
          aria-hidden="true"
          onAnimationEnd={() => setActive((i) => (i + 1) % groups.length)}
          style={{ animationDuration: `${DWELL_MS}ms` }}
          className="snap-bar absolute inset-x-0 bottom-0 h-[2px] origin-left bg-accent/50 group-hover/snap:[animation-play-state:paused] group-focus-within/snap:[animation-play-state:paused]"
        />
      )}
    </section>
  );
}
