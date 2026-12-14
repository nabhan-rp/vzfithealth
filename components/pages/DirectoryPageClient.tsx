'use client';

import dynamic from 'next/dynamic';
import { ModuleLoadingSkeleton } from '@/components/ModuleLoadingSkeleton';
import { PageHeaderStrip } from '@/components/PageHeaderStrip';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';

const EmergencyDirectoryPanel = dynamic(
  () =>
    import('@/components/health/EmergencyDirectoryPanel').then(
      (mod) => mod.EmergencyDirectoryPanel
    ),
  {
    loading: () => <ModuleLoadingSkeleton rows={3} />,
  }
);

export function DirectoryPageClient() {
  const { lang } = useVzWorkspace();

  return (
    <div className="space-y-6">
      <PageHeaderStrip
        portal="health"
        routePath="/directory"
        breadcrumbLabel={lang === 'id' ? 'Direktori Resmi' : 'Official Directory'}
        title={
          lang === 'id'
            ? 'Direktori Krisis Psikologis & Darurat Medis'
            : 'Psychological Crisis & Medical Emergency Directory'
        }
        description={
          lang === 'id'
            ? 'Kontak resmi layanan konseling jiwa Kemenkes 119 ext. 8 (healing119.id), HIMPSI/SEJIWA, Into The Light, SAPA 129, serta darurat medis PSC 119 dan 112.'
            : 'Verified Indonesian mental health crisis lines (Kemenkes 119 ext. 8 / healing119.id, HIMPSI, Into The Light, SAPA 129) and physical emergency hotlines (PSC 119, 112).'
        }
      />

      <EmergencyDirectoryPanel lang={lang} />
    </div>
  );
}
