'use client';

import dynamic from 'next/dynamic';
import { useAuth0Vz } from '@/components/Auth0ProviderClient';
import { ModuleLoadingSkeleton } from '@/components/ModuleLoadingSkeleton';
import { PageHeaderStrip } from '@/components/PageHeaderStrip';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';

const WellnessCheckinPanel = dynamic(
  () =>
    import('@/components/health/WellnessCheckinPanel').then(
      (mod) => mod.WellnessCheckinPanel
    ),
  {
    loading: () => <ModuleLoadingSkeleton rows={4} />,
  }
);

export function CheckinPageClient() {
  const { user: authUser } = useAuth0Vz();
  const { lang, checkins, migratedHealthCount, openAccountModal, saveCheckin } = useVzWorkspace();

  return (
    <div className="space-y-6">
      <PageHeaderStrip
        portal="health"
        routePath="/checkin"
        breadcrumbLabel="Check-in"
        title={
          lang === 'id'
            ? 'Check-in Fisik & Jurnal Emosi Harian'
            : 'Daily Physical Check-in & Emotion Journal'
        }
        description={
          lang === 'id'
            ? 'Rekam tidur, hidrasi, denyut nadi istirahat, tag emosi, pemicu stres, afirmasi harian, serta kebiasaan perawatan fisik-mental. Terbuka untuk tamu dan otomatis tertaut saat login.'
            : 'Track sleep, hydration, resting heart rate, emotion tags, stress triggers, daily affirmations, and physical-mental self-care. Open to guests and auto-linked on sign-in.'
        }
      />

      <WellnessCheckinPanel
        lang={lang}
        checkins={checkins}
        authUser={authUser}
        migratedHealthCount={migratedHealthCount}
        onRequireAuth={openAccountModal}
        onSaveCheckin={saveCheckin}
      />
    </div>
  );
}
