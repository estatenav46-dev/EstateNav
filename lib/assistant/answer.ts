import type { BlogPost, Corridor, Property, SiteSettings } from '@/lib/data/types';
import { applyListing, DEFAULT_LISTING_STATE, PURPOSES, relaxSuggestions, serializeListingState, type ListingState } from '@/lib/listingFilters';
import { formatINR } from '@/lib/price';
import { bhkLabel, priceLabel, SEGMENT_NOUN, sizeLabel, statusChip } from '@/lib/property';
import { liveZones, zoneById, zoneOfCorridor, ZONES } from '@/lib/regions';
import { TECH_PARKS } from '@/lib/techParks';
import { whatsAppLink } from '@/lib/contact';

// The site assistant. It answers only from the published catalogue, the blog and the site
// settings, so it never states a price, date or registration that isn't on the site. Questions
// it can't place get suggestions and a WhatsApp hand-off to the advisor.

export type AssistantCard = { title: string; href: string; image: string; place: string; price: string; meta: string };
export type AssistantAction = { label: string; href: string; external?: boolean };
export type AssistantReply = {
  text: string;
  facts?: { label: string; value: string }[];
  cards?: AssistantCard[];
  actions?: AssistantAction[];
  suggestions?: string[];
};

export type AssistantData = {
  properties: Property[];
  blogs: BlogPost[];
  corridors: Corridor[];
  settings: Pick<SiteSettings, 'contact' | 'agent'>;
};

export const STARTER_QUESTIONS = [
  '3 BHK under ₹1.5 Cr',
  'Ready to move homes',
  'New launches in North Bengaluru',
  'Homes near Manyata Tech Park',
  'Plots for sale',
  'Is there any brokerage?',
  'Talk to an advisor',
];

export const PROJECT_QUESTIONS = ['Price of this project', 'When is possession?', 'K-RERA number', 'Book a site visit'];

const MAX_CARDS = 4;

