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
            ? 'Direktori Layanan & Kontak Kegawatdaruratan Kesehatan'
            : 'Official Health & Emergency Hotline Directory'
        }
        description={
          lang === 'id'
            ? 'Daftar nomor darurat medis resmi Indonesia, layanan konseling kesehatan jiwa Kemenkes RI, serta penafian keselamatan medis.'
            : 'Verified Indonesian emergency medical hotlines, Kemenkes RI mental health counseling services, and clinical safety notice.'
        }
      />

      <EmergencyDirectoryPanel lang={lang} />
    </div>
  );
}
