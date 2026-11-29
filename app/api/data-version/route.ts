import { NextResponse } from 'next/server';
import { cacheGeneration } from '@/lib/data/cacheGeneration';

export const dynamic = 'force-dynamic';

// The current data version (bumped by every admin save, see lib/data/cacheGeneration.ts). Open
// pages poll this (components/layout/LiveRefresh.tsx) and refresh themselves when it changes.
// Vercel's edge keeps each answer for 10 seconds, so however many visitors poll, Firestore sees
// at most a few reads a minute.
export async function GET() {
  const generation = await cacheGeneration();
  return NextResponse.json({ generation }, { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=10, must-revalidate' } });
}