const norm = (text: string) =>
  ` ${text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/₹/g, ' rs ')
    .replace(/(\d)\s*bhk/g, '$1bhk')
    .replace(/[^a-z0-9.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
const has = (text: string, re: RegExp) => re.test(text);
const word = (w: string) => new RegExp(`\\s${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s`);

// Words that don't single out one project when they appear in its name.
const GENERIC = new Set([
  'the', 'and', 'at', 'by', 'of', 'in', 'phase', 'tower', 'towers', 'block', 'park', 'city', 'homes', 'home', 'residency', 'residences', 'heights', 'enclave', 'gardens', 'garden',
  'villas', 'villa', 'apartments', 'apartment', 'plots', 'plot', 'project', 'road', 'north', 'south', 'east', 'west', 'bengaluru', 'bangalore', 'new', 'one', 'grand', 'royal', 'i', 'ii', 'iii', '1', '2', '3',
  'group', 'limited', 'ltd', 'properties', 'developers', 'enterprises', 'builders', 'constructions', 'infra', 'projects', 'estates', 'realty', 'pvt', 'private', 'india', 'life', 'living',
]);
const tokens = (text: string) => norm(text).trim().split(' ').filter(Boolean);

function developerKey(name: string) {
  return tokens(name).find((t) => !GENERIC.has(t) && t.length >= 3) ?? null;
}

/** "Kodathi, Sarjapur Road" without repeating the area when the locality already names it. */
function placeOf(p: Property) {
  const loc = (p.locality ?? '').trim();
  const area = (p.corridorName ?? '').trim();
  if (!loc) return area;
  if (!area) return loc;
  const l = norm(loc);
  const a = norm(area);
  return l.includes(a.trim()) || a.includes(` ${tokens(loc)[0]} `) ? loc : `${loc}, ${area}`;
}

/** Status, plus the possession date when the listing gives one. */
function possessionOf(p: Property) {
  if (p.possession.status === 'ready') return 'Ready to move';
  const label = p.possession.label?.trim();
  return label && /\d/.test(label) && label.toLowerCase() !== statusChip(p).toLowerCase() ? `${statusChip(p)} · possession ${label}` : statusChip(p);
}

function card(p: Property): AssistantCard {
  const units = Array.from(new Set(p.bhkOptions.map(bhkLabel))).slice(0, 3).join(', ');
  return {
    title: p.title,
    href: `/properties/${p.slug}`,
    image: p.media.cover.url,
    place: placeOf(p),
    price: priceLabel(p),
    meta: [units, statusChip(p)].filter(Boolean).join(' · '),
  };
}

function exploreHref(s: ListingState) {
  const qs = serializeListingState(s);
  return qs ? `/properties?${qs}` : '/properties';
}

// ---------- reading the question ----------

const UNIT: Record<string, number> = { cr: 1e7, crore: 1e7, crores: 1e7, c: 1e7, l: 1e5, lakh: 1e5, lakhs: 1e5, lac: 1e5, lacs: 1e5, k: 1e3 };
const AMOUNT = String.raw`(\d+(?:\.\d+)?)\s*(crores?|cr|c|lakhs?|lacs?|lac|l|k)?`;

function readBudget(q: string): { min: number | null; max: number | null } | null {
  const range = q.match(new RegExp(String.raw`(?:rs\s*)?${AMOUNT}\s*(?:-|to|and)\s*(?:rs\s*)?${AMOUNT}\b`));
  if (range && (range[2] || range[4])) {
    const a = Number(range[1]) * UNIT[range[2] ?? range[4]!];
    const b = Number(range[3]) * UNIT[range[4] ?? range[2]!];
    return { min: Math.min(a, b), max: Math.max(a, b) };
  }
  const one = q.match(new RegExp(String.raw`(?:rs\s*)?${AMOUNT}\b`, 'g'))?.map((m) => m.trim()).find((m) => /(crores?|cr|c|lakhs?|lacs?|lac|l|k)$/.test(m) || m.startsWith('rs'));
  if (!one) return null;
  const parts = one.match(new RegExp(AMOUNT))!;
  const value = Number(parts[1]) * (parts[2] ? UNIT[parts[2]] : 1);
  if (!value || value < 1000) return null;
  const before = q.slice(0, q.indexOf(one));
  if (/(above|over|more than|minimum|min|starting|from|at least|greater than)\s*$/.test(before.trim() + ' ') || /(above|over|more than|minimum|at least)\s+(rs\s*)?$/.test(before)) return { min: value, max: null };
  return { min: null, max: value };
}

type Parsed = { state: ListingState; labels: string[]; filtered: boolean };

function readFilters(q: string, data: AssistantData): Parsed {
  const s: ListingState = { ...DEFAULT_LISTING_STATE };
  const labels: string[] = [];

  const bhk = Array.from(q.matchAll(/(\d(?:\.5)?)bhk/g)).map((m) => Number(m[1])).filter((n) => n > 0 && n <= 6);
  if (bhk.length) {
    s.bhk = Array.from(new Set(bhk.map((b) => (b >= 5 ? 5 : b))));
    labels.push(s.bhk.map(bhkLabel).join(' or '));
  }
  const budget = readBudget(q.replace(/\d(?:\.5)?bhk/g, ' '));
  if (budget) {
    s.min = budget.min;
    s.max = budget.max;
    labels.push(budget.min != null && budget.max != null ? `${formatINR(budget.min)}–${formatINR(budget.max)}` : budget.max != null ? `under ${formatINR(budget.max)}` : `above ${formatINR(budget.min!)}`);
  }

  if (has(q, /\s(office|offices|office space|commercial|workspace|workspaces|shop|retail)\s/)) s.seg = 'commercial';
  else if (has(q, /\s(rent|rental|rentals|lease|to let)\s/)) s.seg = 'rent';
  else if (has(q, /\s(plot|plots|land|site|sites|plotted)\s/)) s.seg = 'plot';
  else if (has(q, /\s(villa|villas|row house|villament)\s/)) {
    s.ptype = ['villa', 'row-house', 'villament'];
    labels.push('villas');
  } else if (has(q, /\s(flat|flats|apartment|apartments)\s/)) s.seg = 'residential';

  if (has(q, /\s(ready to move|ready to occupy|ready possession|ready|rtm|immediate possession)\s/)) {
    s.possession = 'ready';
    labels.push('ready to move');
  } else if (has(q, /\s(new launch|new launches|newly launched|launch|launches|pre launch|prelaunch|upcoming)\s/)) {
    s.status = ['pre-launch', 'new-launch'];
    labels.push('new launches');
  } else if (has(q, /\sunder construction\s/)) {
    s.status = ['under-construction'];
    labels.push('under construction');
  }

  // Buying for: stay (to live in) or investment, the same groups as the Explore page chips.
  const purposeWords: [RegExp, (typeof PURPOSES)[number]['id']][] = [
    [/\s(invest|investment|investor|investors|nri|nris|abroad|overseas|rental income|returns|appreciation)\s/, 'invest'],
    [/\s(for stay|to stay|stay|to live|live in|self use|own use|end use|first home|first time|first-time|family|upgrade|upgrading|senior|retire|retirement)\s/, 'stay'],
  ];
  const purpose = purposeWords.find(([re]) => has(q, re));
  if (purpose) {
    const group = PURPOSES.find((g) => g.id === purpose[1])!;
    s.lens = group.lenses;
    labels.push(group.label.toLowerCase());
  }

  // A park counts when it's named ("Manyata", "ITPL", "Wipro"). Its short label is often a place
  // ("Sarjapur Road"), so that only counts with "near…": "2 BHK on Sarjapur Road" is about the road.
  const nearWords = has(q, /\s(near|nearby|close to|closer to|walking distance|tech park|it park|office|work|working|commute)\s/);
  const parkHit = TECH_PARKS.find((p) => q.includes(norm(p.name)) || p.match.test(q) || (nearWords && has(q, word(norm(p.short).trim()))));

  // Place: locality, then area (corridor), then region.
  const localities = Array.from(new Set(data.properties.map((p) => p.locality).filter(Boolean))).sort((a, b) => b.length - a.length);
  const corridors = data.corridors.filter((c) => c.name).sort((a, b) => b.name.length - a.name.length);
  const placeCorridor =
    corridors.find((c) => q.includes(norm(c.name)) || q.includes(` ${c.id.replace(/-/g, ' ')} `)) ??
    corridors.find((c) => tokens(c.name).some((t) => t.length >= 5 && !GENERIC.has(t) && has(q, word(t))));
  const placeLoc = localities.find((l) => norm(l).trim().length >= 4 && q.includes(norm(l)));
  // "Flats in Electronic City" is the area; "near Electronic City" is the tech park.
  const park = parkHit && (nearWords || (!placeCorridor && !placeLoc)) ? parkHit : undefined;
  if (park) {
    s.park = park.id;
    labels.push(`near ${park.name}`);
  }
  const corridor = !park && placeCorridor;
  const loc = !park && placeLoc;
  if (corridor) {
    s.zone = zoneOfCorridor(corridor.id);
    s.corridors = [corridor.id];
    labels.push(`in ${corridor.name}`);
  } else if (loc) {
    const p = data.properties.find((x) => x.locality === loc)!;
    s.zone = zoneOfCorridor(p.corridorId);
    s.corridors = [p.corridorId];
    s.loc = loc;
    labels.push(`in ${loc}`);
  } else if (!park) {
    const zone = has(q, /\ssouth ?east\s/) ? 'south-east' : ZONES.find((z) => z.available && has(q, word(z.short.toLowerCase())))?.id;
    if (zone) {
      s.zone = zone;
      labels.push(`in ${zoneById(zone)!.name}`);
    }
  }

  // Builder.
  const devs = new Map<string, string>();
  for (const p of data.properties) {
    const key = developerKey(p.developerName);
    if (key && !devs.has(key)) devs.set(key, p.developerId);
  }
  const dev = Array.from(devs.entries()).find(([key]) => has(q, word(key)));
  if (dev) {
    s.dev = [dev[1]];
    labels.push(`by ${data.properties.find((p) => p.developerId === dev[1])!.developerName}`);
  }

  if (has(q, /\s(cheapest|lowest price|lowest|affordable|low budget)\s/)) s.sort = 'price-asc';
  else if (has(q, /\s(luxury|premium|most expensive|high end)\s/)) s.sort = 'price-desc';
  else if (has(q, /\s(soonest|earliest|quickest) possession\s/)) s.sort = 'possession';

  const filtered = JSON.stringify({ ...s, sort: 'relevance' }) !== JSON.stringify(DEFAULT_LISTING_STATE) || s.sort !== 'relevance';
  return { state: s, labels, filtered };
}

/**
 * Reads a typed search the way the assistant does ("3 BHK under ₹1.5 Cr in Whitefield", "plots
 * near Manyata") into Explore filters, with short labels for what it understood. `filtered` is
 * false when nothing in the text is a filter, so the text should be searched by name instead.
 */
export function readSearch(question: string, properties: Property[], corridors: Corridor[]) {
  return readFilters(norm(question), { properties, corridors, blogs: [], settings: { contact: {}, agent: {} } } as unknown as AssistantData);
}

/** Projects the question names: "Brigade Orchards", "sobha one world". */
function namedProjects(q: string, properties: Property[], placeWords: Set<string>): Property[] {
  const squashed = q.replace(/\s/g, '');
  let best = 0;
  let found: Property[] = [];
  for (const p of properties) {
    const devKey = developerKey(p.developerName);
    const distinct = tokens(p.title).filter((t) => !GENERIC.has(t) && t !== devKey && !placeWords.has(t) && t.length >= 3);
    if (!distinct.length) continue;
    const exact = distinct.filter((t) => has(q, word(t))).length;
    const loose = distinct.filter((t) => !has(q, word(t)) && t.length >= 5 && squashed.includes(t)).length;
    const devHit = devKey && has(q, word(devKey)) ? 1 : 0;
    if (!exact && !loose) continue;
    if ((exact + loose) / distinct.length < 0.5 && !devHit) continue;
    const hits = exact + loose * 0.75 + devHit;
    if (hits > best) {
      best = hits;
      found = [p];
    } else if (hits === best) found.push(p);
  }
  return found;
}

function blogMatches(q: string, blogs: BlogPost[]): BlogPost[] {
  const words = tokens(q).filter((t) => t.length >= 4 && !GENERIC.has(t) && !['what', 'which', 'should', 'does', 'difference', 'between', 'about', 'there', 'with', 'your', 'want', 'need', 'tell'].includes(t));
  if (!words.length) return [];
  return blogs
    .map((b) => {
      const text = norm(`${b.title} ${b.tags.join(' ')} ${b.excerpt}`);
      const title = norm(b.title);
      const score = words.filter((w) => text.includes(w)).length + words.filter((w) => title.includes(w)).length;
      return { b, score };
    })
    .filter((x) => x.score >= Math.min(3, words.length + 1))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.b);
}

// ---------- answers ----------

function contactActions(data: AssistantData, text = `Hi EstateNav, I have a question about buying a home in Bengaluru.`): AssistantAction[] {
  return [
    { label: 'Chat on WhatsApp', href: whatsAppLink(text, data.settings.contact.whatsapp), external: true },
    { label: `Call ${data.settings.contact.phoneDisplay}`, href: `tel:${data.settings.contact.phone.replace(/[^0-9+]/g, '')}`, external: true },
  ];
}

function projectAnswer(q: string, list: Property[], data: AssistantData): AssistantReply {
  if (list.length > 1) {
    return {
      text: `I found ${list.length} matching projects. Tap one to see its prices, floor plans and K-RERA details.`,
      cards: list.slice(0, MAX_CARDS).map(card),
      actions: list.length > MAX_CARDS ? [{ label: `See all ${list.length}`, href: exploreHref({ ...DEFAULT_LISTING_STATE, q: list[0].title.split(' ').slice(0, 2).join(' ') }) }] : undefined,
    };
  }
  const p = list[0];
  const href = `/properties/${p.slug}`;
  const units = Array.from(new Set(p.bhkOptions.map(bhkLabel))).join(', ');
  const possession = possessionOf(p);
  const facts = [
    { label: 'Price', value: priceLabel(p) },
    units ? { label: 'Units', value: units } : null,
    sizeLabel(p) ? { label: 'Size', value: sizeLabel(p)! } : null,
    { label: 'Possession', value: possession },
    { label: 'Location', value: placeOf(p) },
    { label: 'Builder', value: p.developerName },
    { label: 'K-RERA', value: p.rera.number ?? 'Details on request' },
  ].filter(Boolean) as { label: string; value: string }[];

  let text = `Here are the key details for ${p.title}.`;
  if (has(q, /\s(price|cost|rate|budget|how much|pricing)\s/)) text = p.priceOnRequest ? `The developer shares ${p.title}'s price on request. Your EstateNav advisor can send the latest price sheet.` : /^from /i.test(priceLabel(p)) ? `${p.title} starts ${priceLabel(p).replace(/^From/, 'from')}.` : `${p.title} is priced at ${priceLabel(p)}.`;
  else if (has(q, /\s(possession|handover|completion|ready|when)\s/)) text = p.possession.status === 'ready'
      ? `${p.title} is ready to move in.`
      : possession.includes('possession')
        ? `${p.title} is ${statusChip(p).toLowerCase()}, with possession ${p.possession.label}.`
        : `${p.title} is ${statusChip(p) === 'New launch' ? 'a new launch' : statusChip(p).toLowerCase()}. The possession date isn't on the site yet; your EstateNav advisor can confirm it.`;
  else if (has(q, /\s(rera|registration|registered|approved|approval)\s/)) text = p.rera.number ? `${p.title}'s K-RERA registration number is ${p.rera.number}. You can verify it on the K-RERA website.` : `The K-RERA number for ${p.title} isn't listed yet. Ask your EstateNav advisor and they'll share it.`;
  else if (has(q, /\s(where|location|located|address|distance)\s/)) text = `${p.title} is in ${facts.find((f) => f.label === 'Location')!.value}. The project page has a map and nearby schools, hospitals and tech parks.`;

  const actions: AssistantAction[] = [
    { label: 'Open project', href },
    { label: 'Book a site visit', href: `/contact?intent=site-visit&property=${encodeURIComponent(p.slug)}` },
    { label: 'Ask on WhatsApp', href: whatsAppLink(`Hi EstateNav, I'd like details on ${p.title}.`, data.settings.contact.whatsapp), external: true },
  ];
  if (has(q, /\s(rera|registration|registered)\s/) && p.rera.number && p.rera.verifyUrl) actions.splice(1, 0, { label: 'Verify on K-RERA', href: p.rera.verifyUrl, external: true });
  return { text, facts, cards: [card(p)], actions, suggestions: PROJECT_QUESTIONS.filter((x) => x !== 'Book a site visit').slice(0, 3) };
}

