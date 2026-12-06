'use client';

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Leaf,
  Lock,
  LogIn,
  Plus,
  RefreshCw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Upload,
} from 'lucide-react';
import type { VzAuthUser } from '@/lib/auth0Config';
import { CONNECTOR_VARIABLE_SPECS, parseAppleHealthXmlWorkouts } from '@/lib/connectorVault';
import {
  calculateWorkoutCalories,
  parseGpxXml,
  summarizeMeals,
} from '@/lib/fitnessEngine';
import { NUSANTARA_MEAL_CATALOG, SAMPLE_GPX_TRACK } from '@/lib/seedData';
import type {
  ConnectorId,
  FitnessConnector,
  Language,
  LoggedMeal,
  NusantaraMealItem,
  WorkoutEntry,
} from '@/lib/types';

interface ConnectorsAndNutritionPanelProps {
  lang: Language;
  authUser: VzAuthUser | null;
  connectors: FitnessConnector[];
  vaultLoading: boolean;
  loggedMeals: LoggedMeal[];
  userWeightKg: number;
  onOpenAccountModal: () => void;
  onSaveConnectorVars: (
    providerId: ConnectorId,
    vars: Record<string, string>
  ) => Promise<{ ok: boolean; error?: string; savedCount?: number }>;
  onDeleteConnectorVar: (
    providerId: ConnectorId,
    varKey?: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onSyncConnectorViaWorker: (
    providerId: ConnectorId,
    xmlOrGpxPayload?: string
  ) => Promise<{
    ok: boolean;
    messageId: string;
    messageEn: string;
    syncedCount: number;
    decryptedVarsUsed: string[];
  }>;
  onImportGpxWorkout: (entry: WorkoutEntry) => void;
  onAddMeal: (meal: NusantaraMealItem) => void;
  onRemoveMeal: (id: string) => void;
}

export function ConnectorsAndNutritionPanel({
  lang,
  authUser,
  connectors,
  vaultLoading,
  loggedMeals,
  userWeightKg,
  onOpenAccountModal,
  onSaveConnectorVars,
  onDeleteConnectorVar,
  onSyncConnectorViaWorker,
  onImportGpxWorkout,
  onAddMeal,
  onRemoveMeal,
}: ConnectorsAndNutritionPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedProvider, setSelectedProvider] = useState<ConnectorId>('strava');
  const [varInputs, setVarInputs] = useState<Record<string, string>>({});
  const [revealedInputs, setRevealedInputs] = useState<Record<string, boolean>>({});
  const [customRows, setCustomRows] = useState<Array<{ id: string; key: string; val: string }>>([]);

  const [vaultBanner, setVaultBanner] = useState<{
    tone: 'ok' | 'err' | 'info';
    message: string;
  } | null>(null);

  const [gpxFeedback, setGpxFeedback] = useState<{
    tone: 'ok' | 'err';
    message: string;
  } | null>(null);

  const mealSummary = summarizeMeals(loggedMeals);
  const activeConnector =
    connectors.find((c) => c.id === selectedProvider) ?? connectors[0];
  const presetSpecs = CONNECTOR_VARIABLE_SPECS[selectedProvider] ?? [];
  const storedVars = activeConnector?.configuredVars ?? [];

  const handleSelectConnector = (id: ConnectorId) => {
    setSelectedProvider(id);
    setVarInputs({});
    setRevealedInputs({});
    setCustomRows([]);
    setVaultBanner(null);
  };

  const handleAddCustomRow = () => {
    setCustomRows((prev) => [
      ...prev,
      { id: `custom-${Date.now()}-${prev.length}`, key: '', val: '' },
    ]);
  };

  const handleRemoveCustomRow = (id: string) => {
    setCustomRows((prev) => prev.filter((row) => row.id !== id));
  };

