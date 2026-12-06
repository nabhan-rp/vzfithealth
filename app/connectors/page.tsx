import type { Metadata } from 'next';
import { ConnectorsPageClient } from '@/components/pages/ConnectorsPageClient';
import { buildPageMetadata } from '@/lib/serviceBrand';

export const metadata: Metadata = buildPageMetadata('fit', 'connectors');

export default function ConnectorsPage() {
  return <ConnectorsPageClient />;
}
