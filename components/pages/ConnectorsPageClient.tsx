'use client';

import dynamic from 'next/dynamic';
import { useAuth0Vz } from '@/components/Auth0ProviderClient';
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
  const { user: authUser } = useAuth0Vz();
  const {
    lang,
    bmiHistory,
    connectors,
    connectorVaultLoading,
    loggedMeals,
    openAccountModal,
    saveConnectorVars,
    deleteConnectorVar,
    syncConnectorViaWorker,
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
        breadcrumbLabel={lang === 'id' ? 'Konektor & Brankas Vars' : 'Connectors & Encrypted Vault'}
        title={
          lang === 'id'
            ? 'Konektor Wearable, Brankas Variabel Terenkripsi & Nutrisi'
            : 'Wearable Connectors, Encrypted Variables Vault & Nutrition'
        }
        description={
          lang === 'id'
            ? 'Kelola variabel multi-konektor terenkripsi AES-256-GCM per akun di Cloudflare Worker & D1, sinkronkan Strava/Google Fit/Garmin/Apple Health/Fitbit/VZ Green secara nyata, serta pantau makronutrisi Nusantara.'
            : 'Manage per-user AES-256-GCM encrypted multi-connector variables in Cloudflare Worker & D1, run real Strava/Google Fit/Garmin/Apple Health/Fitbit/VZ Green sync, and track Nusantara macros.'
        }
      />

      <ConnectorsAndNutritionPanel
        lang={lang}
        authUser={authUser}
        connectors={connectors}
        vaultLoading={connectorVaultLoading}
        loggedMeals={loggedMeals}
        userWeightKg={userWeightKg}
        onOpenAccountModal={openAccountModal}
        onSaveConnectorVars={saveConnectorVars}
        onDeleteConnectorVar={deleteConnectorVar}
        onSyncConnectorViaWorker={syncConnectorViaWorker}
        onImportGpxWorkout={addWorkout}
        onAddMeal={addMeal}
        onRemoveMeal={removeMeal}
      />
    </div>
  );
}
