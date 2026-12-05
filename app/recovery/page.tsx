import type { Metadata } from 'next';
import { RecoveryPageClient } from '@/components/pages/RecoveryPageClient';

export const metadata: Metadata = {
  title: 'Linimasa Pemulihan — VZ Health (health.vz.gay)',
  description:
    'Ruang aman kronologis komunitas pemulihan cedera, kesehatan mental, dan pascasakit dengan opsi anonim di health.vz.gay.',
  alternates: { canonical: 'https://health.vz.gay/recovery' },
};

export default function RecoveryPage() {
  return <RecoveryPageClient />;
}
