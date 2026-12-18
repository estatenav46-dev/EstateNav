import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PropertyDetail from './PropertyDetail';
import { JsonLd } from '@/components/ui/JsonLd';
import { getCorridors, getDevelopers, getListingCards, getOfficeHubs, getPublishedProperty, getSettings } from '@/lib/data/cached';
import { breadcrumbJsonLd, faqJsonLd, pageOpenGraph, propertyBreadcrumbs, propertyFaqs, propertyJsonLd, propertyListingJsonLd, propertyPlaceJsonLd, propertySeo } from '@/lib/seo';
import { similarProperties } from '@/lib/similar';
import { BrowseAreas } from '@/components/layout/BrowseAreas';

export const revalidate = 86400; // once a day; admin saves refresh pages at once (app/api/revalidate)

// Pages listed here are built ahead; any other slug renders on its first visit. If the database
// can't be read during the build, build none ahead rather than failing the deploy.
export async function generateStaticParams() {
  try {
    const properties = await getListingCards();
    return properties.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const property = await getPublishedProperty(params.slug);
  // Not found here, before the page streams, so the response is a real 404 (not a soft 404).
  if (!property) notFound();
  const { title, description } = propertySeo(property);
  return {
    title: { absolute: `${title} | EstateNav` },
    description,
    alternates: { canonical: `/properties/${property.slug}` },
    openGraph: pageOpenGraph(`/properties/${property.slug}`, title, description, {
      images: [{ url: property.media.cover.url, alt: property.media.cover.alt, width: property.media.cover.width, height: property.media.cover.height }],
    }),
  };
}

export default async function PropertyPage({ params }: { params: { slug: string } }) {
  const property = await getPublishedProperty(params.slug);
  if (!property) notFound();
  const [all, corridors, developers, hubs, settings] = await Promise.all([getListingCards(), getCorridors(), getDevelopers(), getOfficeHubs(), getSettings()]);
  // Similar homes (area, BHK, price) for the rail and the automatic comparison.
  const similar = similarProperties(property, all, 6);
  // Projects the comparison can swap in: the closest matches, not the whole catalogue (which would
  // add ~1 MB to every project page).
  const comparePool = similarProperties(property, all, 12).map((m) => m.property);
  const related = similar.map((m) => m.property);

  return (
    <>
      <JsonLd
        data={[propertyListingJsonLd(property), propertyJsonLd(property), propertyPlaceJsonLd(property), faqJsonLd(propertyFaqs(property)), breadcrumbJsonLd(propertyBreadcrumbs(property, corridors))].filter(Boolean)}
      />
      <BrowseAreas currentSlug={property.slug} corridorId={property.corridorId} />
      <PropertyDetail
        property={property}
        developer={developers.find((d) => d.id === property.developerId) ?? null}
        corridors={corridors}
        hubs={hubs}
        related={related}
        similar={similar}
        allProperties={comparePool}
        settings={settings}
      />
    </>
  );
}
