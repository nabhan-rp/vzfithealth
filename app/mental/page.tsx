import type { Metadata } from 'next';
import { MentalPageClient } from '@/components/pages/MentalPageClient';
import { buildPageMetadata } from '@/lib/serviceBrand';

export const metadata: Metadata = buildPageMetadata('health', 'mental');

export default function MentalPage() {
  return <MentalPageClient />;
}
