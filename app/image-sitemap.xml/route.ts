import { getListingCards, getPublishedBlogs } from '@/lib/data/cached';
import { absoluteUrl } from '@/lib/site';

export const revalidate = 86400; // once a day; admin saves refresh pages at once (app/api/revalidate)

// Image sitemap (Next.js 14's sitemap.ts cannot list images): project photos and blog covers, so
// Google Images and visual AI search can find them and link back to the right page.
const xml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

export async function GET() {
  const [properties, posts] = await Promise.all([getListingCards(), getPublishedBlogs()]);
  const pages: { loc: string; images: { url: string; title: string }[] }[] = [
    ...properties.map((p) => {
      const photos = [p.media.cover, ...p.media.gallery.filter((g) => g.id !== p.media.cover.id)].slice(0, 8);
      return { loc: absoluteUrl(`/properties/${p.slug}`), images: photos.map((img) => ({ url: img.url, title: img.alt || `${p.title}, ${p.locality}, Bengaluru` })) };
    }),
    ...posts.filter((p) => p.cover).map((p) => ({ loc: absoluteUrl(`/blogs/${p.slug}`), images: [{ url: p.cover!.url, title: p.cover!.alt || p.title }] })),
  ];
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...pages
      .filter((p) => p.images.length)
      .map(
        (p) =>
          `<url><loc>${xml(p.loc)}</loc>${p.images.map((img) => `<image:image><image:loc>${xml(img.url)}</image:loc><image:title>${xml(img.title)}</image:title></image:image>`).join('')}</url>`,
      ),
    '</urlset>',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800' } });
}
