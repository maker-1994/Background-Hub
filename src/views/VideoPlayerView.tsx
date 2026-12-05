import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Film,
  FolderPlus,
  Maximize2,
  MonitorPlay,
  Pause,
  Play,
  Plus,
  Repeat,
  RotateCcw,
  RotateCw,
  Search,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Youtube,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { lookupYoutubeOembed } from '../services/driveClient';

declare global {
  interface Window {
    YT?: {
      Player: new (
        elementId: string | HTMLElement,
        options: {
          videoId?: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (ev: { target: YTPlayerInstance }) => void;
            onStateChange?: (ev: { data: number }) => void;
          };
        }
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  loadVideoById: (id: string) => void;
  destroy: () => void;
}

export function extractYoutubeVideoId(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    const host = parsed.hostname.toLowerCase();
    if (host === 'youtu.be') {
      const id = parsed.pathname.slice(1).split('/')[0];
      return id || null;
    }
    if (host.includes('youtube.com')) {
      if (parsed.searchParams.get('v')) return parsed.searchParams.get('v');
      const parts = parsed.pathname.split('/').filter(Boolean);
      if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') {
        return parts[1] || null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function formatDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const VideoPlayerView: React.FC = () => {
  const {
    videoItems,
    activeVideoId,
    setActiveVideoId,
    videoRepeat,
    setVideoRepeat,
    videoAutoplay,
    setVideoAutoplay,
    addVideoFromMedia,
    reorderVideo,
    renameVideoItem,
    removeVideoItem,
    uploadMediaFiles,
    mediaItems,
    resolveMediaUrl,
    youtubeItems,
    activeYoutubeId,
    setActiveYoutubeId,
    addYoutubeItem,
    updateYoutubeItem,
    deleteYoutubeItem,
    reorderYoutubeItem,
    setPresentationStageMode,
    setPresentationOpen,
    notify,
  } = useStudio();

  const [tab, setTab] = useState<'local' | 'youtube'>('local');
  const [showMediaPicker, setShowMediaPicker] = useState(false);

  // Local Video Player State
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const videoUploadRef = useRef<HTMLInputElement | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoVolume, setVideoVolume] = useState(0.85);
  const [videoMuted, setVideoMuted] = useState(false);
  const [videoRate, setVideoRate] = useState(1);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoSearch, setVideoSearch] = useState('');
  const [editingVideoId, setEditingVideoId] = useState<string | null>(null);
  const [editingVideoTitle, setEditingVideoTitle] = useState('');

  // YouTube State
  const [ytUrl, setYtUrl] = useState('');
  const [ytCategory, setYtCategory] = useState('Pembukaan');
  const [ytFilterCategory, setYtFilterCategory] = useState('Semua');
  const [ytLoading, setYtLoading] = useState(false);
  const [editingYtId, setEditingYtId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingCategory, setEditingCategory] = useState('Pembukaan');
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const ytLoadedIdRef = useRef<string | null>(null);

  const activeVideo = useMemo(
    () => videoItems.find((v) => v.id === activeVideoId) || videoItems[0] || null,
    [videoItems, activeVideoId]
  );

  const filteredLocalVideos = useMemo(() => {
    if (!videoSearch.trim()) return videoItems;
    const q = videoSearch.toLowerCase();
    return videoItems.filter(
      (v) => v.title.toLowerCase().includes(q) || v.fileName.toLowerCase().includes(q)
    );
  }, [videoItems, videoSearch]);

  const activeYoutube = useMemo(
    () => youtubeItems.find((y) => y.id === activeYoutubeId) || youtubeItems[0] || null,
    [youtubeItems, activeYoutubeId]
  );

  const ytStateRef = useRef({
    youtubeItems,
    activeYoutube,
    videoAutoplay,
    videoRepeat,
    setActiveYoutubeId,
  });
  ytStateRef.current = {
    youtubeItems,
    activeYoutube,
    videoAutoplay,
    videoRepeat,
    setActiveYoutubeId,
  };

  const mediaVideos = useMemo(
    () => mediaItems.filter((m) => m.category === 'Video' || m.mimeType.startsWith('video/')),
    [mediaItems]
  );

  useEffect(() => {
    let active = true;
    if (!activeVideo) {
      setVideoSrc(null);
      setVideoProgress(0);
      setVideoDuration(0);
      setVideoPlaying(false);
      return;
    }
    setVideoProgress(0);
    setVideoDuration(activeVideo.duration || 0);
    void resolveMediaUrl({ driveId: activeVideo.driveId, localId: activeVideo.localBlobId }).then(
      (url) => {
        if (active) setVideoSrc(url);
      }
    );
    return () => {
      active = false;
    };
  }, [activeVideo, resolveMediaUrl]);

  // Keep <video> element volume, mute, and playbackRate synced
  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;
    el.volume = videoMuted ? 0 : videoVolume;
    el.muted = videoMuted;
    el.playbackRate = videoRate;
  }, [videoSrc, videoVolume, videoMuted, videoRate]);

  const stepLocalVideo = (dir: -1 | 1) => {
    if (videoItems.length === 0) return;
    const idx = videoItems.findIndex((v) => v.id === activeVideo?.id);
    const currentIdx = idx === -1 ? 0 : idx;
    const nextIdx = (currentIdx + dir + videoItems.length) % videoItems.length;
    setActiveVideoId(videoItems[nextIdx].id);
  };

  const seekRelativeVideo = (deltaSec: number) => {
    const el = videoRef.current;
    if (!el) return;
    const target = Math.max(0, Math.min(el.duration || videoDuration || 0, el.currentTime + deltaSec));
    el.currentTime = target;
    setVideoProgress(target);
  };

  const stepYoutube = (dir: -1 | 1) => {
    if (youtubeItems.length === 0) return;
    const idx = youtubeItems.findIndex((y) => y.id === activeYoutube?.id);
    const currentIdx = idx === -1 ? 0 : idx;
    const nextIdx = (currentIdx + dir + youtubeItems.length) % youtubeItems.length;
    setActiveYoutubeId(youtubeItems[nextIdx].id);
  };

  const handleUploadVideos = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    await uploadMediaFiles(files, 'Video', 'VIDEOS');
    e.target.value = '';
  };

  // Official YouTube IFrame Player API Loader with ready-state guard
  useEffect(() => {
    if (tab !== 'youtube' || !activeYoutube) return;

    const initPlayer = () => {
      if (!window.YT || !window.YT.Player || !ytContainerRef.current) return;
      if (ytPlayerRef.current) {
        if (ytReadyRef.current && ytLoadedIdRef.current !== activeYoutube.videoId) {
          ytPlayerRef.current.loadVideoById(activeYoutube.videoId);
          ytLoadedIdRef.current = activeYoutube.videoId;
        }
        return;
      }

      ytReadyRef.current = false;
      const initialVideoId = activeYoutube.videoId;
      ytLoadedIdRef.current = initialVideoId;

      ytPlayerRef.current = new window.YT.Player(ytContainerRef.current, {
        videoId: initialVideoId,
        playerVars: { rel: 0, modestbranding: 1, playsinline: 1 },
        events: {
          onReady: (ev) => {
            ytReadyRef.current = true;
            const latestId = ytStateRef.current.activeYoutube?.videoId;
            if (latestId && latestId !== ytLoadedIdRef.current) {
              ev.target.loadVideoById(latestId);
              ytLoadedIdRef.current = latestId;
            }
          },
          onStateChange: (ev) => {
            const endedCode = window.YT?.PlayerState?.ENDED ?? 0;
            if (ev.data !== endedCode) return;
            const st = ytStateRef.current;
            if (st.youtubeItems.length === 0) return;
            if (st.youtubeItems.length === 1 && st.videoRepeat) {
              if (ytReadyRef.current && st.activeYoutube) {
                ytPlayerRef.current?.loadVideoById(st.activeYoutube.videoId);
              }
              return;
            }
            if (!st.videoAutoplay) return;
            const idx = st.youtubeItems.findIndex((y) => y.id === st.activeYoutube?.id);
            const next =
              st.youtubeItems[idx + 1] || (st.videoRepeat ? st.youtubeItems[0] : null);
            if (next) {
              st.setActiveYoutubeId(next.id);
            }
          },
        },
      });
    };

    if (window.YT && window.YT.Player) {
      initPlayer();
    } else {
      const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existing) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.body.appendChild(tag);
      }
      const prevReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initPlayer();
      };
    }
  }, [tab, activeYoutube]);

  useEffect(() => {
    return () => {
      ytReadyRef.current = false;
      ytLoadedIdRef.current = null;
      if (ytPlayerRef.current) {
        ytPlayerRef.current.destroy();
        ytPlayerRef.current = null;
      }
    };
  }, [tab]);

  const handleAddYoutube = async (e: React.FormEvent) => {
    e.preventDefault();
    const videoId = extractYoutubeVideoId(ytUrl);
    if (!videoId) {
      notify('URL YouTube tidak valid. Gunakan link youtube.com atau youtu.be.', 'error');
      return;
    }

    setYtLoading(true);
    try {
      const info = await lookupYoutubeOembed(ytUrl);
      addYoutubeItem({
        videoId,
        url: ytUrl.trim(),
        title: info.title || `Video YouTube (${videoId})`,
        thumbnail: info.thumbnail_url || `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        category: ytCategory,
      });
      setYtUrl('');
    } catch {
      addYoutubeItem({
        videoId,
        url: ytUrl.trim(),
        title: `Video YouTube (${videoId})`,
        thumbnail: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
        category: ytCategory,
      });
      setYtUrl('');
    } finally {
      setYtLoading(false);
    }
  };

  const ytCategories = useMemo(
    () => [
      'Semua',
      ...Array.from(
        new Set([
          'Pembukaan',
          'Musik',
          'Video Latar',
          'Hiburan',
          'Presentasi',
          ...youtubeItems.map((y) => y.category),
        ])
      ),
    ],
    [youtubeItems]
  );

  const filteredYoutube = useMemo(() => {
    if (ytFilterCategory === 'Semua') return youtubeItems;
    return youtubeItems.filter((y) => y.category === ytFilterCategory);
  }, [youtubeItems, ytFilterCategory]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Video & YouTube Player
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Putar video acara (MP4/WebM) maupun tautan resmi YouTube langsung ke layar presentasi.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-1">
          <button
            type="button"
            onClick={() => setTab('local')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'local'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            Video Player (MP4 / WebM)
          </button>
          <button
            type="button"
            onClick={() => setTab('youtube')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              tab === 'youtube'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Youtube className="h-3.5 w-3.5" />
            YouTube Embedded Player
          </button>
        </div>
      </div>

      {tab === 'local' ? (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Video Stage */}
          <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 xl:col-span-8">
            <div className="relative aspect-video overflow-hidden rounded-lg border border-slate-300 dark:border-slate-800 bg-black">
              {videoSrc ? (
                <video
                  ref={videoRef}
                  src={videoSrc}
                  loop={videoRepeat && videoItems.length <= 1}
                  autoPlay={videoAutoplay}
                  onLoadedMetadata={() => {
                    if (videoRef.current) {
                      videoRef.current.volume = videoMuted ? 0 : videoVolume;
                      videoRef.current.muted = videoMuted;
                      videoRef.current.playbackRate = videoRate;
                      setVideoDuration(videoRef.current.duration || 0);
                    }
                  }}
                  onPlay={() => setVideoPlaying(true)}
                  onPause={() => setVideoPlaying(false)}
                  onTimeUpdate={() => {
                    if (videoRef.current) {
                      setVideoProgress(videoRef.current.currentTime);
                      setVideoDuration(videoRef.current.duration || 0);
                    }
                  }}
                  onEnded={() => {
                    if (videoAutoplay && videoItems.length > 1) {
                      const idx = videoItems.findIndex((v) => v.id === activeVideo?.id);
                      const next = videoItems[idx + 1] || (videoRepeat ? videoItems[0] : null);
                      if (next) {
                        setActiveVideoId(next.id);
                        return;
                      }
                    }
                    setVideoPlaying(false);
                  }}
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-3 px-4 text-center text-slate-400">
                  <Film className="h-10 w-10 text-slate-500" />
                  <p className="text-xs">
                    Belum ada video dipilih. Unggah video MP4/WebM atau ambil dari Media Organizer.
                  </p>
                </div>
              )}
            </div>

            {activeVideo && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <p className="truncate font-semibold text-slate-900 dark:text-slate-100">
                  {activeVideo.title}
                </p>
                <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                  {activeVideo.fileName}
                </span>
              </div>
            )}

            {/* Video Transport */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-11 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                  {formatDuration(videoProgress)}
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, videoDuration)}
                  step={0.5}
                  value={videoProgress}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    if (videoRef.current) videoRef.current.currentTime = val;
                    setVideoProgress(val);
                  }}
                  className="flex-1 accent-indigo-500"
                />
                <span className="w-11 text-right font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                  {formatDuration(videoDuration)}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={videoItems.length < 2}
                    onClick={() => stepLocalVideo(-1)}
                    title="Video Sebelumnya"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={!videoSrc}
                    onClick={() => seekRelativeVideo(-10)}
                    title="Mundur 10 detik"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-2 text-[11px] font-mono-tabular text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    -10s
                  </button>
                  <button
                    type="button"
                    disabled={!videoSrc}
                    onClick={() => {
                      if (!videoRef.current) return;
                      if (videoPlaying) videoRef.current.pause();
                      else void videoRef.current.play();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-40"
                  >
                    {videoPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                    {videoPlaying ? 'Pause' : 'Putar'}
                  </button>
                  <button
                    type="button"
                    disabled={!videoSrc}
                    onClick={() => {
                      if (!videoRef.current) return;
                      videoRef.current.pause();
                      videoRef.current.currentTime = 0;
                      setVideoProgress(0);
                      setVideoPlaying(false);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Square className="h-3.5 w-3.5" />
                    Stop
                  </button>
                  <button
                    type="button"
                    disabled={!videoSrc}
                    onClick={() => seekRelativeVideo(10)}
                    title="Maju 10 detik"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2 py-2 text-[11px] font-mono-tabular text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    +10s
                    <RotateCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={videoItems.length < 2}
                    onClick={() => stepLocalVideo(1)}
                    title="Video Berikutnya"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setVideoRepeat(!videoRepeat)}
                    className={`rounded-lg border p-2 ${
                      videoRepeat
                        ? 'border-indigo-500 bg-indigo-600/15 text-indigo-600 dark:text-indigo-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                    }`}
                    title="Repeat / Loop"
                  >
                    <Repeat className="h-4 w-4" />
                  </button>
                  <div className="flex items-center gap-2 pl-1">
                    <button
                      type="button"
                      onClick={() => setVideoMuted(!videoMuted)}
                      title={videoMuted ? 'Bunyikan suara' : 'Bisukan suara'}
                      className="rounded p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      {videoMuted || videoVolume === 0 ? (
                        <VolumeX className="h-4 w-4 text-red-500 dark:text-red-400" />
                      ) : (
                        <Volume2 className="h-4 w-4" />
                      )}
                    </button>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={videoMuted ? 0 : videoVolume}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (videoMuted && v > 0) setVideoMuted(false);
                        setVideoVolume(v);
                        if (videoRef.current) videoRef.current.volume = v;
                      }}
                      className="w-20 accent-indigo-500"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={videoRate}
                    onChange={(e) => setVideoRate(Number(e.target.value))}
                    title="Kecepatan pemutaran"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1.5 text-xs font-mono-tabular text-slate-700 dark:text-slate-200"
                  >
                    <option value={0.5}>0.5x</option>
                    <option value={1}>1.0x</option>
                    <option value={1.25}>1.25x</option>
                    <option value={1.5}>1.5x</option>
                    <option value={2}>2.0x</option>
                  </select>
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={videoAutoplay}
                      onChange={(e) => setVideoAutoplay(e.target.checked)}
                      className="h-4 w-4 accent-indigo-600"
                    />
                    Autoplay
                  </label>
                  <button
                    type="button"
                    disabled={!videoSrc}
                    onClick={() => videoRef.current?.requestFullscreen?.()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <Maximize2 className="h-3.5 w-3.5" />
                    Fullscreen
                  </button>
                  <button
                    type="button"
                    disabled={!videoSrc}
                    onClick={() => {
                      setPresentationStageMode('video');
                      setPresentationOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/10 dark:bg-blue-600/20 px-3 py-2 text-xs font-medium text-blue-700 dark:text-blue-200 hover:bg-blue-600/20 dark:hover:bg-blue-600/30 disabled:opacity-40"
                  >
                    <MonitorPlay className="h-3.5 w-3.5" />
                    Layar Presentasi
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Video Playlist */}
          <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 xl:col-span-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Playlist Video ({videoItems.length})
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowMediaPicker(true)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Ambil dari Media Organizer"
                >
                  <FolderPlus className="h-4 w-4" />
                </button>
                <input
                  ref={videoUploadRef}
                  type="file"
                  accept="video/mp4,video/webm,video/*"
                  multiple
                  onChange={handleUploadVideos}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => videoUploadRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Unggah
                </button>
              </div>
            </div>

            {videoItems.length > 0 && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={videoSearch}
                  onChange={(e) => setVideoSearch(e.target.value)}
                  placeholder="Cari judul video..."
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
            )}

            {videoItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
                Belum ada video di playlist. Unggah file MP4/WebM Anda.
              </div>
            ) : filteredLocalVideos.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-800 p-6 text-center text-xs text-slate-500">
                Tidak ada video yang cocok dengan pencarian.
              </div>
            ) : (
              <div className="max-h-96 space-y-2 overflow-y-auto">
                {filteredLocalVideos.map((vid, idx) => (
                  <div
                    key={vid.id}
                    onClick={() => setActiveVideoId(vid.id)}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border p-2 transition-colors ${
                      activeVideo?.id === vid.id
                        ? 'border-indigo-500 bg-indigo-600/10 dark:bg-indigo-600/15'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <div className="h-12 w-20 shrink-0 overflow-hidden rounded bg-black">
                      {vid.thumbnailDataUrl ? (
                        <img
                          src={vid.thumbnailDataUrl}
                          alt={vid.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center">
                          <Film className="h-4 w-4 text-slate-500" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      {editingVideoId === vid.id ? (
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="text"
                            value={editingVideoTitle}
                            onChange={(e) => setEditingVideoTitle(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                renameVideoItem(vid.id, editingVideoTitle);
                                setEditingVideoId(null);
                              }
                            }}
                            className="min-w-0 flex-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-0.5 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              renameVideoItem(vid.id, editingVideoTitle);
                              setEditingVideoId(null);
                            }}
                            className="rounded bg-indigo-600 p-1 text-white"
                          >
                            <Check className="h-3 w-3" />
                          </button>
                        </div>
                      ) : (
                        <>
                          <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                            {vid.title}
                          </p>
                          <p className="truncate font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                            #{idx + 1} · {vid.duration ? formatDuration(vid.duration) : 'Video'}
                          </p>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVideoId(vid.id);
                          setEditingVideoTitle(vid.title);
                        }}
                        title="Ubah judul video"
                        className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderVideo(vid.id, 'up')}
                        className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderVideo(vid.id, 'down')}
                        className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeVideoItem(vid.id)}
                        className="rounded p-1 text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        /* YOUTUBE PLAYER TAB */
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 xl:col-span-7">
            <div
              key={tab}
              className="relative aspect-video overflow-hidden rounded-lg border border-slate-300 dark:border-slate-800 bg-black"
            >
              {activeYoutube ? (
                <div ref={ytContainerRef} className="h-full w-full" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center text-slate-400">
                  <Youtube className="h-10 w-10 text-red-500/70" />
                  <p className="text-xs">
                    Tempel tautan YouTube di sebelah kanan untuk memutar lewat Player Resmi.
                  </p>
                </div>
              )}
            </div>

            {activeYoutube && (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-indigo-600 dark:text-indigo-400">{activeYoutube.category}</p>
                  <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {activeYoutube.title}
                  </h3>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={youtubeItems.length < 2}
                    onClick={() => stepYoutube(-1)}
                    title="YouTube Sebelumnya"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <SkipBack className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => ytReadyRef.current && ytPlayerRef.current?.playVideo()}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                  >
                    <Play className="h-3.5 w-3.5" />
                    Play
                  </button>
                  <button
                    type="button"
                    onClick={() => ytReadyRef.current && ytPlayerRef.current?.pauseVideo()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <Pause className="h-3.5 w-3.5" />
                    Pause
                  </button>
                  <button
                    type="button"
                    disabled={youtubeItems.length < 2}
                    onClick={() => stepYoutube(1)}
                    title="YouTube Berikutnya"
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setVideoRepeat(!videoRepeat)}
                    title="Ulangi Daftar YouTube"
                    className={`rounded-lg border p-1.5 ${
                      videoRepeat
                        ? 'border-indigo-500 bg-indigo-600/15 text-indigo-600 dark:text-indigo-300'
                        : 'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" />
                  </button>
                  <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-700 dark:text-slate-300">
                    <input
                      type="checkbox"
                      checked={videoAutoplay}
                      onChange={(e) => setVideoAutoplay(e.target.checked)}
                      className="h-4 w-4 accent-indigo-600"
                    />
                    Autoplay
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setPresentationStageMode('youtube');
                      setPresentationOpen(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-blue-500/40 bg-blue-600/10 dark:bg-blue-600/20 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-200 hover:bg-blue-600/20 dark:hover:bg-blue-600/30"
                  >
                    <MonitorPlay className="h-3.5 w-3.5" />
                    Presentasi
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 xl:col-span-5">
            <form
              onSubmit={handleAddYoutube}
              className="space-y-3 border-b border-slate-200 dark:border-slate-800 pb-4"
            >
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Tambah Link YouTube Resmi
              </h3>
              <input
                type="url"
                required
                value={ytUrl}
                onChange={(e) => setYtUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              <div className="flex gap-2">
                <select
                  value={ytCategory}
                  onChange={(e) => setYtCategory(e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="Pembukaan">Pembukaan</option>
                  <option value="Musik">Musik</option>
                  <option value="Video Latar">Video Latar</option>
                  <option value="Hiburan">Hiburan</option>
                  <option value="Presentasi">Presentasi</option>
                </select>
                <button
                  type="submit"
                  disabled={ytLoading}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {ytLoading ? 'Memuat...' : 'Tambah'}
                </button>
              </div>
            </form>

            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Daftar Link YouTube ({filteredYoutube.length})
              </h4>
              <select
                value={ytFilterCategory}
                onChange={(e) => setYtFilterCategory(e.target.value)}
                className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs text-slate-800 dark:text-slate-200"
              >
                {ytCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-80 space-y-2 overflow-y-auto">
              {filteredYoutube.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Belum ada tautan YouTube tersimpan.
                </p>
              ) : (
                filteredYoutube.map((item) => (
                  <div
                    key={item.id}
                    onClick={() => setActiveYoutubeId(item.id)}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border p-2 ${
                      activeYoutube?.id === item.id
                        ? 'border-indigo-500 bg-indigo-600/10 dark:bg-indigo-600/15'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <img
                      src={item.thumbnail}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="h-12 w-20 shrink-0 rounded object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      {editingYtId === item.id ? (
                        <div className="flex flex-col gap-1" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="text"
                            value={editingTitle}
                            onChange={(e) => setEditingTitle(e.target.value)}
                            className="w-full rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-0.5 text-xs text-slate-900 dark:text-slate-100"
                          />
                          <div className="flex gap-1">
                            <select
                              value={editingCategory}
                              onChange={(e) => setEditingCategory(e.target.value)}
                              className="flex-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-900 dark:text-slate-100"
                            >
                              <option value="Pembukaan">Pembukaan</option>
                              <option value="Musik">Musik</option>
                              <option value="Video Latar">Video Latar</option>
                              <option value="Hiburan">Hiburan</option>
                              <option value="Presentasi">Presentasi</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                updateYoutubeItem(item.id, {
                                  title: editingTitle,
                                  category: editingCategory,
                                });
                                setEditingYtId(null);
                              }}
                              className="rounded bg-indigo-600 px-2 py-0.5 text-[11px] text-white"
                            >
                              OK
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.category}</p>
                        </>
                      )}
                    </div>
                    <div className="flex items-center gap-0.5" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingYtId(item.id);
                          setEditingTitle(item.title);
                          setEditingCategory(item.category);
                        }}
                        className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderYoutubeItem(item.id, 'up')}
                        className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                      >
                        <ArrowUp className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => reorderYoutubeItem(item.id, 'down')}
                        className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800"
                      >
                        <ArrowDown className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteYoutubeItem(item.id)}
                        className="rounded p-1 text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Media Organizer Video Picker Modal */}
      {showMediaPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-6 shadow-2xl">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Pilih Video dari Media Organizer
            </h3>
            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {mediaVideos.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Belum ada file video di Media Organizer.
                </p>
              ) : (
                mediaVideos.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3"
                  >
                    <span className="truncate text-xs text-slate-800 dark:text-slate-200">{m.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        addVideoFromMedia(m);
                        setShowMediaPicker(false);
                      }}
                      className="rounded bg-indigo-600 px-3 py-1 text-xs font-medium text-white hover:bg-indigo-500"
                    >
                      Tambahkan
                    </button>
                  </div>
                ))
              )}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setShowMediaPicker(false)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-1.5 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
