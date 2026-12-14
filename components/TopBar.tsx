'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LogIn, Menu, X } from 'lucide-react';
import { VzMonogramIcon } from '@/components/VzMonogramIcon';
import type { VzAuthUser } from '@/lib/auth0Config';
import { getModuleRoutesForPortal, isNavHrefActive } from '@/lib/routeMap';
import type { Language, PortalService } from '@/lib/types';

interface TopBarProps {
  portal: PortalService;
  lang: Language;
  pathname: string;
  homeHref: string;
  authUser: VzAuthUser | null;
  authLoading: boolean;
  onOpenAccountModal: () => void;
}

export function TopBar({
  portal,
  lang,
  pathname,
  homeHref,
  authUser,
  authLoading,
  onOpenAccountModal,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const moduleRoutes = getModuleRoutesForPortal(portal);
  const brandTitle = portal === 'fit' ? 'fit.vz.gay' : 'health.vz.gay';

  const navLinks = [
    {
      id: 'overview',
      href: homeHref,
      labelId: 'Beranda',
      labelEn: 'Overview',
    },
    ...moduleRoutes.map((route) => ({
      id: route.id,
      href: route.path,
      labelId: route.labelId,
      labelEn: route.labelEn,
    })),
  ];

  const accentBtnClass =
    portal === 'fit'
      ? 'bg-emerald-600 hover:bg-emerald-700 text-white focus-visible:outline-emerald-600'
      : 'bg-sky-600 hover:bg-sky-700 text-white focus-visible:outline-sky-600';

  const activeNavClass =
    portal === 'fit'
      ? 'text-emerald-700 dark:text-emerald-400 border-b-2 border-emerald-600 dark:border-emerald-400'
      : 'text-sky-700 dark:text-sky-400 border-b-2 border-sky-600 dark:border-sky-400';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Single-line Brand Monogram + Wordmark */}
        <Link
          href={homeHref}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          <VzMonogramIcon portal={portal} className="w-7 h-7" />
          <span>{brandTitle}</span>
        </Link>

        {/* Zone 2: Single-line Next.js App Router links */}
        <nav
          aria-label={lang === 'id' ? 'Navigasi Utama' : 'Primary Navigation'}
          className="hidden md:flex items-center gap-4 lg:gap-6"
        >
          {navLinks.map((item) => {
            const isActive = isNavHrefActive(pathname, item.href, portal);
            return (
              <Link
                key={item.id}
                href={item.href}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? activeNavClass
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border-b-2 border-transparent'
                }`}
              >
                {lang === 'id' ? item.labelId : item.labelEn}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Akun VZ Profile Link + Account Button (+ mobile menu trigger) */}
        <div className="flex items-center gap-2 shrink-0">
          <a
            href="https://myaccount.vz.gay"
            target="_blank"
            rel="noopener noreferrer"
            aria-label={
              lang === 'id'
                ? 'Kelola Profil Akun VZ di myaccount.vz.gay'
                : 'Manage VZ Account Profile at myaccount.vz.gay'
            }
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <span>{lang === 'id' ? 'Profil VZ' : 'VZ Profile'}</span>
          </a>
          {authUser ? (
            <button
              type="button"
              onClick={onOpenAccountModal}
              aria-label={
                lang === 'id' ? 'Buka pengaturan Akun VZ' : 'Open VZ Account settings'
              }
              className="inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {authUser.picture ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={authUser.picture}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-md object-cover shrink-0"
                />
              ) : (
                <span className="w-6 h-6 rounded-md bg-blue-600/15 text-blue-700 dark:text-blue-400 text-xs font-semibold inline-flex items-center justify-center shrink-0">
                  {authUser.avatarInitials}
                </span>
              )}
              <span className="max-w-[120px] truncate">{authUser.name}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAccountModal}
              disabled={authLoading}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${accentBtnClass}`}
            >
              <LogIn className="w-4 h-4 shrink-0" />
              <span>{lang === 'id' ? 'Masuk' : 'Sign In'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={
              mobileOpen
                ? lang === 'id'
                  ? 'Tutup menu navigasi'
                  : 'Close navigation menu'
                : lang === 'id'
                  ? 'Buka menu navigasi'
                  : 'Open navigation menu'
            }
            aria-expanded={mobileOpen}
            className="md:hidden p-2 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label={lang === 'id' ? 'Navigasi Seluler' : 'Mobile Navigation'}
          className="md:hidden border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 py-3 flex flex-col gap-1"
        >
          {navLinks.map((item) => {
            const isActive = isNavHrefActive(pathname, item.href, portal);
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={isActive ? 'page' : undefined}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? portal === 'fit'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                {lang === 'id' ? item.labelId : item.labelEn}
              </Link>
            );
          })}
          <a
            href="https://myaccount.vz.gay"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileOpen(false)}
            className="text-left px-3 py-2.5 rounded-lg text-sm font-medium text-blue-700 dark:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
          >
            {lang === 'id' ? 'Kelola Profil (myaccount.vz.gay)' : 'Manage Profile (myaccount.vz.gay)'}
          </a>
        </nav>
      )}
    </header>
  );
}
