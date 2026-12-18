import { getCorridors, getListingCards, getPublishedBlogs, getSettings } from '@/lib/data/cached';
import { llmsFull } from '@/lib/llms';

export const revalidate = 86400;

// llms-full.txt: every project with unit sizes, prices and facts, for AI assistants (see lib/llms.ts).
export async function GET() {
  const [properties, corridors, settings, posts] = await Promise.all([getListingCards(), getCorridors(), getSettings(), getPublishedBlogs()]);
  return new Response(llmsFull({ properties, corridors, settings, posts }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' },
  });
}
