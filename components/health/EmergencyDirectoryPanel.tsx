'use client';

import { ArrowUpRight, PhoneCall, ShieldAlert } from 'lucide-react';
import { OFFICIAL_HEALTH_HOTLINES } from '@/lib/seedData';
import type { Language } from '@/lib/types';

interface EmergencyDirectoryPanelProps {
  lang: Language;
}

export function EmergencyDirectoryPanel({ lang }: EmergencyDirectoryPanelProps) {
  return (
    <section
      id="directory-section"
      aria-labelledby="directory-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5"
    >
      <div className="pb-4 border-b border-slate-100 dark:border-slate-800">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          {lang === 'id'
            ? 'Kontak Resmi Kegawatdaruratan & Konseling Indonesia'
            : 'Verified Indonesian Emergency & Public Health Hotlines'}
        </p>
        <h2
          id="directory-heading"
          className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
        >
          {lang === 'id' ? 'Direktori Layanan Kesehatan Resmi' : 'Official Health Support Directory'}
        </h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {OFFICIAL_HEALTH_HOTLINES.map((hotline) => (
          <div
            key={hotline.id}
            className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  {lang === 'id' ? hotline.nameId : hotline.nameEn}
                </h3>
                <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-sky-700 dark:text-sky-400 tabular-nums shrink-0">
                  <PhoneCall className="w-3.5 h-3.5" />
                  {hotline.phone}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {lang === 'id' ? hotline.descId : hotline.descEn}
              </p>
            </div>
            <a
              href={hotline.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-400"
            >
              <span>{hotline.url.replace(/^https?:\/\//, '')}</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        ))}
      </div>

      <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950/60 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <p>
          {lang === 'id'
            ? 'Penafian Medis: VZ Fit dan VZ Health menyediakan alat pemantauan kebugaran, agregasi berita kesehatan resmi, serta ruang dukungan komunitas sebaya. Platform ini tidak menggantikan diagnosis, terapi, atau penanganan kegawatdaruratan dari tenaga medis berlisensi.'
            : 'Medical Disclaimer: VZ Fit and VZ Health provide fitness tracking tools, official health news aggregation, and peer community support. They do not substitute for licensed clinical diagnosis, treatment, or emergency medical care.'}
        </p>
      </div>
    </section>
  );
}
