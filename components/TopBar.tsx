'use client';

import { useState } from 'react';
import { LogIn, Menu, X } from 'lucide-react';
import type { VzAuthUser } from '@/lib/auth0Config';
import type { Language, PortalService } from '@/lib/types';

export interface NavItem {
  id: string;
  labelId: string;
  labelEn: string;
}

export const FIT_NAV_ITEMS: NavItem[] = [
  { id: 'overview', labelId: 'Dasbor', labelEn: 'Dashboard' },
  { id: 'bmi', labelId: 'BMI & Tubuh', labelEn: 'BMI & Body' },
  { id: 'workouts', labelId: 'Latihan', labelEn: 'Workouts' },
  { id: 'connectors', labelId: 'Konektor', labelEn: 'Connectors' },
  { id: 'community', labelId: 'Komunitas', labelEn: 'Community' },
];

export const HEALTH_NAV_ITEMS: NavItem[] = [
  { id: 'overview', labelId: 'Ringkasan', labelEn: 'Overview' },
  { id: 'feeds', labelId: 'Berita RSS', labelEn: 'Health RSS' },
  { id: 'recovery', labelId: 'Pemulihan', labelEn: 'Recovery' },
  { id: 'checkin', labelId: 'Check-in', labelEn: 'Check-in' },
  { id: 'directory', labelId: 'Direktori', labelEn: 'Directory' },
];

interface TopBarProps {
  portal: PortalService;
  lang: Language;
  activeSection: string;
  authUser: VzAuthUser | null;
  authLoading: boolean;
  onSelectSection: (sectionId: string) => void;
  onOpenAccountModal: () => void;
}

export function TopBar({
  portal,
  lang,
  activeSection,
  authUser,
  authLoading,
  onSelectSection,
  onOpenAccountModal,
}: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navItems = portal === 'fit' ? FIT_NAV_ITEMS : HEALTH_NAV_ITEMS;
  const brandTitle = portal === 'fit' ? 'VZ Fit' : 'VZ Health';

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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href={portal === 'fit' ? '/?portal=fit' : '/?portal=health'}
          onClick={(e) => {
            e.preventDefault();
            onSelectSection('overview');
          }}
          className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
        >
          {brandTitle}
        </a>

        {/* Zone 2: 5 clean single-line navigation links */}
        <nav
          aria-label={lang === 'id' ? 'Navigasi Utama' : 'Primary Navigation'}
          className="hidden md:flex items-center gap-6"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`py-1.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? activeNavClass
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border-b-2 border-transparent'
                }`}
              >
                {lang === 'id' ? item.labelId : item.labelEn}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Auth0 Account button (+ mobile menu trigger on small screens) */}
        <div className="flex items-center gap-2 shrink-0">
          {authUser ? (
            <button
              type="button"
              onClick={onOpenAccountModal}
              aria-label={lang === 'id' ? 'Buka pengaturan akun vz.gay' : 'Open vz.gay account modal'}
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
          {navItems.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  setMobileOpen(false);
                }}
                className={`text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? portal === 'fit'
                      ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                      : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                {lang === 'id' ? item.labelId : item.labelEn}
              </button>
            );
          })}
        </nav>
      )}
    </header>
  );
}
