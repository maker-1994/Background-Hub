import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  EyeOff,
  FileText,
  Film,
  Layers,
  ListChecks,
  MessageSquare,
  MonitorPlay,
  Pause,
  Play,
  Plus,
  Radio,
  RotateCcw,
  Square,
  Timer,
  Trash2,
  UserSquare2,
  Volume2,
  Youtube,
  Zap,
} from 'lucide-react';
import { DesignStage } from '../components/DesignStage';
import { useStudio } from '../context/StudioContext';
import type { LowerThirdTheme, PresentationStageMode } from '../types/studio';
import { SOUNDBOARD_PRESETS, type SoundEffectId } from '../utils/soundboard';

function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const LOWER_THIRD_THEMES: {
  id: LowerThirdTheme;
  label: string;
  swatch: string;
  surfaceClass: string;
  accentBarClass: string;
  subtitleClass: string;
}[] = [
  {
    id: 'indigo',
    label: 'Indigo Studio',
    swatch: '#4f46e5',
    surfaceClass: 'bg-slate-950/90 border-indigo-400/40 text-white',
    accentBarClass: 'bg-indigo-500',
    subtitleClass: 'text-indigo-200',
  },
  {
    id: 'gold',
    label: 'Emas Gala',
    swatch: '#d97706',
    surfaceClass: 'bg-[#17120c]/92 border-amber-400/45 text-amber-50',
    accentBarClass: 'bg-amber-400',
    subtitleClass: 'text-amber-200/90',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    swatch: '#059669',
    surfaceClass: 'bg-[#071915]/92 border-emerald-400/40 text-emerald-50',
    accentBarClass: 'bg-emerald-400',
    subtitleClass: 'text-emerald-200',
  },
  {
    id: 'slate',
    label: 'Minimalis Gelap',
    swatch: '#475569',
    surfaceClass: 'bg-slate-900/92 border-white/25 text-white',
    accentBarClass: 'bg-slate-200',
    subtitleClass: 'text-slate-300',
  },
];

