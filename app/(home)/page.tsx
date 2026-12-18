import type { Metadata } from 'next';
import { HomeHero } from '@/components/home/HomeHero';
import { MarketTicker } from '@/components/home/MarketTicker';
import { RegionTiles } from '@/components/home/RegionTiles';
import { HomeShortcuts } from '@/components/home/HomeShortcuts';
import { NeedTiles } from '@/components/home/NeedTiles';
import { TechParkTiles } from '@/components/home/TechParkTiles';
import { HomeCatalogue } from '@/components/home/HomeCatalogue';
import { PartnerWall } from '@/components/home/PartnerWall';
import { ForYou } from '@/components/home/ForYou';
import { SavedRail } from '@/components/home/SavedRail';
import { AdvisoryBand } from '@/components/home/AdvisoryBand';
import { FromTheBlog } from '@/components/home/FromTheBlog';
import { JsonLd } from '@/components/ui/JsonLd';
import { getCorridors, getDevelopers, getMarketSnapshots, getPublishedBlogs, getListingCards, getSettings } from '@/lib/data/cached';
import { realEstateAgentJsonLd } from '@/lib/seo';
import { toTeaserCard } from '@/lib/data/publicView';

export const revalidate = 86400; // once a day; admin saves refresh pages at once (app/api/revalidate)

export const metadata: Metadata = {
  title: { absolute: 'EstateNav | Verified Bengaluru homes, plots & workspaces' },
  description:
    'Verified Bengaluru homes, plots and workspaces on Sarjapur Road, Whitefield, ORR, Electronic City and North Bengaluru — direct-developer pricing and zero buyer brokerage.',
  alternates: { canonical: '/' },
};

// Hero (auto-cycling segments) → market pulse → region → need → tech parks → channel partners → your brief / picks → blog → advisory.
export default async function HomePage() {
  const [properties, corridors, snapshots, settings, posts, developers] = await Promise.all([
    getListingCards(),
    getCorridors(),
    getMarketSnapshots(),
    getSettings(),
    getPublishedBlogs(),
    getDevelopers(),
  ]);

  // Interactive sections (sent to the browser) get slim cards; server-rendered sections such as
  // regions and tech parks use the full cards without adding to the page's download.
  const teasers = properties.map(toTeaserCard);
  const projectCounts: Record<string, number> = {};
  for (const p of properties) projectCounts[p.developerId] = (projectCounts[p.developerId] ?? 0) + 1;

  return (
    <main id="main">
      <HomeCatalogue properties={teasers}>
      <JsonLd data={realEstateAgentJsonLd(settings, corridors.map((c) => c.name))} />
      <HomeHero corridors={corridors} />
      <MarketTicker snapshots={snapshots} corridors={corridors} />
      <SavedRail />
      <HomeShortcuts />
      <RegionTiles properties={properties} advisorName={settings.agent.name} whatsapp={settings.contact.whatsapp} />
      <NeedTiles properties={properties} />
      <TechParkTiles properties={properties} whatsapp={settings.contact.whatsapp} />
      <PartnerWall developers={developers} projectCounts={projectCounts} />
      <ForYou settings={settings} />
      <FromTheBlog posts={posts} />
      <AdvisoryBand settings={settings} />
      </HomeCatalogue>
    </main>
  );
}
