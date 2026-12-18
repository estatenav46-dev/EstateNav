import type { Metadata } from 'next';
import PropertyResults from './PropertyResults';
import { getCorridors, getDevelopers, getMarketSnapshots, getListingCards, getSettings } from '@/lib/data/cached';
import { pageOpenGraph } from '@/lib/seo';

export const revalidate = 86400; // once a day; admin saves refresh pages at once (app/api/revalidate)

const title = 'Bengaluru property listings';
const description = 'Filter verified Bengaluru homes, plots and workspaces by corridor, BHK, budget, possession and approvals — direct-developer pricing, zero buyer brokerage.';

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/properties' },
  openGraph: pageOpenGraph('/properties', title, description),
};


export default async function PropertiesPage() {
  const [properties, corridors, snapshots, settings, developers] = await Promise.all([getListingCards(), getCorridors(), getMarketSnapshots(), getSettings(), getDevelopers()]);
  const partners = developers.map((d) => ({ id: d.id, name: d.name }));
  return (
    <>
      {/* Filtered links keep results hidden until the filters are applied in the browser. */}
      <script dangerouslySetInnerHTML={{ __html: "if(location.search.length>1)document.documentElement.setAttribute('data-listing-pending','')" }} />
      <PropertyResults properties={properties} corridors={corridors} snapshots={snapshots} costs={settings.costs} costDisclaimer={settings.disclaimers.costs} partners={partners} />
    </>
  );
}