  const handleSaveVarsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!authUser) {
      onOpenAccountModal();
      return;
    }

    const payload: Record<string, string> = {};
    for (const [k, v] of Object.entries(varInputs)) {
      if (v && v.trim()) {
        payload[k] = v.trim();
      }
    }
    for (const row of customRows) {
      const k = row.key.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_');
      const v = row.val.trim();
      if (k && v) {
        payload[k] = v;
      }
    }

    if (Object.keys(payload).length === 0) {
      setVaultBanner({
        tone: 'err',
        message:
          lang === 'id'
            ? 'Isi minimal 1 nilai variabel terlebih dahulu sebelum mengenkripsi ke Worker D1.'
            : 'Fill in at least 1 variable value before encrypting to Worker D1.',
      });
      return;
    }

    const result = await onSaveConnectorVars(selectedProvider, payload);
    if (result.ok) {
      setVarInputs({});
      setCustomRows([]);
      setRevealedInputs({});
      setVaultBanner({
        tone: 'ok',
        message:
          lang === 'id'
            ? `${result.savedCount ?? Object.keys(payload).length} variabel untuk ${activeConnector.name} berhasil dienkripsi dengan AES-256-GCM (terikat ke akun ${authUser.ownerKey}) dan disimpan di Worker D1. Nilai asli telah disamarkan (******).`
            : `${result.savedCount ?? Object.keys(payload).length} variable(s) for ${activeConnector.name} encrypted with AES-256-GCM (bound to ${authUser.ownerKey}) and stored in Worker D1. Values are masked (******).`,
      });
    } else {
      setVaultBanner({
        tone: 'err',
        message:
          result.error ||
          (lang === 'id'
            ? 'Gagal menyimpan variabel terenkripsi ke Worker.'
            : 'Failed to save encrypted variables to Worker.'),
      });
    }
  };

  const handleDeleteSingleVar = async (varKey: string) => {
    if (!authUser) {
      onOpenAccountModal();
      return;
    }
    const res = await onDeleteConnectorVar(selectedProvider, varKey);
    if (res.ok) {
      setVaultBanner({
        tone: 'info',
        message:
          lang === 'id'
            ? `Variabel terenkripsi ${varKey} telah dihapus dari brankas Worker Anda.`
            : `Encrypted variable ${varKey} removed from your Worker vault.`,
      });
    }
  };

  const handleDisconnectProvider = async (providerId: ConnectorId) => {
    if (!authUser) {
      onOpenAccountModal();
      return;
    }
    const res = await onDeleteConnectorVar(providerId);
    if (res.ok) {
      setVaultBanner({
        tone: 'info',
        message:
          lang === 'id'
            ? `Konektor ${providerId} diputuskan dan seluruh variabel terenkripsinya telah dibersihkan.`
            : `Connector ${providerId} disconnected and all its encrypted variables purged.`,
      });
    }
  };

  const handleTriggerWorkerSync = async (
    providerId: ConnectorId,
    xmlOrGpxPayload?: string
  ) => {
    if (!authUser) {
      onOpenAccountModal();
      return;
    }
    setSelectedProvider(providerId);
    setVaultBanner({
      tone: 'info',
      message:
        lang === 'id'
          ? `Cloudflare Worker sedang mendekripsi variabel ${providerId} di memori dan menghubungi API penyedia...`
          : `Cloudflare Worker is decrypting ${providerId} variables in RAM and contacting provider API...`,
    });

    const res = await onSyncConnectorViaWorker(providerId, xmlOrGpxPayload);
    setVaultBanner({
      tone: res.ok ? 'ok' : 'err',
      message: lang === 'id' ? res.messageId : res.messageEn,
    });
  };

  const ingestGpxOrAppleHealthString = async (xmlText: string, sourceLabel: string) => {
    // Check if it is an Apple Health export.xml containing <Workout ...> elements
    if (/<Workout\b/i.test(xmlText)) {
      const appleWorkouts = parseAppleHealthXmlWorkouts(xmlText, userWeightKg);
      if (appleWorkouts.length > 0) {
        for (const w of appleWorkouts) {
          onImportGpxWorkout(w);
        }
        if (authUser) {
          await handleTriggerWorkerSync('apple_health', xmlText);
        }
        setGpxFeedback({
          tone: 'ok',
          message:
            lang === 'id'
              ? `Berhasil mengimpor ${appleWorkouts.length} sesi latihan dari berkas XML Apple Health (${sourceLabel}).`
              : `Imported ${appleWorkouts.length} workout session(s) from Apple Health XML (${sourceLabel}).`,
        });
        return;
      }
    }

    const parsed = parseGpxXml(xmlText);
    if (!parsed) {
      setGpxFeedback({
        tone: 'err',
        message:
          lang === 'id'
            ? 'Berkas tidak memuat minimal 2 titik koordinat <trkpt> GPX atau <Workout> Apple Health XML yang valid.'
            : 'File does not contain at least 2 valid GPX <trkpt> points or Apple Health <Workout> records.',
      });
      return;
    }

    const kcal = calculateWorkoutCalories('running', 'moderate', parsed.durationMin, userWeightKg);
    onImportGpxWorkout({
      id: `wo-gpx-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      title: parsed.trackName,
      category: 'running',
      durationMin: parsed.durationMin,
      distanceKm: parsed.distanceKm,
      elevationM: parsed.elevationGainM,
      intensity: 'moderate',
      caloriesKcal: kcal,
      source: 'gpx_import',
      notes: `${sourceLabel} · ${parsed.pointCount} titik GPS · +${parsed.elevationGainM}m elevasi`,
    });

    setGpxFeedback({
      tone: 'ok',
      message:
        lang === 'id'
          ? `Berhasil mengimpor "${parsed.trackName}" (${parsed.distanceKm} km, ${parsed.durationMin} mnt, +${parsed.elevationGainM}m) ke Log Latihan.`
          : `Imported "${parsed.trackName}" (${parsed.distanceKm} km, ${parsed.durationMin} min, +${parsed.elevationGainM}m) to Workout Log.`,
    });
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      await ingestGpxOrAppleHealthString(text, file.name);
    } catch {
      setGpxFeedback({
        tone: 'err',
        message:
          lang === 'id'
            ? 'Gagal membaca berkas GPX/XML dari perangkat.'
            : 'Failed to read GPX/XML file.',
      });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const totalEncryptedVarsAcrossAll = connectors.reduce(
    (acc, c) => acc + (c.configuredVars?.length ?? 0),
    0
  );

  return (
    <section
      id="connectors-section"
      aria-labelledby="connectors-heading"
      className="space-y-8"
    >
      {/* Part 1: External Trackers & GPX / Apple Health XML Import Hub */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {lang === 'id'
                ? 'Multi-Users · Multi-Vars AES-256-GCM Encrypted Worker Vault & GPX/XML Importer'
                : 'Multi-Users · Multi-Vars AES-256-GCM Encrypted Worker Vault & GPX/XML Importer'}
            </p>
            <h2
              id="connectors-heading"
              className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
            >
              {lang === 'id'
                ? 'Hub Konektor Aplikasi Olahraga & Perangkat'
                : 'External Fitness & Wearable Connectors Hub'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".gpx,.xml,application/gpx+xml,text/xml"
              onChange={handleFileChange}
              className="hidden"
              id="gpx-upload-input"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>
                {lang === 'id' ? 'Impor .GPX / Apple Health .XML' : 'Import .GPX / Apple Health .XML'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => void ingestGpxOrAppleHealthString(SAMPLE_GPX_TRACK, 'Sample GPX')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>{lang === 'id' ? 'Uji Contoh GPX Senayan' : 'Load Sample GPX Track'}</span>
            </button>
          </div>
        </div>

        {gpxFeedback && (
          <div
            role="status"
            className={`px-4 py-3 rounded-lg text-xs font-medium ${
              gpxFeedback.tone === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                : 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
            }`}
          >
            {gpxFeedback.message}
          </div>
        )}

        {/* Connector Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {connectors.map((conn) => {
            const varList = conn.configuredVars ?? [];
            const hasEncryptedVars = varList.length > 0;
            const isSelected = selectedProvider === conn.id;

            return (
              <div
                key={conn.id}
                className={`p-4 rounded-lg border transition-colors flex flex-col justify-between gap-4 ${
                  isSelected
                    ? 'border-emerald-500/80 dark:border-emerald-500/70 bg-emerald-50/20 dark:bg-emerald-950/15'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {conn.name}
                    </h3>
                    <span
                      className={`text-xs font-semibold ${
                        conn.connected
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : hasEncryptedVars
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {conn.connected
                        ? lang === 'id'
                          ? 'Terhubung (Worker)'
                          : 'Linked (Worker)'
                        : hasEncryptedVars
                          ? lang === 'id'
                            ? `${varList.length} Vars Terenkripsi`
                            : `${varList.length} Encrypted Vars`
                          : lang === 'id'
                            ? 'Belum terhubung'
                            : 'Not configured'}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400">{conn.protocol}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {conn.capabilities.join(' · ')}
                  </p>

                  {/* Masked Encrypted Variables Preview on Card */}
                  {hasEncryptedVars ? (
                    <div className="pt-1 space-y-1">
                      {varList.slice(0, 3).map((v) => (
                        <div
                          key={v.varKey}
                          className="flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-100/80 dark:bg-slate-800/70 font-mono text-[11px]"
                        >
                          <span className="text-slate-700 dark:text-slate-300 truncate">
                            {v.varKey}
                          </span>
                          <span className="text-emerald-700 dark:text-emerald-400 shrink-0">
                            {v.maskedPreview}
                          </span>
                        </div>
                      ))}
                      {varList.length > 3 && (
                        <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                          +{varList.length - 3} {lang === 'id' ? 'variabel lainnya' : 'more vars'}
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="pt-1">
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        <Lock className="w-3 h-3" />
                        <span>{conn.oauthReadyEnvVar} (******)</span>
                      </span>
                    </div>
                  )}

                  {conn.lastSyncMessage && (
                    <p
                      className={`text-[11px] font-mono truncate ${
                        conn.lastSyncStatus === 'ok'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                      title={conn.lastSyncMessage}
                    >
                      {conn.lastSyncMessage}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectConnector(conn.id)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>
                      {hasEncryptedVars
                        ? lang === 'id'
                          ? `Kelola Vars (${varList.length})`
                          : `Manage Vars (${varList.length})`
                        : lang === 'id'
                          ? 'Isi Vars (******)'
                          : 'Configure Vars'}
                    </span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    {conn.connected && (
                      <button
                        type="button"
                        onClick={() => void handleDisconnectProvider(conn.id)}
                        disabled={vaultLoading}
                        title={
                          lang === 'id'
                            ? 'Putuskan & hapus variabel terenkripsi'
                            : 'Disconnect & purge encrypted vars'
                        }
                        className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {lang === 'id' ? 'Putuskan' : 'Disconnect'}
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={vaultLoading}
                      onClick={() => {
                        if (!authUser) {
                          onOpenAccountModal();
                          return;
                        }
                        if (!hasEncryptedVars) {
                          handleSelectConnector(conn.id);
                          setVaultBanner({
                            tone: 'info',
                            message:
                              lang === 'id'
                                ? `Silakan isi variabel kredensial ${conn.name} di formulir Brankas Terenkripsi di bawah ini terlebih dahulu, lalu klik Sinkronkan.`
                                : `Please fill in your ${conn.name} credentials in the Encrypted Vault form below first, then click Sync.`,
                          });
                          return;
                        }
                        void handleTriggerWorkerSync(conn.id);
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50 ${
                        conn.connected
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90'
                      }`}
                    >
                      {conn.connected ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>{lang === 'id' ? 'Sinkron Ulang' : 'Re-Sync'}</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className={`w-3.5 h-3.5 ${vaultLoading && isSelected ? 'animate-spin' : ''}`} />
                          <span>{lang === 'id' ? 'Hubungkan Worker' : 'Connect Worker'}</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Part 2: Web Dashboard Brankas Variabel Terenkripsi (Multi-Vars · Multi-Users · AES-256-GCM Worker D1) */}
      <div
        id="encrypted-vault-dashboard"
        className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4" />
              <span>AES-256-GCM · PBKDF2-SHA256 (100k) · Multi-Users · Multi-Vars</span>
            </div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {lang === 'id'
                ? 'Dashboard Brankas Variabel Konektor Terenkripsi (Cloudflare Worker & D1)'
                : 'Encrypted Connector Variables Vault Dashboard (Cloudflare Worker & D1)'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
              {lang === 'id'
                ? 'Isi kredensial OAuth, API token, atau variabel kustom langsung dari web tanpa perlu membuka dashboard Cloudflare Workers secara manual. Setiap variabel dienkripsi dengan kunci khusus akun Anda, ditampilkan tersamar (******), dan hanya didekripsi di dalam memori Cloudflare Worker saat menjalankan sinkronisasi.'
                : 'Configure OAuth credentials, API tokens, or custom variables directly from the web without manual Cloudflare Workers dashboard setup. Every variable is encrypted with a key derived specifically for your account, displayed masked (******), and decrypted only inside Cloudflare Worker RAM during live sync.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono shrink-0">
            <div className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 inline-flex items-center gap-1.5">
              <Database className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>
                {authUser
                  ? `${authUser.ownerKey} · ${totalEncryptedVarsAcrossAll} vars`
                  : lang === 'id'
                    ? 'Tamu (Butuh Login Auth0)'
                    : 'Guest (Auth0 Login Required)'}
              </span>
            </div>
          </div>
        </div>

        {vaultBanner && (
          <div
            role="status"
            className={`px-4 py-3 rounded-lg text-xs font-medium ${
              vaultBanner.tone === 'ok'
                ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900'
                : vaultBanner.tone === 'err'
                  ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-900'
                  : 'bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-900'
            }`}
          >
            {vaultBanner.message}
          </div>
        )}

        {!authUser ? (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                {lang === 'id'
                  ? 'Masuk Akun vz.gay (Auth0) untuk Mengelola Brankas Variabel Terenkripsi Anda'
                  : 'Sign In with vz.gay (Auth0) to Manage Your Personal Encrypted Variables Vault'}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
                {lang === 'id'
                  ? 'Karena brankas ini mendukung multi-pengguna (multi-users) dengan isolasi kunci kriptografi per akun di database Cloudflare D1 (vz_fit_db), silakan masuk terlebih dahulu agar variabel Anda tersimpan aman dan terikat ke akun Anda.'
                  : 'Because this vault supports multi-user isolation with per-account cryptographic keys in Cloudflare D1 (vz_fit_db), please sign in first so your variables are encrypted and bound to your account.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAccountModal}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogIn className="w-4 h-4" />
              <span>{lang === 'id' ? 'Masuk Akun Auth0' : 'Sign In (Auth0)'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column: Provider Selector + Currently Stored Encrypted Vars (`******`) */}
            <div className="lg:col-span-5 space-y-5">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {lang === 'id'
                    ? '1. Pilih Konektor untuk Dikonfigurasi'
                    : '1. Select Connector to Configure'}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 gap-2">
                  {connectors.map((c) => {
                    const count = c.configuredVars?.length ?? 0;
                    const active = selectedProvider === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => handleSelectConnector(c.id)}
                        className={`px-3 py-2 rounded-lg border text-left text-xs transition-colors cursor-pointer flex items-center justify-between gap-1.5 ${
                          active
                            ? 'border-emerald-600 bg-emerald-600 text-white font-semibold'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{c.name}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                            active
                              ? 'bg-emerald-700 text-white'
                              : count > 0
                                ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300'
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Stored Encrypted Variables Table (`******`) */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 dark:text-white">
                    <KeyRound className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      {lang === 'id'
                        ? `Variabel Terenkripsi Aktif (${activeConnector.name})`
                        : `Active Encrypted Variables (${activeConnector.name})`}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    {storedVars.length} vars
                  </span>
                </div>

                {storedVars.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 py-3 leading-relaxed">
                    {lang === 'id'
                      ? `Belum ada variabel terenkripsi yang disimpan untuk ${activeConnector.name} pada akun Anda. Isi formulir di sebelah kanan lalu klik "Enkripsi & Simpan ke Worker D1".`
                      : `No encrypted variables stored yet for ${activeConnector.name} on your account. Fill in the form on the right and click "Encrypt & Save to Worker D1".`}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-200/70 dark:divide-slate-800">
                    {storedVars.map((item) => (
                      <div
                        key={item.varKey}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {item.varKey}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 font-mono text-[10px]">
                              {item.algorithm}
                            </span>
                          </div>
                          <p className="font-mono text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                            {item.maskedPreview}
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={vaultLoading}
                          onClick={() => void handleDeleteSingleVar(item.varKey)}
                          aria-label={`${lang === 'id' ? 'Hapus variabel' : 'Delete variable'} ${item.varKey}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {storedVars.length > 0 && (
                  <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                      {lang === 'id'
                        ? 'Nilai asli tidak pernah dikirim balik ke browser.'
                        : 'Plaintext values are never sent back to the browser.'}
                    </span>
                    <button
                      type="button"
                      disabled={vaultLoading}
                      onClick={() => void handleTriggerWorkerSync(selectedProvider)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${vaultLoading ? 'animate-spin' : ''}`} />
                      <span>
                        {lang === 'id' ? 'Uji & Sinkronkan via Worker' : 'Test & Sync via Worker'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Multi-Vars Input Form (Preset + Custom Variables) */}
            <form onSubmit={handleSaveVarsSubmit} className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {lang === 'id'
                    ? `2. Isi / Perbarui Variabel Terenkripsi untuk ${activeConnector.name}`
                    : `2. Fill / Update Encrypted Variables for ${activeConnector.name}`}
                </h3>
                <button
                  type="button"
                  onClick={handleAddCustomRow}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'id' ? 'Tambah Variabel Kustom' : 'Add Custom Variable'}
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {presetSpecs.map((spec) => {
                  const existingMasked = storedVars.find((v) => v.varKey === spec.key)?.maskedPreview;
                  const isRevealed = Boolean(revealedInputs[spec.key]);
                  const currentVal = varInputs[spec.key] ?? '';

                  return (
                    <div
                      key={spec.key}
                      className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor={`vault-input-${spec.key}`}
                          className="font-mono text-xs font-semibold text-slate-900 dark:text-white"
                        >
                          {spec.key}
                        </label>
                        {existingMasked && (
                          <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                            {existingMasked}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {lang === 'id' ? spec.helperId : spec.helperEn}
                      </p>
                      <div className="relative pt-1">
                        <input
                          id={`vault-input-${spec.key}`}
                          type={isRevealed ? 'text' : 'password'}
                          value={currentVal}
                          onChange={(e) =>
                            setVarInputs((prev) => ({ ...prev, [spec.key]: e.target.value }))
                          }
                          placeholder={
                            existingMasked
                              ? `${existingMasked} (${lang === 'id' ? 'ketik untuk ganti' : 'type to replace'})`
                              : spec.placeholder
                          }
                          autoComplete="off"
                          className="w-full pr-8 pl-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedInputs((prev) => ({
                              ...prev,
                              [spec.key]: !prev[spec.key],
                            }))
                          }
                          aria-label={
                            isRevealed
                              ? lang === 'id'
                                ? 'Sembunyikan input'
                                : 'Hide input'
                              : lang === 'id'
                                ? 'Tampilkan input'
                                : 'Show input'
                          }
                          className="absolute right-2 top-1/2 -translate-y-1/3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                          {isRevealed ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Dynamic Custom Multi-Vars Rows */}
              {customRows.length > 0 && (
                <div className="space-y-2.5 pt-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    {lang === 'id'
                      ? 'Variabel Kustom Tambahan (Multi-Vars)'
                      : 'Additional Custom Variables (Multi-Vars)'}
                  </p>
                  {customRows.map((row) => (
                    <div
                      key={row.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40"
                    >
                      <input
                        type="text"
                        value={row.key}
                        onChange={(e) =>
                          setCustomRows((prev) =>
                            prev.map((r) =>
                              r.id === row.id ? { ...r, key: e.target.value.toUpperCase() } : r
                            )
                          )
                        }
                        placeholder="NAMA_VARIABEL_KUSTOM"
                        aria-label="Custom variable name"
                        className="sm:col-span-5 px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                      <input
                        type="password"
                        value={row.val}
                        onChange={(e) =>
                          setCustomRows((prev) =>
                            prev.map((r) => (r.id === row.id ? { ...r, val: e.target.value } : r))
                          )
                        }
                        placeholder={
                          lang === 'id' ? 'Nilai rahasia (dienkripsi AES-GCM)' : 'Secret value (AES-GCM)'
                        }
                        aria-label="Custom variable secret value"
                        className="sm:col-span-6 px-2.5 py-1.5 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomRow(row.id)}
                        aria-label={lang === 'id' ? 'Hapus baris variabel' : 'Remove variable row'}
                        className="sm:col-span-1 p-1.5 text-slate-400 hover:text-rose-600 justify-self-end cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {lang === 'id'
                    ? 'Terenkripsi otomatis per pengguna di tabel D1 user_connector_secrets.'
                    : 'Automatically encrypted per user in D1 table user_connector_secrets.'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="submit"
                    disabled={vaultLoading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'id'
                        ? 'Enkripsi & Simpan ke Worker D1'
                        : 'Encrypt & Save to Worker D1'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        )}
      </div>

      {/* Part 3: Nusantara Macro Nutrition + VZ Green Diet Carbon Synergy */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {lang === 'id'
                ? 'Sinergi Gizi Nusantara & Emisi Pangan VZ Green'
                : 'Nusantara Nutrition & VZ Green Food Carbon Synergy'}
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white">
              {lang === 'id'
                ? 'Asupan Makro Harian & Jejak Karbon Menu'
                : 'Daily Macro Intake & Meal Carbon Footprint'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
            <span>
              <strong className="text-slate-900 dark:text-white">{mealSummary.totalKcal}</strong> kcal
            </span>
            <span aria-hidden="true">·</span>
            <span>P {mealSummary.totalProteinG}g</span>
            <span aria-hidden="true">·</span>
            <span>C {mealSummary.totalCarbsG}g</span>
            <span aria-hidden="true">·</span>
            <span>F {mealSummary.totalFatG}g</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
              <Leaf className="w-3.5 h-3.5" />
              {mealSummary.totalCarbonKg.toFixed(2)} kg CO₂e
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {NUSANTARA_MEAL_CATALOG.map((meal) => (
              <div
                key={meal.id}
                className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    {lang === 'id' ? meal.nameId : meal.nameEn}
                  </p>
                  <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {meal.caloriesKcal} kcal · P {meal.proteinG}g · {meal.carbonKgCo2e} kg CO₂e
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onAddMeal(meal)}
                  aria-label={`${lang === 'id' ? 'Tambah menu' : 'Add meal'} ${lang === 'id' ? meal.nameId : meal.nameEn}`}
                  className="p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-emerald-600 hover:text-white transition-colors shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {lang === 'id' ? 'Menu Tercatat Hari Ini' : 'Logged Meals Today'}
            </h3>
            {loggedMeals.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4">
                {lang === 'id'
                  ? 'Belum ada menu dicatat. Klik tombol + di sebelah kiri untuk menghitung kalori dan emisi pangan.'
                  : 'No meals logged yet. Click + to track macros and food carbon footprint.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {loggedMeals.map((lm) => (
                  <div key={lm.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                        {lang === 'id' ? lm.nameId : lm.nameEn}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        {lm.caloriesKcal} kcal · P {lm.proteinG}g · {lm.carbonKgCo2e} kg CO₂e
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveMeal(lm.id)}
                      aria-label={`${lang === 'id' ? 'Hapus menu' : 'Remove meal'} ${lm.nameId}`}
                      className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
