'use client';

import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  ExternalLink,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth0Vz } from '@/components/Auth0ProviderClient';
import type { Language, PortalService, ThemeMode } from '@/lib/types';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  portal: PortalService;
  lang: Language;
  theme: ThemeMode;
  setLang: (next: Language) => void;
  setTheme: (next: ThemeMode) => void;
  guestBmiCount: number;
  migratedBmiCount: number;
}

export function AccountModal({
  open,
  onClose,
  portal,
  lang,
  theme,
  setLang,
  setTheme,
  guestBmiCount,
  migratedBmiCount,
}: AccountModalProps) {
  const {
    user,
    isAuthenticated,
    isLoading,
    authError,
    config,
    sessionSecurity,
    login,
    signup,
    logout,
    verifyServerSession,
  } = useAuth0Vz();

  const [verifyingNow, setVerifyingNow] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const activeHost = portal === 'health' ? 'health.vz.gay' : 'fit.vz.gay';
  const otherHost = portal === 'health' ? 'fit.vz.gay' : 'health.vz.gay';
  const brandLabel = portal === 'health' ? 'VZ Health' : 'VZ Fit';

  const handleManualVerify = async () => {
    setVerifyingNow(true);
    try {
      await verifyServerSession();
    } finally {
      setVerifyingNow(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#11141B] text-slate-900 dark:text-slate-100 overflow-hidden shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 id="account-modal-title" className="font-display text-base font-semibold">
              Akun VZ · {brandLabel}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono">
              {config.domain} · {activeHost}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'id' ? 'Tutup jendela akun' : 'Close account dialog'}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6">
          {/* Akun VZ Identity Block */}
          {isLoading ? (
            <div className="py-4 text-sm text-slate-500 dark:text-slate-400">
              {lang === 'id' ? 'Memeriksa sesi Akun VZ...' : 'Checking VZ Account session...'}
            </div>
          ) : isAuthenticated && user ? (
            <div className="space-y-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  {user.picture ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={user.picture}
                      alt={user.name}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-lg bg-blue-600/15 border border-blue-500/30 text-blue-600 dark:text-blue-400 font-display font-semibold flex items-center justify-center shrink-0">
                      {user.avatarInitials}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-white truncate">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono">
                      {user.vzMail || user.email || user.preferredUsername || 'Akun VZ'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => void logout({ localSubdomainOnly: true })}
                    title={
                      lang === 'id'
                        ? `Putuskan sesi hanya di ${activeHost}`
                        : `Disconnect session on ${activeHost} only`
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Kunci Subdomain' : 'Lock Host'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void logout()}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{lang === 'id' ? 'Keluar' : 'Sign Out'}</span>
                  </button>
                </div>
              </div>

              <a
                href={config.myAccountUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-white dark:hover:bg-slate-200 text-white dark:text-slate-900 transition-colors"
              >
                <span>
                  {lang === 'id'
                    ? 'Kelola Profil & Ringkasan di myaccount.vz.gay'
                    : 'Manage Profile & Summary at myaccount.vz.gay'}
                </span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>

              <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1.5">
                <p className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'id'
                      ? `Sesi aktif khusus untuk ${activeHost} (terisolasi dari ${otherHost}).`
                      : `Active session isolated to ${activeHost} (separate from ${otherHost}).`}
                  </span>
                </p>
                {migratedBmiCount > 0 && (
                  <p className="inline-flex items-center gap-1.5 text-blue-700 dark:text-blue-400">
                    <Database className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'id'
                        ? `${migratedBmiCount} catatan BMI lokal perangkat telah otomatis ditautkan ke akun Anda.`
                        : `${migratedBmiCount} local device BMI record(s) automatically bound to your account.`}
                    </span>
                  </p>
                )}
              </div>

              {/* Clean Verified Session Status Card */}
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                    <KeyRound className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      {lang === 'id'
                        ? 'Keamanan Sesi Akun VZ'
                        : 'VZ Account Session Security'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleManualVerify()}
                    disabled={verifyingNow}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3 h-3 ${verifyingNow ? 'animate-spin' : ''}`} />
                    <span>{lang === 'id' ? 'Cek Sesi' : 'Verify Now'}</span>
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                  <div>
                    {lang === 'id' ? 'Status Sesi:' : 'Session Status:'}{' '}
                    <span className="text-slate-900 dark:text-slate-200 font-semibold">
                      {sessionSecurity.verified
                        ? lang === 'id'
                          ? 'Terverifikasi Aktif'
                          : 'Verified Active'
                        : lang === 'id'
                          ? 'Aktif di Perangkat'
                          : 'Active Session'}
                    </span>
                  </div>
                  <div>
                    {lang === 'id' ? 'Perlindungan Data:' : 'Data Protection:'}{' '}
                    <span className="text-slate-900 dark:text-slate-200 font-semibold">
                      AES-256-GCM
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 pb-5 border-b border-slate-200 dark:border-slate-800">
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {lang === 'id'
                    ? `Masuk ke ${brandLabel} dengan Akun VZ`
                    : `Sign in to ${brandLabel} with VZ Account`}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {lang === 'id'
                    ? `Diperlukan untuk mengirim linimasa publik, membalas, serta mengelola brankas kredensial terenkripsi AES-256-GCM. Sesi masuk ${activeHost} terisolasi penuh dari ${otherHost}.`
                    : `Required to post on community timelines, reply, and manage your AES-256-GCM encrypted credentials vault. Sessions on ${activeHost} stay strictly isolated from ${otherHost}.`}
                </p>
              </div>

              {guestBmiCount > 0 && (
                <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                  <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <p>
                    {lang === 'id'
                      ? `${guestBmiCount} catatan BMI lokal Anda tersimpan di perangkat dan akan otomatis ditautkan ke akun begitu Anda masuk.`
                      : `${guestBmiCount} local BMI record(s) stored on your device will automatically bind to your account upon sign-in.`}
                  </p>
                </div>
              )}

              {authError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 rounded-lg px-3 py-2"
                >
                  {authError}
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void login()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{lang === 'id' ? 'Masuk dengan Akun VZ' : 'Sign In with VZ Account'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signup()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{lang === 'id' ? 'Daftar Akun VZ' : 'Create VZ Account'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Theme & Language Preferences */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {lang === 'id' ? 'Tampilan Tema' : 'Appearance'}
              </p>
              <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    theme === 'light'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Terang' : 'Light'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    theme === 'dark'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>{lang === 'id' ? 'Gelap' : 'Dark'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {lang === 'id' ? 'Bahasa Antarmuka' : 'Language'}
              </p>
              <div className="flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setLang('id')}
                  className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    lang === 'id'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  Indonesia
                </button>
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    lang === 'en'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  English
                </button>
              </div>
            </div>
          </div>

          {/* Ecosystem Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span>
                {lang === 'id'
                  ? 'Akun VZ Terisolasi & Brankas AES-256-GCM'
                  : 'Isolated VZ Account & AES-256-GCM Vault'}
              </span>
            </span>
            <a
              href={config.myAccountUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0 font-medium"
            >
              <span>myaccount.vz.gay</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
