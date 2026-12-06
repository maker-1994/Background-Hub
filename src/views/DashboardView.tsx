import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  FileText,
  Film,
  FolderOpen,
  HardDrive,
  Layers,
  LayoutTemplate,
  ListChecks,
  MonitorPlay,
  Music,
  Play,
  Plus,
  Share2,
  Sparkles,
  Upload,
} from 'lucide-react';
import { DesignStage } from '../components/DesignStage';
import { ShareDesignModal } from '../components/ShareDesignModal';
import { useStudio } from '../context/StudioContext';
import { ORNAMENT_LIBRARY } from '../data/ornaments';
import { CATEGORY_SUBCATEGORIES, TEMPLATE_LIBRARY } from '../data/templates';
import type { DesignCategoryGroup, DesignProject } from '../types/studio';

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
    materialItems,
    rundownCues,
    launchRundownCue,
    driveState,
    settings,
    createNewProject,
    importProjectPackage,
  } = useStudio();

  const packageInputRef = useRef<HTMLInputElement | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [shareProject, setShareProject] = useState<DesignProject | null>(null);
  const [newName, setNewName] = useState('Acara Spesial 2026');
  const [newCat, setNewCat] = useState<DesignCategoryGroup>('Acara Formal');
  const [newSub, setNewSub] = useState<string>(CATEGORY_SUBCATEGORIES['Acara Formal'][0]);

  const lastEditedProject = useMemo(() => {
    return [...projects].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0] || activeProject;
  }, [projects, activeProject]);

  const lastUploadedMedia = useMemo(() => {
    return [...mediaItems].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt))[0] || null;
  }, [mediaItems]);

  const nextCue = useMemo(() => {
    return rundownCues.find((c) => !c.completed) || rundownCues[0] || null;
  }, [rundownCues]);

  const musicCount = useMemo(() => {
    const mediaMusic = mediaItems.filter((m) => m.category === 'Musik').length;
    return Math.max(audioTracks.length, mediaMusic);
  }, [audioTracks.length, mediaItems]);

  const videoCount = useMemo(() => {
    const mediaVideos = mediaItems.filter((m) => m.category === 'Video').length;
    return Math.max(videoItems.length, mediaVideos);
  }, [videoItems.length, mediaItems]);

  const localUsedBytes = useMemo(() => {
    return mediaItems.reduce((sum, item) => sum + (item.size || 0), 0);
  }, [mediaItems]);

  const quotaPct = useMemo(() => {
    if (!driveState.quota || !driveState.quota.limit) return 0;
    return Math.min(100, Math.round((driveState.quota.usage / driveState.quota.limit) * 100));
  }, [driveState.quota]);

  const storageMode = settings.storageMode ?? 'local';

  const handleCreateQuick = (e: React.FormEvent) => {
    e.preventDefault();
    createNewProject({ name: newName.trim() || 'Desain Baru', category: newCat, subCategory: newSub });
    setShowNewModal(false);
    setActiveMenu('designer');
  };

  return (
    <div className="space-y-6">
      {/* Editorial Hero Surface */}
      <section className="studio-hero-surface relative overflow-hidden rounded-2xl border border-slate-200/90 p-6 dark:border-slate-800/80 lg:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-400">
              Studio Produksi Acara
            </p>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
              Rancang panggung, audio, video & materi dalam satu layar.
            </h1>
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              {TEMPLATE_LIBRARY.length} template siap pakai · {ORNAMENT_LIBRARY.length} ornamen vektor · 17 efek animasi real-time · tersimpan langsung di perangkat Anda.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 hover:bg-indigo-500 active:scale-[0.98] whitespace-nowrap"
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
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300/90 bg-white/90 px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-white dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <MonitorPlay className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Mode Presentasi
            </button>
          </div>
        </div>

        {/* Quiet Inline Quick Jumps */}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200/75 pt-4 text-xs font-medium text-slate-600 dark:border-slate-800/75 dark:text-slate-400">
          <button
            type="button"
            onClick={() => setActiveMenu('templates')}
            className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-300"
          >
            <LayoutTemplate className="h-3.5 w-3.5" />
            Jelajahi Template
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setActiveMenu('materials')}
            className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-300"
          >
            <FileText className="h-3.5 w-3.5" />
            Tampilkan Materi (PDF/PPT/Doc/Excel)
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setActiveMenu('rundown')}
            className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-300"
          >
            <ListChecks className="h-3.5 w-3.5" />
            Atur Rundown & Timer
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() => setActiveMenu('animations')}
            className="inline-flex items-center gap-1.5 hover:text-indigo-600 dark:hover:text-indigo-300"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Animation Studio
          </button>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
          <input
            ref={packageInputRef}
            type="file"
            accept=".estd,.zip,.json,application/zip,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const imported = await importProjectPackage(file);
              e.target.value = '';
              if (imported) {
                setActiveMenu('designer');
              }
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => packageInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 hover:text-emerald-600 dark:hover:text-emerald-300"
          >
            <Upload className="h-3.5 w-3.5" />
            Buka Paket (.estd)
          </button>
        </div>
      </section>

      {/* Unified Hairline-Divided Metric Strip */}
      <section className="studio-card grid grid-cols-2 divide-y divide-slate-200/80 overflow-hidden rounded-2xl border border-slate-200/90 dark:divide-slate-800/80 dark:border-slate-800/80 sm:grid-cols-3 sm:divide-x xl:grid-cols-6 xl:divide-y-0">
        {[
          {
            label: 'Desain Dibuat',
            value: String(projects.length),
            sub: 'Buka editor',
            icon: Layers,
            accent: 'text-indigo-600 dark:text-indigo-400',
            target: 'designer' as const,
          },
          {
            label: 'Template',
            value: String(TEMPLATE_LIBRARY.length),
            sub: 'Siap edit',
            icon: LayoutTemplate,
            accent: 'text-blue-600 dark:text-blue-400',
            target: 'templates' as const,
          },
          {
            label: 'Musik',
            value: String(musicCount),
            sub: 'Music player',
            icon: Music,
            accent: 'text-violet-600 dark:text-violet-400',
            target: 'music' as const,
          },
          {
            label: 'Video',
            value: String(videoCount),
            sub: 'Video player',
            icon: Film,
            accent: 'text-sky-600 dark:text-sky-400',
            target: 'video' as const,
          },
          {
            label: 'Materi',
            value: String(materialItems.length),
            sub: 'Slide & dokumen',
            icon: FileText,
            accent: 'text-amber-600 dark:text-amber-400',
            target: 'materials' as const,
          },
        ].map((metric) => {
          const Icon = metric.icon;
          return (
            <button
              key={metric.label}
              type="button"
              onClick={() => setActiveMenu(metric.target)}
              className="group flex flex-col justify-between p-4 text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/35"
            >
              <div className="flex items-center justify-between text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
                <span>{metric.label}</span>
                <Icon className={`h-4 w-4 ${metric.accent}`} />
              </div>
              <p className="mt-2.5 font-mono-tabular text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {metric.value}
              </p>
              <span className="mt-1.5 inline-flex items-center gap-0.5 text-[11px] text-slate-500 group-hover:text-indigo-600 dark:text-slate-400 dark:group-hover:text-indigo-300">
                {metric.sub}
                <ArrowUpRight className="h-3 w-3 opacity-60 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
              </span>
            </button>
          );
        })}

        {/* Storage Cell (Local Device Default / Optional Drive) */}
        <button
          type="button"
          onClick={() => setActiveMenu('settings')}
          className="group flex flex-col justify-between p-4 text-left hover:bg-slate-50/90 dark:hover:bg-slate-800/35"
        >
          <div className="flex items-center justify-between text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
            <span>{storageMode === 'drive' && driveState.connected ? 'Drive + Lokal' : 'Penyimpanan'}</span>
            <HardDrive className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          {storageMode === 'drive' && driveState.connected && driveState.quota ? (
            <>
              <p className="mt-2.5 font-mono-tabular text-base font-bold text-slate-900 dark:text-white">
                {formatBytes(driveState.quota.usage)}
                <span className="text-[11px] font-normal text-slate-500 dark:text-slate-400">
                  {' '}/ {formatBytes(driveState.quota.limit)}
                </span>
              </p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${Math.max(4, quotaPct)}%` }}
                />
              </div>
            </>
          ) : (
            <>
              <p className="mt-2.5 font-mono-tabular text-lg font-bold text-slate-900 dark:text-white">
                {formatBytes(localUsedBytes)}
              </p>
              <span className="mt-1.5 inline-flex items-center gap-0.5 text-[11px] text-emerald-600 dark:text-emerald-400">
                Lokal perangkat · Default
                <ArrowUpRight className="h-3 w-3 opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </>
          )}
        </button>
      </section>

      {/* Main Asymmetric Stage + Queue Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Featured Live Stage Monitor */}
        <section className="studio-card flex flex-col rounded-2xl border border-slate-200/90 p-5 dark:border-slate-800/80 lg:col-span-7 xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                Desain Terakhir Diedit
              </h2>
              {lastEditedProject && (
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                  {lastEditedProject.name} · {lastEditedProject.subCategory} · {lastEditedProject.aspectRatio} ·{' '}
                  <span className="font-mono-tabular">
                    {new Date(lastEditedProject.updatedAt).toLocaleString('id-ID', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </p>
              )}
            </div>
            {lastEditedProject && (
              <div className="flex flex-wrap shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveProjectId(lastEditedProject.id);
                    setActiveMenu('designer');
                  }}
                  className="rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
                >
                  Edit Desain
                </button>
                <button
                  type="button"
                  onClick={() => setShareProject(lastEditedProject)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-50/90 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Bagikan Link
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveProjectId(lastEditedProject.id);
                    setPresentationStageMode('design');
                    setPresentationOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <MonitorPlay className="h-3.5 w-3.5" />
                  Tampilkan
                </button>
              </div>
            )}
          </div>

          {lastEditedProject ? (
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-[#04060c] shadow-inner dark:border-slate-800">
              <DesignStage project={lastEditedProject} className="w-full" />
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
              Belum ada proyek desain.
            </div>
          )}
        </section>

        {/* Right Operations Column */}
        <div className="flex flex-col gap-5 lg:col-span-5 xl:col-span-4">
          {/* Next Rundown Cue Quick Launch */}
          <section className="studio-card rounded-2xl border border-slate-200/90 p-5 dark:border-slate-800/80">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Sesi Rundown Berikutnya
              </h2>
              <button
                type="button"
                onClick={() => setActiveMenu('rundown')}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Lihat Semua
              </button>
            </div>
            {nextCue ? (
              <div className="space-y-3">
                <div>
                  <p className="font-mono-tabular text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                    {nextCue.startTime} · {nextCue.durationMin} menit
                    {nextCue.speaker ? ` · ${nextCue.speaker}` : ''}
                  </p>
                  <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-slate-50">
                    {nextCue.title}
                  </p>
                  {nextCue.notes && (
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500 dark:text-slate-400">
                      {nextCue.notes}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void launchRundownCue(nextCue.id, { openPresentation: true, startTimer: true })
                  }
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 dark:bg-indigo-600/90 dark:hover:bg-indigo-500"
                >
                  <Play className="h-3.5 w-3.5" />
                  Go Live Sesi Ini
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Belum ada sesi rundown terjadwal.
              </p>
            )}
          </section>

          {/* Last Uploaded File */}
          <section className="studio-card rounded-2xl border border-slate-200/90 p-5 dark:border-slate-800/80">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                File Terakhir Diunggah
              </h2>
              <button
                type="button"
                onClick={() => setActiveMenu('media')}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Media Organizer
              </button>
            </div>

            {lastUploadedMedia ? (
              <div className="flex items-center gap-3.5">
                {lastUploadedMedia.thumbnailDataUrl ? (
                  <img
                    src={lastUploadedMedia.thumbnailDataUrl}
                    alt={lastUploadedMedia.name}
                    referrerPolicy="no-referrer"
                    className="h-12 w-12 shrink-0 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-800"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                    <FolderOpen className="h-5 w-5" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                    {lastUploadedMedia.name}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    {lastUploadedMedia.category} ·{' '}
                    <span className="font-mono-tabular">{formatBytes(lastUploadedMedia.size)}</span>
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 py-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Belum ada file media diunggah.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveMenu('media')}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Unggah
                </button>
              </div>
            )}
          </section>

          {/* Saved Projects Quick List */}
          <section className="studio-card flex-1 rounded-2xl border border-slate-200/90 p-5 dark:border-slate-800/80">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Desain Tersimpan ({projects.length})
              </h2>
              <button
                type="button"
                onClick={() => setActiveMenu('designer')}
                className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400 dark:hover:text-indigo-300"
              >
                Editor
              </button>
            </div>
            <div className="divide-y divide-slate-200/75 dark:divide-slate-800/75">
              {projects.slice(0, 5).map((proj) => (
                <div
                  key={proj.id}
                  className="group flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/10 dark:ring-white/15"
                      style={{
                        background:
                          proj.background.type === 'gradient'
                            ? `linear-gradient(135deg, ${proj.background.gradientStops[0]}, ${proj.background.gradientStops[1]})`
                            : proj.background.solidColor,
                      }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                        {proj.name}
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        {proj.subCategory} · {proj.aspectRatio}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(proj.id);
                        setActiveMenu('designer');
                      }}
                      className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
                    >
                      Buka
                    </button>
                    <button
                      type="button"
                      onClick={() => setShareProject(proj)}
                      title="Bagikan link desain"
                      className="rounded-md p-1 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-300"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveProjectId(proj.id);
                        setPresentationStageMode('design');
                        setPresentationOpen(true);
                      }}
                      title="Tampilkan layar penuh"
                      className="rounded-md p-1 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/15 dark:hover:text-indigo-300"
                    >
                      <MonitorPlay className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Create New Project Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm dark:bg-black/75"
          onClick={() => setShowNewModal(false)}
        >
          <form
            onSubmit={handleCreateQuick}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0c1222]"
          >
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Buat Desain Background Baru
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Pilih kategori acara untuk memuat komposisi awal yang siap diedit.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Nama Proyek Desain
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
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
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Buat & Buka Editor
              </button>
            </div>
          </form>
        </div>
      )}

      <ShareDesignModal
        project={shareProject}
        onClose={() => setShareProject(null)}
      />
    </div>
  );
};
