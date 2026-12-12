import type { BlogPost, Corridor, Property, SiteSettings } from './data/types';
import { allLandingPages, landingFacts, landingHeading, landingSummary, priceRangeText } from './landing';
import { formatSqftRange } from './price';
import { priceLabel, rateLabel, unitGroupLabel } from './property';
import { liveZones } from './regions';
import { SITE_URL, SOCIAL_PROFILES } from './site';

// Plain-text maps of the site for AI assistants (llmstxt.org), rebuilt from the live listings so
// answers about "flats in Whitefield" or a project's price can cite the right EstateNav page.
// /llms.txt is the short index; /llms-full.txt adds every project's unit sizes, prices and facts.

interface LlmsData {
  properties: Property[];
  corridors: Corridor[];
  settings: SiteSettings;
  posts: BlogPost[];
}

function intro({ properties, settings }: LlmsData): string[] {
  const facts = landingFacts(properties);
  const range = priceRangeText(facts);
  return [
    '# EstateNav',
    '',
    `> EstateNav (estatenav.in) is a Bengaluru (Bangalore) property advisory and authorised channel partner of developers. It lists verified new flats, villas, plots and office spaces with direct-developer pricing, zero buyer brokerage and K-RERA registration details. ${facts.count} projects are listed${range ? `, priced ${range}` : ''}.`,
    '',
    '## Key facts',
    '',
    `- Coverage: Bengaluru only. Regions with listings today: ${liveZones(properties).filter((z) => z.id !== 'other').map((z) => `${z.name} (${z.areas.replace(/ · /g, ', ')})`).join('; ')}.`,
    '- Buyers pay no brokerage: EstateNav is paid by the developers it is an authorised channel partner of, and shares the developer\'s own price sheet.',
    '- Every listing shows its K-RERA (Karnataka RERA) registration number where the developer has one, with a link to verify it on the Karnataka RERA portal.',
    '- Free for buyers: site visits, developer price sheets, floor plans, cost breakdowns and home-loan help.',
    '- EstateNav is run by a K-RERA registered real estate agent; registration details are in the footer of every page.',
    `- Contact: ${settings.contact.phoneDisplay}, ${settings.contact.email}.`,
    `- Owners can list a flat, plot or office at ${SITE_URL}/contact?intent=list-property.`,
    `- Social: ${Object.values(SOCIAL_PROFILES).join(', ')}`,
    '',
    'Prices are developer guide prices and change often; always point users to the project page or an EstateNav advisor for the latest price sheet.',
    '',
  ];
}

function searches({ properties, corridors }: LlmsData): string[] {
  const pages = allLandingPages(properties, corridors);
  return [
    '## Search by area and type',
    '',
    `- [All property in Bangalore](${SITE_URL}/bangalore): every listed project by area`,
    ...pages.map((p) => `- [${landingHeading(p)}](${SITE_URL}${p.path}): ${landingSummary(p).split('. ')[0]}.`),
    '',
  ];
}

function guides({ posts }: LlmsData): string[] {
  return [
    '## Guides',
    '',
    `- [Blog: Bengaluru property guides](${SITE_URL}/blogs)`,
    ...posts.slice(0, 60).map((p) => `- [${p.title}](${SITE_URL}/blogs/${p.slug})${p.excerpt ? `: ${p.excerpt.replace(/\s+/g, ' ')}` : ''}`),
    `- [Contact an advisor](${SITE_URL}/contact)`,
    '',
  ];
}

const configs = (p: Property) => Array.from(new Set(p.configurations.map((c) => c.label))).slice(0, 4).join(', ') || p.segment;

export function llmsIndex(data: LlmsData): string {
  return [
    ...intro(data),
    `A fuller version with unit sizes, prices and project facts for every listing: ${SITE_URL}/llms-full.txt`,
    '',
    ...searches(data),
    '## Projects',
    '',
    ...data.properties.map(
      (p) =>
        `- [${p.title}](${SITE_URL}/properties/${p.slug}): ${p.developerName}; ${p.locality}, ${p.corridorName}, Bengaluru; ${configs(p)}; ${priceLabel(p)}; ${p.possession.label}${p.rera.number ? `; K-RERA ${p.rera.number}` : ''}`,
    ),
    '',
    ...guides(data),
  ].join('\n');
}

function projectBlock(p: Property): string[] {
  const units = p.configurations.map((c) => {
    const size = formatSqftRange(c.carpetSqftMin, c.carpetSqftMax);
    const sba = formatSqftRange(c.superSqftMin, c.superSqftMax);
    const price = p.priceOnRequest || c.priceMin == null ? null : priceLabel({ ...p, priceMin: c.priceMin, priceMax: c.priceMax });
    return `  - ${unitGroupLabel(c)}${c.label !== unitGroupLabel(c) ? ` (${c.label})` : ''}${size ? `; ${p.segment === 'plot' ? 'plot' : 'carpet'} ${size}` : ''}${sba ? `; super built-up ${sba}` : ''}${price ? `; ${price}` : ''}${c.availability === 'sold-out' ? '; sold out' : ''}`;
  });
  const near = p.nearby.slice(0, 8).map((n) => `${n.name}${n.distanceKm != null ? ` (${Number(n.distanceKm.toFixed(1))} km)` : ''}`);
  const f = p.facts;
  const scale = [f.landAcres ? `${f.landAcres} acres` : null, f.towers ? `${f.towers} towers` : null, f.totalUnits ? `${f.totalUnits} units` : null, f.floors ? `${f.floors} floors` : null, f.openSpacePct ? `${f.openSpacePct}% open space` : null].filter(Boolean);
  return [
    `### ${p.title}${p.phase ? ` (${p.phase})` : ''}`,
    '',
    `- Page: ${SITE_URL}/properties/${p.slug}`,
    `- Developer: ${p.developerName}`,
    `- Location: ${p.locality}, ${p.corridorName}, Bengaluru${p.address ? ` (${p.address})` : ''}`,
    `- Type: ${p.propertyType.replace('-', ' ')}${p.transaction === 'rent' ? ', for rent' : ''}`,
    `- Price: ${priceLabel(p)}${rateLabel(p) ? ` (${rateLabel(p)})` : ''}${p.priceNote ? `, ${p.priceNote}` : ''}`,
    `- Possession: ${p.possession.label}`,
    `- K-RERA: ${p.rera.number ?? 'shared on request'}`,
    ...(scale.length ? [`- Project size: ${scale.join(', ')}`] : []),
    ...(p.tagline ? [`- Summary: ${p.tagline}`] : []),
    ...(units.length ? ['- Unit types:', ...units] : []),
    ...(p.amenities.length ? [`- Amenities: ${p.amenities.slice(0, 15).join(', ')}`] : []),
    ...(near.length ? [`- Nearby: ${near.join(', ')}`] : []),
    '',
  ];
}

export function llmsFull(data: LlmsData): string {
  return [...intro(data), ...searches(data), '## Projects in detail', '', ...data.properties.flatMap(projectBlock), ...guides(data)].join('\n');
}
