import type { Metadata } from 'next';
import { CheckinPageClient } from '@/components/pages/CheckinPageClient';
import { buildPageMetadata } from '@/lib/serviceBrand';

export const metadata: Metadata = buildPageMetadata('health', 'checkin');

export default function CheckinPage() {
  return <CheckinPageClient />;
}
