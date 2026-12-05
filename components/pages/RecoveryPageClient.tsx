'use client';

import dynamic from 'next/dynamic';
import { useAuth0Vz } from '@/components/Auth0ProviderClient';
import { ModuleLoadingSkeleton } from '@/components/ModuleLoadingSkeleton';
import { PageHeaderStrip } from '@/components/PageHeaderStrip';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';

const RecoveryTimelinePanel = dynamic(
  () =>
    import('@/components/health/RecoveryTimelinePanel').then(
      (mod) => mod.RecoveryTimelinePanel
    ),
  {
    loading: () => <ModuleLoadingSkeleton rows={4} />,
  }
);

export function RecoveryPageClient() {
  const { user: authUser } = useAuth0Vz();
  const {
    lang,
    recoveryPosts,
    openAccountModal,
    createRecoveryPost,
    reactRecoveryPost,
    addRecoveryReply,
  } = useVzWorkspace();

  return (
    <div className="space-y-6">
      <PageHeaderStrip
        portal="health"
        routePath="/recovery"
        breadcrumbLabel={lang === 'id' ? 'Pemulihan' : 'Recovery'}
        title={
          lang === 'id'
            ? 'Linimasa Komunitas Pemulihan VZ Health'
            : 'VZ Health Peer Recovery Timeline'
        }
        description={
          lang === 'id'
            ? 'Ruang aman kronologis untuk membaca dan berbagi progres pemulihan cedera, kesehatan mental, dan kebiasaan sehat dengan opsi anonim.'
            : 'Supportive chronological timeline for injury rehab, mental wellness, and healthy habit updates with optional anonymous posting.'
        }
      />

      <RecoveryTimelinePanel
        lang={lang}
        posts={recoveryPosts}
        authUser={authUser}
        onRequireAuth={openAccountModal}
        onCreatePost={createRecoveryPost}
        onReact={reactRecoveryPost}
        onAddReply={addRecoveryReply}
      />
    </div>
  );
}