function searchAnswer(parsed: Parsed, data: AssistantData): AssistantReply {
  const results = applyListing(data.properties, parsed.state);
  const [one, many] = parsed.state.seg ? SEGMENT_NOUN[parsed.state.seg] : ['project', 'projects'];
  const what = parsed.labels.join(' · ');
  if (!results.length) {
    const relax = relaxSuggestions(data.properties, parsed.state);
    return {
      text: `No listed ${many} match your search${what ? ` (${what})` : ''} right now. New launches often come to us before they're listed, so your EstateNav advisor may know of one.`,
      actions: [
        ...relax.map((r) => ({ label: `${r.label} (${r.count})`, href: exploreHref({ ...parsed.state, ...r.patch }) })),
        contactActions(data, `Hi EstateNav, I'm looking for ${what || many} and couldn't find a match on the site. Do you have anything coming up?`)[0],
      ],
    };
  }
  return {
    text: `I found ${results.length} ${results.length === 1 ? one : many}${what ? ` (${what})` : ''}.${results.length > MAX_CARDS ? ' Here are the top picks:' : ''}`,
    cards: results.slice(0, MAX_CARDS).map(card),
    actions: [{ label: results.length > MAX_CARDS ? `See all ${results.length} on Explore` : 'Open on Explore', href: exploreHref(parsed.state) }],
  };
}

