import { cache } from 'react';
import { unstable_cache, unstable_noStore } from 'next/cache';
import { getRepos } from '.';
import { registerCorridorZones } from '@/lib/regions';
import { toCardView, toPublicProperty } from './publicView';
import { cacheGeneration } from './cacheGeneration';
import type { Property } from './types';

// Cached reads for public pages (ISR on Vercel). Admin publish actions call
// revalidateTag('properties' | 'catalogue' | 'settings') through /api/revalidate, so admin changes
// show at once; the timed refresh is only a safety net. It is kept long (1 day): every refresh
// re-reads whole Firestore collections and rebuilds pages, and an hourly timer used up both
// Firestore's daily read quota and Vercel's monthly ISR-write and CPU limits. Development keeps data for 30s.
const REVALIDATE = process.env.NODE_ENV === 'development' ? 30 : 86400;

// During `next build` many pages render in parallel and each would read the same collections.
// Share one read per collection per build worker instead.
const isBuild = process.env.NEXT_PHASE === 'phase-production-build';
const buildMemo = new Map<string, Promise<unknown>>();
function once<T>(key: string, read: () => Promise<T>): () => Promise<T> {
  return () => {
    if (!isBuild) return read();
    let hit = buildMemo.get(key) as Promise<T> | undefined;
    if (!hit) {
      // A failed read stays failed for the rest of the build, so the other pages don't retry it.
      hit = read();
      buildMemo.set(key, hit);
    }
    return hit;
  };
}

// If Firestore refuses a read during the build (for example "Quota exceeded"), don't fail the whole
// deploy: the page is left out of the build and rendered on its first visit instead
// (unstable_noStore marks it dynamic). Outside the build, errors are thrown as usual.
function guard<A extends unknown[], T>(read: (...args: A) => Promise<T>): (...args: A) => Promise<T> {
  return async (...args: A) => {
    try {
      return await read(...args);
    } catch (error) {
      if (isBuild) {
        console.warn(`[data] Firestore read failed during build; the page will render on first visit instead. ${(error as Error)?.message ?? error}`);
        unstable_noStore();
      }
      throw error;
    }
  };
}

// Cached read stored under the current data version (lib/data/cacheGeneration.ts), so an admin
// save (which bumps the version) is followed by fresh data, never one more round of the old.
function versioned<A extends unknown[], T>(key: string, read: (...args: A) => Promise<T>, tags: string[]): (...args: A) => Promise<T> {
  return async (...args: A) => {
    const generation = await currentGeneration();
    return unstable_cache(read, [key, generation], { tags, revalidate: REVALIDATE })(...args);
  };
}
// Read once per page build (React's per-request cache), not once per data type.
const currentGeneration = once('generation', cache(cacheGeneration));

// Published listings that are not hidden and whose partner is not hidden (both set in the admin).
async function loadPublished() {
  const repos = getRepos();
  const [properties, developers] = await Promise.all([repos.properties.list({ status: 'published' }), repos.developers.list()]);
  const hiddenPartners = new Set(developers.filter((d) => d.hidden).map((d) => d.id));
  return properties.filter((p) => !p.hidden && !hiddenPartners.has(p.developerId)).map(toPublicProperty);
}

// Every list (home, explore, header, similar homes, compare) uses the card view of the catalogue:
// about 1 MB for 84 listings, inside Next.js's 2 MB limit per cached entry. (The full catalogue,
// ~1.7 MB and growing, is not cached as one entry: past 2 MB Next.js silently skips caching and
// every page view re-reads Firestore.) Project pages read their own listing below.
const cachedCards = guard(versioned('published-cards-v1', once('cards', async () => (await loadPublished()).map(toCardView)), ['properties', 'catalogue']));

// One project page's full listing: a single-document read, cached per slug and refreshed by the
// same tags as the catalogue.
const cachedProperty = guard(
  versioned(
    'published-property-v1',
    async (slug: string): Promise<Property | null> => {
      const repos = getRepos();
      const property = await repos.properties.getBySlug(slug);
      if (!property || property.status !== 'published' || property.hidden) return null;
      const developer = property.developerId ? await repos.developers.get(property.developerId) : null;
      if (developer?.hidden) return null;
      return toPublicProperty(property);
    },
    ['properties', 'catalogue'],
  ),
);
const cachedCorridors = guard(versioned('corridors', once('corridors', () => getRepos().corridors.list()), ['catalogue']));

/** Corridors, with their admin-set regions registered for zoneOfCorridor(). */
export async function getCorridors() {
  const corridors = await cachedCorridors();
  registerCorridorZones(corridors);
  return corridors;
}

/** Published listings as cards (lighter than full records); corridors load alongside so region lookups are ready. */
export async function getListingCards() {
  const [cards] = await Promise.all([cachedCards(), getCorridors()]);
  return cards;
}

/** One published listing in full, or null. */
export async function getPublishedProperty(slug: string) {
  const [property] = await Promise.all([cachedProperty(slug), getCorridors()]);
  return property;
}

/** The data version this page is built from (see lib/data/cacheGeneration.ts). */
export const getDataVersion = () => currentGeneration();

/** Partners shown on the website (hidden ones are left out). */
export const getDevelopers = guard(versioned('developers-visible', once('developers', async () => (await getRepos().developers.list()).filter((d) => !d.hidden)), ['catalogue']));
export const getOfficeHubs = guard(versioned('office-hubs', once('office-hubs', () => getRepos().corridors.listOfficeHubs()), ['catalogue']));
export const getMarketSnapshots = guard(versioned('market-snapshots', once('market', () => getRepos().corridors.listMarketSnapshots()), ['catalogue']));
export const getPublishedBlogs = guard(versioned('published-blogs', once('blogs', () => getRepos().blogs.listPublished()), ['blogs']));
export const getSettings = guard(versioned('site-settings', once('settings', () => getRepos().settings.get()), ['settings']));
