import { describe, expect, it } from 'vitest';
import { corridors, properties } from '../fixtures';
import { applyListing, DEFAULT_LISTING_STATE, parseListingState, psfOf, serializeListingState } from '@/lib/listingFilters';
import { readSearch } from '@/lib/assistant/answer';
import { distanceFrom, kmLabel } from '@/lib/near';

describe('price per sq.ft', () => {
  it('filters to the range and leaves out listings without a per-sq.ft price', () => {
    const priced = properties.map(psfOf).filter((v): v is number => v != null).sort((a, b) => a - b);
    expect(priced.length).toBeGreaterThan(1);
    const cap = priced[0];
    const hits = applyListing(properties, { ...DEFAULT_LISTING_STATE, psfMax: cap });
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((p) => (psfOf(p) ?? Infinity) <= cap)).toBe(true);
  });

  it('sorts low to high and high to low, unpriced last', () => {
    const up = applyListing(properties, { ...DEFAULT_LISTING_STATE, sort: 'psf-asc' }).map(psfOf);
    const down = applyListing(properties, { ...DEFAULT_LISTING_STATE, sort: 'psf-desc' }).map(psfOf);
    const pricedUp = up.filter((v) => v != null) as number[];
    expect(pricedUp).toEqual([...pricedUp].sort((a, b) => a - b));
    expect((down.filter((v) => v != null) as number[])).toEqual([...pricedUp].sort((a, b) => b - a));
    expect(up.findIndex((v) => v == null)).toBeGreaterThanOrEqual(up.lastIndexOf(pricedUp[pricedUp.length - 1]));
  });

  it('survives the URL round trip, with Near me', () => {
    const state = { ...DEFAULT_LISTING_STATE, psfMin: 6000, psfMax: 8000, near: true, sort: 'psf-asc' as const };
    const qs = serializeListingState(state);
    expect(qs).toContain('near=me');
    expect(parseListingState(new URLSearchParams(qs))).toMatchObject({ psfMin: 6000, psfMax: 8000, near: true, sort: 'psf-asc' });
  });
});

describe('phone search reads questions like the assistant', () => {
  it('turns "3 BHK under ₹1.5 Cr" into filters', () => {
    const r = readSearch('3 BHK under ₹1.5 Cr', properties, corridors);
    expect(r.filtered).toBe(true);
    expect(r.state.bhk).toEqual([3]);
    expect(r.state.max).toBe(15_000_000);
    expect(r.labels).toContain('3 BHK');
  });

  it('leaves a plain name to be searched as text', () => {
    expect(readSearch('zzqx', properties, corridors).filtered).toBe(false);
  });
});

describe('near me', () => {
  it('labels map-pin distances exactly and area distances as estimates', () => {
    expect(kmLabel({ km: 0.4, exact: true })).toBe('Under 1 km from you');
    expect(kmLabel({ km: 4.26, exact: true })).toBe('4.3 km from you');
    expect(kmLabel({ km: 12.6, exact: false })).toBe('≈ 13 km from you');
    const p = properties.find((x) => x.geo);
    if (p) expect(distanceFrom(p.geo!, p)).toEqual({ km: 0, exact: true });
  });
});
