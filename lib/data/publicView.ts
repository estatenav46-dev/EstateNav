import { absoluteUrl } from '@/lib/site';
import type { ImageRef, Property } from './types';

/**
 * What public pages may see. Listings reach client components (cards, compare, the detail
 * page), so the real links of "on request" documents are replaced before they leave the
 * server: visitors ask for those through the lead form instead.
 */
/**
 * The listing as list pages need it (cards, search, compare, shortlist): long text, plans,
 * documents, charges and the rest of the detail page are left out so pages load faster.
 */
const CARD_NEARBY = new Set(['it-park', 'landmark', 'metro', 'railway', 'bus', 'school', 'college', 'hospital']);

export function toCardView(property: Property): Property {
  return {
    ...property,
    description: '',
    highlights: [],
    specifications: [],
    // Only what lists read: IT parks (tech-park search) and transit, schools and hospitals (comparison table).
    nearby: property.nearby.filter((n) => CARD_NEARBY.has(n.category)),
    documents: [],
    extraDetails: [],
    charges: [],
    paymentPlan: { type: property.paymentPlan.type, bookingPct: property.paymentPlan.bookingPct, stages: [] },
    commute: [],
    configurations: property.configurations.map((c) => ({ ...c, floorPlanImageId: null, notes: '' })),
    media: {
      ...property.media,
      // Cards need the picture, not storage paths or blurred previews (the cover keeps its preview).
      cover: { ...property.media.cover, storagePath: '' },
      floorPlans: [],
      masterPlan: null,
      brochure: null,
      gallery: property.media.gallery.slice(0, 8).map(leanImage),
    },
  };
}

const leanImage = (img: ImageRef): ImageRef => ({ ...img, storagePath: '', blurDataURL: '' });

/**
 * The card for pages that only show photos, names and prices (home page rails, hero): no nearby
 * places, amenities, SEO text or commute data, which those pages never read. Keeps the data a
 * phone downloads with the home page small.
 */
export function toTeaserCard(card: Property): Property {
  return { ...card, nearby: [], amenities: [], commute: [], tagline: card.tagline, seo: { title: '', description: '', ogImageId: null } };
}

export function toPublicProperty(property: Property): Property {
  const { gallery, cover, floorPlans } = property.media;
  // A cover that was removed from the gallery in the admin must not keep showing: fall back to
  // the first gallery photo. Floor-plan links to deleted plans are dropped too.
  const liveCover = gallery.length ? gallery.find((img) => img.id === cover.id) ?? gallery[0] : cover;
  const planIds = new Set(floorPlans.map((p) => p.id));
  const configurations = property.configurations.map((c) => (c.floorPlanImageId && !planIds.has(c.floorPlanImageId) ? { ...c, floorPlanImageId: null } : c));
  const placeholder = absoluteUrl(`/properties/${property.slug}#documents`);
  // Blurred previews (~1.2 KB each) are kept for the cover only. On every gallery photo and plan
  // they made the catalogue too big for Next.js's 2 MB data cache, so it was never cached.
  const lean = (img: ImageRef): ImageRef => (img.id === liveCover.id ? img : { ...img, blurDataURL: '' });
  return {
    ...property,
    configurations,
    media: {
      ...property.media,
      cover: liveCover,
      gallery: gallery.map(lean),
      floorPlans: floorPlans.map(lean),
      masterPlan: property.media.masterPlan ? lean(property.media.masterPlan) : null,
    },
    documents: property.documents.map((d) => (d.access === 'on-request' ? { ...d, url: placeholder, storagePath: '' } : d)),
  };
}
