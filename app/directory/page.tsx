import type { Metadata } from 'next';
import { DirectoryPageClient } from '@/components/pages/DirectoryPageClient';
import { buildPageMetadata } from '@/lib/serviceBrand';

export const metadata: Metadata = buildPageMetadata('health', 'directory');

export default function DirectoryPage() {
  return <DirectoryPageClient />;
}
