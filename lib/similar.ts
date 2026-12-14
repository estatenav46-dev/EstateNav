import type { Property } from './data/types';
import { possessionMonths } from './property';
import { zoneOfCorridor } from './regions';
import { haversineKm } from './techParks';

/** `nearby`: same region, or within 15 km on the map. Only nearby matches are compared automatically. */
export type SimilarMatch = { property: Property; score: number; reasons: string[]; nearby: boolean };

/** A listing's guide price, or null when it is on request or missing. */
function entryPrice(p: Property): number | null {
  return !p.priceOnRequest && p.priceMin > 0 ? p.priceMin : null;
}

// How far apart two prices are, as a fraction (0.2 = one is 20% above the other). Measured on a log
// scale so ₹1 Cr vs ₹1.25 Cr counts the same as ₹1.25 Cr vs ₹1 Cr.
function priceGap(a: number, b: number) {
  return Math.exp(Math.abs(Math.log(a / b))) - 1;
}

const sameText = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * How close two listings are on the map, as a tier: 0 same locality (or within 4 km), 1 same
 * micro-market (area) or within 8 km, 2 same region or within 15 km, 3 elsewhere in Bengaluru.
 * Names decide first; map pins, when both listings have one, can only bring a listing closer.
 */
function locationTier(base: Property, p: Property): { tier: number; km: number | null } {
  let tier = 3;
  if (p.corridorId === base.corridorId) tier = p.locality && sameText(p.locality, base.locality) ? 0 : 1;
  else if (zoneOfCorridor(p.corridorId) === zoneOfCorridor(base.corridorId)) tier = 2;
  const km = base.geo && p.geo ? haversineKm(base.geo, p.geo) : null;
  if (km != null) tier = Math.min(tier, km <= 4 ? 0 : km <= 8 ? 1 : km <= 15 ? 2 : 3);
  return { tier, km };
}

// Similar listings, for the "Also worth a look" cards and the side-by-side comparison.
// Location comes first: same locality, then same micro-market, then same region, then the rest
// of the city, and a closer group always comes first. Inside a location group, the closest price
// wins (within 15%, 30%, 50%, price unknown, further away); BHK and possession break ties.
// Different segments (an office for a home) or deal types (rent for sale) never qualify, and a
// listing across the city at a very different price is left out.
export function similarProperties(base: Property, all: Property[], limit = 6): SimilarMatch[] {
  const sameKind = (p: Property) => p.segment === base.segment && p.transaction === base.transaction;
  const baseMonths = possessionMonths(base);
  const basePrice = entryPrice(base);

  return all
    .filter((p) => p.id !== base.id && sameKind(p))
    .map((p) => {
      let score = 0;
      const reasons: string[] = [];
      const { tier: place, km } = locationTier(base, p);
      reasons.push(
        place === 0
          ? p.corridorId === base.corridorId && sameText(p.locality, base.locality) ? 'Same locality' : `Nearby${km != null ? ` · ${Number(km.toFixed(1))} km` : ''}`
          : place === 1
            ? p.corridorId === base.corridorId ? 'Same area' : `Nearby${km != null ? ` · ${Number(km.toFixed(1))} km` : ''}`
            : place === 2
              ? 'Same region'
              : '',
      );
      // Cards show the first two reasons as badges; "elsewhere in the city" is not one.
      if (!reasons[0]) reasons.shift();

      const price = entryPrice(p);
      const gap = basePrice != null && price != null ? priceGap(price, basePrice) : null;
      if (gap != null) {
        const cheaper = price! < basePrice!;
        if (gap <= 0.15) reasons.push('Similar price');
        else if (gap <= 0.3) reasons.push(cheaper ? 'Slightly lower price' : 'Slightly higher price');
        else if (gap <= 0.5) reasons.push(cheaper ? 'Lower entry price' : 'A step up');
        // Overlapping price ranges (e.g. ₹90 L – 1.4 Cr against ₹1.1 – 1.6 Cr) are a further hint.
        const top = (x: Property) => Math.max(x.priceMax ?? x.priceMin, x.priceMin);
        if (price! <= top(base) && basePrice! <= top(p)) score += 1;
      }
      const priceTier = gap == null ? 3 : gap <= 0.15 ? 0 : gap <= 0.3 ? 1 : gap <= 0.5 ? 2 : 4;

      const sharedBhk = p.bhkOptions.filter((b) => base.bhkOptions.includes(b));
      if (sharedBhk.length) {
        score += 2;
        reasons.push(`${sharedBhk.slice(0, 2).join(' / ')} BHK too`);
      } else if (p.bhkOptions.some((b) => base.bhkOptions.some((x) => Math.abs(x - b) <= 1))) {
        score += 0.5;
      }
      const months = possessionMonths(p);
      if (Number.isFinite(months) && Number.isFinite(baseMonths) && Math.abs(months - baseMonths) <= 12) score += 0.5;
      if (p.featured) score += 0.25;
      return { property: p, score: 10 * (3 - place) + 2 * (4 - priceTier) + score, reasons, place, priceTier, gap: gap ?? Infinity, km: km ?? Infinity };
    })
    .filter((m) => !(m.place === 3 && m.priceTier === 4))
    .sort((a, b) => a.place - b.place || a.priceTier - b.priceTier || b.score - a.score || a.gap - b.gap || a.km - b.km || a.property.featuredRank - b.property.featuredRank)
    .slice(0, limit)
    .map(({ property, score, reasons, place }) => ({ property, score, reasons, nearby: place <= 2 }));
}
