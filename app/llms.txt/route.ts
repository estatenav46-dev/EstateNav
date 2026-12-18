import { getCorridors, getListingCards, getPublishedBlogs, getSettings } from '@/lib/data/cached';
import { llmsIndex } from '@/lib/llms';

export const revalidate = 86400;

// llms.txt (llmstxt.org): the short map of the site for AI assistants (see lib/llms.ts).
export async function GET() {
  const [properties, corridors, settings, posts] = await Promise.all([getListingCards(), getCorridors(), getSettings(), getPublishedBlogs()]);
  return new Response(llmsIndex({ properties, corridors, settings, posts }), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' },
  });
}
