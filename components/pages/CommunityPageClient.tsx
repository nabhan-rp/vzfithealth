'use client';

import dynamic from 'next/dynamic';
import { useAuth0Vz } from '@/components/Auth0ProviderClient';
import { ModuleLoadingSkeleton } from '@/components/ModuleLoadingSkeleton';
import { PageHeaderStrip } from '@/components/PageHeaderStrip';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';

const SportsCommunityTimeline = dynamic(
  () =>
    import('@/components/fit/SportsCommunityTimeline').then(
      (mod) => mod.SportsCommunityTimeline
    ),
  {
    loading: () => <ModuleLoadingSkeleton rows={4} />,
  }
);

export function CommunityPageClient() {
  const { user: authUser } = useAuth0Vz();
  const {
    lang,
    sportsPosts,
    openAccountModal,
    createSportsPost,
    toggleSportsCheer,
    addSportsReply,
  } = useVzWorkspace();

  return (
    <div className="space-y-6">
      <PageHeaderStrip
        portal="fit"
        routePath="/community"
        breadcrumbLabel={lang === 'id' ? 'Komunitas' : 'Community'}
        title={
          lang === 'id'
            ? 'Linimasa Komunitas Olahraga VZ Fit'
            : 'VZ Fit Sports Community Timeline'
        }
        description={
          lang === 'id'
            ? 'Ruang kronologis terbuka untuk membaca progres kebugaran komunitas; masuk akun vz.gay untuk menulis kiriman, memberi apresiasi, dan membalas.'
            : 'Open chronological sports feed to read community progress; sign in with your vz.gay account to post, cheer, or reply.'
        }
      />

      <SportsCommunityTimeline
        lang={lang}
        posts={sportsPosts}
        authUser={authUser}
        onRequireAuth={openAccountModal}
        onCreatePost={createSportsPost}
        onToggleCheer={toggleSportsCheer}
        onAddReply={addSportsReply}
      />
    </div>
  );
}
