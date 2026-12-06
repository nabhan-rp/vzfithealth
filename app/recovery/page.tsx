import type { Metadata } from 'next';
import { RecoveryPageClient } from '@/components/pages/RecoveryPageClient';
import { buildPageMetadata } from '@/lib/serviceBrand';

export const metadata: Metadata = buildPageMetadata('health', 'recovery');

export default function RecoveryPage() {
  return <RecoveryPageClient />;
}
