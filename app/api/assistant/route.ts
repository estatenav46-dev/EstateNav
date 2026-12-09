import { NextResponse } from 'next/server';
import { z } from 'zod';
import { answerQuestion } from '@/lib/assistant/answer';
import { getCorridors, getListingCards, getPublishedBlogs, getSettings } from '@/lib/data/cached';
import { allow } from '@/lib/rateLimit';

// The site assistant (components/assistant/Assistant.tsx). Answers come only from the published
// catalogue, blog and settings; nothing is stored.
const bodySchema = z.object({ q: z.string().trim().min(1).max(300), page: z.string().max(200).nullable().optional() });

export async function POST(request: Request) {
  const ip = (request.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  if (!allow(`assistant:${ip}`, 30, 60_000)) return NextResponse.json({ error: 'Too many questions. Please wait a minute.' }, { status: 429 });
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: 'Bad request' }, { status: 400 });
  try {
    const [properties, blogs, corridors, settings] = await Promise.all([getListingCards(), getPublishedBlogs(), getCorridors(), getSettings()]);
    return NextResponse.json(answerQuestion(parsed.data.q, { properties, blogs, corridors, settings }, parsed.data.page));
  } catch (error) {
    console.error('assistant failed', error);
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}
