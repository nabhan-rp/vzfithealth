'use client';

import dynamic from 'next/dynamic';
import { useAuth0Vz } from '@/components/Auth0ProviderClient';
import { ModuleLoadingSkeleton } from '@/components/ModuleLoadingSkeleton';
import { PageHeaderStrip } from '@/components/PageHeaderStrip';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';

const MentalHealthHubPanel = dynamic(
  () =>
    import('@/components/health/MentalHealthHubPanel').then(
      (mod) => mod.MentalHealthHubPanel
    ),
  {
    loading: () => <ModuleLoadingSkeleton rows={4} />,
  }
);

export function MentalPageClient() {
  const { user: authUser } = useAuth0Vz();
  const {
    lang,
    mentalScreenings,
    mindfulnessSessions,
    migratedHealthCount,
    openAccountModal,
    addMentalScreening,
    deleteMentalScreening,
    addMindfulnessSession,
  } = useVzWorkspace();

  return (
    <div className="space-y-6">
      <PageHeaderStrip
        portal="health"
        routePath="/mental"
        breadcrumbLabel={lang === 'id' ? 'Kesehatan Mental' : 'Mental Wellness'}
        title={
          lang === 'id'
            ? 'Ruang Kesehatan Mental, Napas Terpandu & Skrining Mandiri'
            : 'Mental Wellness, Guided Breathing & Self-Screening'
        }
        description={
          lang === 'id'
            ? 'Tenangkan pikiran lewat latihan pernapasan 4-4-4-4, 4-7-8, dan Grounding 5-4-3-2-1, atau lakukan refleksi awal dengan PHQ-9 & GAD-7 secara bebas dan privat.'
            : 'Steady your mind with Box 4-4-4-4, 4-7-8 Relaxation, and 5-4-3-2-1 Grounding, or reflect privately with standardized non-diagnostic PHQ-9 & GAD-7 checklists.'
        }
      />

      <MentalHealthHubPanel
        lang={lang}
        authUser={authUser}
        screenings={mentalScreenings}
        sessions={mindfulnessSessions}
        migratedHealthCount={migratedHealthCount}
        onRequireAuth={openAccountModal}
        onAddScreening={addMentalScreening}
        onDeleteScreening={deleteMentalScreening}
        onAddSession={addMindfulnessSession}
      />
    </div>
  );
}
