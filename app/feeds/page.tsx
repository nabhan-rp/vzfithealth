import type { Metadata } from 'next';
import { FeedsPageClient } from '@/components/pages/FeedsPageClient';
import { aggregateOfficialHealthFeeds } from '@/lib/rssParser';
import { buildPageMetadata } from '@/lib/serviceBrand';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = buildPageMetadata('health', 'feeds');

export default async function FeedsPage() {
  const initialFeeds = await aggregateOfficialHealthFeeds();
  return <FeedsPageClient initialFeeds={initialFeeds} />;
}
