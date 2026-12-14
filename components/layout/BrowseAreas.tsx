import { getCorridors, getListingCards } from '@/lib/data/cached';
import { fromPrice } from '@/lib/property';
import { liveZones, zoneOfCorridor } from '@/lib/regions';
import { AreasPanel, type AreasPanelData } from './AreasPanel';

// Loads the slim data the "Browse by area" panel needs (names, areas, prices and a thumbnail per
// project) from the same cached catalogue the page already reads, so it costs no extra read.
// Used on project pages and the /bangalore area pages; Explore has its own side panel, and the
// home page has none.
export async function BrowseAreas({ currentSlug, corridorId, zone }: { currentSlug?: string; corridorId?: string; zone?: string }) {
  const [properties, corridors] = await Promise.all([getListingCards(), getCorridors()]);
  if (!properties.length) return null;
  const used = new Set(properties.map((p) => p.corridorId));
  const data: AreasPanelData = {
    zones: liveZones(properties).map((z) => ({ id: z.id, name: z.name, short: z.short, areas: z.areas })),
    areas: corridors.filter((c) => used.has(c.id)).map((c) => ({ id: c.id, name: c.name, zone: zoneOfCorridor(c.id) })),
    projects: properties.map((p) => ({ slug: p.slug, title: p.title, locality: p.locality, area: p.corridorId, price: fromPrice(p), cover: p.media.cover.url, developer: p.developerName })),
  };
  const initialZone = corridorId ? zoneOfCorridor(corridorId) : zone;
  return <AreasPanel data={data} currentSlug={currentSlug} initialArea={corridorId} initialZone={initialZone} />;
}
