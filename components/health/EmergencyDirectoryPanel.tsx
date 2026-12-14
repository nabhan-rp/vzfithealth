'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, PhoneCall, ShieldAlert } from 'lucide-react';
import { OFFICIAL_HEALTH_HOTLINES } from '@/lib/seedData';
import type { Language, OfficialHotlineItem } from '@/lib/types';

interface EmergencyDirectoryPanelProps {
  lang: Language;
}

function HotlineCard({ item, lang }: { item: OfficialHotlineItem; lang: Language }) {
  return (
    <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <h4 className="text-sm font-semibold text-slate-900 dark:text-white">
            {lang === 'id' ? item.nameId : item.nameEn}
          </h4>
          {item.telHref ? (
            <a
              href={item.telHref}
              className="inline-flex items-center gap-1 font-mono text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline tabular-nums shrink-0"
            >
              <PhoneCall className="w-3.5 h-3.5" />
              <span>{item.phone}</span>
            </a>
          ) : (
            <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400 shrink-0">
              {item.phone}
            </span>
          )}
        </div>
        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
          {lang === 'id' ? item.hoursId : item.hoursEn}
        </p>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          {lang === 'id' ? item.descId : item.descEn}
        </p>
      </div>
      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-sky-700 dark:hover:text-sky-400 truncate"
        >
          <span className="truncate">{item.url.replace(/^https?:\/\//, '')}</span>
          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
        </a>
        {item.telHref && (
          <a
            href={item.telHref}
            className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
          >
            {lang === 'id' ? 'Hubungi' : 'Call'}
          </a>
        )}
      </div>
    </div>
  );
}

export function EmergencyDirectoryPanel({ lang }: EmergencyDirectoryPanelProps) {
  const [filter, setFilter] = useState<'all' | 'psychological' | 'medical'>('all');

  const psychHotlines = OFFICIAL_HEALTH_HOTLINES.filter((h) => h.category === 'psychological');
  const medHotlines = OFFICIAL_HEALTH_HOTLINES.filter((h) => h.category === 'medical');

  return (
    <section
      id="directory-section"
      aria-labelledby="directory-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Kontak Resmi Konseling Kesehatan Jiwa & Kegawatdaruratan Medis Indonesia'
              : 'Verified Indonesian Psychological Counseling & Medical Emergency Hotlines'}
          </p>
          <h2
            id="directory-heading"
            className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {lang === 'id'
              ? 'Direktori Krisis Psikologis & Darurat Medis'
              : 'Psychological Crisis & Medical Emergency Directory'}
          </h2>
        </div>

        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 self-start">
          {[
            { id: 'all', idLabel: 'Semua', enLabel: 'All' },
            { id: 'psychological', idLabel: 'Krisis Psikologis', enLabel: 'Mental Crisis' },
            { id: 'medical', idLabel: 'Darurat Medis', enLabel: 'Medical Urgent' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {lang === 'id' ? tab.idLabel : tab.enLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Psychological Crisis & Counseling Section */}
      {(filter === 'all' || filter === 'psychological') && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'id'
                ? '01. Dukungan Krisis Psikologis & Konseling Kesehatan Jiwa'
                : '01. Psychological Crisis & Mental Health Counseling'}
            </h3>
            <Link
              href="/mental"
              className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap"
            >
              {lang === 'id' ? 'Buka Napas & Grounding 5-4-3-2-1' : 'Open Breathing & Grounding'}
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {psychHotlines.map((hotline) => (
              <HotlineCard key={hotline.id} item={hotline} lang={lang} />
            ))}
          </div>
        </div>
      )}

      {/* Physical Medical Emergency Section */}
      {(filter === 'all' || filter === 'medical') && (
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {lang === 'id'
              ? '02. Kegawatdaruratan Medis Fisik & Rujukan JKN'
              : '02. Physical Medical Emergencies & National Coverage'}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {medHotlines.map((hotline) => (
              <HotlineCard key={hotline.id} item={hotline} lang={lang} />
            ))}
          </div>
        </div>
      )}

      <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-start gap-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
        <ShieldAlert className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <p>
          {lang === 'id'
            ? 'Penafian Medis & Psikologis: VZ Fit dan VZ Health menyediakan alat pemantauan kebugaran, latihan relaksasi, skrining refleksi non-diagnostik (PHQ-9/GAD-7), agregasi berita kesehatan resmi, serta ruang dukungan komunitas sebaya. Platform ini tidak menggantikan diagnosis, psikoterapi, atau penanganan kegawatdaruratan dari tenaga medis maupun psikolog klinis berlisensi.'
            : 'Medical & Psychological Disclaimer: VZ Fit and VZ Health provide fitness tracking tools, relaxation exercises, non-diagnostic self-reflection checklists (PHQ-9/GAD-7), official health bulletins, and peer support spaces. They do not replace clinical diagnosis, psychotherapy, or emergency care from licensed professionals.'}
        </p>
      </div>
    </section>
  );
}
