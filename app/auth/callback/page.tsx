'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader2, ShieldCheck } from 'lucide-react';
import { useAuth0Vz } from '@/components/Auth0ProviderClient';
import { useVzWorkspace } from '@/components/VzWorkspaceProvider';

export default function AuthCallbackPage() {
  const router = useRouter();
  const { isLoading, isAuthenticated, authError } = useAuth0Vz();
  const { lang, getHomeHref, portal } = useVzWorkspace();

  useEffect(() => {
    if (!isLoading && (isAuthenticated || authError)) {
      const target = getHomeHref(portal);
      const timer = window.setTimeout(() => {
        router.replace(target);
      }, authError ? 1800 : 350);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [authError, getHomeHref, isAuthenticated, isLoading, portal, router]);

  return (
    <section className="max-w-md mx-auto my-12 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-4">
      <div className="w-11 h-11 rounded-xl bg-blue-600/10 text-blue-600 dark:text-blue-400 mx-auto flex items-center justify-center">
        {isLoading ? (
          <Loader2 className="w-5 h-5 animate-spin" />
        ) : (
          <ShieldCheck className="w-5 h-5" />
        )}
      </div>
      <div className="space-y-1">
        <h1 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          {authError
            ? lang === 'id'
              ? 'Autentikasi Akun VZ Belum Selesai'
              : 'VZ Account Sign-In Incomplete'
            : lang === 'id'
              ? 'Memverifikasi Sesi Akun VZ...'
              : 'Verifying VZ Account Session...'}
        </h1>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {authError
            ? authError
            : lang === 'id'
              ? 'Mohon tunggu sebentar, Anda akan diarahkan kembali ke halaman utama.'
              : 'Please wait a moment while we redirect you back.'}
        </p>
      </div>
    </section>
  );
}
