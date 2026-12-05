'use client';

import dynamic from 'next/dynamic';
import { useAuth0Vz } from '@/components/Auth0ProviderClient';
import { ModuleLoadingSkeleton } from '@/components/ModuleLoadingSkeleton';
import { PageHeaderStrip } from '@/components/PageHeaderStrip';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';

const BmiBodyPanel = dynamic(
  () => import('@/components/fit/BmiBodyPanel').then((mod) => mod.BmiBodyPanel),
  {
    loading: () => <ModuleLoadingSkeleton rows={4} />,
  }
);

export function BmiPageClient() {
  const { user: authUser } = useAuth0Vz();
  const {
    lang,
    envData,
    bmiHistory,
    migratedBmiCount,
    workouts,
    openAccountModal,
    addBmiLog,
    deleteBmiLog,
  } = useVzWorkspace();

  const todayIso = (envData?.fetchedAt ?? new Date().toISOString()).slice(0, 10);
  const todayWorkoutMinutes = workouts
    .filter((w) => w.date === todayIso)
    .reduce((sum, w) => sum + w.durationMin, 0);

  return (
    <div className="space-y-6">
      <PageHeaderStrip
        portal="fit"
        routePath="/bmi"
        breadcrumbLabel={lang === 'id' ? 'BMI & Tubuh' : 'BMI & Body'}
        title={
          lang === 'id'
            ? 'Kalkulator BMI / IMT & Metabolisme Tubuh'
            : 'BMI / IMT & Body Metabolism Calculator'
        }
        description={
          lang === 'id'
            ? 'Terbuka bebas untuk tamu dengan penyimpanan IndexedDB lokal, dan otomatis ditautkan ke akun vz.gay begitu Anda masuk.'
            : 'Open to guests with local IndexedDB persistence, automatically bound to your vz.gay account once you sign in.'
        }
      />

      <BmiBodyPanel
        lang={lang}
        history={bmiHistory}
        todayWorkoutMinutes={todayWorkoutMinutes}
        ambientTempC={envData?.weather.temperatureC ?? 29}
        humidityPct={envData?.weather.humidityPct ?? 72}
        authUser={authUser}
        migratedBmiCount={migratedBmiCount}
        onOpenAccountModal={openAccountModal}
        onAddBmiLog={addBmiLog}
        onDeleteBmiLog={deleteBmiLog}
      />
    </div>
  );
}
