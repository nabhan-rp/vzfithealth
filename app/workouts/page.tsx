import type { Metadata } from 'next';
import { WorkoutsPageClient } from '@/components/pages/WorkoutsPageClient';

export const metadata: Metadata = {
  title: 'Log Latihan & Timer — VZ Fit (fit.vz.gay)',
  description:
    'Catat workout harian dengan kalkulator kalori MET, pantau target 150 menit/minggu WHO, dan jalankan stopwatch interval langsung di fit.vz.gay.',
  alternates: { canonical: 'https://fit.vz.gay/workouts' },
};

export default function WorkoutsPage() {
  return <WorkoutsPageClient />;
}
