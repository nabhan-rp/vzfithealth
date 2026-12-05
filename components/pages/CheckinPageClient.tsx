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
  const { lang, checkins, openAccountModal, saveCheckin } = useVzWorkspace();

  return (
    <div className="space-y-6">
      <PageHeaderStrip
        portal="health"
        routePath="/checkin"
        breadcrumbLabel="Check-in"
        title={
          lang === 'id'
            ? 'Check-in Harian Tidur, Hidrasi & Pemulihan'
            : 'Daily Sleep, Hydration & Recovery Check-in'
        }
        description={
          lang === 'id'
            ? 'Catat kualitas tidur, asupan air, nadi istirahat, suasana hati, tingkat stres, dan kebiasaan pemulihan harian Anda.'
            : 'Track daily sleep duration, water intake, resting heart rate, mood, stress level, and personal recovery habits.'
        }
      />

      <WellnessCheckinPanel
        lang={lang}
        checkins={checkins}
        authUser={authUser}
        onRequireAuth={openAccountModal}
        onSaveCheckin={saveCheckin}
      />
    </div>
  );
}
