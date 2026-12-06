import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { ChangelogPageClient } from '@/components/pages/ChangelogPageClient';
import { buildPageMetadata, resolvePortalBrandFromHeaders } from '@/lib/serviceBrand';

export async function generateMetadata(): Promise<Metadata> {
  const headerList = await headers();
  const hostHeader =
    headerList.get('x-vz-portal-host') ||
    headerList.get('x-forwarded-host') ||
    headerList.get('host');
  const brand = resolvePortalBrandFromHeaders({ hostHeader });
  return buildPageMetadata(brand.service, 'changelog');
}

export default function ChangelogPage() {
  return <ChangelogPageClient />;
}