export const StageConsoleView: React.FC = () => {
  const {
    setPresentationOpen,
    presentationStageMode,
    setPresentationStageMode,
    projects,
    activeProject,
    setActiveProjectId,
    videoItems,
    activeVideoId,
    setActiveVideoId,
    youtubeItems,
    activeYoutubeId,
    setActiveYoutubeId,
    materialItems,
    activeMaterialId,
    setActiveMaterialId,
    rundownCues,
    activeCueId,
    launchRundownCue,
    stageOverlay,
    updateStageOverlay,
    setStageTimer,
    resetStageTimer,
    lowerThirdPresets,
    addLowerThirdPreset,
    deleteLowerThirdPreset,
    applyLowerThirdPreset,
    sfxVolume,
    setSfxVolume,
    triggerSoundEffect,
    isPlayingAudio,
    toggleAudioPlay,
    settings,
  } = useStudio();

  const [clockText, setClockText] = useState('');
  const [activePadId, setActivePadId] = useState<SoundEffectId | null>(null);

  useEffect(() => {
    const tick = () => {
      setClockText(
        new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeVideo = useMemo(
    () => videoItems.find((v) => v.id === activeVideoId) || videoItems[0] || null,
    [videoItems, activeVideoId]
  );
  const activeYoutube = useMemo(
    () => youtubeItems.find((y) => y.id === activeYoutubeId) || youtubeItems[0] || null,
    [youtubeItems, activeYoutubeId]
  );
  const activeMaterial = useMemo(
    () => materialItems.find((m) => m.id === activeMaterialId) || materialItems[0] || null,
    [materialItems, activeMaterialId]
  );

  const activeCueIndex = useMemo(
    () => rundownCues.findIndex((c) => c.id === activeCueId),
    [rundownCues, activeCueId]
  );
  const activeCue = activeCueIndex >= 0 ? rundownCues[activeCueIndex] : null;

  const lt = stageOverlay.lowerThird;
  const activeLtTheme =
    LOWER_THIRD_THEMES.find((t) => t.id === lt.theme) || LOWER_THIRD_THEMES[0];

  const switchStageMode = (mode: PresentationStageMode) => {
    setPresentationStageMode(mode);
    if ((mode === 'video' || mode === 'youtube') && settings.autoPauseMusicOnVideo && isPlayingAudio) {
      toggleAudioPlay();
    }
  };

  const handlePadTrigger = (id: SoundEffectId, durationMs: number) => {
    triggerSoundEffect(id);
    setActivePadId(id);
    window.setTimeout(() => {
      setActivePadId((cur) => (cur === id ? null : cur));
    }, Math.min(durationMs, 950));
  };

  const stepCue = (dir: -1 | 1) => {
    if (rundownCues.length === 0) return;
    const cur = activeCueIndex === -1 ? (dir === 1 ? -1 : 0) : activeCueIndex;
    const nextIdx = (cur + dir + rundownCues.length) % rundownCues.length;
    void launchRundownCue(rundownCues[nextIdx].id, { openPresentation: false, startTimer: true });
  };

  return (
    <div className="space-y-5">
      {/* Top Operator Bar */}
      <section className="studio-card flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200/85 p-4 dark:border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
            <Radio className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-base font-bold text-slate-900 dark:text-slate-50 sm:text-lg">
              Stage Console Live
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Meja kendali panggung: monitor output, lower third pembicara, soundboard SFX, & timer live
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Output Source Switcher */}
          <div className="flex rounded-xl border border-stone-200 bg-stone-100/80 p-1 dark:border-slate-800 dark:bg-slate-900">
            {(
              [
                { id: 'design', label: 'Desain', icon: Layers },
                { id: 'video', label: 'Video', icon: Film },
                { id: 'youtube', label: 'YouTube', icon: Youtube },
                { id: 'material', label: 'Materi', icon: FileText },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = presentationStageMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchStageMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap ${
                    active
                      ? 'bg-white text-indigo-700 shadow-xs dark:bg-indigo-600 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              updateStageOverlay({
                screenBlank: stageOverlay.screenBlank === 'black' ? 'none' : 'black',
              })
            }
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap ${
              stageOverlay.screenBlank === 'black'
                ? 'border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            <Square className="h-3.5 w-3.5 fill-current" />
            Blackout
          </button>

          <button
            type="button"
            onClick={() =>
              updateStageOverlay({
                screenBlank: stageOverlay.screenBlank === 'white' ? 'none' : 'white',
              })
            }
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium whitespace-nowrap ${
              stageOverlay.screenBlank === 'white'
                ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-300'
                : 'border-stone-200 bg-white text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
            }`}
          >
            <Square className="h-3.5 w-3.5" />
            Whiteout
          </button>

          <button
            type="button"
            onClick={() => setPresentationOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-indigo-600/25 hover:bg-indigo-500 whitespace-nowrap"
          >
            <MonitorPlay className="h-4 w-4" />
            Tampilkan Layar Penuh
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Column: Live Program Monitor + Lower Third Designer */}
        <div className="space-y-5 xl:col-span-7">
          {/* Program Monitor Card */}
          <div className="studio-card overflow-hidden rounded-2xl border border-stone-200/85 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200/75 px-4 py-3 dark:border-slate-800/75">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-100">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <span>Monitor Program Output</span>
                <span className="text-slate-400 dark:text-slate-500">·</span>
                <span className="font-normal text-slate-500 dark:text-slate-400">
                  Mode: {presentationStageMode === 'design' ? 'Desain Latar' : presentationStageMode === 'video' ? 'Video Lokal' : presentationStageMode === 'youtube' ? 'YouTube' : 'Materi Presentasi'}
                </span>
              </div>

              {/* Source Selector */}
              <div className="flex items-center gap-2">
                {presentationStageMode === 'design' && (
                  <select
                    value={activeProject.id}
                    onChange={(e) => setActiveProjectId(e.target.value)}
                    className="max-w-[220px] rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                )}
                {presentationStageMode === 'video' && (
                  <select
                    value={activeVideo?.id || ''}
                    onChange={(e) => setActiveVideoId(e.target.value)}
                    className="max-w-[220px] rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {videoItems.length === 0 ? (
                      <option value="">Belum ada video</option>
                    ) : (
                      videoItems.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.title}
                        </option>
                      ))
                    )}
                  </select>
                )}
                {presentationStageMode === 'youtube' && (
                  <select
                    value={activeYoutube?.id || ''}
                    onChange={(e) => setActiveYoutubeId(e.target.value)}
                    className="max-w-[220px] rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {youtubeItems.length === 0 ? (
                      <option value="">Belum ada tautan YouTube</option>
                    ) : (
                      youtubeItems.map((y) => (
                        <option key={y.id} value={y.id}>
                          {y.title}
                        </option>
                    ))
                    )}
                  </select>
                )}
                {presentationStageMode === 'material' && (
                  <select
                    value={activeMaterial?.id || ''}
                    onChange={(e) => setActiveMaterialId(e.target.value)}
                    className="max-w-[220px] rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {materialItems.length === 0 ? (
                      <option value="">Belum ada materi</option>
                    ) : (
                      materialItems.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))
                    )}
                  </select>
                )}
              </div>
            </div>

            {/* Simulated 16:9 Program Viewport */}
            <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
              {presentationStageMode === 'design' && (
                <div className="flex h-full w-full items-center justify-center">
                  <DesignStage project={activeProject} className="h-full w-full" />
                </div>
              )}

              {presentationStageMode === 'video' && (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-950 p-6 text-center text-white">
                  {activeVideo?.thumbnailDataUrl ? (
                    <img
                      src={activeVideo.thumbnailDataUrl}
                      alt={activeVideo.title}
                      className="h-full w-full object-contain opacity-75"
                    />
                  ) : (
                    <>
                      <Film className="h-10 w-10 text-indigo-400" />
                      <p className="text-sm font-semibold">
                        {activeVideo ? activeVideo.title : 'Belum ada video lokal'}
                      </p>
                      <p className="text-xs text-slate-400">
                        Siap diputar saat Mode Presentasi dibuka
                      </p>
                    </>
                  )}
                </div>
              )}

              {presentationStageMode === 'youtube' && (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-950 p-6 text-center text-white">
                  {activeYoutube?.thumbnail ? (
                    <img
                      src={activeYoutube.thumbnail}
                      alt={activeYoutube.title}
                      className="h-full w-full object-cover opacity-70"
                    />
                  ) : (
                    <Youtube className="h-10 w-10 text-rose-400" />
                  )}
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 p-4">
                    <Youtube className="mb-2 h-8 w-8 text-rose-400" />
                    <p className="max-w-md truncate text-sm font-semibold">
                      {activeYoutube ? activeYoutube.title : 'Belum ada tautan YouTube'}
                    </p>
                  </div>
                </div>
              )}

              {presentationStageMode === 'material' && (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-slate-900 p-6 text-center text-white">
                  <FileText className="h-10 w-10 text-sky-400" />
                  <p className="max-w-md truncate text-sm font-semibold">
                    {activeMaterial ? activeMaterial.title : 'Belum ada materi presentasi'}
                  </p>
                  {activeMaterial && (
                    <p className="text-xs text-slate-400">
                      {activeMaterial.fileName} · Siap tampil layar penuh
                    </p>
                  )}
                </div>
              )}

              {/* Live Overlay Simulation: Clock */}
              {stageOverlay.showClock && stageOverlay.screenBlank === 'none' && (
                <div className="pointer-events-none absolute top-3 right-3 rounded-lg border border-white/15 bg-black/60 px-2.5 py-1 text-white backdrop-blur-sm">
                  <p className="font-mono-tabular text-xs font-semibold">{clockText}</p>
                </div>
              )}

              {/* Live Overlay Simulation: Timer */}
              {stageOverlay.showTimer && stageOverlay.screenBlank === 'none' && (
                stageOverlay.timerMode === 'center' ? (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <div className="rounded-xl border border-white/20 bg-black/70 px-5 py-3 text-center text-white backdrop-blur-md">
                      {stageOverlay.timerLabel && (
                        <p className="text-[10px] uppercase tracking-widest text-indigo-200">
                          {stageOverlay.timerLabel}
                        </p>
                      )}
                      <p className="font-mono-tabular text-2xl font-bold sm:text-3xl">
                        {formatCountdown(stageOverlay.timerRemainingSec)}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-white/15 bg-black/60 px-2.5 py-1 text-white backdrop-blur-sm">
                    {stageOverlay.timerLabel && (
                      <p className="max-w-[140px] truncate text-[9px] uppercase tracking-wider text-indigo-200">
                        {stageOverlay.timerLabel}
                      </p>
                    )}
                    <p className="font-mono-tabular text-sm font-bold">
                      {formatCountdown(stageOverlay.timerRemainingSec)}
                    </p>
                  </div>
                )
              )}

              {/* Live Overlay Simulation: Lower Third */}
              {lt.visible && (lt.title.trim() || lt.subtitle.trim()) && stageOverlay.screenBlank === 'none' && (
                <div
                  className={`pointer-events-none absolute z-20 ${
                    stageOverlay.showTicker ? 'bottom-9' : 'bottom-4'
                  } ${lt.position === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-4'}`}
                >
                  <div
                    className={`stage-lower-third-enter flex items-stretch overflow-hidden rounded-xl border shadow-xl backdrop-blur-md ${activeLtTheme.surfaceClass}`}
                  >
                    <div className={`w-1.5 shrink-0 ${activeLtTheme.accentBarClass}`} />
                    <div className="px-3.5 py-2">
                      {lt.title.trim() && (
                        <p className="font-display text-xs font-bold leading-tight sm:text-sm">
                          {lt.title}
                        </p>
                      )}
                      {lt.subtitle.trim() && (
                        <p className={`mt-0.5 text-[10px] font-medium ${activeLtTheme.subtitleClass}`}>
                          {lt.subtitle}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Live Overlay Simulation: Ticker */}
              {stageOverlay.showTicker && stageOverlay.tickerText.trim() && stageOverlay.screenBlank === 'none' && (
                <div className="pointer-events-none absolute inset-x-0 bottom-0 overflow-hidden border-t border-white/15 bg-black/75 py-1 text-white backdrop-blur-xs">
                  <div
                    className="stage-ticker-track text-[11px] font-medium"
                    style={{ animationDuration: `${Math.max(10, stageOverlay.tickerSpeedSec || 28)}s` }}
                  >
                    {stageOverlay.tickerText}
                  </div>
                </div>
              )}

              {/* Live Overlay Simulation: Blank */}
              {stageOverlay.screenBlank !== 'none' && (
                <div
                  className={`absolute inset-0 z-30 flex items-center justify-center ${
                    stageOverlay.screenBlank === 'black'
                      ? 'bg-black text-slate-400'
                      : 'bg-white text-slate-600'
                  }`}
                >
                  <span className="text-xs font-semibold uppercase tracking-widest">
                    Layar {stageOverlay.screenBlank === 'black' ? 'Blackout' : 'Whiteout'} Aktif
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Lower Third Speaker & Session Overlay Manager */}
          <div className="studio-card rounded-2xl border border-stone-200/85 p-5 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400">
                  <UserSquare2 className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                    Lower Third · Kartu Nama Pembicara
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Munculkan nama pembicara, jabatan, atau judul sesi di bagian bawah panggung
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  updateStageOverlay({
                    lowerThird: { ...lt, visible: !lt.visible },
                  })
                }
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold whitespace-nowrap ${
                  lt.visible
                    ? 'bg-emerald-600 text-white shadow-sm hover:bg-emerald-500'
                    : 'border border-stone-200 bg-white text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {lt.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                {lt.visible ? 'Sedang Tampil' : 'Tampilkan'}
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Nama Pembicara / Judul Utama
                </label>
                <input
                  type="text"
                  value={lt.title}
                  onChange={(e) =>
                    updateStageOverlay({
                      lowerThird: { ...lt, title: e.target.value },
                    })
                  }
                  placeholder="Misal: Dr. H. Ahmad Fauzi, M.Kom"
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  Jabatan / Keterangan Sesi
                </label>
                <input
                  type="text"
                  value={lt.subtitle}
                  onChange={(e) =>
                    updateStageOverlay({
                      lowerThird: { ...lt, subtitle: e.target.value },
                    })
                  }
                  placeholder="Misal: Keynote Speaker · Sesi I"
                  className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Gaya:</span>
                {LOWER_THIRD_THEMES.map((th) => (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() =>
                      updateStageOverlay({
                        lowerThird: { ...lt, theme: th.id },
                      })
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                      lt.theme === th.id
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200'
                        : 'border-stone-200 bg-white text-slate-600 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: th.swatch }}
                    />
                    {th.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex rounded-lg border border-stone-200 bg-stone-50 p-0.5 dark:border-slate-700 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() =>
                      updateStageOverlay({ lowerThird: { ...lt, position: 'left' } })
                    }
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                      lt.position === 'left'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Kiri
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateStageOverlay({ lowerThird: { ...lt, position: 'center' } })
                    }
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium ${
                      lt.position === 'center'
                        ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    Tengah
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    addLowerThirdPreset({
                      title: lt.title,
                      subtitle: lt.subtitle,
                      theme: lt.theme,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[11px] font-medium text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Simpan Preset
                </button>
              </div>
            </div>

            {lowerThirdPresets.length > 0 && (
              <div className="mt-4 border-t border-stone-200/75 pt-3 dark:border-slate-800/75">
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Preset Pembicara ({lowerThirdPresets.length})
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {lowerThirdPresets.map((preset) => (
                    <div
                      key={preset.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/60"
                    >
                      <button
                        type="button"
                        onClick={() => applyLowerThirdPreset(preset.id, true)}
                        className="min-w-0 flex-1 text-left"
                      >
                        <p className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                          {preset.title}
                        </p>
                        <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">
                          {preset.subtitle}
                        </p>
                      </button>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => applyLowerThirdPreset(preset.id, true)}
                          className="rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-indigo-500"
                        >
                          Tampil
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLowerThirdPreset(preset.id)}
                          aria-label={`Hapus preset ${preset.title}`}
                          className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Soundboard SFX + Timer/Clock/Ticker + Cue Stepper */}
        <div className="space-y-5 xl:col-span-5">
          {/* Live Soundboard SFX */}
          <div className="studio-card rounded-2xl border border-stone-200/85 p-5 dark:border-slate-800/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
                  <Zap className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                    Soundboard Efek Suara Live
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Jingle instan tanpa memotong musik latar
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Volume2 className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={sfxVolume}
                  onChange={(e) => setSfxVolume(Number(e.target.value))}
                  aria-label="Volume Soundboard SFX"
                  className="w-20"
                />
                <span className="font-mono-tabular w-8 text-right text-[11px] text-slate-500 dark:text-slate-400">
                  {Math.round(sfxVolume * 100)}%
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {SOUNDBOARD_PRESETS.map((pad) => {
                const isFiring = activePadId === pad.id;
                return (
                  <button
                    key={pad.id}
                    type="button"
                    onClick={() => handlePadTrigger(pad.id, pad.durationMs)}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition-all active:scale-[0.98] ${
                      isFiring
                        ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-500/25 dark:border-indigo-400 dark:bg-indigo-500/20'
                        : 'border-stone-200/90 bg-stone-50/75 hover:border-indigo-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/70 dark:hover:border-indigo-500/50 dark:hover:bg-slate-900'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {pad.label}
                      </span>
                      <span className="font-mono-tabular text-[10px] text-slate-400 dark:text-slate-500">
                        {pad.category}
                      </span>
                    </div>
                    <span className="mt-1 line-clamp-1 text-[10.5px] text-slate-500 dark:text-slate-400">
                      {pad.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Stage Timer, Clock & Ticker */}
          <div className="studio-card space-y-4 rounded-2xl border border-stone-200/85 p-5 dark:border-slate-800/80">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Timer, Jam & Running Text
                </h2>
              </div>
              <span className="font-mono-tabular text-base font-bold text-slate-900 dark:text-slate-50">
                {formatCountdown(stageOverlay.timerRemainingSec)}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  updateStageOverlay({
                    showTimer: true,
                    timerRunning: !stageOverlay.timerRunning,
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                {stageOverlay.timerRunning ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                {stageOverlay.timerRunning ? 'Jeda' : 'Mulai Timer'}
              </button>
              <button
                type="button"
                onClick={resetStageTimer}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
              {[5, 10, 15, 30].map((min) => (
                <button
                  key={min}
                  type="button"
                  onClick={() => setStageTimer(min * 60, stageOverlay.timerLabel, true)}
                  className="font-mono-tabular rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {min}m
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/60">
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <Timer className="h-3.5 w-3.5 text-indigo-500" />
                  Tampil Timer
                </span>
                <input
                  type="checkbox"
                  checked={stageOverlay.showTimer}
                  onChange={(e) => updateStageOverlay({ showTimer: e.target.checked })}
                  className="accent-indigo-600"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-900/60">
                <span className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
                  <Clock className="h-3.5 w-3.5 text-indigo-500" />
                  Tampil Jam
                </span>
                <input
                  type="checkbox"
                  checked={stageOverlay.showClock}
                  onChange={(e) => updateStageOverlay({ showClock: e.target.checked })}
                  className="accent-indigo-600"
                />
              </label>
            </div>

            <div className="space-y-2 border-t border-stone-200/75 pt-3 dark:border-slate-800/75">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200">
                  <MessageSquare className="h-3.5 w-3.5 text-indigo-500" />
                  Running Text Panggung
                </span>
                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={stageOverlay.showTicker}
                    onChange={(e) => updateStageOverlay({ showTicker: e.target.checked })}
                    className="accent-indigo-600"
                  />
                  Tampil
                </label>
              </div>
              <input
                type="text"
                value={stageOverlay.tickerText}
                onChange={(e) => updateStageOverlay({ tickerText: e.target.value })}
                placeholder="Ketik teks berjalan pengumuman acara..."
                className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Quick Rundown Cue Stepper */}
          <div className="studio-card rounded-2xl border border-stone-200/85 p-5 dark:border-slate-800/80">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ListChecks className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-50">
                  Navigasi Cue Rundown
                </h2>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={rundownCues.length === 0}
                  onClick={() => stepCue(-1)}
                  className="rounded-lg border border-stone-200 bg-white p-1.5 text-slate-700 hover:bg-stone-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  title="Cue Sebelumnya"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={rundownCues.length === 0}
                  onClick={() => stepCue(1)}
                  className="rounded-lg border border-stone-200 bg-white p-1.5 text-slate-700 hover:bg-stone-50 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  title="Cue Berikutnya"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {rundownCues.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                Belum ada rundown acara. Tambahkan sesi di menu Rundown & Cue.
              </p>
            ) : (
              <div className="mt-3 space-y-1.5">
                {activeCue && (
                  <p className="text-[11px] text-indigo-600 dark:text-indigo-400">
                    Sedang berjalan: {activeCue.startTime} · {activeCue.title}
                  </p>
                )}
                <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                  {rundownCues.map((cue, idx) => {
                    const isActive = cue.id === activeCueId;
                    return (
                      <button
                        key={cue.id}
                        type="button"
                        onClick={() =>
                          void launchRundownCue(cue.id, {
                            openPresentation: false,
                            startTimer: true,
                          })
                        }
                        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs ${
                          isActive
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-800 dark:border-indigo-500/70 dark:bg-indigo-500/15 dark:text-indigo-200'
                            : 'border-stone-200/80 bg-stone-50/70 text-slate-700 hover:bg-white dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200 dark:hover:bg-slate-900'
                        }`}
                      >
                        <span className="min-w-0 truncate">
                          <span className="font-mono-tabular mr-2 text-slate-400">
                            {String(idx + 1).padStart(2, '0')} · {cue.startTime}
                          </span>
                          <span className="font-medium">{cue.title}</span>
                        </span>
                        <span className="font-mono-tabular shrink-0 text-[11px] text-slate-500 dark:text-slate-400">
                          {cue.durationMin}m
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
