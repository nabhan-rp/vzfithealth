import type { Metadata } from 'next';
import { BmiPageClient } from '@/components/pages/BmiPageClient';

export const metadata: Metadata = {
  title: 'BMI & Tubuh — VZ Fit (fit.vz.gay)',
  description:
    'Kalkulator BMI / IMT standar Kemenkes Asia-Pasifik & WHO dengan estimasi BMR, TDEE, dan target hidrasi harian. Terbuka untuk tamu via IndexedDB.',
  alternates: { canonical: 'https://fit.vz.gay/bmi' },
};

export default function BmiPage() {
  return <BmiPageClient />;
}
