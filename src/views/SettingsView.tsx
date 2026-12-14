import React, { useMemo, useRef } from 'react';
import {
  Database,
  Download,
  HardDrive,
  HardDriveDownload,
  Moon,
  ShieldCheck,
  Sun,
  Upload,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { AspectRatioPreset } from '../types/studio';

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) {
    val /= 1024;
    u++;
  }
  return `${val.toFixed(u >= 2 ? 1 : 0)} ${units[u]}`;
}

export const SettingsView: React.FC = () => {
  const {
    settings,
    updateSettings,
    exportWorkspaceBackup,
    importWorkspaceBackup,
    projects,
    mediaItems,
    audioTracks,
    videoItems,
    rundownCues,
    youtubeItems,
    materialItems,
    notify,
  } = useStudio();

  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const currentTheme = settings.theme ?? 'dark';

  const localUsedBytes = useMemo(
    () => mediaItems.reduce((sum, item) => sum + (item.size || 0), 0),
    [mediaItems]
  );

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
          Pengaturan Studio & Penyimpanan Lokal
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Kelola tema tampilan, preferensi kanvas & presentasi, status penyimpanan perangkat, serta backup offline antar perangkat.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Local Storage Summary Card */}
        <div className="space-y-5 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-6 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <HardDrive className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Penyimpanan Lokal Perangkat
            </h2>
          </div>

          <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
            Seluruh desain, musik, video, materi presentasi, foto, dan logo disimpan langsung di perangkat Anda menggunakan{' '}
            <span className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
              IndexedDB
            </span>{' '}
            dan{' '}
            <span className="font-mono-tabular font-medium text-slate-800 dark:text-slate-200">
              localStorage
            </span>{' '}
            sehingga bekerja cepat dan aman secara offline.
          </p>

          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4 text-xs">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Media Tersimpan</p>
              <p className="mt-1 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
                {formatBytes(localUsedBytes)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Jumlah File Media</p>
              <p className="mt-1 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
                {mediaItems.length} berkas
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Proyek & Materi</p>
              <p className="mt-1 font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                {projects.length} desain · {materialItems.length} materi
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Audio, Video & Rundown</p>
              <p className="mt-1 font-mono-tabular font-semibold text-slate-800 dark:text-slate-200">
                {audioTracks.length} audio · {videoItems.length} video · {rundownCues.length} cue
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-indigo-200/80 bg-indigo-50/70 p-3.5 text-xs leading-relaxed text-indigo-900 dark:border-indigo-500/25 dark:bg-indigo-950/25 dark:text-indigo-200">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <p>
              Untuk memindahkan desain lengkap beserta gambar, logo, dan animasinya ke perangkat lain secara instan, gunakan tombol <strong>Bagikan Link / Paket (.estd)</strong> di Dashboard atau Background Designer.
            </p>
          </div>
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
                className={`inline-flex items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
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
                className={`inline-flex items-center justify-center gap-2 rounded-md py-2 text-xs font-medium transition-colors whitespace-nowrap ${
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500 whitespace-nowrap"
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Pulihkan Backup
            </button>
          </div>
        </div>
      </div>

      {/* Tips Optimasi Perangkat */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-6">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Panduan Penyimpanan & Berbagi Lintas Perangkat
          </h2>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300 md:grid-cols-2">
          <div className="space-y-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
            <p className="font-semibold text-indigo-700 dark:text-indigo-300">
              1. Berbagi Cepat via Link Desain
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              Bagikan link langsung dari Dashboard atau Background Designer. Seluruh gambar, logo, latar belakang, teks efek, dan animasi ikut tersemat otomatis ke perangkat penerima.
            </p>
          </div>
          <div className="space-y-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-4">
            <p className="font-semibold text-indigo-700 dark:text-indigo-300">
              2. Paket Portabel Full HD (.estd)
            </p>
            <p className="text-slate-600 dark:text-slate-400">
              Untuk desain dengan foto beresolusi sangat besar, ekspor sebagai paket portabel <span className="font-mono-tabular">.estd</span> lalu buka di laptop/tablet panggung untuk kualitas aset 100% asli.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
