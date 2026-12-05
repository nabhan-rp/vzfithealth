import type { Metadata } from 'next';
import { CheckinPageClient } from '@/components/pages/CheckinPageClient';

export const metadata: Metadata = {
  title: 'Check-in Harian Pemulihan — VZ Health (health.vz.gay)',
  description:
    'Catat durasi tidur, hidrasi, nadi istirahat, suasana hati, tingkat stres, dan kebiasaan pemulihan harian di health.vz.gay.',
  alternates: { canonical: 'https://health.vz.gay/checkin' },
};

export default function CheckinPage() {
  return <CheckinPageClient />;
}
