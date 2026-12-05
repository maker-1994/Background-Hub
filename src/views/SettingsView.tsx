import React, { useRef } from 'react';
import {
  CheckCircle2,
  Cloud,
  Download,
  HardDrive,
  HardDriveDownload,
  LogOut,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Upload,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { AspectRatioPreset } from '../types/studio';

export const SettingsView: React.FC = () => {
  const {
    driveState,
    signInWithGoogle,
    signOutGoogle,
    syncWithDrive,
    settings,
    updateSettings,
    exportWorkspaceBackup,
    importWorkspaceBackup,
    projects,
    rundownCues,
    youtubeItems,
    materialItems,
    notify,
  } = useStudio();

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const currentTheme = settings.theme ?? 'dark';
  const storageMode = settings.storageMode ?? 'local';

  const handleDownloadBackup = () => {
    const json = exportWorkspaceBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateSlug = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `event-studio-backup-${dateSlug}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    notify('Backup workspace berhasil diunduh.', 'success');
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5">
        <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
          Pengaturan & Integrasi Google Cloud
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Kelola koneksi Google Drive & Google Sheets, tema tampilan, preferensi kanvas default, dan panduan izin API.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Google Drive & Sheets Account Card */}
        <div className="space-y-5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-6 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-5 w-5 text-indigo-500 dark:text-indigo-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Integrasi Google Drive & Google Sheets
            </h2>
          </div>

          {driveState.connected ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-emerald-300 dark:border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/20 p-4">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {driveState.userName || 'Akun Google Terhubung'}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">{driveState.userEmail}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void signOutGoogle()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Putuskan
                </button>
              </div>

              <div className="space-y-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Folder Utama Drive</span>
                  <span className="font-mono-tabular text-slate-800 dark:text-slate-200">
                    {driveState.rootId ? `EVENT_STUDIO (${driveState.rootId.slice(0, 8)}...)` : 'Belum diinisialisasi'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Spreadsheet Metadata</span>
                  <span className="font-mono-tabular text-slate-800 dark:text-slate-200">
                    {driveState.spreadsheetId
                      ? `EVENT_STUDIO_METADATA (${driveState.spreadsheetId.slice(0, 8)}...)`
                      : 'Belum dibuat'}
                  </span>
                </div>
                {driveState.lastSyncedAt && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Sinkronisasi Terakhir</span>
                    <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                      {new Date(driveState.lastSyncedAt).toLocaleString('id-ID')}
                    </span>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => void syncWithDrive()}
                disabled={driveState.syncing}
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${driveState.syncing ? 'animate-spin' : ''}`} />
                {driveState.syncing ? 'Menyinkronkan...' : 'Sinkronkan Folder & Metadata'}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {driveState.needsReauth && (
                <div className="rounded-lg border border-amber-300 dark:border-amber-500/35 bg-amber-50 dark:bg-amber-950/25 p-3.5 text-xs text-amber-900 dark:text-amber-200">
                  <p className="font-medium">Sesi Akun Terdeteksi ({driveState.userEmail})</p>
                  <p className="mt-1 text-amber-800/90 dark:text-amber-200/80">
                    Demi keamanan, token akses Google Drive hanya disimpan di memori sesi. Klik tombol di bawah untuk mengaktifkan kembali sinkronisasi Drive & Sheets.
                  </p>
                </div>
              )}

              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Hubungkan akun Google Anda untuk membuat folder otomatis{' '}
                <span className="font-mono-tabular text-slate-900 dark:text-slate-200">EVENT_STUDIO</span> beserta
                subfoldernya dan menyimpan metadata desain serta playlist di Google Sheets.
              </p>

              {/* Official Google Sign-In Button Style */}
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-state" />
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                      <path fill="none" d="M0 0h48v48H0z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {driveState.needsReauth ? 'Aktifkan Kembali Google Drive' : 'Sign in with Google'}
                  </span>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* Studio Preferences */}
        <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-6 lg:col-span-6">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Preferensi Aplikasi
          </h2>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Tema Tampilan Aplikasi
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'light' })}
                className={`inline-flex items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition-colors ${
                  currentTheme === 'light'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                Tema Terang
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ theme: 'dark' })}
                className={`inline-flex items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition-colors ${
                  currentTheme === 'dark'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                Tema Gelap
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Lokasi Penyimpanan Default
            </label>
            <div className="mt-1.5 grid grid-cols-2 gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => updateSettings({ storageMode: 'local', autoSyncDrive: false })}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors ${
                  storageMode === 'local'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <HardDrive className="h-3.5 w-3.5" />
                Lokal Perangkat
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ storageMode: 'drive', autoSyncDrive: true })}
                className={`inline-flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-medium transition-colors ${
                  storageMode === 'drive'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Cloud className="h-3.5 w-3.5" />
                Lokal + Drive
              </button>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              {storageMode === 'local'
                ? 'Default aktif: semua desain, musik, video, materi, dan rundown tersimpan langsung di perangkat Anda.'
                : 'Setiap simpan/unggah juga otomatis disinkronkan ke Google Drive saat akun Google terhubung.'}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Rasio Kanvas Default
            </label>
            <select
              value={settings.defaultAspectRatio}
              onChange={(e) =>
                updateSettings({ defaultAspectRatio: e.target.value as AspectRatioPreset })
              }
              className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
            >
              <option value="16:9">16:9 (Layar Presentasi Widescreen)</option>
              <option value="9:16">9:16 (Layar Vertikal / Standing Display)</option>
              <option value="4:3">4:3 (Proyektor Klasik)</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3.5 py-3">
            <div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Simpan Otomatis Proyek
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Menjaga perubahan desain tetap aman saat refresh.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoSave}
              onChange={(e) => updateSettings({ autoSave: e.target.checked })}
              className="h-4 w-4 accent-indigo-600"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3.5 py-3">
            <div>
              <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Jeda Musik Otomatis Saat Putar Video
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Mencegah audio musik bertabrakan saat beralih ke Video atau YouTube di presentasi.
              </p>
            </div>
            <input
              type="checkbox"
              checked={settings.autoPauseMusicOnVideo ?? true}
              onChange={(e) => updateSettings({ autoPauseMusicOnVideo: e.target.checked })}
              className="h-4 w-4 accent-indigo-600"
            />
          </label>

          <div className="space-y-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3.5 py-3">
            <label className="flex cursor-pointer items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Sembunyikan Kontrol Presentasi Otomatis
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Menyembunyikan panel presenter saat kursor diam.
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.presenterAutoHideControls}
                onChange={(e) => updateSettings({ presenterAutoHideControls: e.target.checked })}
                className="h-4 w-4 accent-indigo-600"
              />
            </label>

            {settings.presenterAutoHideControls && (
              <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
                <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                  <span>Jeda sebelum disembunyikan</span>
                  <span className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
                    {settings.presenterHideDelaySec || 4} detik
                  </span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={15}
                  step={1}
                  value={settings.presenterHideDelaySec || 4}
                  onChange={(e) => updateSettings({ presenterHideDelaySec: Number(e.target.value) })}
                  className="mt-1 w-full accent-indigo-600"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Offline Workspace Backup & Restore */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <HardDriveDownload className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Backup & Restore Workspace (Offline JSON)
              </h2>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Pindahkan {projects.length} desain · {materialItems.length} materi · {rundownCues.length} sesi rundown · {youtubeItems.length} tautan YouTube · playlist & pengaturan antar perangkat tanpa internet.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            >
              <Download className="h-3.5 w-3.5" />
              Unduh Backup (.json)
            </button>
            <input
              ref={backupInputRef}
              type="file"
              accept=".json,application/json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const text = await file.text();
                importWorkspaceBackup(text);
                e.target.value = '';
              }}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => backupInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              Pulihkan Backup
            </button>
          </div>
        </div>
      </div>

      {/* Google Cloud Configuration Guide */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Petunjuk Konfigurasi Google API & Izin Akses
          </h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300 md:grid-cols-2">
          <div className="space-y-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
            <p className="font-semibold text-indigo-700 dark:text-indigo-300">
              1. API yang Diaktifkan di Google Cloud
            </p>
            <p>Pastikan pada Google Cloud Console proyek Anda, kedua API berikut berstatus aktif:</p>
            <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
              <li>Google Drive API (`drive.googleapis.com`) — penyimpanan folder EVENT_STUDIO & file media.</li>
              <li>Google Sheets API (`sheets.googleapis.com`) — penyimpanan metadata proyek, file, playlist, dan link YouTube.</li>
            </ul>
          </div>

          <div className="space-y-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
            <p className="font-semibold text-indigo-700 dark:text-indigo-300">
              2. Izin Akses (OAuth Scopes) & Keamanan
            </p>
            <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
              <li>
                `https://www.googleapis.com/auth/drive.file` — hanya mengakses file & folder EVENT_STUDIO yang dibuat aplikasi.
              </li>
              <li>
                `https://www.googleapis.com/auth/spreadsheets` — mengelola spreadsheet `EVENT_STUDIO_METADATA`.
              </li>
              <li>
                Token akses disimpan sementara di memori sesi browser dan diteruskan melalui header `Authorization: Bearer` ke backend server (`/api/drive/*`, `/api/sheets/*`).
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};
