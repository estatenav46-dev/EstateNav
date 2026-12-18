import Link from 'next/link';
import { ArrowRight, ArrowUp, MessageCircle } from 'lucide-react';
import type { Property } from '@/lib/data/types';
import { liveZones, zoneOfCorridor, type Zone } from '@/lib/regions';
import { sortListings } from '@/lib/listingFilters';
import { formatINR } from '@/lib/price';
import { whatsAppLink } from '@/lib/contact';
import { Reveal } from '@/components/Reveal';
import { SectionHeading } from './SectionHeading';
import { FramedImage } from '@/components/ui/FramedImage';

function Direction({ zone }: { zone: Zone }) {
  return (
    <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-accent-soft text-accent-ink sm:inline-flex" aria-hidden="true">
      {zone.heading == null ? <span className="h-2 w-2 rounded-full bg-current" /> : <ArrowUp className="h-3.5 w-3.5" style={{ transform: `rotate(${zone.heading}deg)` }} />}
    </span>
  );
}

// Step 1: pick a part of the city. Only regions with live projects are shown, each with its
// best project's photo, the entry price and the projects to look at first.
export function RegionTiles({ properties, advisorName, whatsapp }: { properties: Property[]; advisorName: string; whatsapp: string }) {
  const ranked = sortListings(properties, 'relevance');
  const tiles = liveZones(properties)
    .map((zone) => {
      const list = ranked.filter((p) => zoneOfCorridor(p.corridorId) === zone.id);
      const prices = list.filter((p) => !p.priceOnRequest && p.transaction !== 'rent' && p.priceMin > 0).map((p) => p.priceMin);
      return { zone, list, from: prices.length ? Math.min(...prices) : null, areas: new Set(list.map((p) => p.corridorName)).size };
    })
    .filter((t) => t.list.length > 0)
    .sort((a, b) => b.list.length - a.list.length);
  if (!tiles.length) return null;
  return (
    <section id="regions" aria-labelledby="regions-title" className="mx-auto max-w-container scroll-mt-24 px-4 pt-12 sm:px-6 sm:pt-14 lg:px-8 lg:pt-16">
      <SectionHeading
        kicker="Explore by region"
        id="regions-title"
        title={<>Where do you <span className="text-accent-ink">want to live?</span></>}
        action={
          <Link href="/properties" className="group inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-ink hover:text-accent-ink">
            All of Bengaluru
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-line-strong transition-[transform,border-color] duration-base group-hover:translate-x-1 group-hover:border-ink">
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </span>
          </Link>
        }
      />

      {/* Same card as "Live close to where you work": a sideways row on phones, a grid from tablets. */}
      <ul className="no-scrollbar -mx-4 mt-6 flex snap-x gap-2.5 overflow-x-auto scroll-px-4 px-4 pb-1 sm:mx-0 sm:mt-7 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
        {tiles.map(({ zone, list, from, areas }, i) => (
          <Reveal as="li" key={zone.id} index={i} className="w-[66%] min-w-0 shrink-0 snap-start sm:w-auto">
            <Link
              href={`/properties?zone=${zone.id}`}
              data-track="region"
              data-track-zone={zone.id}
              className="lift group flex h-full flex-col rounded-card border border-line bg-surface p-2.5 sm:p-3"
            >
              <span className="relative block aspect-[16/9] overflow-hidden rounded-[12px] bg-forest">
                {list[0]?.media.cover && (
                  <FramedImage src={list[0].media.cover.url} alt="" sizes="(min-width: 1024px) 22vw, (min-width: 640px) 30vw, 46vw" quality={55} className="lift-photo object-cover" />
                )}
                <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
                <span className="absolute bottom-2 left-2 rounded-full bg-black/45 px-2 py-0.5 text-[10px] font-semibold text-white ring-1 ring-white/20 backdrop-blur-sm sm:text-[11px]">
                  {list.length} {list.length === 1 ? 'project' : 'projects'}
                </span>
              </span>
              <span className="flex min-w-0 flex-1 flex-col px-1 pt-2.5 sm:pt-3">
                <span className="flex items-start gap-2">
                  <Direction zone={zone} />
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold leading-tight transition-colors group-hover:text-accent-ink sm:text-[0.95rem]">{zone.name}</span>
                    <span className="mt-0.5 block truncate text-xs text-ink-muted">{zone.areas}</span>
                  </span>
                </span>
                <span className="mt-2 hidden truncate border-t border-line pt-2 text-xs text-ink-muted sm:block">
                  {from ? (
                    <>
                      From <span className="font-medium text-ink">{formatINR(from)}</span> · {areas} {areas === 1 ? 'area' : 'areas'}
                    </>
                  ) : (
                    <>
                      {areas} {areas === 1 ? 'area' : 'areas'}
                    </>
                  )}
                </span>
                {from && <span className="mt-1 text-xs text-ink-muted sm:hidden">from <span className="font-medium text-ink">{formatINR(from)}</span></span>}
                <span className="mt-auto inline-flex items-center gap-1 pt-2 text-xs font-semibold text-accent-ink sm:text-sm">
                  Explore {zone.short} <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </span>
            </Link>
          </Reveal>
        ))}
      </ul>

      <p className="mt-5 flex flex-wrap items-center gap-x-1.5 text-sm text-ink-muted">
        Not sure which side of the city suits you?
        <a
          href={whatsAppLink(`Hi EstateNav, I'm not sure which part of Bengaluru suits me. Can you help?`, whatsapp)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[44px] items-center gap-1.5 font-semibold text-accent-ink"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" /> <span className="link-draw">Ask an advisor on WhatsApp</span>
        </a>
      </p>
    </section>
  );
}