export function answerQuestion(question: string, data: AssistantData, page?: string | null): AssistantReply {
  const q = norm(question.slice(0, 300));
  const contact = data.settings.contact;
  const pageSlug = page?.match(/^\/properties\/([^/?#]+)$/)?.[1];
  const pageProject = pageSlug ? data.properties.find((p) => p.slug === pageSlug) : undefined;

  if (!q.trim()) return { text: 'Ask me about projects, prices, areas or buying in Bengaluru.', suggestions: STARTER_QUESTIONS };

  if (/^\s(hi|hello|hey|hii+|namaste|good (morning|afternoon|evening))( there)?\s$/.test(q)) {
    return {
      text: "Hello! I can find projects by budget, BHK, area or tech park, and answer questions about any listing. What are you looking for?",
      suggestions: pageProject ? [...PROJECT_QUESTIONS, ...STARTER_QUESTIONS.slice(0, 2)] : STARTER_QUESTIONS,
    };
  }
  if (/^\s(thanks|thank you|thx|ok|okay|great|cool)\s/.test(q) && q.trim().split(' ').length <= 4) {
    return { text: "You're welcome! Anything else I can look up?", suggestions: STARTER_QUESTIONS.slice(0, 4) };
  }

  // Site questions.
  if (has(q, /\s(brokerage|commission|charges? (for|to) buyers?|any fees?|service (fee|charge)|is it free)\s/)) {
    return {
      text: 'There is no buyer brokerage. EstateNav works with developers directly, so you pay the developer price and our advice, shortlisting and site visits cost you nothing.',
      actions: contactActions(data),
    };
  }
  if (has(q, /\s(list|sell|post) (my|a|our) (property|flat|plot|home|house|land)\s|\slist your property\s/)) {
    return {
      text: 'You can list your property with EstateNav. Share the details and your EstateNav advisor will get back to you.',
      actions: [{ label: 'List your property', href: '/contact?intent=list-property' }, contactActions(data, `Hi EstateNav, I'd like to list my property with EstateNav.`)[0]],
    };
  }
  if (has(q, /\s(emi|loan|home loan|stamp duty|registration charges?|calculator|calculate|total cost)\s/) && !namedProjects(q, data.properties, new Set()).length) {
    return {
      text: 'The Cost & EMI studio works out the total cost (stamp duty, registration and GST) and your monthly EMI. Open it from the Explore page, or from the Calculator tab at the bottom of the screen on a phone.',
      actions: [{ label: 'Open Explore', href: '/properties' }, contactActions(data, 'Hi EstateNav, I need help working out the cost and EMI for a home.')[0]],
    };
  }

  const placeWords = new Set(
    [...data.corridors.map((c) => c.name), ...ZONES.map((z) => z.short)].flatMap((x) => tokens(x ?? '')),
  );
  const named = namedProjects(q, data.properties, placeWords);
  const refersToPage = pageProject && (has(q, /\s(this|it|its|here|the project|this project|this property)\s/) || has(q, /^\s(price|possession|rera|k rera|location|book a site visit|when is possession)/));

  if (has(q, /\s(site visit|visit the site|book a visit|schedule a visit|see the (site|project|flat))\s|^\sbook a site visit\s$/)) {
    const p = named.length === 1 ? named[0] : pageProject;
    return {
      text: p ? `Sure. Pick a date for ${p.title} and your EstateNav advisor will confirm the visit. Visits are free.` : 'Sure. Pick a date and the projects you want to see, and your EstateNav advisor will confirm the visit. Visits are free.',
      actions: [
        { label: 'Book a site visit', href: p ? `/contact?intent=site-visit&property=${encodeURIComponent(p.slug)}` : '/contact?intent=site-visit' },
        contactActions(data, p ? `Hi EstateNav, I'd like to visit ${p.title}.` : "Hi EstateNav, I'd like to book a site visit.")[0],
      ],
    };
  }

  if (named.length && named.length <= 8) return projectAnswer(q, named, data);
  if (refersToPage) return projectAnswer(q, [pageProject!], data);

  if (has(q, /\s(rera|k rera|registered agent|verify|verified|genuine|trust)\s/)) {
    return {
      text: `Every project page shows its K-RERA registration number with a link to check it on the Karnataka RERA website. EstateNav is itself a K-RERA registered agent (${data.settings.agent.reraNumber}).`,
      actions: [
        { label: 'Verify on K-RERA', href: data.settings.agent.verifyUrl, external: true },
        { label: 'Projects with K-RERA numbers', href: exploreHref({ ...DEFAULT_LISTING_STATE, verified: true }) },
      ],
    };
  }

  if (has(q, /\s(talk|speak|call|phone|contact|whatsapp|advisor|adviser|agent|human|person|number|reach you)\s/)) {
    return {
      text: `Your EstateNav advisor is a K-RERA registered agent and can help with shortlisting, prices and site visits. Call ${contact.phoneDisplay} or message on WhatsApp.`,
      actions: [...contactActions(data, pageProject ? `Hi EstateNav, I'm looking at ${pageProject.title} and have a question.` : undefined), { label: 'Contact page', href: '/contact' }],
    };
  }

  const parsed = readFilters(q, data);
  if (parsed.filtered) return searchAnswer(parsed, data);

  if (has(q, /\s(how many|number of|total) (projects|properties|listings|homes)\s|\swhat do you have\s|\sshow (me )?(all|everything)\s/)) {
    const zones = liveZones(data.properties).map((z) => ({ z, n: data.properties.filter((p) => zoneOfCorridor(p.corridorId) === z.id).length })).filter((x) => x.n);
    return {
      text: `There are ${data.properties.length} verified projects on EstateNav right now, across ${zones.length} regions of Bengaluru.`,
      actions: zones.map(({ z, n }) => ({ label: `${z.short} (${n})`, href: `/properties?zone=${z.id}` })),
    };
  }

  const posts = blogMatches(q, data.blogs);
  if (posts.length) {
    return {
      text: posts.length === 1 ? 'This guide answers that:' : 'These guides should help:',
      actions: posts.map((b) => ({ label: b.title, href: `/blogs/${b.slug}` })),
      suggestions: STARTER_QUESTIONS.slice(0, 3),
    };
  }

  // Last try: the words as a plain search over names, builders and places.
  const loose = applyListing(data.properties, { ...DEFAULT_LISTING_STATE, q: question.slice(0, 80) });
  if (loose.length && loose.length < data.properties.length) {
    return {
      text: `I found ${loose.length} ${loose.length === 1 ? 'project' : 'projects'} for “${question.trim().slice(0, 60)}”.`,
      cards: loose.slice(0, MAX_CARDS).map(card),
      actions: [{ label: loose.length > MAX_CARDS ? `See all ${loose.length}` : 'Open on Explore', href: exploreHref({ ...DEFAULT_LISTING_STATE, q: question.slice(0, 80) }) }],
    };
  }

  return {
    text: "I'm not sure about that one. Try a budget, BHK, area or project name, or ask your EstateNav advisor directly.",
    actions: [contactActions(data, `Hi EstateNav, ${question.trim().slice(0, 200)}`)[0]],
    suggestions: pageProject ? PROJECT_QUESTIONS : STARTER_QUESTIONS,
  };
}
