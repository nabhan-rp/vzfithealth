import { NextRequest, NextResponse } from 'next/server';
import { fetchOutdoorEnvironmentReadiness } from '@/lib/environmentMonitor';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const city = req.nextUrl.searchParams.get('city') ?? 'jakarta';
  const data = await fetchOutdoorEnvironmentReadiness(city);

  return NextResponse.json(data, {
    headers: {
      'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=1200',
    },
  });
}
