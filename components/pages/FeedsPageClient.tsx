'use client';

import { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { ModuleLoadingSkeleton } from '@/components/ModuleLoadingSkeleton';
import { PageHeaderStrip } from '@/components/PageHeaderStrip';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';
import type { HealthFeedsPayload } from '@/lib/types';

const HealthRssPanel = dynamic(
  () => import('@/components/health/HealthRssPanel').then((mod) => mod.HealthRssPanel),
  {
    loading: () => <ModuleLoadingSkeleton rows={5} />,
  }
);

interface FeedsPageClientProps {
  initialFeeds: HealthFeedsPayload;
}

export function FeedsPageClient({ initialFeeds }: FeedsPageClientProps) {
  const {
    lang,
    feedsPayload,
    feedsLoading,
    savedFeedIds,
    seedFeeds,
    refreshHealthFeeds,
    toggleSaveFeed,
  } = useVzWorkspace();

  useEffect(() => {
    seedFeeds(initialFeeds);
  }, [initialFeeds, seedFeeds]);

  return (
    <div className="space-y-6">
      <PageHeaderStrip
        portal="health"
        routePath="/feeds"
        breadcrumbLabel={lang === 'id' ? 'Berita RSS Resmi' : 'Official Health RSS'}
        title={
          lang === 'id'
            ? 'Portal Berita RSS Kesehatan Fisik & Jiwa'
            : 'Official Physical & Mental Health RSS'
        }
        description={
          lang === 'id'
            ? 'Umpan langsung dari Kementerian Kesehatan RI, Antara Kesehatan, WHO, NIMH (Kesehatan Jiwa), NIH MedlinePlus, dan CDC melalui daftar sumber resmi terverifikasi.'
            : 'Live bulletins from Kemenkes RI, Antara Health, WHO, NIMH (Mental Health), NIH MedlinePlus, and CDC through curated official health sources.'
        }
      />

      <HealthRssPanel
        lang={lang}
        payload={feedsPayload ?? initialFeeds}
        loading={feedsLoading}
        savedIds={savedFeedIds}
        onRefresh={refreshHealthFeeds}
        onToggleSave={toggleSaveFeed}
      />
    </div>
  );
}
