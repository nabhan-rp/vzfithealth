import { NextResponse } from 'next/server';
import { aggregateOfficialHealthFeeds } from '@/lib/rssParser';

export const dynamic = 'force-dynamic';

export async function GET() {
  const payload = await aggregateOfficialHealthFeeds();

  return NextResponse.json(payload, {
    headers: {
      'Cache-Control': 'public, s-maxage=900, stale-while-revalidate=1800',
    },
  });
}
