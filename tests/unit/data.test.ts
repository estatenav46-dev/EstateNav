import { describe, expect, it } from 'vitest';
import { properties, variant } from '../fixtures';
import { toCardView, toPublicProperty } from '@/lib/data/publicView';
import { propertySchema } from '@/lib/data/schemas';
import { registerCorridorZones, zoneOfCorridor } from '@/lib/regions';
import { similarProperties } from '@/lib/similar';
import { mockRepos } from '@/lib/data/adapters/mock';

describe('sample data', () => {
  it('every sample listing passes the data model', () => {
    for (const p of properties) expect(propertySchema.safeParse(p).success).toBe(true);
  });

  it('has unique ids and slugs', () => {
    expect(new Set(properties.map((p) => p.id)).size).toBe(properties.length);
    expect(new Set(properties.map((p) => p.slug)).size).toBe(properties.length);
  });

  it('the mock repository returns only published listings', async () => {
    const published = await mockRepos.properties.list({ status: 'published' });
    expect(published.every((p) => p.status === 'published')).toBe(true);
  });
});

describe('what reaches the browser', () => {
  it('removes links to on-request documents', () => {
    const p = variant({
      documents: [
        { id: 'd1', label: 'Price sheet', kind: 'price-sheet', access: 'on-request', url: 'https://secret.example/price.pdf', storagePath: 'x', bytes: null, external: false },
        { id: 'd2', label: 'Brochure', kind: 'brochure', access: 'public', url: 'https://cdn.example/brochure.pdf', storagePath: 'y', bytes: null, external: false },
      ] as never,
    });
    const pub = toPublicProperty(p);
    expect(JSON.stringify(pub)).not.toContain('secret.example');
    expect(pub.documents.find((d) => d.id === 'd2')?.url).toBe('https://cdn.example/brochure.pdf');
  });

  it('falls back to the first gallery photo when the cover was removed', () => {
    const p = properties.find((x) => x.media.gallery.length > 1)!;
    const removed = { ...p, media: { ...p.media, cover: { ...p.media.cover, id: 'gone' } } };
    expect(toPublicProperty(removed).media.cover.id).toBe(p.media.gallery[0].id);
  });

  it('keeps cards light: no description, documents or full gallery', () => {
    const card = toCardView(properties[0]);
    expect(card.description).toBe('');
    expect(card.documents).toEqual([]);
    expect(card.media.gallery.length).toBeLessThanOrEqual(8);
  });
});

describe('regions', () => {
  it('uses the region set in the admin over the built-in map', () => {
    registerCorridorZones([{ id: 'test-area', zone: 'north' }]);
    expect(zoneOfCorridor('test-area')).toBe('north');
  });

  it('puts unknown areas under "other"', () => {
    expect(zoneOfCorridor('nowhere-at-all')).toBe('other');
  });
});

describe('similar homes', () => {
  it('never suggests the listing itself, and respects the limit', () => {
    for (const p of properties) {
      const similar = similarProperties(p, properties, 3);
      expect(similar.length).toBeLessThanOrEqual(3);
      expect(similar.some((m) => m.property.id === p.id)).toBe(false);
    }
  });

  it('copes with a catalogue of one', () => {
    expect(similarProperties(properties[0], [properties[0]])).toEqual([]);
  });

  it('ranks listings by location first, then by how close the price is', () => {
    const base = { ...properties.find((p) => !p.priceOnRequest && p.priceMin > 0)!, geo: null };
    const kin = { segment: base.segment, transaction: base.transaction, priceOnRequest: false, featured: false, geo: null };
    // Same area, but 40% dearer.
    const sameArea = { ...base, ...kin, id: 'same-area', slug: 'same-area', locality: 'Another locality', priceMin: Math.round(base.priceMin * 1.4), priceMax: null };
    // Same area and locality, at nearly the same price.
    const sameLocality = { ...base, ...kin, id: 'same-locality', slug: 'same-locality', priceMin: Math.round(base.priceMin * 1.05), priceMax: null };
    // Another part of the city at exactly the same price.
    const farSamePrice = { ...base, ...kin, id: 'far', slug: 'far', corridorId: 'elsewhere-area', locality: 'Far away', priceMin: base.priceMin, priceMax: null };
    // Same area, two prices: the closer price comes first.
    const sameAreaCloser = { ...base, ...kin, id: 'same-area-closer', slug: 'same-area-closer', locality: 'Another locality', priceMin: Math.round(base.priceMin * 1.1), priceMax: null };
    const order = similarProperties(base, [base, farSamePrice, sameArea, sameAreaCloser, sameLocality]).map((m) => m.property.id);
    expect(order).toEqual(['same-locality', 'same-area-closer', 'same-area', 'far']);
    // Only nearby matches are compared automatically.
    const nearby = Object.fromEntries(similarProperties(base, [base, farSamePrice, sameLocality]).map((m) => [m.property.id, m.nearby]));
    expect(nearby).toEqual({ 'same-locality': true, far: false });
    expect(similarProperties(base, [base, sameLocality])[0].reasons.slice(0, 2)).toEqual(['Same locality', 'Similar price']);
  });

  it('counts a listing a few km away on the map as nearby, whatever its area is called', () => {
    const base = { ...properties.find((p) => !p.priceOnRequest && p.priceMin > 0)!, geo: { lat: 12.97, lng: 77.75 } };
    const kin = { segment: base.segment, transaction: base.transaction, priceOnRequest: false, featured: false };
    const nextDoor = { ...base, ...kin, id: 'next-door', slug: 'next-door', corridorId: 'elsewhere-area', locality: 'Elsewhere', geo: { lat: 12.98, lng: 77.76 }, priceMin: Math.round(base.priceMin * 1.4), priceMax: null };
    const far = { ...base, ...kin, id: 'far', slug: 'far', corridorId: 'elsewhere-area', locality: 'Far', geo: { lat: 13.1, lng: 77.4 }, priceMin: base.priceMin, priceMax: null };
    expect(similarProperties(base, [base, far, nextDoor]).map((m) => m.property.id)).toEqual(['next-door', 'far']);
  });

  it('leaves out a listing across the city at a very different price', () => {
    const base = { ...properties.find((p) => !p.priceOnRequest && p.priceMin > 0)!, geo: null };
    const kin = { segment: base.segment, transaction: base.transaction, priceOnRequest: false, geo: null };
    const farAndPricey = { ...base, ...kin, id: 'far-pricey', slug: 'far-pricey', corridorId: 'elsewhere-area', priceMin: base.priceMin * 3, priceMax: null };
    expect(similarProperties(base, [base, farAndPricey])).toEqual([]);
  });
});
