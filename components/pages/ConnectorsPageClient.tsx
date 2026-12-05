'use client';

import dynamic from 'next/dynamic';
import { ModuleLoadingSkeleton } from '@/components/ModuleLoadingSkeleton';
import { PageHeaderStrip } from '@/components/PageHeaderStrip';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';

const ConnectorsAndNutritionPanel = dynamic(
  () =>
    import('@/components/fit/ConnectorsAndNutritionPanel').then(
      (mod) => mod.ConnectorsAndNutritionPanel
    ),
  {
    loading: () => <ModuleLoadingSkeleton rows={5} />,
  }
);

export function ConnectorsPageClient() {
  const {
    lang,
    bmiHistory,
    connectors,
    loggedMeals,
    toggleConnector,
    addWorkout,
    addMeal,
    removeMeal,
  } = useVzWorkspace();

  const userWeightKg = bmiHistory[0]?.weightKg ?? 67.2;

  return (
    <div className="space-y-6">
      <PageHeaderStrip
        portal="fit"
        routePath="/connectors"
        breadcrumbLabel={lang === 'id' ? 'Konektor & Nutrisi' : 'Connectors & Nutrition'}
        title={
          lang === 'id'
            ? 'Konektor Wearable, Impor GPX & Nutrisi Nusantara'
            : 'Wearable Connectors, GPX Import & Nusantara Nutrition'
        }
        description={
          lang === 'id'
            ? 'Kelola tautan Strava, Google Fit, Garmin, unggah berkas rute .gpx dengan rumus Haversine, serta estimasi makronutrisi dan jejak karbon makanan.'
            : 'Manage Strava, Google Fit, and Garmin links, parse .gpx files with Haversine distance math, and log Nusantara meal macros and CO2e.'
        }
      />

      <ConnectorsAndNutritionPanel
        lang={lang}
        connectors={connectors}
        loggedMeals={loggedMeals}
        userWeightKg={userWeightKg}
        onToggleConnector={toggleConnector}
        onImportGpxWorkout={addWorkout}
        onAddMeal={addMeal}
        onRemoveMeal={removeMeal}
      />
    </div>
  );
}
