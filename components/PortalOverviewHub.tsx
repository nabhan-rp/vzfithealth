'use client';

import { useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import heroFitImg from '@/src/assets/images/hero_vz_fit_runner_1796498484461.jpg';
import heroHealthImg from '@/src/assets/images/hero_vz_health_wellness_1796498486075.jpg';
import { EnvironmentReadinessBar } from '@/components/EnvironmentReadinessBar';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';
import { formatRelativeTime, getBmiCategoryLabel } from '@/lib/i18n';
import { getModuleRoutesForPortal } from '@/lib/routeMap';
import type {
  EnvironmentReadinessData,
  HealthFeedsPayload,
  PortalService,
} from '@/lib/types';

interface PortalOverviewHubProps {
  portal: PortalService;
  initialEnvironment: EnvironmentReadinessData;
  initialFeeds?: HealthFeedsPayload | null;
}

export function PortalOverviewHub({
  portal,
  initialEnvironment,
  initialFeeds = null,
}: PortalOverviewHubProps) {
  const {
    lang,
    cityId,
    envData,
    envLoading,
    seedEnvironment,
    refreshEnvironment,
    feedsPayload,
    seedFeeds,
    syncRootPortalOverride,
    bmiHistory,
    workouts,
    connectors,
    recoveryPosts,
    checkins,
  } = useVzWorkspace();

  useEffect(() => {
    syncRootPortalOverride(portal);
  }, [portal, syncRootPortalOverride]);

  useEffect(() => {
    seedEnvironment(initialEnvironment);
  }, [initialEnvironment, seedEnvironment]);

  useEffect(() => {
    if (initialFeeds) {
      seedFeeds(initialFeeds);
    }
  }, [initialFeeds, seedFeeds]);

  const activeEnv = envData ?? initialEnvironment;
  const activeFeeds = feedsPayload ?? initialFeeds;
  const moduleRoutes = getModuleRoutesForPortal(portal);

  const latestBmi = bmiHistory[0];
  const totalWorkoutMinutes = workouts.reduce((s, w) => s + w.durationMin, 0);
  const totalWorkoutCalories = workouts.reduce((s, w) => s + w.caloriesKcal, 0);
  const connectedCount = connectors.filter((c) => c.connected).length;
  const latestCheckin = checkins[0];

  const accentTextClass =
    portal === 'fit'
      ? 'text-emerald-700 dark:text-emerald-400'
      : 'text-sky-700 dark:text-sky-400';

  const primaryBtnClass =
    portal === 'fit'
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
      : 'bg-sky-600 hover:bg-sky-700 text-white';

  const cardHoverBorderClass =
    portal === 'fit'
      ? 'hover:border-emerald-300 dark:hover:border-emerald-800'
      : 'hover:border-sky-300 dark:hover:border-sky-800';

  return (
    <div className="space-y-10">
      {/* Hero Section (VZ Green-inspired clean 2-column split, items-stretch) */}
      <motion.section
        key={portal}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch"
      >
        <div className="lg:col-span-7 flex flex-col justify-between gap-6 py-2">
          <div className="space-y-4">
            <p className={`text-xs font-semibold ${accentTextClass}`}>
              <span>{portal === 'fit' ? 'Ekosistem vz.gay · fit.vz.gay' : 'Ekosistem vz.gay · health.vz.gay'}</span>
              <span aria-hidden="true"> · </span>
              <span>AES-256-GCM Encrypted</span>
            </p>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] text-balance">
              {portal === 'fit'
                ? lang === 'id'
                  ? 'Pantau BMI, Latihan Harian, dan Kesiapan Udara dalam Satu Hub Terpadu'
                  : 'Track BMI, Daily Workouts, and Outdoor Air Readiness in One Unified Hub'
                : lang === 'id'
                  ? 'Berita Kesehatan Resmi Terverifikasi dan Ruang Pemulihan yang Aman'
                  : 'Verified Official Health Bulletins and a Supportive Peer Recovery Space'}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              {portal === 'fit'
                ? lang === 'id'
                  ? 'Setiap modul VZ Fit dipisahkan per halaman agar ringan dan cepat: kalkulator IMT standar Kemenkes Asia-Pasifik (terbuka untuk tamu dengan simpanan lokal perangkat), log workout MET, impor rute .gpx, nutrisi Nusantara, hingga linimasa komunitas olahraga.'
                  : 'Each VZ Fit module lives on its own lightweight page: Asia-Pacific/Kemenkes BMI calculator (open to guests with local device storage), MET workout logs, .gpx route imports, Nusantara nutrition, and an open sports community timeline.'
                : lang === 'id'
                  ? 'Setiap layanan VZ Health disusun terpisah per halaman: agregasi RSS resmi Kemenkes RI, WHO, NIH, dan CDC, linimasa komunitas dukungan pemulihan beropsi anonim, check-in harian pribadi, serta direktori kegawatdaruratan.'
                  : 'Each VZ Health service is organized into focused pages: verified Kemenkes RI, WHO, NIH, and CDC RSS feeds, an anonymous-friendly recovery support timeline, personal daily check-ins, and an emergency hotline directory.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={portal === 'fit' ? '/bmi' : '/feeds'}
              className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${primaryBtnClass}`}
            >
              <span>
                {portal === 'fit'
                  ? lang === 'id'
                    ? 'Hitung BMI / IMT'
                    : 'Calculate BMI / IMT'
                  : lang === 'id'
                    ? 'Baca Berita RSS Resmi'
                    : 'Browse Health RSS'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              href={portal === 'fit' ? '/workouts' : '/recovery'}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <span>
                {portal === 'fit'
                  ? lang === 'id'
                    ? 'Buka Log Latihan'
                    : 'Open Workout Log'
                  : lang === 'id'
                    ? 'Masuk Linimasa Pemulihan'
                    : 'Open Recovery Timeline'}
              </span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[240px] lg:min-h-[300px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
          <Image
            src={portal === 'fit' ? heroFitImg : heroHealthImg}
            alt={
              portal === 'fit'
                ? 'Pelari pagi di lintasan taman kota tropis untuk VZ Fit'
                : 'Ruang pemulihan tenang bercahaya matahari pagi untuk VZ Health'
            }
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 42vw"
            referrerPolicy="no-referrer"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent flex items-end p-5">
            <div className="text-white space-y-1">
              <p className="text-xs font-mono text-white/85">
                {portal === 'fit' ? 'fit.vz.gay' : 'health.vz.gay'}
              </p>
              <p className="text-sm font-medium leading-snug">
                {portal === 'fit'
                  ? lang === 'id'
                    ? 'Pemantauan kebugaran presisi dengan kesiapan udara real-time.'
                    : 'Precision fitness monitoring with live environmental air readiness.'
                  : lang === 'id'
                    ? 'Informasi medis kredibel & dukungan pemulihan tanpa stigma.'
                    : 'Credible medical bulletins & stigma-free peer recovery support.'}
              </p>
            </div>
          </div>
        </div>
      </motion.section>

      {/* Full-Width 4-Column KPI Strip */}
      <section
        aria-label={lang === 'id' ? 'Ringkasan Metrik Utama' : 'Key Metrics Summary'}
        className="grid grid-cols-2 lg:grid-cols-4 gap-4"
      >
        {portal === 'fit' ? (
          <>
            <Link
              href="/bmi"
              className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-colors ${cardHoverBorderClass}`}
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'BMI / IMT Terakhir' : 'Latest BMI / IMT'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {latestBmi ? latestBmi.bmi.toFixed(1) : '—'}
              </p>
              <p
                className={`mt-0.5 text-xs font-medium ${
                  !latestBmi
                    ? 'text-slate-500 dark:text-slate-400'
                    : latestBmi.category === 'normal'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : latestBmi.category === 'overweight' || latestBmi.category === 'underweight'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {latestBmi
                  ? getBmiCategoryLabel(latestBmi.category, lang)
                  : lang === 'id'
                    ? 'Belum dicatat · Buka /bmi'
                    : 'Not logged · Open /bmi'}
              </p>
            </Link>

            <Link
              href="/workouts"
              className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-colors ${cardHoverBorderClass}`}
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Menit Latihan Tercatat' : 'Logged Workout Minutes'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {totalWorkoutMinutes}
                <span className="text-xs font-normal text-slate-500 ml-1">mnt</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {workouts.length} {lang === 'id' ? 'sesi' : 'sessions'} · {totalWorkoutCalories} kcal
              </p>
            </Link>

            <Link
              href="/connectors"
              className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-colors ${cardHoverBorderClass}`}
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Konektor Terhubung' : 'Linked Connectors'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {connectedCount} / {connectors.length}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Strava · Google Fit · VZ Green
              </p>
            </Link>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Skor Kesiapan Udara' : 'Outdoor Air Readiness'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
                {activeEnv.readiness.score}/100
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {activeEnv.cityName} · AQI {activeEnv.airQuality.usAqi}
              </p>
            </div>
          </>
        ) : (
          <>
            <Link
              href="/feeds"
              className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-colors ${cardHoverBorderClass}`}
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Buletin RSS Resmi' : 'Official RSS Bulletins'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {activeFeeds ? activeFeeds.items.length : '—'}
              </p>
              <p className="mt-0.5 text-xs text-sky-700 dark:text-sky-400 font-medium">
                {activeFeeds ? activeFeeds.sources.length : 5}{' '}
                {lang === 'id' ? 'otoritas medis' : 'medical sources'}
              </p>
            </Link>

            <Link
              href="/recovery"
              className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-colors ${cardHoverBorderClass}`}
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Kiriman Pemulihan' : 'Recovery Posts'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {recoveryPosts.length}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Linimasa terbuka · /recovery' : 'Open timeline · /recovery'}
              </p>
            </Link>

            <Link
              href="/checkin"
              className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 transition-colors ${cardHoverBorderClass}`}
            >
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Tidur & Nadi Terakhir' : 'Latest Sleep & HR'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                {latestCheckin ? `${latestCheckin.sleepHours}j` : '—'}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                {latestCheckin
                  ? `${latestCheckin.restingHrBpm} bpm · ${latestCheckin.waterGlasses} gelas`
                  : lang === 'id'
                    ? 'Belum dicatat · /checkin'
                    : 'Not logged · /checkin'}
              </p>
            </Link>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {lang === 'id' ? 'Indeks Udara Pernapasan' : 'Respiratory Air Index'}
              </p>
              <p className="mt-1 font-mono text-2xl font-bold text-sky-700 dark:text-sky-400 tabular-nums">
                AQI {activeEnv.airQuality.usAqi}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                PM2.5 {activeEnv.airQuality.pm25} µg/m³ · {activeEnv.cityName}
              </p>
            </div>
          </>
        )}
      </section>

      {/* Four Pillar Module Directory (Inspired directly by green.vz.gay "Empat Pilar Layanan") */}
      <section aria-labelledby="pillars-heading" className="space-y-5">
        <div className="space-y-1.5">
          <h2
            id="pillars-heading"
            className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white"
          >
            {portal === 'fit'
              ? lang === 'id'
                ? 'Empat Pilar Layanan VZ Fit'
                : 'Four Core Pillars of VZ Fit'
              : lang === 'id'
                ? 'Empat Pilar Layanan VZ Health'
                : 'Four Core Pillars of VZ Health'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            {lang === 'id'
              ? 'Setiap modul dimuat secara terpisah (lazy load) pada halamannya sendiri agar navigasi tetap ringan dan responsif.'
              : 'Each module is code-split and lazy-loaded on its dedicated route for fast, lightweight browsing.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {moduleRoutes.map((route) => (
            <Link
              key={route.id}
              href={route.path}
              className={`group rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4 transition-colors ${cardHoverBorderClass}`}
            >
              <div className="space-y-2">
                <p className={`font-mono text-xs font-semibold ${accentTextClass}`}>
                  {route.path}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  {lang === 'id' ? route.titleId : route.titleEn}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {lang === 'id' ? route.descId : route.descEn}
                </p>
              </div>
              <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${accentTextClass}`}>
                <span>{lang === 'id' ? 'Buka Modul' : 'Open Module'}</span>
                <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Lightweight Live VZ Green Environmental Readiness Widget */}
      <EnvironmentReadinessBar
        portal={portal}
        lang={lang}
        cityId={cityId}
        data={activeEnv}
        loading={envLoading}
        onChangeCity={(nextCity) => refreshEnvironment(nextCity)}
        onRefresh={() => refreshEnvironment(cityId)}
      />

      {/* Compact Portal-Specific Spotlight Footer Row */}
      {portal === 'fit' ? (
        <section
          aria-labelledby="fit-spotlight-heading"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
        >
          <div className="space-y-1.5 max-w-2xl">
            <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
              fit.vz.gay/bmi · fit.vz.gay/community
            </p>
            <h2
              id="fit-spotlight-heading"
              className="font-display text-xl font-bold text-slate-900 dark:text-white"
            >
              {lang === 'id'
                ? 'Mulai sebagai Tamu di Perangkat Anda, Sinkronkan Kapan Saja dengan Akun vz.gay'
                : 'Start as a Guest on Your Device, Sync Anytime with Your vz.gay Account'}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {lang === 'id'
                ? 'Data BMI lokal Anda tersimpan aman di perangkat dan otomatis tertaut saat login akun. Untuk mencatat workout, menghubungkan Strava/GPX terenkripsi AES-256-GCM, atau mengirim ke linimasa publik, masuk lewat akun vz.gay.'
                : 'Local guest BMI records are stored on your device and automatically bound upon sign-in. Sign in to log workouts, link AES-256-GCM encrypted Strava/GPX connectors, or post to the public timeline.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/bmi"
              className="px-4 py-2.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap"
            >
              {lang === 'id' ? 'Buka Kalkulator BMI' : 'Open BMI Calculator'}
            </Link>
            <Link
              href="/community"
              className="px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              {lang === 'id' ? 'Lihat Komunitas' : 'Explore Community'}
            </Link>
          </div>
        </section>
      ) : (
        <section
          aria-labelledby="health-spotlight-heading"
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
        >
          <div className="flex flex-wrap items-end justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <p className="font-mono text-xs text-slate-500 dark:text-slate-400">
                health.vz.gay/feeds · Kemenkes · WHO · NIH · CDC
              </p>
              <h2
                id="health-spotlight-heading"
                className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
              >
                {lang === 'id' ? 'Sorotan Berita Kesehatan Terbaru' : 'Latest Official Health Headlines'}
              </h2>
            </div>
            <Link
              href="/feeds"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap"
            >
              <span>{lang === 'id' ? 'Lihat semua buletin RSS' : 'View all RSS bulletins'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {activeFeeds && activeFeeds.items.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeFeeds.items.slice(0, 3).map((item) => (
                <article
                  key={item.id}
                  className="py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-slate-700 dark:text-slate-300">
                        {item.sourceName}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{formatRelativeTime(item.publishedAt, lang)}</span>
                    </p>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-semibold text-slate-900 dark:text-white hover:text-sky-700 dark:hover:text-sky-400 inline-flex items-center gap-1"
                    >
                      <span>{item.title}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {lang === 'id'
                ? 'Buka halaman Berita RSS untuk memuat buletin resmi terbaru dari Kemenkes RI, WHO, NIH, dan CDC.'
                : 'Open the Health RSS page to browse official bulletins from Kemenkes RI, WHO, NIH, and CDC.'}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
