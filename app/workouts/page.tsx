import type { Metadata } from 'next';
import { WorkoutsPageClient } from '@/components/pages/WorkoutsPageClient';
import { buildPageMetadata } from '@/lib/serviceBrand';

export const metadata: Metadata = buildPageMetadata('fit', 'workouts');

export default function WorkoutsPage() {
  return <WorkoutsPageClient />;
}
