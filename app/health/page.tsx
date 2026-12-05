import type { Metadata } from 'next';
import { PortalOverviewHub } from '@/components/PortalOverviewHub';
import { fetchOutdoorEnvironmentReadiness } from '@/lib/environmentMonitor';
import { aggregateOfficialHealthFeeds } from '@/lib/rssParser';
import { buildPortalJsonLd, getPortalBrandMeta } from '@/lib/serviceBrand';

export const dynamic = 'force-dynamic';

const brand = getPortalBrandMeta('health');

export const metadata: Metadata = {
  title: brand.pageTitle,
  description: brand.seoDescription,
  alternates: { canonical: brand.canonicalUrl },
};

export default async function HealthPortalPage() {
  const [initialEnvironment, initialFeeds] = await Promise.all([
    fetchOutdoorEnvironmentReadiness('jakarta'),
    aggregateOfficialHealthFeeds(),
  ]);
  const jsonLd = buildPortalJsonLd(brand);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PortalOverviewHub
        portal="health"
        initialEnvironment={initialEnvironment}
        initialFeeds={initialFeeds}
      />
    </>
  );
}
