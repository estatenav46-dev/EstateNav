import { revalidateTag, revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { bumpCacheGeneration } from '@/lib/data/cacheGeneration';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const tag = request.nextUrl.searchParams.get('tag');
  const path = request.nextUrl.searchParams.get('path');
  const secret = request.nextUrl.searchParams.get('secret');

  const configuredSecret = process.env.REVALIDATION_SECRET;
  if (configuredSecret && secret !== configuredSecret) {
    return NextResponse.json({ message: 'Invalid secret' }, { status: 401 });
  }

  // New data version first, so pages rebuilt after this read fresh data (lib/data/cacheGeneration.ts).
  let generation: string | null = null;
  try {
    generation = await bumpCacheGeneration();
  } catch (error) {
    console.error('[revalidate] could not bump the data version', error);
  }
  if (tag) {
    revalidateTag(tag);
  }
  if (path) {
    revalidatePath(path);
  }
  // Any admin change can show up on many pages (cards, home, project pages), so purge every
  // page under the root layout as well; data caches above are refreshed by tag.
  revalidatePath('/', 'layout');

  return NextResponse.json({
    revalidated: true,
    generation,
    tag: tag || null,
    path: path || null,
    now: new Date().toISOString(),
  });
}

