import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Maximize,
  MessageSquare,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  SlidersHorizontal,
  Sparkles,
  Square,
  Timer,
  Volume2,
  VolumeX,
  X,
  Youtube,
  Zap,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { LowerThirdTheme, PresentationStageMode } from '../types/studio';
import { SOUNDBOARD_PRESETS } from '../utils/soundboard';
import { DesignStage } from './DesignStage';
import { MaterialStage } from './MaterialStage';

const LT_THEME_CLASSES: Record<LowerThirdTheme, { surface: string; bar: string; sub: string }> = {
  indigo: {
    surface: 'border-indigo-400/45 bg-slate-950/90 text-white',
    bar: 'bg-indigo-500',
    sub: 'text-indigo-200',
  },
  gold: {
    surface: 'border-amber-400/45 bg-[#17120c]/92 text-amber-50',
    bar: 'bg-amber-400',
    sub: 'text-amber-200/90',
  },
  emerald: {
    surface: 'border-emerald-400/40 bg-[#071915]/92 text-emerald-50',
    bar: 'bg-emerald-400',
    sub: 'text-emerald-200',
  },
  slate: {
    surface: 'border-white/25 bg-slate-900/92 text-white',
    bar: 'bg-slate-200',
    sub: 'text-slate-300',
  },
};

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

