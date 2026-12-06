import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  Home,
  Maximize,
  Minimize,
  Sparkles,
  Square,
} from 'lucide-react';
import type { DesignProject } from '../types/studio';
import { DesignStage } from './DesignStage';

interface SharedStageViewProps {
  project: DesignProject;
  onImportAndEdit: (project: DesignProject) => void;
  onExitToStudio: () => void;
}

export const SharedStageView: React.FC<SharedStageViewProps> = ({
  project,
  onImportAndEdit,
  onExitToStudio,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const [liveProject, setLiveProject] = useState<DesignProject>(project);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [cleanScreen, setCleanScreen] = useState(false);
  const [blackout, setBlackout] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setLiveProject(project);
  }, [project]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      if (key === 'f') {
        if (document.fullscreenElement) {
          void document.exitFullscreen().catch(() => {});
        } else {
          containerRef.current?.requestFullscreen?.().catch(() => {});
        }
      } else if (key === 'h') {
        setCleanScreen((c) => !c);
      } else if (key === 'b') {
        setBlackout((b) => !b);
      } else if (key === 'a') {
        setLiveProject((prev) => ({
          ...prev,
          animation: { ...prev.animation, playing: !prev.animation.playing },
        }));
      } else if (e.key === 'Escape' && blackout) {
        setBlackout(false);
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    window.addEventListener('keydown', onKeyDown);

    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 4000);

    return () => {
      document.removeEventListener('fullscreenchange', onFullscreenChange);
      window.removeEventListener('keydown', onKeyDown);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, [blackout]);

  const handlePointerMove = () => {
    if (cleanScreen) return;
    setControlsVisible(true);
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => {
      setControlsVisible(false);
    }, 3500);
  };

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
      onMouseMove={handlePointerMove}
      onTouchStart={handlePointerMove}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black select-none"
    >
      <div
        className="flex items-center justify-center"
        style={{
          width: `min(100vw, calc(100vh * ${(liveProject.width || 1920) / (liveProject.height || 1080)}))`,
        }}
      >
        <DesignStage project={liveProject} className="w-full" />
      </div>

      {blackout && <div className="fixed inset-0 z-40 bg-black" />}

      {cleanScreen && (
        <button
          type="button"
          onClick={() => {
            setCleanScreen(false);
            setControlsVisible(true);
          }}
          title="Tampilkan kontrol (H)"
          className="fixed right-4 bottom-4 z-50 rounded-lg bg-black/55 p-2 text-slate-300 opacity-20 transition-opacity hover:opacity-100"
        >
          <Eye className="h-4 w-4" />
        </button>
      )}

      {!cleanScreen && controlsVisible && (
        <div className="fixed bottom-5 left-1/2 z-50 flex max-w-[94vw] -translate-x-1/2 flex-wrap items-center gap-2 rounded-2xl border border-white/15 bg-[#0d1117]/90 px-4 py-2.5 text-xs text-slate-100 shadow-2xl backdrop-blur-lg">
          <div className="mr-1 min-w-0 max-w-[200px] pr-2 sm:border-r sm:border-white/10">
            <p className="truncate font-display font-semibold text-white">{liveProject.name}</p>
            <p className="truncate text-[10px] text-slate-400">
              {liveProject.aspectRatio} · Mode Link Panggung
            </p>
          </div>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 font-medium text-white hover:bg-indigo-500"
            title="Layar Penuh (F)"
          >
            {isFullscreen ? <Minimize className="h-3.5 w-3.5" /> : <Maximize className="h-3.5 w-3.5" />}
            {isFullscreen ? 'Normal' : 'Layar Penuh'}
          </button>

          <button
            type="button"
            onClick={() =>
              setLiveProject((prev) => ({
                ...prev,
                animation: { ...prev.animation, playing: !prev.animation.playing },
              }))
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 hover:bg-white/10"
            title="Play / Jeda Animasi (A)"
          >
            <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
            {liveProject.animation.playing ? 'Jeda' : 'Animasi'}
          </button>

          <button
            type="button"
            onClick={() => setBlackout((b) => !b)}
            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 ${
              blackout
                ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                : 'border-white/15 bg-white/5 hover:bg-white/10'
            }`}
            title="Blackout Layar (B)"
          >
            <Square className="h-3 w-3 fill-current" />
            Blackout
          </button>

          <button
            type="button"
            onClick={() => setCleanScreen(true)}
            className="rounded-lg border border-white/15 bg-white/5 p-1.5 hover:bg-white/10"
            title="Sembunyikan kontrol (H)"
          >
            <EyeOff className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onImportAndEdit(liveProject)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 hover:bg-white/10"
          >
            <Download className="h-3.5 w-3.5" />
            Simpan & Edit
          </button>

          <button
            type="button"
            onClick={onExitToStudio}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
            title="Masuk ke EVENT STUDIO"
          >
            <Home className="h-3.5 w-3.5" />
            Studio
          </button>
        </div>
      )}
    </div>
  );
};
