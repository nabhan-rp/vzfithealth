import type { Metadata } from 'next';
import { FeedsPageClient } from '@/components/pages/FeedsPageClient';
import { aggregateOfficialHealthFeeds } from '@/lib/rssParser';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Berita RSS Kesehatan Resmi — VZ Health (health.vz.gay)',
  description:
    'Agregasi berita RSS kesehatan resmi dari Kementerian Kesehatan RI, Antara Kesehatan, WHO, NIH MedlinePlus, dan CDC di health.vz.gay.',
  alternates: { canonical: 'https://health.vz.gay/feeds' },
};

export default async function FeedsPage() {
  const initialFeeds = await aggregateOfficialHealthFeeds();
  return <FeedsPageClient initialFeeds={initialFeeds} />;
}