export const PresentationOverlay: React.FC = () => {
  const {
    presentationOpen,
    setPresentationOpen,
    presentationStageMode,
    setPresentationStageMode,
    projects,
    activeProject,
    setActiveProjectId,
    updateActiveProject,
    currentTrack,
    isPlayingAudio,
    toggleAudioPlay,
    nextTrack,
    prevTrack,
    volume,
    setVolume,
    muted,
    setMuted,
    musicPlaylists,
    activePlaylistId,
    setActivePlaylistId,
    videoItems,
    activeVideoId,
    setActiveVideoId,
    videoRepeat,
    videoAutoplay,
    resolveMediaUrl,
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
    applyLowerThirdPreset,
    triggerSoundEffect,
    settings,
  } = useStudio();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [cleanScreen, setCleanScreen] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [showOverlayPanel, setShowOverlayPanel] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [clockText, setClockText] = useState('');
  const hideTimerRef = useRef<number | null>(null);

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

  const switchStageMode = (mode: PresentationStageMode) => {
    setPresentationStageMode(mode);
    if ((mode === 'video' || mode === 'youtube') && settings.autoPauseMusicOnVideo && isPlayingAudio) {
      toggleAudioPlay();
    }
  };

  const stepPresentationDesign = (dir: -1 | 1) => {
    if (projects.length < 2) return;
    const idx = projects.findIndex((p) => p.id === activeProject.id);
    const cur = idx === -1 ? 0 : idx;
    const nextIdx = (cur + dir + projects.length) % projects.length;
    setActiveProjectId(projects[nextIdx].id);
  };

  const stepPresentationVideo = (dir: -1 | 1) => {
    if (videoItems.length === 0) return;
    const idx = videoItems.findIndex((v) => v.id === activeVideo?.id);
    const cur = idx === -1 ? 0 : idx;
    const nextIdx = (cur + dir + videoItems.length) % videoItems.length;
    setActiveVideoId(videoItems[nextIdx].id);
  };

  const stepPresentationYoutube = (dir: -1 | 1) => {
    if (youtubeItems.length === 0) return;
    const idx = youtubeItems.findIndex((y) => y.id === activeYoutube?.id);
    const cur = idx === -1 ? 0 : idx;
    const nextIdx = (cur + dir + youtubeItems.length) % youtubeItems.length;
    setActiveYoutubeId(youtubeItems[nextIdx].id);
  };

  const stepPresentationMaterial = (dir: -1 | 1) => {
    if (materialItems.length === 0) return;
    const idx = materialItems.findIndex((m) => m.id === activeMaterial?.id);
    const cur = idx === -1 ? 0 : idx;
    const nextIdx = (cur + dir + materialItems.length) % materialItems.length;
    setActiveMaterialId(materialItems[nextIdx].id);
  };

  const stepCue = (dir: -1 | 1) => {
    if (rundownCues.length === 0) return;
    const cur = activeCueIndex === -1 ? (dir === 1 ? -1 : 0) : activeCueIndex;
    const nextIdx = (cur + dir + rundownCues.length) % rundownCues.length;
    void launchRundownCue(rundownCues[nextIdx].id, { openPresentation: false, startTimer: true });
  };

  // Real-time stage clock
  useEffect(() => {
    if (!presentationOpen || !stageOverlay.showClock) return;
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        })
      );
    };
    updateClock();
    const id = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(id);
  }, [presentationOpen, stageOverlay.showClock]);

  useEffect(() => {
    if (!presentationOpen) return;
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const inFormField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
      if (e.key === 'Escape') {
        if (stageOverlay.screenBlank !== 'none') {
          updateStageOverlay({ screenBlank: 'none' });
        } else if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        } else {
          setPresentationOpen(false);
        }
      } else if (inFormField) {
        return;
      } else if (e.key.toLowerCase() === 'h') {
        setCleanScreen((c) => !c);
      } else if (e.key.toLowerCase() === 'b') {
        updateStageOverlay({ screenBlank: stageOverlay.screenBlank === 'black' ? 'none' : 'black' });
      } else if (e.key.toLowerCase() === 'w') {
        updateStageOverlay({ screenBlank: stageOverlay.screenBlank === 'white' ? 'none' : 'white' });
      } else if (e.key.toLowerCase() === 'f') {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        } else {
          containerRef.current?.requestFullscreen?.().catch(() => {});
        }
      } else if (e.key.toLowerCase() === 't') {
        updateStageOverlay({ showTimer: true, timerRunning: !stageOverlay.timerRunning });
      } else if (e.key === '[' || e.key === 'PageUp') {
        stepPresentationDesign(-1);
      } else if (e.key === ']' || e.key === 'PageDown') {
        stepPresentationDesign(1);
      } else if (e.key === ' ' && tag !== 'BUTTON') {
        e.preventDefault();
        toggleAudioPlay();
      } else if (e.key === 'ArrowRight') {
        nextTrack();
      } else if (e.key === 'ArrowLeft') {
        prevTrack();
      } else if (e.key.toLowerCase() === 'a') {
        updateActiveProject(
          (p) => ({
            ...p,
            animation: { ...p.animation, playing: !p.animation.playing },
          }),
          false
        );
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);

    containerRef.current?.requestFullscreen?.().catch(() => {});

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {});
      }
    };
  }, [
    presentationOpen,
    setPresentationOpen,
    toggleAudioPlay,
    nextTrack,
    prevTrack,
    updateActiveProject,
    stageOverlay.screenBlank,
    stageOverlay.timerRunning,
    updateStageOverlay,
    projects,
    activeProject.id,
  ]);

  useEffect(() => {
    let active = true;
    if (presentationStageMode === 'video' && activeVideo) {
      void resolveMediaUrl({ localId: activeVideo.localBlobId }).then(
        (url) => {
          if (active) setVideoSrc(url);
        }
      );
    } else if (presentationStageMode !== 'video') {
      setVideoSrc(null);
    }
    return () => {
      active = false;
    };
  }, [presentationStageMode, activeVideo, resolveMediaUrl]);

  const handleMouseMove = () => {
    if (cleanScreen) return;
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (settings.presenterAutoHideControls && !showOverlayPanel) {
      hideTimerRef.current = window.setTimeout(() => {
        setControlsVisible(false);
      }, (settings.presenterHideDelaySec || 4) * 1000);
    }
  };

  if (!presentationOpen) return null;

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => {});
    } else {
      containerRef.current?.requestFullscreen?.().catch(() => {});
    }
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black select-none"
    >
      {/* Main Presentation Stage */}
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden">
        {presentationStageMode === 'design' && (
          <div
            className="flex items-center justify-center"
            style={{
              width: `min(100vw, calc(100vh * ${(activeProject.width || 1920) / (activeProject.height || 1080)}))`,
            }}
          >
            <DesignStage project={activeProject} className="w-full" />
          </div>
        )}

        {presentationStageMode === 'video' && (
          <div className="flex h-full w-full items-center justify-center bg-black">
            {videoSrc ? (
              <video
                ref={videoRef}
                src={videoSrc}
                autoPlay
                controls={!cleanScreen}
                loop={videoRepeat && videoItems.length <= 1}
                onEnded={() => {
                  if (videoAutoplay && videoItems.length > 1) {
                    const idx = videoItems.findIndex((v) => v.id === activeVideo?.id);
                    const next = videoItems[idx + 1] || (videoRepeat ? videoItems[0] : null);
                    if (next) setActiveVideoId(next.id);
                  }
                }}
                className="h-full w-full object-contain"
              />
            ) : (
              <p className="text-sm text-slate-400">Tidak ada video lokal yang dipilih.</p>
            )}
          </div>
        )}

        {presentationStageMode === 'youtube' && (
          <div className="flex h-full w-full items-center justify-center bg-black">
            {activeYoutube ? (
              <iframe
                key={activeYoutube.videoId}
                title={activeYoutube.title}
                src={`https://www.youtube.com/embed/${activeYoutube.videoId}?autoplay=1&rel=0`}
                allow="autoplay; fullscreen; encrypted-media"
                allowFullScreen
                className="h-full w-full border-0"
              />
            ) : (
              <p className="text-sm text-slate-400">Belum ada tautan YouTube dipilih.</p>
            )}
          </div>
        )}

        {presentationStageMode === 'material' && (
          <div className="flex h-full w-full items-center justify-center bg-black">
            {activeMaterial ? (
              <MaterialStage
                material={activeMaterial}
                fullscreen
                cleanScreen={cleanScreen || !controlsVisible}
              />
            ) : (
              <p className="text-sm text-slate-400">
                Belum ada materi presentasi yang dipilih. Unggah file di menu Materi Presentasi.
              </p>
            )}
          </div>
        )}

        {/* LIVE STAGE OVERLAY: Digital Clock (Top Right) */}
        {stageOverlay.showClock && stageOverlay.screenBlank === 'none' && (
          <div className="pointer-events-none fixed top-5 right-6 z-30 rounded-xl border border-white/15 bg-black/55 px-4 py-2 text-right text-white shadow-xl backdrop-blur-md">
            <p className="font-mono-tabular text-xl font-semibold tracking-wider sm:text-2xl">
              {clockText}
            </p>
          </div>
        )}

        {/* LIVE STAGE OVERLAY: Countdown Timer (Corner or Center Focus) */}
        {stageOverlay.showTimer && stageOverlay.screenBlank === 'none' && (
          stageOverlay.timerMode === 'center' ? (
            <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center p-6">
              <div className="rounded-3xl border border-white/20 bg-black/65 px-10 py-8 text-center text-white shadow-2xl backdrop-blur-lg sm:px-16 sm:py-10">
                {stageOverlay.timerLabel && (
                  <p className="text-sm font-medium uppercase tracking-[0.22em] text-indigo-200 sm:text-base">
                    {stageOverlay.timerLabel}
                  </p>
                )}
                <p
                  className={`mt-2 font-mono-tabular text-6xl font-bold tracking-tight sm:text-8xl ${
                    stageOverlay.timerRemainingSec <= 60 && stageOverlay.timerRemainingSec > 0
                      ? 'text-amber-300'
                      : stageOverlay.timerRemainingSec === 0
                      ? 'text-red-400'
                      : 'text-white'
                  }`}
                >
                  {formatCountdown(stageOverlay.timerRemainingSec)}
                </p>
              </div>
            </div>
          ) : (
            <div className="pointer-events-none fixed top-5 left-6 z-30 rounded-xl border border-white/15 bg-black/55 px-4 py-2.5 text-white shadow-xl backdrop-blur-md">
              {stageOverlay.timerLabel && (
                <p className="max-w-[260px] truncate text-[11px] uppercase tracking-wider text-indigo-200">
                  {stageOverlay.timerLabel}
                </p>
              )}
              <p
                className={`font-mono-tabular text-2xl font-bold leading-tight sm:text-3xl ${
                  stageOverlay.timerRemainingSec <= 60 && stageOverlay.timerRemainingSec > 0
                    ? 'text-amber-300'
                    : stageOverlay.timerRemainingSec === 0
                    ? 'text-red-400'
                    : 'text-white'
                }`}
              >
                {formatCountdown(stageOverlay.timerRemainingSec)}
              </p>
            </div>
          )
        )}

        {/* LIVE STAGE OVERLAY: Lower Third Speaker / Session Banner */}
        {stageOverlay.lowerThird?.visible &&
          (stageOverlay.lowerThird.title.trim() || stageOverlay.lowerThird.subtitle.trim()) &&
          stageOverlay.screenBlank === 'none' && (() => {
            const lt = stageOverlay.lowerThird;
            const style = LT_THEME_CLASSES[lt.theme] || LT_THEME_CLASSES.indigo;
            return (
              <div
                className={`pointer-events-none fixed z-30 max-w-[88vw] ${
                  stageOverlay.showTicker ? 'bottom-14' : 'bottom-7'
                } ${
                  lt.position === 'center' ? 'left-1/2 -translate-x-1/2' : 'left-6 sm:left-10'
                }`}
              >
                <div
                  className={`stage-lower-third-enter flex items-stretch overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-lg ${style.surface}`}
                >
                  <div className={`w-2 shrink-0 ${style.bar}`} />
                  <div className="px-5 py-3">
                    {lt.title.trim() && (
                      <p className="font-display text-lg font-bold leading-snug sm:text-2xl">
                        {lt.title}
                      </p>
                    )}
                    {lt.subtitle.trim() && (
                      <p className={`mt-0.5 text-xs font-medium sm:text-sm ${style.sub}`}>
                        {lt.subtitle}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

        {/* LIVE STAGE OVERLAY: Running Text Ticker */}
        {stageOverlay.showTicker && stageOverlay.tickerText.trim() && stageOverlay.screenBlank === 'none' && (
          <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 overflow-hidden border-t border-white/15 bg-black/75 py-2.5 text-white backdrop-blur-md">
            <div
              className="stage-ticker-track text-sm font-medium tracking-wide sm:text-base"
              style={{ animationDuration: `${Math.max(10, stageOverlay.tickerSpeedSec || 28)}s` }}
            >
              {stageOverlay.tickerText}
            </div>
          </div>
        )}

        {/* Screen Blanker (Blackout / Whiteout) */}
        {stageOverlay.screenBlank !== 'none' && (
          <div
            className={`fixed inset-0 z-40 transition-opacity duration-200 ${
              stageOverlay.screenBlank === 'black' ? 'bg-black' : 'bg-white'
            }`}
          />
        )}
      </div>

      {/* Subtle corner trigger when Clean Screen is active */}
      {cleanScreen && (
        <button
          type="button"
          onClick={() => {
            setCleanScreen(false);
            setControlsVisible(true);
          }}
          title="Tampilkan Kontrol Presenter (H)"
          className="fixed bottom-4 right-4 z-50 rounded-lg bg-black/50 p-2 text-slate-300 opacity-20 transition-opacity hover:opacity-100"
        >
          <Eye className="h-4 w-4" />
        </button>
      )}

      {/* Expandable Live Overlay & Cue Panel */}
      {!cleanScreen && controlsVisible && showOverlayPanel && (
        <div className="fixed bottom-24 left-1/2 z-50 w-[95vw] max-w-4xl -translate-x-1/2 rounded-2xl border border-slate-700/80 bg-[#0b1120]/95 p-4 text-slate-100 shadow-2xl backdrop-blur-lg">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* Rundown Cue Switcher */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                <ListChecks className="h-3.5 w-3.5" />
                Navigasi Rundown Cue
              </div>
              {rundownCues.length === 0 ? (
                <p className="text-[11px] text-slate-400">Belum ada sesi rundown.</p>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => stepCue(-1)}
                    className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 hover:bg-slate-800"
                    title="Cue Sebelumnya"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <select
                    value={activeCueId || ''}
                    onChange={(e) => {
                      if (e.target.value) {
                        void launchRundownCue(e.target.value, { openPresentation: false, startTimer: true });
                      }
                    }}
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                  >
                    <option value="">-- Pilih Sesi --</option>
                    {rundownCues.map((c, i) => (
                      <option key={c.id} value={c.id}>
                        {i + 1}. {c.startTime} · {c.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => stepCue(1)}
                    className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 hover:bg-slate-800"
                    title="Cue Berikutnya"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    updateStageOverlay({
                      screenBlank: stageOverlay.screenBlank === 'black' ? 'none' : 'black',
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                    stageOverlay.screenBlank === 'black'
                      ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                      : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Square className="h-3 w-3 fill-current" />
                  Blackout (B)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateStageOverlay({
                      screenBlank: stageOverlay.screenBlank === 'white' ? 'none' : 'white',
                    })
                  }
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-medium ${
                    stageOverlay.screenBlank === 'white'
                      ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                      : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Square className="h-3 w-3" />
                  Whiteout (W)
                </button>
              </div>
            </div>

            {/* Countdown Timer & Clock */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-300">
                <span className="inline-flex items-center gap-1.5">
                  <Timer className="h-3.5 w-3.5" />
                  Timer ({formatCountdown(stageOverlay.timerRemainingSec)})
                </span>
                <div className="flex items-center gap-2 font-normal text-slate-300">
                  <label className="flex cursor-pointer items-center gap-1 text-[11px]">
                    <input
                      type="checkbox"
                      checked={stageOverlay.showTimer}
                      onChange={(e) => updateStageOverlay({ showTimer: e.target.checked })}
                      className="accent-indigo-500"
                    />
                    Timer
                  </label>
                  <label className="flex cursor-pointer items-center gap-1 text-[11px]">
                    <input
                      type="checkbox"
                      checked={stageOverlay.showClock}
                      onChange={(e) => updateStageOverlay({ showClock: e.target.checked })}
                      className="accent-indigo-500"
                    />
                    <Clock className="h-3 w-3" />
                    Jam
                  </label>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateStageOverlay({ showTimer: true, timerRunning: !stageOverlay.timerRunning })
                  }
                  className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500"
                >
                  {stageOverlay.timerRunning ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  {stageOverlay.timerRunning ? 'Jeda' : 'Mulai'}
                </button>
                <button
                  type="button"
                  onClick={resetStageTimer}
                  className="rounded-md border border-slate-700 bg-slate-900 p-1 text-slate-200 hover:bg-slate-800"
                  title="Reset Timer"
                >
                  <RotateCcw className="h-3 w-3" />
                </button>
                {[5, 10, 15, 30].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setStageTimer(m * 60, undefined, true)}
                    className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-800"
                  >
                    {m}m
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    updateStageOverlay({
                      timerMode: stageOverlay.timerMode === 'corner' ? 'center' : 'corner',
                    })
                  }
                  className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-800"
                >
                  {stageOverlay.timerMode === 'corner' ? 'Sudut' : 'Tengah'}
                </button>
              </div>
            </div>

            {/* Live Running Text */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-300">
                <span className="inline-flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Running Text
                </span>
                <label className="flex cursor-pointer items-center gap-1 text-[11px] font-normal text-slate-300">
                  <input
                    type="checkbox"
                    checked={stageOverlay.showTicker}
                    onChange={(e) => updateStageOverlay({ showTicker: e.target.checked })}
                    className="accent-indigo-500"
                  />
                  Tampil
                </label>
              </div>
              <input
                type="text"
                value={stageOverlay.tickerText}
                onChange={(e) => updateStageOverlay({ tickerText: e.target.value })}
                placeholder="Ketik pengumuman panggung..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 focus:border-indigo-500 focus:outline-none"
              />
              <p className="text-[10px] text-slate-400">
                Shortcut: B Blackout · W Whiteout · T Timer · H Bersih · [ ] Ganti Desain · F Fullscreen
              </p>
            </div>
          </div>

          {/* Lower Third & Quick Soundboard Strip */}
          <div className="mt-3 grid grid-cols-1 gap-3 border-t border-slate-800 pt-3 md:grid-cols-2">
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-indigo-300">
                <input
                  type="checkbox"
                  checked={Boolean(stageOverlay.lowerThird?.visible)}
                  onChange={(e) =>
                    updateStageOverlay({
                      lowerThird: { ...stageOverlay.lowerThird, visible: e.target.checked },
                    })
                  }
                  className="accent-indigo-500"
                />
                Lower Third:
              </label>
              <input
                type="text"
                value={stageOverlay.lowerThird?.title || ''}
                onChange={(e) =>
                  updateStageOverlay({
                    lowerThird: { ...stageOverlay.lowerThird, title: e.target.value },
                  })
                }
                placeholder="Nama pembicara..."
                className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1 text-xs text-slate-100"
              />
              {lowerThirdPresets.length > 0 && (
                <select
                  value=""
                  onChange={(e) => {
                    if (e.target.value) applyLowerThirdPreset(e.target.value, true);
                  }}
                  className="max-w-[140px] rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-200"
                >
                  <option value="">Preset...</option>
                  {lowerThirdPresets.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300">
                <Zap className="h-3.5 w-3.5" />
                SFX:
              </span>
              {SOUNDBOARD_PRESETS.slice(0, 5).map((pad) => (
                <button
                  key={pad.id}
                  type="button"
                  onClick={() => triggerSoundEffect(pad.id)}
                  className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] text-slate-200 hover:border-indigo-500 hover:bg-slate-800"
                >
                  {pad.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Presenter Control Dock */}
      {!cleanScreen && controlsVisible && (
        <div
          className={`fixed left-1/2 z-50 flex w-[95vw] max-w-6xl -translate-x-1/2 flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-700/80 bg-[#0b1120]/90 px-4 py-2.5 text-slate-100 shadow-2xl backdrop-blur-md ${
            stageOverlay.showTicker && stageOverlay.screenBlank === 'none' ? 'bottom-12' : 'bottom-5'
          }`}
        >
          {/* Stage Mode & Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5">
              <button
                type="button"
                onClick={() => switchStageMode('design')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                  presentationStageMode === 'design' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                Desain
              </button>
              <button
                type="button"
                onClick={() => switchStageMode('video')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                  presentationStageMode === 'video' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                }`}
              >
                <Film className="h-3.5 w-3.5" />
                Video
              </button>
              <button
                type="button"
                onClick={() => switchStageMode('youtube')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                  presentationStageMode === 'youtube' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                }`}
              >
                <Youtube className="h-3.5 w-3.5" />
                YouTube
              </button>
              <button
                type="button"
                onClick={() => switchStageMode('material')}
                className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${
                  presentationStageMode === 'material' ? 'bg-indigo-600 text-white' : 'text-slate-400'
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                Materi
              </button>
            </div>

            {presentationStageMode === 'design' && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={projects.length < 2}
                  onClick={() => stepPresentationDesign(-1)}
                  title="Desain Sebelumnya ([)"
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <select
                  value={activeProject.id}
                  onChange={(e) => setActiveProjectId(e.target.value)}
                  className="max-w-[165px] rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={projects.length < 2}
                  onClick={() => stepPresentationDesign(1)}
                  title="Desain Berikutnya (])"
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    updateActiveProject(
                      (p) => ({
                        ...p,
                        animation: { ...p.animation, playing: !p.animation.playing },
                      }),
                      false
                    )
                  }
                  title="Play / Pause Animasi (A)"
                  className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-800"
                >
                  <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                  {activeProject.animation.playing ? 'Jeda' : 'Animasi'}
                </button>
              </div>
            )}

            {presentationStageMode === 'video' && videoItems.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={videoItems.length < 2}
                  onClick={() => stepPresentationVideo(-1)}
                  title="Video Sebelumnya"
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <select
                  value={activeVideo?.id || ''}
                  onChange={(e) => setActiveVideoId(e.target.value)}
                  className="max-w-[165px] rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                >
                  {videoItems.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={videoItems.length < 2}
                  onClick={() => stepPresentationVideo(1)}
                  title="Video Berikutnya"
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {presentationStageMode === 'youtube' && youtubeItems.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={youtubeItems.length < 2}
                  onClick={() => stepPresentationYoutube(-1)}
                  title="YouTube Sebelumnya"
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                >
                  <SkipBack className="h-3.5 w-3.5" />
                </button>
                <select
                  value={activeYoutube?.id || ''}
                  onChange={(e) => setActiveYoutubeId(e.target.value)}
                  className="max-w-[165px] rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                >
                  {youtubeItems.map((y) => (
                    <option key={y.id} value={y.id}>
                      {y.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={youtubeItems.length < 2}
                  onClick={() => stepPresentationYoutube(1)}
                  title="YouTube Berikutnya"
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                >
                  <SkipForward className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {presentationStageMode === 'material' && materialItems.length > 0 && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={materialItems.length < 2}
                  onClick={() => stepPresentationMaterial(-1)}
                  title="Materi Sebelumnya"
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <select
                  value={activeMaterial?.id || ''}
                  onChange={(e) => setActiveMaterialId(e.target.value)}
                  className="max-w-[175px] rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
                >
                  {materialItems.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={materialItems.length < 2}
                  onClick={() => stepPresentationMaterial(1)}
                  title="Materi Berikutnya"
                  className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Music Controls Inside Presentation */}
          <div className="flex flex-wrap items-center gap-1.5 border-slate-800 md:border-l md:pl-3">
            <select
              value={activePlaylistId}
              onChange={(e) => setActivePlaylistId(e.target.value)}
              className="max-w-[130px] rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
            >
              {musicPlaylists.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={prevTrack}
              className="rounded p-1.5 text-slate-300 hover:bg-slate-800"
              title="Lagu Sebelumnya"
            >
              <SkipBack className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={toggleAudioPlay}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-500"
              title={currentTrack ? currentTrack.title : 'Putar Musik'}
            >
              {isPlayingAudio ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={nextTrack}
              className="rounded p-1.5 text-slate-300 hover:bg-slate-800"
              title="Lagu Berikutnya"
            >
              <SkipForward className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMuted(!muted)}
              className="rounded p-1 text-slate-300 hover:bg-slate-800"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-red-400" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={muted ? 0 : volume}
              onChange={(e) => {
                if (muted) setMuted(false);
                setVolume(Number(e.target.value));
              }}
              className="w-14 accent-indigo-500"
            />
          </div>

          {/* Live Overlay, Blackout, Screen & Exit Controls */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowOverlayPanel((s) => !s)}
              title="Kontrol Timer, Jam, Running Text, Rundown & Blackout"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
                showOverlayPanel || stageOverlay.showTimer || stageOverlay.showTicker || stageOverlay.showClock
                  ? 'border-indigo-500 bg-indigo-600/25 text-indigo-200'
                  : 'border-slate-700 bg-slate-900 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Stage
            </button>
            <button
              type="button"
              onClick={() => setCleanScreen(true)}
              title="Mode Layar Bersih (H)"
              className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800"
            >
              <EyeOff className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={toggleFullscreen}
              className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-200 hover:bg-slate-800"
              title="Toggle Fullscreen (F)"
            >
              {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                updateStageOverlay({ screenBlank: 'none' });
                setPresentationOpen(false);
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-red-600/80 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-red-600"
            >
              <X className="h-3.5 w-3.5" />
              Keluar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
