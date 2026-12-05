import type { Metadata } from 'next';
import { ConnectorsPageClient } from '@/components/pages/ConnectorsPageClient';

export const metadata: Metadata = {
  title: 'Konektor, GPX & Nutrisi — VZ Fit (fit.vz.gay)',
  description:
    'Hubungkan Strava, Google Fit, Garmin, impor rute .gpx dengan rumus Haversine, dan pantau makronutrisi serta jejak karbon pangan Nusantara.',
  alternates: { canonical: 'https://fit.vz.gay/connectors' },
};

export default function ConnectorsPage() {
  return <ConnectorsPageClient />;
}
