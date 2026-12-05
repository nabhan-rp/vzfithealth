import type { Metadata } from 'next';
import { CommunityPageClient } from '@/components/pages/CommunityPageClient';

export const metadata: Metadata = {
  title: 'Komunitas Olahraga — VZ Fit (fit.vz.gay)',
  description:
    'Linimasa kronologis komunitas olahraga VZ Fit untuk berbagi progres lari, sepeda, latihan beban, nutrisi, dan pencapaian kebugaran.',
  alternates: { canonical: 'https://fit.vz.gay/community' },
};

export default function CommunityPage() {
  return <CommunityPageClient />;
}
