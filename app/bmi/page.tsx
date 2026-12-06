import type { Metadata } from 'next';
import { BmiPageClient } from '@/components/pages/BmiPageClient';
import { buildPageMetadata } from '@/lib/serviceBrand';

export const metadata: Metadata = buildPageMetadata('fit', 'bmi');

export default function BmiPage() {
  return <BmiPageClient />;
}
