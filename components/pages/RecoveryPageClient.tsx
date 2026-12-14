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
            ? 'Linimasa Pemulihan & Ruang Curhat Anonim'
            : 'Peer Recovery & Anonymous Curhat Timeline'
        }
        description={
          lang === 'id'
            ? 'Ruang aman tanpa stigma untuk berbagi cerita pemulihan fisik, kecemasan, burnout, dan curhat kesehatan mental dengan opsi anonim.'
            : 'Stigma-free community timeline for physical recovery, anxiety, burnout, and mental health peer listening with anonymous posting.'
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
