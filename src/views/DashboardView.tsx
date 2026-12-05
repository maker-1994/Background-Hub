import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Film,
  FolderOpen,
  HardDrive,
  Layers,
  LayoutTemplate,
  MonitorPlay,
  Music,
  Plus,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DesignStage } from '../components/DesignStage';
import { useStudio } from '../context/StudioContext';
import { ORNAMENT_LIBRARY } from '../data/ornaments';
import { CATEGORY_SUBCATEGORIES, TEMPLATE_LIBRARY } from '../data/templates';
import type { DesignCategoryGroup } from '../types/studio';

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let val = bytes;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) {
    val /= 1024;
    u++;
  }
  return `${val.toFixed(u >= 2 ? 2 : 0)} ${units[u]}`;
}

export const DashboardView: React.FC = () => {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    setActiveMenu,
    setPresentationOpen,
    setPresentationStageMode,
    mediaItems,
    audioTracks,
    videoItems,
    driveState,
    signInWithGoogle,
    syncWithDrive,
    createNewProject,
  } = useStudio();

  const [showNewModal, setShowNewModal] = useState(false);
  const [newName, setNewName] = useState('Acara Spesial 2026');
  const [newCat, setNewCat] = useState<DesignCategoryGroup>('Acara Formal');
  const [newSub, setNewSub] = useState<string>(CATEGORY_SUBCATEGORIES['Acara Formal'][0]);

  const lastEditedProject = useMemo(() => {
    return [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] || activeProject;
  }, [projects, activeProject]);

  const lastUploadedMedia = useMemo(() => {
    return [...mediaItems].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))[0] || null;
  }, [mediaItems]);

  const musicCount = useMemo(() => {
    const mediaMusic = mediaItems.filter((m) => m.category === 'Musik').length;
    return Math.max(audioTracks.length, mediaMusic);
  }, [audioTracks.length, mediaItems]);

  const videoCount = useMemo(() => {
    const mediaVideos = mediaItems.filter((m) => m.category === 'Video').length;
    return Math.max(videoItems.length, mediaVideos);
  }, [videoItems.length, mediaItems]);

  const quotaPct = useMemo(() => {
    if (!driveState.quota || !driveState.quota.limit) return 0;
    return Math.min(100, Math.round((driveState.quota.usage / driveState.quota.limit) * 100));
  }, [driveState.quota]);

  const handleCreateQuick = (e: React.FormEvent) => {
    e.preventDefault();
    createNewProject({ name: newName.trim() || 'Desain Baru', category: newCat, subCategory: newSub });
    setShowNewModal(false);
    setActiveMenu('designer');
  };

  return (
    <div className="space-y-6">
      {/* Top Action Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-6 lg:flex-row lg:items-center">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
            Workspace Produksi Acara
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Selamat Datang di EVENT STUDIO
          </h1>
          <p className="max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Rancang latar belakang acara formal maupun nonformal, atur animasi panggung real-time,
            kelola playlist musik dan video, serta sinkronkan seluruh media dengan Google Drive.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowNewModal(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            Buat Desain Baru
          </button>
          <button
            type="button"
            onClick={() => {
              setPresentationStageMode('design');
              setPresentationOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <MonitorPlay className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            Mode Presentasi Layar Penuh
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Desain Dibuat</span>
            <Layers className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {projects.length}
          </p>
          <button
            type="button"
            onClick={() => setActiveMenu('designer')}
            className="mt-2 inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300"
          >
            Buka Editor <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Template Tersedia</span>
            <LayoutTemplate className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {TEMPLATE_LIBRARY.length}
          </p>
          <button
            type="button"
            onClick={() => setActiveMenu('templates')}
            className="mt-2 inline-flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300"
          >
            Jelajahi Template <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>File Musik</span>
            <Music className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {musicCount}
          </p>
          <button
            type="button"
            onClick={() => setActiveMenu('music')}
            className="mt-2 inline-flex items-center gap-1 text-xs text-violet-600 dark:text-violet-400 hover:text-violet-500 dark:hover:text-violet-300"
          >
            Buka Music Player <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>File Video</span>
            <Film className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <p className="mt-2 font-mono-tabular text-2xl font-semibold text-slate-900 dark:text-slate-50">
            {videoCount}
          </p>
          <button
            type="button"
            onClick={() => setActiveMenu('video')}
            className="mt-2 inline-flex items-center gap-1 text-xs text-sky-600 dark:text-sky-400 hover:text-sky-500 dark:hover:text-sky-300"
          >
            Buka Video Player <ArrowRight className="h-3 w-3" />
          </button>
        </div>

        {/* Google Drive Storage Card */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Penyimpanan Google Drive</span>
            <HardDrive className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          {driveState.connected && driveState.quota ? (
            <>
              <p className="mt-2 font-mono-tabular text-lg font-semibold text-slate-900 dark:text-slate-50">
                {formatBytes(driveState.quota.usage)}{' '}
                <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                  / {formatBytes(driveState.quota.limit)}
                </span>
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-all"
                  style={{ width: `${Math.max(3, quotaPct)}%` }}
                />
              </div>
              <button
                type="button"
                onClick={() => void syncWithDrive()}
                className="mt-1.5 text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 dark:hover:text-emerald-300"
              >
                {driveState.syncing ? 'Menyinkronkan...' : 'Sinkronkan Sekarang'}
              </button>
            </>
          ) : (
            <div className="mt-2 space-y-2">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {driveState.needsReauth
                  ? 'Sesi Drive perlu diaktifkan ulang.'
                  : 'Belum terhubung ke Google Drive.'}
              </p>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                {driveState.needsReauth ? 'Aktifkan Kembali' : 'Hubungkan Drive'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Main Split: Last Edited Design + Last Uploaded File & Quick Access */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Last Edited Design Preview */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Desain Terakhir Diedit
              </h2>
              {lastEditedProject && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lastEditedProject.name} · {lastEditedProject.category} · {lastEditedProject.subCategory} ·{' '}
                  <span className="font-mono-tabular">
                    {new Date(lastEditedProject.updatedAt).toLocaleString('id-ID')}
                  </span>
                </p>
              )}
            </div>
            {lastEditedProject && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveProjectId(lastEditedProject.id);
                    setActiveMenu('designer');
                  }}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  Edit Desain
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveProjectId(lastEditedProject.id);
                    setPresentationStageMode('design');
                    setPresentationOpen(true);
                  }}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Tampilkan
                </button>
              </div>
            )}
          </div>

          {lastEditedProject ? (
            <div className="overflow-hidden rounded-lg border border-slate-300 dark:border-slate-800 bg-black">
              <DesignStage project={lastEditedProject} className="w-full" />
            </div>
          ) : (
            <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-300 dark:border-slate-800 text-sm text-slate-500 dark:text-slate-400">
              Belum ada proyek desain.
            </div>
          )}
        </div>

        {/* Last Uploaded File + Recent Projects */}
        <div className="flex flex-col gap-6 lg:col-span-5">
          {/* Last Uploaded File */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                File Terakhir Diunggah
              </h2>
              <button
                type="button"
                onClick={() => setActiveMenu('media')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 dark:hover:text-indigo-300"
              >
                Media Organizer
              </button>
            </div>

            {lastUploadedMedia ? (
              <div className="flex items-center gap-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-3">
                {lastUploadedMedia.thumbnailDataUrl ? (
                  <img
                    src={lastUploadedMedia.thumbnailDataUrl}
                    alt={lastUploadedMedia.name}
                    referrerPolicy="no-referrer"
                    className="h-14 w-14 shrink-0 rounded-md object-cover"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-md bg-slate-200 dark:bg-slate-900 text-indigo-600 dark:text-indigo-400">
                    <FolderOpen className="h-6 w-6" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {lastUploadedMedia.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    {lastUploadedMedia.category} ·{' '}
                    <span className="font-mono-tabular">{formatBytes(lastUploadedMedia.size)}</span>
                  </p>
                  <p className="mt-0.5 font-mono-tabular text-[11px] text-slate-500">
                    {new Date(lastUploadedMedia.uploadedAt).toLocaleString('id-ID')} · Folder{' '}
                    {lastUploadedMedia.folderKey}
                  </p>
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-800 p-4 text-center">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada file yang diunggah.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveMenu('media')}
                  className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Unggah Media Sekarang
                </button>
              </div>
            )}
          </div>

          {/* Saved Projects Quick List */}
          <div className="flex-1 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Daftar Desain Tersimpan
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular">
                  {ORNAMENT_LIBRARY.length} Ornamen · 17 Efek Animasi Siap Pakai
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveMenu('animations')}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Animation Studio
              </button>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800/70">
              {projects.slice(0, 5).map((proj) => (
                <div key={proj.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                      {proj.name}
                    </p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                      {proj.subCategory} · {proj.aspectRatio}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(proj.id);
                        setActiveMenu('designer');
                      }}
                      className="rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Buka
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Create New Project Modal */}
      {showNewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateQuick}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-6 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              Buat Desain Background Baru
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Pilih kategori acara untuk memuat komposisi awal yang siap diedit.
            </p>

            <div className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Nama Proyek Desain
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Kategori Utama
                </label>
                <select
                  value={newCat}
                  onChange={(e) => {
                    const cat = e.target.value as DesignCategoryGroup;
                    setNewCat(cat);
                    setNewSub(CATEGORY_SUBCATEGORIES[cat][0]);
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  <option value="Acara Formal">Acara Formal</option>
                  <option value="Acara Nonformal">Acara Nonformal</option>
                  <option value="Desain Khusus">Desain Khusus</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Jenis Acara / Tema
                </label>
                <select
                  value={newSub}
                  onChange={(e) => setNewSub(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-indigo-500 focus:outline-none"
                >
                  {CATEGORY_SUBCATEGORIES[newCat].map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              >
                Buat & Buka Editor
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
