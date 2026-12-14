'use client';

import { useState } from 'react';
import { ArrowUpRight, Bookmark, RefreshCw, Search } from 'lucide-react';
import { formatRelativeTime } from '@/lib/i18n';
import type {
  HealthFeedScope,
  HealthFeedsPayload,
  Language,
} from '@/lib/types';

interface HealthRssPanelProps {
  lang: Language;
  payload: HealthFeedsPayload;
  loading: boolean;
  savedIds: string[];
  onRefresh: () => void;
  onToggleSave: (id: string) => void;
}

export function HealthRssPanel({
  lang,
  payload,
  loading,
  savedIds,
  onRefresh,
  onToggleSave,
}: HealthRssPanelProps) {
  const [scope, setScope] = useState<'all' | 'saved' | HealthFeedScope>('all');
  const [query, setQuery] = useState('');

  const liveSourcesCount = payload.sources.filter((s) => s.status === 'live').length;

  const isMentalHealthArticle = (item: HealthFeedsPayload['items'][number]): boolean => {
    if (item.scope === 'mental_health') return true;
    const text = `${item.title} ${item.summary} ${item.category}`.toLowerCase();
    return /\b(mental|jiwa|psikolog|psikiatr|stres|stress|depres|cemas|anxiety|burnout|tidur|sleep|healing119|wellbeing|well-being)\b/.test(
      text
    );
  };

  const filteredItems = payload.items.filter((item) => {
    const matchScope =
      scope === 'all'
        ? true
        : scope === 'saved'
          ? savedIds.includes(item.id)
          : scope === 'mental_health'
            ? isMentalHealthArticle(item)
            : item.scope === scope;
    const q = query.trim().toLowerCase();
    const matchQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.sourceName.toLowerCase().includes(q);
    return matchScope && matchQuery;
  });

  return (
    <section
      id="health-rss-section"
      aria-labelledby="health-rss-heading"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {lang === 'id'
              ? 'Berita Kesehatan Fisik & Jiwa Resmi · Kemenkes RI, WHO, NIMH, NIH & CDC'
              : 'Official Physical & Mental Health Bulletins · Kemenkes RI, WHO, NIMH, NIH & CDC'}
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">
              {liveSourcesCount}/{payload.sources.length}{' '}
              {lang === 'id' ? 'kanal langsung' : 'live feeds'}
            </span>
          </p>
          <h2
            id="health-rss-heading"
            className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
          >
            {lang === 'id'
              ? 'Portal Berita & Buletin Kesehatan Fisik & Jiwa'
              : 'Official Physical & Mental Health Bulletins'}
          </h2>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{lang === 'id' ? 'Muat Ulang Berita' : 'Refresh Bulletins'}</span>
        </button>
      </div>

      {/* Controls: Search + Scope Filter */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="rss-search" className="sr-only">
            {lang === 'id' ? 'Cari berita kesehatan resmi' : 'Search official health articles'}
          </label>
          <input
            id="rss-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'id'
                ? 'Cari artikel Kemenkes, WHO, kesehatan jiwa, stres, tidur, atau gizi...'
                : 'Search Kemenkes, WHO, mental health, stress, sleep, or nutrition...'
            }
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 overflow-x-auto">
          {[
            { id: 'all', idLabel: 'Semua', enLabel: 'All' },
            { id: 'mental_health', idLabel: 'Kesehatan Jiwa', enLabel: 'Mental Health' },
            { id: 'national_gov', idLabel: 'Kemenkes & Nasional', enLabel: 'National Gov' },
            { id: 'global_authority', idLabel: 'WHO & CDC', enLabel: 'WHO & CDC' },
            { id: 'medical_research', idLabel: 'MedlinePlus NIH', enLabel: 'NIH Medical' },
            {
              id: 'saved',
              idLabel: `Tersimpan (${savedIds.length})`,
              enLabel: `Saved (${savedIds.length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setScope(tab.id as typeof scope)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                scope === tab.id
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {lang === 'id' ? tab.idLabel : tab.enLabel}
            </button>
          ))}
        </div>
      </div>

      {/* Articles Feed */}
      {filteredItems.length === 0 ? (
        <div className="py-10 text-center rounded-lg border border-dashed border-slate-200 dark:border-slate-800">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {scope === 'saved'
              ? lang === 'id'
                ? 'Belum ada artikel yang disimpan ke daftar bacaan.'
                : 'No articles saved to your reading list yet.'
              : lang === 'id'
                ? 'Tidak ditemukan artikel kesehatan yang sesuai.'
                : 'No matching health bulletins found.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredItems.slice(0, 10).map((item) => {
            const isSaved = savedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3 hover:border-sky-300 dark:hover:border-sky-800 transition-colors"
              >
                <div className="space-y-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-sky-700 dark:text-sky-400">
                      {item.category}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{formatRelativeTime(item.publishedAt, lang)}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="truncate">{item.sourceName}</span>
                  </p>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white leading-snug">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-sky-700 dark:hover:text-sky-400 transition-colors"
                    >
                      {item.title}
                    </a>
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                    {item.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline"
                  >
                    <span>{lang === 'id' ? 'Baca di Sumber Resmi' : 'Read Official Source'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => onToggleSave(item.id)}
                    aria-label={`${isSaved ? 'Remove bookmark' : 'Save article'}: ${item.title}`}
                    className={`inline-flex items-center gap-1 text-xs font-medium cursor-pointer ${
                      isSaved
                        ? 'text-sky-700 dark:text-sky-400'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    <span>
                      {isSaved
                        ? lang === 'id'
                          ? 'Tersimpan'
                          : 'Saved'
                        : lang === 'id'
                          ? 'Simpan'
                          : 'Save'}
                    </span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Source Transparency Strip */}
      <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-medium text-slate-700 dark:text-slate-300">
          {lang === 'id' ? 'Sumber Terverifikasi:' : 'Verified Sources:'}
        </span>
        {payload.sources.map((src) => (
          <a
            key={src.id}
            href={src.portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-900 dark:hover:text-white underline decoration-slate-300 dark:decoration-slate-700"
          >
            {src.name} ({src.count})
          </a>
        ))}
      </div>
    </section>
  );
}
