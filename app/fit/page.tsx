import type { Metadata } from 'next';
import { PortalOverviewHub } from '@/components/PortalOverviewHub';
import { fetchOutdoorEnvironmentReadiness } from '@/lib/environmentMonitor';
import { buildPortalJsonLd, getPortalBrandMeta } from '@/lib/serviceBrand';

export const dynamic = 'force-dynamic';

const brand = getPortalBrandMeta('fit');

export const metadata: Metadata = {
  title: brand.pageTitle,
  description: brand.seoDescription,
  alternates: { canonical: brand.canonicalUrl },
};

export default async function FitPortalPage() {
  const initialEnvironment = await fetchOutdoorEnvironmentReadiness('jakarta');
  const jsonLd = buildPortalJsonLd(brand);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PortalOverviewHub portal="fit" initialEnvironment={initialEnvironment} />
    </>
  );
}
