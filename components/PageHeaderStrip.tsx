'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';
import type { PortalService } from '@/lib/types';

interface PageHeaderStripProps {
  portal: PortalService;
  routePath: string;
  breadcrumbLabel: string;
  title: string;
  description: string;
}

export function PageHeaderStrip({
  portal,
  routePath,
  breadcrumbLabel,
  title,
  description,
}: PageHeaderStripProps) {
  const { lang, getHomeHref } = useVzWorkspace();
  const homeHref = getHomeHref(portal);
  const accentText =
    portal === 'fit'
      ? 'text-emerald-700 dark:text-emerald-400'
      : 'text-sky-700 dark:text-sky-400';

  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2">
      <div className="space-y-2 max-w-3xl">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
        >
          <Link
            href={homeHref}
            className="hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            {portal === 'fit' ? 'fit.vz.gay' : 'health.vz.gay'}
          </Link>
          <span aria-hidden="true">/</span>
          <span className={`font-mono font-medium ${accentText}`}>{routePath}</span>
          <span aria-hidden="true">·</span>
          <span className="text-slate-700 dark:text-slate-300 font-medium">{breadcrumbLabel}</span>
        </nav>

        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
          {title}
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{description}</p>
      </div>

      <Link
        href={homeHref}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 self-start sm:self-end"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{lang === 'id' ? 'Kembali ke Beranda' : 'Back to Overview'}</span>
      </Link>
    </div>
  );
}
