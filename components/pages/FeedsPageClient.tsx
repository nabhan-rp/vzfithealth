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
            ? 'Portal Agregasi Berita RSS Kesehatan Resmi'
            : 'Official Health RSS News Aggregator'
        }
        description={
          lang === 'id'
            ? 'Umpan langsung dari Kementerian Kesehatan RI, Antara Kesehatan, WHO, NIH MedlinePlus, dan CDC melalui daftar sumber terverifikasi.'
            : 'Live bulletins directly from Kemenkes RI, Antara Health, WHO, NIH MedlinePlus, and CDC through an SSRF-safe allowlist.'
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
