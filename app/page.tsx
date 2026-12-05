import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { PortalOverviewHub } from '@/components/PortalOverviewHub';
import { fetchOutdoorEnvironmentReadiness } from '@/lib/environmentMonitor';
import { resolvePortalFromRequest } from '@/lib/hostRouter';
import { aggregateOfficialHealthFeeds } from '@/lib/rssParser';
import { buildPortalJsonLd, getPortalBrandMeta } from '@/lib/serviceBrand';

export const dynamic = 'force-dynamic';

type SearchParams = Promise<{
  host?: string | string[];
  portal?: string | string[];
}>;

async function resolvePagePortal(searchParams: SearchParams) {
  const headerList = await headers();
  const resolvedParams = await searchParams;
  const hostQuery = Array.isArray(resolvedParams.host)
    ? resolvedParams.host[0]
    : resolvedParams.host;
  const portalQuery = Array.isArray(resolvedParams.portal)
    ? resolvedParams.portal[0]
    : resolvedParams.portal;

  return resolvePortalFromRequest({
    hostHeader:
      headerList.get('x-vz-portal-host') ||
      headerList.get('x-forwarded-host') ||
      headerList.get('host'),
    hostQuery,
    portalQuery,
  });
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const resolved = await resolvePagePortal(searchParams);
  const brand = getPortalBrandMeta(resolved.host);
  return {
    title: brand.pageTitle,
    description: brand.seoDescription,
    alternates: { canonical: brand.canonicalUrl },
    openGraph: {
      title: brand.pageTitle,
      description: brand.seoDescription,
      url: brand.canonicalUrl,
      siteName: brand.brandName,
      type: 'website',
      images: [{ url: brand.ogImagePath, width: 1280, height: 720, alt: brand.ogImageAlt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: brand.pageTitle,
      description: brand.seoDescription,
      images: [brand.ogImagePath],
    },
  };
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const resolved = await resolvePagePortal(searchParams);
  const brand = getPortalBrandMeta(resolved.host);

  const [initialEnvironment, initialFeeds] = await Promise.all([
    fetchOutdoorEnvironmentReadiness('jakarta'),
    resolved.service === 'health' ? aggregateOfficialHealthFeeds() : Promise.resolve(null),
  ]);

  const jsonLd = buildPortalJsonLd(brand);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PortalOverviewHub
        portal={resolved.service}
        initialEnvironment={initialEnvironment}
        initialFeeds={initialFeeds}
      />
    </>
  );
}
