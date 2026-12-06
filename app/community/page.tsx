import type { Metadata } from 'next';
import { CommunityPageClient } from '@/components/pages/CommunityPageClient';
import { buildPageMetadata } from '@/lib/serviceBrand';

export const metadata: Metadata = buildPageMetadata('fit', 'community');

export default function CommunityPage() {
  return <CommunityPageClient />;
}
