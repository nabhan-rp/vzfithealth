'use client';

import Link from 'next/link';
import { CURRENT_DEV_VERSION } from '@/lib/changelogData';
import { getModuleRoutesForPortal } from '@/lib/routeMap';
import type { Language, PortalService } from '@/lib/types';

interface BrandFooterProps {
  portal: PortalService;
  lang: Language;
  homeHref: string;
  onSwitchPortal: (next: PortalService) => void;
}

export function BrandFooter({ portal, lang, homeHref, onSwitchPortal }: BrandFooterProps) {
  const routes = getModuleRoutesForPortal(portal);

  return (
    <footer className="mt-16 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs text-slate-600 dark:text-slate-400">
        <div className="md:col-span-4 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={homeHref}
              className="font-display text-sm font-bold text-slate-900 dark:text-white hover:underline"
            >
              {portal === 'fit' ? 'VZ Fit (fit.vz.gay)' : 'VZ Health (health.vz.gay)'}
            </Link>
            <Link
              href="/changelog"
              className="px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              {CURRENT_DEV_VERSION} · Changelog
            </Link>
          </div>
          <p className="leading-relaxed max-w-md">
            {lang === 'id'
              ? 'Layanan 2-in-1 kebugaran & kesehatan fisik-mental di ekosistem vz.gay: pelacakan BMI/IMT, brankas konektor terenkripsi AES-256-GCM, latihan napas & skrining mandiri PHQ-9/GAD-7, berita RSS resmi, dan ruang curhat anonim.'
              : '2-in-1 fitness and holistic physical-mental health services in the vz.gay ecosystem: BMI/IMT tracking, AES-256-GCM encrypted connectors vault, guided breathing & PHQ-9/GAD-7 self-screenings, official health RSS, and anonymous peer support.'}
          </p>
          <p className="text-slate-500 dark:text-slate-500">
            © {new Date().getUTCFullYear()} PT Galeri Langkah Bahagia Yuwana (galbay) · vz.gay
          </p>
        </div>

        <div className="md:col-span-3 space-y-2">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            {portal === 'fit'
              ? lang === 'id'
                ? 'Halaman VZ Fit'
                : 'VZ Fit Pages'
              : lang === 'id'
                ? 'Halaman VZ Health'
                : 'VZ Health Pages'}
          </h3>
          <ul className="space-y-1.5">
            <li>
              <Link
                href={homeHref}
                className="hover:text-slate-900 dark:hover:text-white hover:underline"
              >
                {lang === 'id' ? 'Beranda' : 'Overview'}
              </Link>
            </li>
            {routes.map((route) => (
              <li key={route.id}>
                <Link
                  href={route.path}
                  className="hover:text-slate-900 dark:hover:text-white hover:underline"
                >
                  {lang === 'id' ? route.labelId : route.labelEn}{' '}
                  <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                    {route.path}
                  </span>
                </Link>
              </li>
            ))}
            <li>
              <Link
                href="/changelog"
                className="hover:text-slate-900 dark:hover:text-white hover:underline font-medium"
              >
                {lang === 'id' ? 'Riwayat Versi' : 'Release Changelog'}{' '}
                <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">
                  /changelog
                </span>
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-2 space-y-2">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Ekosistem VZ' : 'VZ Ecosystem'}
          </h3>
          <ul className="space-y-1.5">
            <li>
              <button
                type="button"
                onClick={() => onSwitchPortal('fit')}
                className="hover:text-slate-900 dark:hover:text-white underline-offset-2 hover:underline cursor-pointer"
              >
                fit.vz.gay
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onSwitchPortal('health')}
                className="hover:text-slate-900 dark:hover:text-white underline-offset-2 hover:underline cursor-pointer"
              >
                health.vz.gay
              </button>
            </li>
            <li>
              <a
                href="https://myaccount.vz.gay"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 dark:hover:text-white hover:underline"
              >
                myaccount.vz.gay
              </a>
            </li>
            <li>
              <a
                href="https://green.vz.gay"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 dark:hover:text-white hover:underline"
              >
                green.vz.gay
              </a>
            </li>
            <li>
              <a
                href="https://vz.gay"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 dark:hover:text-white hover:underline"
              >
                vz.gay
              </a>
            </li>
          </ul>
        </div>

        <div className="md:col-span-3 space-y-2">
          <h3 className="font-semibold text-slate-900 dark:text-white">
            {lang === 'id' ? 'Indeks SEO & Crawler AI' : 'SEO & AI Crawler'}
          </h3>
          <ul className="grid grid-cols-2 gap-1.5 font-mono">
            <li>
              <a href="/llms.txt" className="hover:text-slate-900 dark:hover:text-white hover:underline">
                /llms.txt
              </a>
            </li>
            <li>
              <a
                href="/llms-full.txt"
                className="hover:text-slate-900 dark:hover:text-white hover:underline"
              >
                /llms-full.txt
              </a>
            </li>
            <li>
              <a href="/llvm.txt" className="hover:text-slate-900 dark:hover:text-white hover:underline">
                /llvm.txt
              </a>
            </li>
            <li>
              <a
                href="/llvm-full.txt"
                className="hover:text-slate-900 dark:hover:text-white hover:underline"
              >
                /llvm-full.txt
              </a>
            </li>
            <li>
              <a
                href="/humans.txt"
                className="hover:text-slate-900 dark:hover:text-white hover:underline"
              >
                /humans.txt
              </a>
            </li>
            <li>
              <a
                href="/robots.txt"
                className="hover:text-slate-900 dark:hover:text-white hover:underline"
              >
                /robots.txt
              </a>
            </li>
            <li>
              <a
                href="/sitemap.xml"
                className="hover:text-slate-900 dark:hover:text-white hover:underline"
              >
                /sitemap.xml
              </a>
            </li>
            <li>
              <Link
                href="/changelog"
                className="hover:text-slate-900 dark:hover:text-white hover:underline"
              >
                /changelog
              </Link>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
