import type { Metadata } from 'next';
import { DirectoryPageClient } from '@/components/pages/DirectoryPageClient';

export const metadata: Metadata = {
  title: 'Direktori Layanan Kesehatan Resmi — VZ Health (health.vz.gay)',
  description:
    'Daftar nomor kontak darurat medis Indonesia (119 PSC, 112, Layanan Kesehatan Jiwa Kemenkes, BPJS 165) dan penafian keselamatan medis.',
  alternates: { canonical: 'https://health.vz.gay/directory' },
};

export default function DirectoryPage() {
  return <DirectoryPageClient />;
}
