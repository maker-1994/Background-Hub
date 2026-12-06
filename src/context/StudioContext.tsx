import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  CATEGORY_SUBCATEGORIES,
  TEMPLATE_LIBRARY,
  createProjectFromTemplate,
} from '../data/templates';
import {
  createDriveSubfolder,
  deleteDriveFile,
  fetchDriveFileBlob,
  fetchDriveQuota,
  initDriveStructure,
  listDriveFiles,
  saveSheetTab,
  syncSheetsMetadata,
  updateDriveFile,
  updateDriveFileContent,
  uploadFileToDrive,
} from '../services/driveClient';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logoutGoogle,
} from '../services/firebaseAuth';
import {
  deleteBlobFromIndexedDb,
  getBlobFromIndexedDb,
  saveBlobToIndexedDb,
} from '../services/localMediaDb';
import {
  importDesignPackageFile,
  persistInlineImagesToIndexedDb,
  sanitizeSharedProject,
} from '../utils/shareLink';
import type {
  AudioTrack,
  CustomFolder,
  DesignCategoryGroup,
  DesignProject,
  DriveConnectionState,
  DriveFolderKey,
  MaterialItem,
  MediaCategory,
  MediaItem,
  MenuKey,
  MusicCategory,
  MusicPlaylist,
  PresentationStageMode,
  RepeatMode,
  RundownCue,
  StageOverlayState,
  StudioSettings,
  VideoItem,
  YouTubeItem,
} from '../types/studio';
import { generateStudioAmbientWavBlob } from '../utils/audioSynth';
import { buildMaterialEmbedUrl, detectMaterialKind } from '../utils/documentParser';

export interface ToastMessage {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error';
}

export interface ConfirmRequest {
  title: string;
  message: string;
  confirmLabel?: string;
  dangerous?: boolean;
  onConfirm: () => Promise<void> | void;
}

const STORAGE_KEYS = {
  PROJECTS: 'event_studio_projects_v1',
  ACTIVE_PROJECT: 'event_studio_active_project_v1',
  MEDIA: 'event_studio_media_v1',
  FOLDERS: 'event_studio_folders_v1',
  TRACKS: 'event_studio_tracks_v1',
  PLAYLISTS: 'event_studio_playlists_v1',
  VIDEOS: 'event_studio_videos_v1',
  YOUTUBE: 'event_studio_youtube_v1',
  MATERIALS: 'event_studio_materials_v1',
  SETTINGS: 'event_studio_settings_v1',
  RUNDOWN: 'event_studio_rundown_v1',
  STAGE_OVERLAY: 'event_studio_stage_overlay_v1',
};

const DEFAULT_SETTINGS: StudioSettings = {
  theme: 'dark',
  storageMode: 'local',
  defaultAspectRatio: '16:9',
  autoSave: true,
  autoSyncDrive: false,
  presenterAutoHideControls: true,
  presenterHideDelaySec: 4,
  autoPauseMusicOnVideo: true,
};

const DEFAULT_STAGE_OVERLAY: StageOverlayState = {
  showClock: false,
  showTimer: false,
  timerMode: 'corner',
  timerLabel: 'Menuju Acara Dimulai',
  timerDurationSec: 600,
  timerRemainingSec: 600,
  timerRunning: false,
  showTicker: false,
  tickerText: 'Selamat datang di acara kami · Harap menonaktifkan nada dering ponsel selama sesi berlangsung.',
  tickerSpeedSec: 28,
  screenBlank: 'none',
};

const DEFAULT_RUNDOWN_CUES: RundownCue[] = [
  {
    id: 'cue-1',
    title: 'Registrasi & Penyambutan Tamu',
    startTime: '08:00',
    durationMin: 30,
    speaker: 'Tim Registrasi & MC',
    notes: 'Tampilkan latar pembukaan dengan musik penyambutan pelan serta hitung mundur 15 menit terakhir.',
    stageMode: 'design',
    trackId: 'track-builtin-ambient',
    tickerText: 'Selamat datang · Silakan melakukan registrasi ulang di meja panitia sebelum memasuki aula utama.',
    completed: false,
  },
  {
    id: 'cue-2',
    title: 'Pembukaan & Sambutan Utama',
    startTime: '08:30',
    durationMin: 20,
    speaker: 'MC & Ketua Panitia',
    notes: 'Fade out musik saat MC mulai berbicara. Siapkan mikrofon cadangan di podium.',
    stageMode: 'design',
    trackId: 'track-builtin-opening',
    completed: false,
  },
  {
    id: 'cue-3',
    title: 'Sesi Materi Utama / Keynote',
    startTime: '08:50',
    durationMin: 45,
    speaker: 'Narasumber Utama',
    notes: 'Nyalakan timer sudut 45 menit untuk pengingat waktu pembicara.',
    stageMode: 'design',
    trackId: 'track-builtin-formal',
    completed: false,
  },
  {
    id: 'cue-4',
    title: 'Sesi Tanya Jawab & Penutupan',
    startTime: '09:35',
    durationMin: 25,
    speaker: 'Moderator & Panitia',
    notes: 'Putar kembali musik penutup saat foto bersama dan pembagian sertifikat.',
    stageMode: 'design',
    trackId: 'track-builtin-opening',
    tickerText: 'Terima kasih atas partisipasi Anda · Link e-sertifikat tersedia di meja informasi.',
    completed: false,
  },
];

const DEFAULT_BUILT_IN_TRACKS: AudioTrack[] = [
  {
    id: 'track-builtin-opening',
    title: 'Simfoni Pembukaan Hangat (Bawaan Studio)',
    fileName: 'studio-opening-pad.wav',
    category: 'Musik pembukaan acara',
    duration: 18,
    builtInPreset: 'opening',
  },
  {
    id: 'track-builtin-formal',
    title: 'Instrumental Resepsi & Formal (Bawaan Studio)',
    fileName: 'studio-formal-ambient.wav',
    category: 'Musik formal',
    duration: 18,
    builtInPreset: 'formal',
  },
  {
    id: 'track-builtin-ambient',
    title: 'Penyambutan Tamu Santai (Bawaan Studio)',
    fileName: 'studio-welcome-bed.wav',
    category: 'Musik penyambutan tamu',
    duration: 18,
    builtInPreset: 'ambient',
  },
];

const DEFAULT_PLAYLISTS: MusicPlaylist[] = [
  {
    id: 'pl-opening',
    name: 'Pembukaan & Penyambutan Acara',
    category: 'Musik pembukaan acara',
    trackIds: ['track-builtin-opening', 'track-builtin-ambient'],
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'pl-formal',
    name: 'Sesi Formal & Seremonial',
    category: 'Musik formal',
    trackIds: ['track-builtin-formal'],
    updatedAt: new Date().toISOString(),
  },
];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapCategoryToDriveFolder(category: MediaCategory): DriveFolderKey {
  switch (category) {
    case 'Background':
      return 'BACKGROUNDS';
    case 'Ornamen':
      return 'ORNAMENTS';
    case 'Animasi':
      return 'ANIMATIONS';
    case 'Musik':
      return 'MUSIC';
    case 'Video':
      return 'VIDEOS';
    case 'Logo':
      return 'LOGOS';
    case 'Gambar':
    case 'Dokumen':
    case 'File lainnya':
    default:
      return 'IMAGES';
  }
}

export function detectMediaCategory(file: File): MediaCategory {
  const lower = file.name.toLowerCase();
  if (file.type.startsWith('audio/')) return 'Musik';
  if (file.type.startsWith('video/')) return 'Video';
  if (file.type.startsWith('image/')) {
    if (lower.includes('logo')) return 'Logo';
    return 'Gambar';
  }
  if (
    file.type.includes('pdf') ||
    file.type.includes('document') ||
    file.type.includes('spreadsheet') ||
    file.type.includes('presentation') ||
    file.type.includes('msword') ||
    file.type.includes('ms-excel') ||
    file.type.includes('ms-powerpoint') ||
    file.type === 'text/csv' ||
    file.type.startsWith('text/') ||
    /\.(pdf|docx?|xlsx?|csv|ods|pptx?|odp|rtf|odt|txt|md)$/i.test(lower)
  ) {
    return 'Dokumen';
  }
  return 'File lainnya';
}

async function generateVideoThumbnail(blob: Blob): Promise<{ thumbnailDataUrl?: string; duration: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    const cleanup = () => {
      URL.revokeObjectURL(url);
      video.remove();
    };

    video.onloadeddata = () => {
      const duration = Number.isFinite(video.duration) ? Math.round(video.duration) : 0;
      video.currentTime = Math.min(1, duration / 3 || 0);
      video.onseeked = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 320;
          canvas.height = 180;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
            cleanup();
            resolve({ thumbnailDataUrl: dataUrl, duration });
            return;
          }
        } catch {
          // ignore
        }
        cleanup();
        resolve({ duration });
      };
    };
    video.onerror = () => {
      cleanup();
      resolve({ duration: 0 });
    };
    video.src = url;
  });
}

async function getAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio();
    audio.onloadedmetadata = () => {
      const dur = Number.isFinite(audio.duration) ? Math.round(audio.duration) : 0;
      URL.revokeObjectURL(url);
      resolve(dur);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(0);
    };
    audio.src = url;
  });
}

interface StudioContextValue {
  activeMenu: MenuKey;
  setActiveMenu: (menu: MenuKey) => void;
  presentationOpen: boolean;
  setPresentationOpen: (open: boolean) => void;
  presentationStageMode: PresentationStageMode;
  setPresentationStageMode: (mode: PresentationStageMode) => void;

  // Projects
  projects: DesignProject[];
  activeProjectId: string;
  activeProject: DesignProject;
  setActiveProjectId: (id: string) => void;
  updateActiveProject: (updater: (prev: DesignProject) => DesignProject, pushHistory?: boolean) => void;
  pushUndoSnapshot: () => void;
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  createNewProject: (opts: { name: string; category: DesignCategoryGroup; subCategory: string }) => DesignProject;
  duplicateActiveProject: () => DesignProject;
  loadTemplateIntoNewProject: (templateId: string) => DesignProject;
  importProjectJson: (jsonText: string) => DesignProject | null;
  importSharedProject: (
    project: DesignProject,
    opts?: { nameSuffix?: string; silent?: boolean }
  ) => Promise<DesignProject>;
  importProjectPackage: (file: File) => Promise<DesignProject | null>;
  saveActiveProject: (alsoUploadToDrive?: boolean) => Promise<void>;
  deleteProject: (id: string) => void;

  // Media & File Manager
  mediaItems: MediaItem[];
  customFolders: CustomFolder[];
  uploadMediaFiles: (
    files: File[],
    categoryOverride?: MediaCategory,
    folderOverride?: DriveFolderKey,
    customFolderName?: string
  ) => Promise<MediaItem[]>;
  saveBlobAsset: (blob: Blob, name: string, category: MediaCategory, folderKey: DriveFolderKey) => Promise<MediaItem>;
  renameMediaItem: (id: string, newName: string) => Promise<void>;
  moveMediaItem: (id: string, targetFolderKey: DriveFolderKey, customFolderName?: string) => Promise<void>;
  deleteMediaItem: (id: string) => Promise<void>;
  createCustomFolder: (name: string, parentKey: DriveFolderKey) => Promise<void>;
  resolveMediaUrl: (opts: { url?: string; driveId?: string; localId?: string }) => Promise<string | null>;
  resolveMediaBlob: (opts: { driveId?: string; localId?: string }) => Promise<Blob | null>;

  // Music Player
  audioTracks: AudioTrack[];
  musicPlaylists: MusicPlaylist[];
  activePlaylistId: string;
  setActivePlaylistId: (id: string) => void;
  currentTrackId: string | null;
  currentTrack: AudioTrack | null;
  isPlayingAudio: boolean;
  audioTime: number;
  audioDuration: number;
  volume: number;
  setVolume: (v: number) => void;
  muted: boolean;
  setMuted: (m: boolean) => void;
  repeatMode: RepeatMode;
  setRepeatMode: (m: RepeatMode) => void;
  shuffle: boolean;
  setShuffle: (s: boolean) => void;
  autoplayAudio: boolean;
  setAutoplayAudio: (a: boolean) => void;
  fadeInSec: number;
  setFadeInSec: (s: number) => void;
  fadeOutSec: number;
  setFadeOutSec: (s: number) => void;
  crossfadeSec: number;
  setCrossfadeSec: (s: number) => void;
  queueTrackIds: string[];
  addToQueue: (trackId: string) => void;
  removeFromQueue: (index: number) => void;
  clearQueue: () => void;
  playTrack: (trackId: string) => Promise<void>;
  toggleAudioPlay: () => void;
  stopAudio: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekAudio: (sec: number) => void;
  addAudioTrackFromMedia: (media: MediaItem, category?: MusicCategory) => AudioTrack;
  renameAudioTrack: (trackId: string, title: string) => void;
  updateAudioTrackCategory: (trackId: string, category: MusicCategory) => void;
  createMusicPlaylist: (name: string, category: MusicCategory) => MusicPlaylist;
  deleteMusicPlaylist: (playlistId: string) => void;
  addTrackToPlaylist: (playlistId: string, trackId: string) => void;
  removeTrackFromPlaylist: (playlistId: string, trackId: string) => void;
  reorderPlaylistTrack: (playlistId: string, trackId: string, dir: 'up' | 'down') => void;
  deleteAudioTrack: (trackId: string) => void;

  // Video & YouTube
  videoItems: VideoItem[];
  activeVideoId: string | null;
  setActiveVideoId: (id: string | null) => void;
  videoRepeat: boolean;
  setVideoRepeat: (v: boolean) => void;
  videoAutoplay: boolean;
  setVideoAutoplay: (v: boolean) => void;
  addVideoFromMedia: (media: MediaItem) => VideoItem;
  reorderVideo: (id: string, dir: 'up' | 'down') => void;
  renameVideoItem: (id: string, title: string) => void;
  removeVideoItem: (id: string) => void;

  youtubeItems: YouTubeItem[];
  activeYoutubeId: string | null;
  setActiveYoutubeId: (id: string | null) => void;
  addYoutubeItem: (item: Omit<YouTubeItem, 'id' | 'order'>) => void;
  updateYoutubeItem: (id: string, updates: Partial<YouTubeItem>) => void;
  deleteYoutubeItem: (id: string) => void;
  reorderYoutubeItem: (id: string, dir: 'up' | 'down') => void;

  // Google Drive & Sheets
  driveState: DriveConnectionState;
  signInWithGoogle: () => Promise<void>;
  signOutGoogle: () => Promise<void>;
  syncWithDrive: () => Promise<void>;

  // Presentation Materials (PDF, Word, Excel, PPT, Links)
  materialItems: MaterialItem[];
  activeMaterialId: string | null;
  setActiveMaterialId: (id: string | null) => void;
  addMaterialFromMedia: (media: MediaItem) => MaterialItem;
  addMaterialFromLink: (opts: { title: string; url: string; notes?: string }) => MaterialItem | null;
  renameMaterialItem: (id: string, title: string) => void;
  updateMaterialNotes: (id: string, notes: string) => void;
  deleteMaterialItem: (id: string) => void;
  reorderMaterialItem: (id: string, dir: 'up' | 'down') => void;

  // Rundown & Cue Sheet
  rundownCues: RundownCue[];
  activeCueId: string | null;
  setActiveCueId: (id: string | null) => void;
  addRundownCue: (cue: Omit<RundownCue, 'id'>) => RundownCue;
  updateRundownCue: (id: string, updates: Partial<RundownCue>) => void;
  deleteRundownCue: (id: string) => void;
  reorderRundownCue: (id: string, dir: 'up' | 'down') => void;
  launchRundownCue: (id: string, opts?: { openPresentation?: boolean; startTimer?: boolean }) => Promise<void>;

  // Stage Live Overlays (Timer, Clock, Ticker, Blank Screen)
  stageOverlay: StageOverlayState;
  updateStageOverlay: (updates: Partial<StageOverlayState>) => void;
  setStageTimer: (durationSec: number, label?: string, autoStart?: boolean) => void;
  resetStageTimer: () => void;

  // Settings & Workspace Backup
  settings: StudioSettings;
  updateSettings: (updates: Partial<StudioSettings>) => void;
  exportWorkspaceBackup: () => string;
  importWorkspaceBackup: (jsonText: string) => boolean;

  // UI Helpers
  toasts: ToastMessage[];
  notify: (message: string, type?: 'info' | 'success' | 'error') => void;
  confirmRequest: ConfirmRequest | null;
  requestConfirm: (req: ConfirmRequest) => void;
  closeConfirm: () => void;
}

const StudioContext = createContext<StudioContextValue | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeMenu, setActiveMenu] = useState<MenuKey>('dashboard');
  const [presentationOpen, setPresentationOpen] = useState(false);
  const [presentationStageMode, setPresentationStageMode] = useState<PresentationStageMode>('design');

  const [projects, setProjects] = useState<DesignProject[]>(() => {
    const saved = loadJson<DesignProject[]>(STORAGE_KEYS.PROJECTS, []);
    if (saved.length > 0) return saved;
    return [createProjectFromTemplate(TEMPLATE_LIBRARY[0], 'Seminar Nasional 2026')];
  });

  const [activeProjectId, setActiveProjectId] = useState<string>(() => {
    const savedId = localStorage.getItem(STORAGE_KEYS.ACTIVE_PROJECT);
    return savedId || '';
  });

  const [mediaItems, setMediaItems] = useState<MediaItem[]>(() =>
    loadJson<MediaItem[]>(STORAGE_KEYS.MEDIA, [])
  );
  const [customFolders, setCustomFolders] = useState<CustomFolder[]>(() =>
    loadJson<CustomFolder[]>(STORAGE_KEYS.FOLDERS, [])
  );
  const [audioTracks, setAudioTracks] = useState<AudioTrack[]>(() => {
    const saved = loadJson<AudioTrack[]>(STORAGE_KEYS.TRACKS, []);
    return saved.length > 0 ? saved : DEFAULT_BUILT_IN_TRACKS;
  });
  const [musicPlaylists, setMusicPlaylists] = useState<MusicPlaylist[]>(() => {
    const saved = loadJson<MusicPlaylist[]>(STORAGE_KEYS.PLAYLISTS, []);
    return saved.length > 0 ? saved : DEFAULT_PLAYLISTS;
  });
  const [activePlaylistId, setActivePlaylistId] = useState<string>(DEFAULT_PLAYLISTS[0].id);

  const [videoItems, setVideoItems] = useState<VideoItem[]>(() =>
    loadJson<VideoItem[]>(STORAGE_KEYS.VIDEOS, [])
  );
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [videoRepeat, setVideoRepeat] = useState(false);
  const [videoAutoplay, setVideoAutoplay] = useState(true);

  const [youtubeItems, setYoutubeItems] = useState<YouTubeItem[]>(() =>
    loadJson<YouTubeItem[]>(STORAGE_KEYS.YOUTUBE, [])
  );
  const [activeYoutubeId, setActiveYoutubeId] = useState<string | null>(null);

  const [materialItems, setMaterialItems] = useState<MaterialItem[]>(() =>
    loadJson<MaterialItem[]>(STORAGE_KEYS.MATERIALS, [])
  );
  const [activeMaterialId, setActiveMaterialId] = useState<string | null>(null);

  const [settings, setSettings] = useState<StudioSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadJson<Partial<StudioSettings>>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS),
  }));

  const [rundownCues, setRundownCues] = useState<RundownCue[]>(() =>
    loadJson<RundownCue[]>(STORAGE_KEYS.RUNDOWN, DEFAULT_RUNDOWN_CUES)
  );
  const [activeCueId, setActiveCueId] = useState<string | null>(null);

  const [stageOverlay, setStageOverlay] = useState<StageOverlayState>(() => ({
    ...DEFAULT_STAGE_OVERLAY,
    ...loadJson<Partial<StageOverlayState>>(STORAGE_KEYS.STAGE_OVERLAY, DEFAULT_STAGE_OVERLAY),
    timerRunning: false,
    screenBlank: 'none',
  }));

  const [driveState, setDriveState] = useState<DriveConnectionState>({
    connected: false,
    syncing: false,
  });

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmRequest, setConfirmRequest] = useState<ConfirmRequest | null>(null);

  const notify = useCallback((message: string, type: 'info' | 'success' | 'error' = 'info') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const requestConfirm = useCallback((req: ConfirmRequest) => {
    setConfirmRequest(req);
  }, []);

  const closeConfirm = useCallback(() => {
    setConfirmRequest(null);
  }, []);

  // Ensure activeProjectId points to valid project
  const activeProject = useMemo(() => {
    return projects.find((p) => p.id === activeProjectId) || projects[0];
  }, [projects, activeProjectId]);

  useEffect(() => {
    if (activeProject && activeProject.id !== activeProjectId) {
      setActiveProjectId(activeProject.id);
    }
  }, [activeProject, activeProjectId]);

  // Persist to localStorage (safely guarded against quota errors)
  useEffect(() => {
    if (!settings.autoSave) return;
    try {
      localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
    } catch {
      // ignore quota error
    }
  }, [projects, settings.autoSave]);
  useEffect(() => {
    if (activeProjectId) localStorage.setItem(STORAGE_KEYS.ACTIVE_PROJECT, activeProjectId);
  }, [activeProjectId]);
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.MEDIA, JSON.stringify(mediaItems));
    } catch {
      // ignore quota error
    }
  }, [mediaItems]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(customFolders));
  }, [customFolders]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.TRACKS, JSON.stringify(audioTracks));
  }, [audioTracks]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.PLAYLISTS, JSON.stringify(musicPlaylists));
  }, [musicPlaylists]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.VIDEOS, JSON.stringify(videoItems));
  }, [videoItems]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.YOUTUBE, JSON.stringify(youtubeItems));
  }, [youtubeItems]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MATERIALS, JSON.stringify(materialItems));
  }, [materialItems]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.RUNDOWN, JSON.stringify(rundownCues));
  }, [rundownCues]);
  useEffect(() => {
    localStorage.setItem(
      STORAGE_KEYS.STAGE_OVERLAY,
      JSON.stringify({ ...stageOverlay, timerRunning: false, screenBlank: 'none' })
    );
  }, [stageOverlay]);
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    const isDark = (settings.theme ?? 'dark') === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [settings]);

  // Live countdown timer interval
  useEffect(() => {
    if (!stageOverlay.timerRunning) return;
    const id = window.setInterval(() => {
      setStageOverlay((prev) => {
        if (!prev.timerRunning) return prev;
        if (prev.timerRemainingSec <= 1) {
          return { ...prev, timerRemainingSec: 0, timerRunning: false };
        }
        return { ...prev, timerRemainingSec: prev.timerRemainingSec - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [stageOverlay.timerRunning]);

  // Undo / Redo Stacks per project
  const historyRef = useRef<Record<string, { past: DesignProject[]; future: DesignProject[] }>>({});
  const [historyTick, setHistoryTick] = useState(0);

  const pushUndoSnapshot = useCallback(() => {
    setProjects((prevList) => {
      const idx = prevList.findIndex((p) => p.id === (activeProjectId || prevList[0]?.id));
      if (idx === -1) return prevList;
      const current = prevList[idx];
      const bucket = historyRef.current[current.id] || { past: [], future: [] };
      bucket.past = [...bucket.past.slice(-29), JSON.parse(JSON.stringify(current))];
      bucket.future = [];
      historyRef.current[current.id] = bucket;
      setHistoryTick((t) => t + 1);
      return prevList;
    });
  }, [activeProjectId]);

  const updateActiveProject = useCallback(
    (updater: (prev: DesignProject) => DesignProject, pushHistory = true) => {
      setProjects((prevList) => {
        const idx = prevList.findIndex((p) => p.id === (activeProjectId || prevList[0]?.id));
        if (idx === -1) return prevList;
        const current = prevList[idx];
        const next = { ...updater(current), updatedAt: new Date().toISOString() };

        if (pushHistory) {
          const bucket = historyRef.current[current.id] || { past: [], future: [] };
          bucket.past = [...bucket.past.slice(-29), JSON.parse(JSON.stringify(current))];
          bucket.future = [];
          historyRef.current[current.id] = bucket;
          setHistoryTick((t) => t + 1);
        }

        const copy = [...prevList];
        copy[idx] = next;
        return copy;
      });
    },
    [activeProjectId]
  );

  const undo = useCallback(() => {
    if (!activeProject) return;
    const bucket = historyRef.current[activeProject.id];
    if (!bucket || bucket.past.length === 0) return;
    const previous = bucket.past.pop()!;
    bucket.future.push(JSON.parse(JSON.stringify(activeProject)));
    setProjects((prev) => prev.map((p) => (p.id === activeProject.id ? previous : p)));
    setHistoryTick((t) => t + 1);
  }, [activeProject]);

  const redo = useCallback(() => {
    if (!activeProject) return;
    const bucket = historyRef.current[activeProject.id];
    if (!bucket || bucket.future.length === 0) return;
    const nextProj = bucket.future.pop()!;
    bucket.past.push(JSON.parse(JSON.stringify(activeProject)));
    setProjects((prev) => prev.map((p) => (p.id === activeProject.id ? nextProj : p)));
    setHistoryTick((t) => t + 1);
  }, [activeProject]);

  const canUndo = useMemo(() => {
    void historyTick;
    return Boolean(activeProject && historyRef.current[activeProject.id]?.past.length);
  }, [activeProject, historyTick]);

  const canRedo = useMemo(() => {
    void historyTick;
    return Boolean(activeProject && historyRef.current[activeProject.id]?.future.length);
  }, [activeProject, historyTick]);

  // Media URL Resolver with in-memory ObjectURL cache
  const objectUrlCacheRef = useRef<Map<string, string>>(new Map());
  const builtInBlobUrlCacheRef = useRef<Map<string, string>>(new Map());

  const resolveMediaUrl = useCallback(
    async (opts: { url?: string; driveId?: string; localId?: string }): Promise<string | null> => {
      if (opts.url) {
        if (opts.url.startsWith('/src/assets/')) {
          const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
          return `${base}${opts.url}`;
        }
        return opts.url;
      }

      if (opts.localId) {
        const cacheKey = `local:${opts.localId}`;
        const cached = objectUrlCacheRef.current.get(cacheKey);
        if (cached) return cached;
        const blob = await getBlobFromIndexedDb(opts.localId);
        if (blob) {
          const objUrl = URL.createObjectURL(blob);
          objectUrlCacheRef.current.set(cacheKey, objUrl);
          return objUrl;
        }
      }

      if (opts.driveId) {
        const cacheKey = `drive:${opts.driveId}`;
        const cached = objectUrlCacheRef.current.get(cacheKey);
        if (cached) return cached;
        const token = getAccessToken();
        if (token) {
          try {
            const blob = await fetchDriveFileBlob(token, opts.driveId);
            const objUrl = URL.createObjectURL(blob);
            objectUrlCacheRef.current.set(cacheKey, objUrl);
            return objUrl;
          } catch {
            return null;
          }
        }
      }

      return null;
    },
    []
  );

  const resolveMediaBlob = useCallback(
    async (opts: { driveId?: string; localId?: string }): Promise<Blob | null> => {
      if (opts.localId) {
        const blob = await getBlobFromIndexedDb(opts.localId);
        if (blob) return blob;
      }
      if (opts.driveId) {
        const token = getAccessToken();
        if (token) {
          try {
            return await fetchDriveFileBlob(token, opts.driveId);
          } catch {
            return null;
          }
        }
      }
      return null;
    },
    []
  );

  // Sync Sheets helper
  const pushMetadataToSheets = useCallback(
    async (
      tab: 'Files' | 'Projects' | 'Playlists' | 'YouTubeLinks',
      rows: string[][]
    ) => {
      const token = getAccessToken();
      if (!token || !driveState.spreadsheetId) return;
      try {
        await saveSheetTab(token, driveState.spreadsheetId, tab, rows);
      } catch (err) {
        console.error(`Gagal menyimpan ${tab} ke Google Sheets:`, err);
      }
    },
    [driveState.spreadsheetId]
  );

  const syncWithDrive = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      notify('Silakan masuk dengan Google terlebih dahulu untuk menyinkronkan Google Drive.', 'error');
      return;
    }

    setDriveState((prev) => ({ ...prev, syncing: true, error: undefined }));
    try {
      const structure = await initDriveStructure(token);
      const quota = await fetchDriveQuota(token);
      const sheetData = await syncSheetsMetadata(token, structure.spreadsheetId);

      // List all files inside EVENT_STUDIO folders
      const folderEntries = Object.entries(structure.folders) as Array<[DriveFolderKey, string]>;
      const discoveredMedia: MediaItem[] = [];

      for (const [folderKey, folderId] of folderEntries) {
        if (folderKey === 'PROJECTS') continue;
        const files = await listDriveFiles(token, { folderId });
        for (const f of files) {
          if (f.mimeType === 'application/vnd.google-apps.folder') continue;
          const categoryMap: Record<DriveFolderKey, MediaCategory> = {
            BACKGROUNDS: 'Background',
            TEMPLATES: 'Background',
            IMAGES: 'Gambar',
            ORNAMENTS: 'Ornamen',
            ANIMATIONS: 'Animasi',
            MUSIC: 'Musik',
            VIDEOS: 'Video',
            LOGOS: 'Logo',
            PROJECTS: 'Dokumen',
          };
          discoveredMedia.push({
            id: `drive_${f.id}`,
            name: f.name,
            mimeType: f.mimeType,
            size: Number(f.size || 0),
            uploadedAt: f.createdTime || f.modifiedTime || new Date().toISOString(),
            category: categoryMap[folderKey] || 'File lainnya',
            folderKey,
            driveId: f.id,
            driveFolderId: folderId,
            thumbnailDataUrl: f.thumbnailLink,
          });
        }
      }

      if (discoveredMedia.length > 0) {
        setMediaItems((prev) => {
          const byDriveId = new Map(prev.filter((m) => m.driveId).map((m) => [m.driveId!, m]));
          const merged = [...prev];
          for (const dm of discoveredMedia) {
            if (dm.driveId && !byDriveId.has(dm.driveId)) {
              merged.unshift(dm);
            }
          }
          return merged;
        });
      }

      // Merge projects from Google Sheets if present
      if (sheetData.projectsRows.length > 0) {
        const remoteProjects: DesignProject[] = [];
        for (const row of sheetData.projectsRows) {
          try {
            if (row[5]) remoteProjects.push(JSON.parse(row[5]) as DesignProject);
          } catch {
            // ignore malformed row
          }
        }
        if (remoteProjects.length > 0) {
          setProjects((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const added = remoteProjects.filter((rp) => !existingIds.has(rp.id));
            return [...prev, ...added];
          });
        }
      }

      // Merge playlists from Google Sheets if present
      if (sheetData.playlistsRows.length > 0) {
        const remotePls: MusicPlaylist[] = [];
        for (const r of sheetData.playlistsRows) {
          try {
            if (r[0] && r[1]) {
              remotePls.push({
                id: r[0],
                name: r[1],
                category: (r[2] as MusicCategory) || 'Playlist custom',
                updatedAt: r[4] || new Date().toISOString(),
                trackIds: r[5] ? (JSON.parse(r[5]) as string[]) : [],
              });
            }
          } catch {
            // ignore malformed row
          }
        }
        if (remotePls.length > 0) {
          setMusicPlaylists((prev) => {
            const existing = new Set(prev.map((p) => p.id));
            return [...prev, ...remotePls.filter((rp) => !existing.has(rp.id))];
          });
        }
      }

      // Merge YouTube links from Google Sheets if present
      if (sheetData.youtubeRows.length > 0) {
        const remoteYt: YouTubeItem[] = sheetData.youtubeRows
          .filter((r) => r[0] && r[1])
          .map((r, idx) => ({
            id: r[0],
            videoId: r[1],
            url: r[2] || `https://www.youtube.com/watch?v=${r[1]}`,
            title: r[3] || 'Video YouTube',
            thumbnail: r[4] || `https://img.youtube.com/vi/${r[1]}/hqdefault.jpg`,
            category: r[5] || 'Umum',
            order: Number(r[6] || idx),
          }));
        if (remoteYt.length > 0) {
          setYoutubeItems((prev) => {
            const existing = new Set(prev.map((y) => y.id));
            return [...prev, ...remoteYt.filter((y) => !existing.has(y.id))];
          });
        }
      }

      setDriveState((prev) => ({
        ...prev,
        connected: true,
        needsReauth: false,
        rootId: structure.rootId,
        folders: structure.folders,
        spreadsheetId: structure.spreadsheetId,
        quota,
        syncing: false,
        lastSyncedAt: new Date().toISOString(),
      }));
      notify('Google Drive & struktur folder EVENT_STUDIO berhasil disinkronkan.', 'success');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menyinkronkan Google Drive';
      setDriveState((prev) => ({ ...prev, syncing: false, error: msg }));
      notify(msg, 'error');
    }
  }, [notify]);

  useEffect(() => {
    const unsub = initAuth(
      (user, token) => {
        setDriveState((prev) => ({
          ...prev,
          connected: Boolean(token),
          needsReauth: Boolean(user && !token),
          userEmail: user.email || undefined,
          userName: user.displayName || undefined,
          userPhoto: user.photoURL || undefined,
        }));
      },
      () => {
        setDriveState({ connected: false, needsReauth: false, syncing: false });
      }
    );
    return () => unsub();
  }, []);

  const signInWithGoogle = useCallback(async () => {
    try {
      const { user } = await googleSignIn();
      setDriveState((prev) => ({
        ...prev,
        connected: true,
        userEmail: user.email || undefined,
        userName: user.displayName || undefined,
        userPhoto: user.photoURL || undefined,
      }));
      await syncWithDrive();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Autentikasi Google dibatalkan atau gagal.';
      notify(msg, 'error');
    }
  }, [notify, syncWithDrive]);

  const signOutGoogle = useCallback(async () => {
    await logoutGoogle();
    setDriveState({ connected: false, syncing: false });
    notify('Akun Google Drive telah diputuskan.', 'info');
  }, [notify]);

  // Project actions
  const createNewProject = useCallback(
    (opts: { name: string; category: DesignCategoryGroup; subCategory: string }) => {
      const matchingTpl =
        TEMPLATE_LIBRARY.find((t) => t.subCategory === opts.subCategory) ||
        TEMPLATE_LIBRARY.find((t) => t.category === opts.category) ||
        TEMPLATE_LIBRARY[0];
      const newProj = createProjectFromTemplate(matchingTpl, opts.name);
      newProj.category = opts.category;
      newProj.subCategory = opts.subCategory;
      newProj.aspectRatio = settings.defaultAspectRatio;
      if (settings.defaultAspectRatio === '9:16') {
        newProj.width = 1080;
        newProj.height = 1920;
      } else if (settings.defaultAspectRatio === '4:3') {
        newProj.width = 1440;
        newProj.height = 1080;
      }
      setProjects((prev) => [newProj, ...prev]);
      setActiveProjectId(newProj.id);
      return newProj;
    },
    [settings.defaultAspectRatio]
  );

  const duplicateActiveProject = useCallback(() => {
    const now = new Date().toISOString();
    const copy: DesignProject = {
      ...JSON.parse(JSON.stringify(activeProject)),
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: `${activeProject.name} (Salinan)`,
      driveFileId: undefined,
      createdAt: now,
      updatedAt: now,
    };
    setProjects((prev) => [copy, ...prev]);
    setActiveProjectId(copy.id);
    notify(`Proyek diduplikasi menjadi "${copy.name}".`, 'success');
    return copy;
  }, [activeProject, notify]);

  const loadTemplateIntoNewProject = useCallback((templateId: string) => {
    const tpl = TEMPLATE_LIBRARY.find((t) => t.id === templateId) || TEMPLATE_LIBRARY[0];
    const newProj = createProjectFromTemplate(tpl);
    setProjects((prev) => [newProj, ...prev]);
    setActiveProjectId(newProj.id);
    return newProj;
  }, []);

  const importProjectJson = useCallback(
    (jsonText: string): DesignProject | null => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<DesignProject>;
        if (!parsed || typeof parsed !== 'object' || !parsed.background || !Array.isArray(parsed.elements)) {
          notify('Format file proyek JSON tidak valid.', 'error');
          return null;
        }
        const now = new Date().toISOString();
        const imported: DesignProject = {
          id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: typeof parsed.name === 'string' && parsed.name.trim() ? `${parsed.name.trim()} (Impor)` : 'Desain Impor',
          category: parsed.category || 'Acara Formal',
          subCategory: parsed.subCategory || 'Seminar nasional',
          aspectRatio: parsed.aspectRatio || '16:9',
          width: Number(parsed.width) || 1920,
          height: Number(parsed.height) || 1080,
          background: parsed.background,
          elements: parsed.elements,
          animation: parsed.animation || TEMPLATE_LIBRARY[0].animation,
          createdAt: now,
          updatedAt: now,
        };
        setProjects((prev) => {
          const next = [imported, ...prev];
          try {
            localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        setActiveProjectId(imported.id);
        notify(`Desain "${imported.name}" berhasil diimpor.`, 'success');
        return imported;
      } catch {
        notify('Gagal membaca file JSON desain.', 'error');
        return null;
      }
    },
    [notify]
  );

  const importSharedProject = useCallback(
    async (
      project: DesignProject,
      opts?: { nameSuffix?: string; silent?: boolean }
    ): Promise<DesignProject> => {
      const persisted = await persistInlineImagesToIndexedDb(project);
      const now = new Date().toISOString();
      const suffix = opts?.nameSuffix ?? '';
      const baseName = persisted.name.trim() || 'Desain Bersama';
      const imported: DesignProject = {
        ...persisted,
        id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: suffix && !baseName.endsWith(suffix) ? `${baseName}${suffix}` : baseName,
        createdAt: now,
        updatedAt: now,
      };
      setProjects((prev) => {
        const next = [imported, ...prev];
        try {
          localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(next));
        } catch {
          // ignore quota error
        }
        return next;
      });
      setActiveProjectId(imported.id);
      if (!opts?.silent) {
        notify(`Desain "${imported.name}" berhasil dimuat beserta asetnya.`, 'success');
      }
      return imported;
    },
    [notify]
  );

  const importProjectPackage = useCallback(
    async (file: File): Promise<DesignProject | null> => {
      const lowerName = file.name.toLowerCase();
      try {
        if (lowerName.endsWith('.json') || file.type === 'application/json') {
          const text = await file.text();
          const parsed = JSON.parse(text) as Partial<DesignProject>;
          const sanitized = sanitizeSharedProject(parsed);
          if (!sanitized) {
            notify('Format file proyek JSON tidak valid.', 'error');
            return null;
          }
          const imported = await importSharedProject(sanitized, {
            nameSuffix: ' (Impor)',
            silent: true,
          });
          notify(`Desain "${imported.name}" berhasil diimpor.`, 'success');
          return imported;
        }

        const result = await importDesignPackageFile(file);
        if (!result) {
          notify('Format paket desain (.estd) tidak valid.', 'error');
          return null;
        }

        const now = new Date().toISOString();
        const baseName = result.project.name.trim() || 'Desain Impor';
        const imported: DesignProject = {
          ...result.project,
          id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: baseName.endsWith('(Impor)') ? baseName : `${baseName} (Impor)`,
          createdAt: now,
          updatedAt: now,
        };
        setProjects((prev) => {
          const next = [imported, ...prev];
          try {
            localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(next));
          } catch {
            // ignore quota error
          }
          return next;
        });
        setActiveProjectId(imported.id);
        notify(
          result.restoredAssetCount > 0
            ? `Paket "${imported.name}" berhasil dimuat (${result.restoredAssetCount} foto/logo asli dipulihkan).`
            : `Paket "${imported.name}" berhasil dimuat.`,
          'success'
        );
        return imported;
      } catch (err) {
        const msg =
          err instanceof Error && err.message
            ? err.message
            : 'Gagal membuka file paket desain.';
        notify(msg, 'error');
        return null;
      }
    },
    [importSharedProject, notify]
  );

  const saveActiveProject = useCallback(
    async (alsoUploadToDrive?: boolean) => {
      if (!activeProject) return;
      const updated = { ...activeProject, updatedAt: new Date().toISOString() };
      setProjects((prev) => {
        const next = prev.map((p) => (p.id === updated.id ? updated : p));
        try {
          localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });

      const shouldSyncDrive =
        alsoUploadToDrive === true ||
        (alsoUploadToDrive === undefined &&
          settings.storageMode === 'drive' &&
          settings.autoSyncDrive);
      const token = getAccessToken();
      if (shouldSyncDrive && token && driveState.folders?.PROJECTS) {
        try {
          const jsonBlob = new Blob([JSON.stringify(updated, null, 2)], { type: 'application/json' });
          const fileName = `${updated.name.replace(/[^a-zA-Z0-9_-]+/g, '_')}_${updated.id}.json`;
          let driveFileId = updated.driveFileId;
          if (!driveFileId) {
            const uploaded = await uploadFileToDrive(token, jsonBlob, fileName, driveState.folders.PROJECTS);
            driveFileId = uploaded.id;
            setProjects((prev) => prev.map((p) => (p.id === updated.id ? { ...p, driveFileId } : p)));
          } else {
            await updateDriveFileContent(token, driveFileId, jsonBlob, fileName);
          }
          const rows = projects.map((p) => [
            p.id,
            p.name,
            p.category,
            p.subCategory,
            p.updatedAt,
            JSON.stringify(p.id === updated.id ? { ...updated, driveFileId } : p),
          ]);
          await pushMetadataToSheets('Projects', rows);
          notify('Proyek desain disimpan ke perangkat & Google Drive.', 'success');
          return;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Gagal menyimpan proyek ke Drive';
          notify(`Tersimpan di perangkat lokal (${msg})`, 'error');
          return;
        }
      }
      notify('Proyek desain disimpan di perangkat lokal.', 'success');
    },
    [
      activeProject,
      driveState.folders,
      projects,
      pushMetadataToSheets,
      notify,
      settings.storageMode,
      settings.autoSyncDrive,
    ]
  );

  const deleteProject = useCallback(
    (id: string) => {
      const target = projects.find((p) => p.id === id);
      if (!target) return;
      requestConfirm({
        title: 'Hapus Proyek Desain?',
        message: `Proyek "${target.name}" akan dihapus permanen${target.driveFileId && driveState.connected ? ' termasuk salinan di Google Drive' : ''}.`,
        confirmLabel: 'Hapus Proyek',
        dangerous: true,
        onConfirm: async () => {
          const token = getAccessToken();
          if (target.driveFileId && token) {
            await deleteDriveFile(token, target.driveFileId).catch(() => {});
          }
          setProjects((prev) => {
            const remaining = prev.filter((p) => p.id !== id);
            if (remaining.length === 0) {
              const fallback = createProjectFromTemplate(TEMPLATE_LIBRARY[0], 'Desain Baru');
              setActiveProjectId(fallback.id);
              return [fallback];
            }
            if (activeProjectId === id) {
              setActiveProjectId(remaining[0].id);
            }
            return remaining;
          });
          notify('Proyek berhasil dihapus.', 'success');
        },
      });
    },
    [projects, activeProjectId, driveState.connected, requestConfirm, notify]
  );

  // Media Upload & Management
  const saveBlobAsset = useCallback(
    async (blob: Blob, name: string, category: MediaCategory, folderKey: DriveFolderKey, customFolderName?: string): Promise<MediaItem> => {
      const localBlobId = `blob_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await saveBlobToIndexedDb(localBlobId, blob);

      let thumbnailDataUrl: string | undefined;
      let duration: number | undefined;
      if (blob.type.startsWith('image/')) {
        thumbnailDataUrl = await new Promise<string | undefined>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined);
          reader.onerror = () => resolve(undefined);
          reader.readAsDataURL(blob);
        });
      } else if (blob.type.startsWith('video/')) {
        const meta = await generateVideoThumbnail(blob);
        thumbnailDataUrl = meta.thumbnailDataUrl;
        duration = meta.duration;
      } else if (blob.type.startsWith('audio/')) {
        duration = await getAudioDuration(blob);
      }

      let driveId: string | undefined;
      let driveFolderId: string | undefined;
      const token = getAccessToken();
      if (
        settings.storageMode === 'drive' &&
        settings.autoSyncDrive &&
        token &&
        driveState.folders
      ) {
        const targetFolderId = driveState.folders[folderKey] || driveState.rootId;
        try {
          const uploaded = await uploadFileToDrive(token, blob, name, targetFolderId);
          driveId = uploaded.id;
          driveFolderId = targetFolderId;
        } catch (err) {
          console.error('Upload Drive gagal, disimpan lokal:', err);
        }
      }

      const item: MediaItem = {
        id: `media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name,
        mimeType: blob.type || 'application/octet-stream',
        size: blob.size,
        uploadedAt: new Date().toISOString(),
        category,
        folderKey,
        customFolderName,
        driveId,
        driveFolderId,
        localBlobId,
        thumbnailDataUrl,
        duration,
      };

      setMediaItems((prev) => {
        const next = [item, ...prev];
        if (settings.storageMode === 'drive' && settings.autoSyncDrive && driveState.spreadsheetId) {
          const rows = next.map((m) => [
            m.driveId || m.id,
            m.name,
            m.mimeType,
            String(m.size),
            m.uploadedAt,
            m.customFolderName ? `${m.folderKey}/${m.customFolderName}` : m.folderKey,
            m.category,
            m.driveId ? `https://drive.google.com/file/d/${m.driveId}/view` : 'local',
          ]);
          void pushMetadataToSheets('Files', rows);
        }
        return next;
      });

      // Auto-register Audio & Video into Players
      if (category === 'Musik' || blob.type.startsWith('audio/')) {
        const track: AudioTrack = {
          id: `track_${item.id}`,
          title: name.replace(/\.[^.]+$/, ''),
          fileName: name,
          category: 'Playlist custom',
          duration: duration || 0,
          mediaId: item.id,
          driveId: item.driveId,
          localBlobId: item.localBlobId,
        };
        setAudioTracks((prev) => [track, ...prev]);
      } else if (category === 'Video' || blob.type.startsWith('video/')) {
        setVideoItems((prev) => [
          ...prev,
          {
            id: `vid_${item.id}`,
            title: name.replace(/\.[^.]+$/, ''),
            fileName: name,
            mimeType: item.mimeType,
            duration: duration || 0,
            size: item.size,
            mediaId: item.id,
            driveId: item.driveId,
            localBlobId: item.localBlobId,
            thumbnailDataUrl: item.thumbnailDataUrl,
            order: prev.length,
          },
        ]);
      }

      return item;
    },
    [
      driveState.folders,
      driveState.rootId,
      driveState.spreadsheetId,
      pushMetadataToSheets,
      settings.storageMode,
      settings.autoSyncDrive,
    ]
  );

  const uploadMediaFiles = useCallback(
    async (
      files: File[],
      categoryOverride?: MediaCategory,
      folderOverride?: DriveFolderKey,
      customFolderName?: string
    ) => {
      const created: MediaItem[] = [];
      for (const file of files) {
        const category = categoryOverride || detectMediaCategory(file);
        const folderKey = folderOverride || mapCategoryToDriveFolder(category);
        const item = await saveBlobAsset(file, file.name, category, folderKey, customFolderName);
        created.push(item);
      }
      const syncedToDrive =
        driveState.connected && settings.storageMode === 'drive' && settings.autoSyncDrive;
      notify(
        `${created.length} file berhasil disimpan${syncedToDrive ? ' di perangkat & Google Drive' : ' di perangkat lokal'}.`,
        'success'
      );
      return created;
    },
    [saveBlobAsset, driveState.connected, notify, settings.storageMode, settings.autoSyncDrive]
  );

  const syncMediaListToSheets = useCallback(
    (list: MediaItem[]) => {
      if (!driveState.spreadsheetId) return;
      const rows = list.map((m) => [
        m.driveId || m.id,
        m.name,
        m.mimeType,
        String(m.size),
        m.uploadedAt,
        m.customFolderName ? `${m.folderKey}/${m.customFolderName}` : m.folderKey,
        m.category,
        m.driveId ? `https://drive.google.com/file/d/${m.driveId}/view` : 'local',
      ]);
      void pushMetadataToSheets('Files', rows);
    },
    [driveState.spreadsheetId, pushMetadataToSheets]
  );

  const renameMediaItem = useCallback(
    async (id: string, newName: string) => {
      const item = mediaItems.find((m) => m.id === id);
      if (!item || !newName.trim()) return;
      const cleanName = newName.trim();
      const token = getAccessToken();
      if (item.driveId && token) {
        await updateDriveFile(token, item.driveId, { name: cleanName });
      }
      setMediaItems((prev) => {
        const next = prev.map((m) => (m.id === id ? { ...m, name: cleanName } : m));
        syncMediaListToSheets(next);
        return next;
      });
      notify('Nama file berhasil diperbarui.', 'success');
    },
    [mediaItems, syncMediaListToSheets, notify]
  );

  const moveMediaItem = useCallback(
    async (id: string, targetFolderKey: DriveFolderKey, customFolderName?: string) => {
      const item = mediaItems.find((m) => m.id === id);
      if (!item) return;
      const token = getAccessToken();
      const customFolderObj = customFolderName
        ? customFolders.find((cf) => cf.parentKey === targetFolderKey && cf.name === customFolderName)
        : undefined;
      const targetDriveFolderId = customFolderObj?.driveFolderId || driveState.folders?.[targetFolderKey];
      if (item.driveId && token && targetDriveFolderId) {
        await updateDriveFile(token, item.driveId, {
          addParents: targetDriveFolderId,
          removeParents: item.driveFolderId || undefined,
        });
      }
      setMediaItems((prev) => {
        const next = prev.map((m) =>
          m.id === id
            ? {
                ...m,
                folderKey: targetFolderKey,
                customFolderName,
                driveFolderId: targetDriveFolderId || m.driveFolderId,
              }
            : m
        );
        syncMediaListToSheets(next);
        return next;
      });
      notify(`File dipindahkan ke ${targetFolderKey}${customFolderName ? `/${customFolderName}` : ''}.`, 'success');
    },
    [mediaItems, customFolders, driveState.folders, syncMediaListToSheets, notify]
  );

  const deleteMediaItem = useCallback(
    async (id: string) => {
      const item = mediaItems.find((m) => m.id === id);
      if (!item) return;
      requestConfirm({
        title: 'Hapus File Media?',
        message: `File "${item.name}" akan dihapus permanen${item.driveId && driveState.connected ? ' dari Media Organizer dan Google Drive' : ' dari Media Organizer'}.`,
        confirmLabel: 'Hapus File',
        dangerous: true,
        onConfirm: async () => {
          const token = getAccessToken();
          if (item.driveId && token) {
            await deleteDriveFile(token, item.driveId);
          }
          if (item.localBlobId) {
            await deleteBlobFromIndexedDb(item.localBlobId).catch(() => {});
          }
          setMediaItems((prev) => {
            const next = prev.filter((m) => m.id !== id);
            syncMediaListToSheets(next);
            return next;
          });
          setAudioTracks((prev) => prev.filter((t) => t.mediaId !== id));
          setVideoItems((prev) => prev.filter((v) => v.mediaId !== id));
          setMaterialItems((prev) => prev.filter((mat) => mat.mediaId !== id));
          notify('File berhasil dihapus.', 'success');
        },
      });
    },
    [mediaItems, driveState.connected, requestConfirm, syncMediaListToSheets, notify]
  );

  const createCustomFolder = useCallback(
    async (name: string, parentKey: DriveFolderKey) => {
      const clean = name.trim();
      if (!clean) return;
      const token = getAccessToken();
      let driveFolderId: string | undefined;
      if (token && driveState.folders?.[parentKey]) {
        const res = await createDriveSubfolder(token, clean, driveState.folders[parentKey]);
        driveFolderId = res.id;
      }
      const newFolder: CustomFolder = {
        id: `fld_${Date.now()}`,
        name: clean,
        parentKey,
        driveFolderId,
        createdAt: new Date().toISOString(),
      };
      setCustomFolders((prev) => [...prev, newFolder]);
      notify(`Folder "${clean}" berhasil dibuat di ${parentKey}.`, 'success');
    },
    [driveState.folders, notify]
  );

  // ==========================
  // PERSISTENT MUSIC PLAYER ENGINE (DUAL-DECK CROSSFADE)
  // ==========================
  const deckARef = useRef<HTMLAudioElement | null>(null);
  const deckBRef = useRef<HTMLAudioElement | null>(null);
  const activeDeckRef = useRef<'A' | 'B'>('A');
  const fadeTimerRef = useRef<number | null>(null);

  const [currentTrackId, setCurrentTrackId] = useState<string | null>(DEFAULT_BUILT_IN_TRACKS[0].id);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [audioTime, setAudioTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [volume, setVolumeState] = useState(0.8);
  const [muted, setMutedState] = useState(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('all');
  const [shuffle, setShuffle] = useState(false);
  const [autoplayAudio, setAutoplayAudio] = useState(true);
  const [fadeInSec, setFadeInSec] = useState(1.2);
  const [fadeOutSec, setFadeOutSec] = useState(1.0);
  const [crossfadeSec, setCrossfadeSec] = useState(2.5);
  const [queueTrackIds, setQueueTrackIds] = useState<string[]>([]);

  useEffect(() => {
    const a = new Audio();
    const b = new Audio();
    a.preload = 'auto';
    b.preload = 'auto';
    deckARef.current = a;
    deckBRef.current = b;
    return () => {
      a.pause();
      b.pause();
      if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
    };
  }, []);

  const currentTrack = useMemo(
    () => audioTracks.find((t) => t.id === currentTrackId) || null,
    [audioTracks, currentTrackId]
  );

  const effectiveVolRef = useRef(0.8);
  effectiveVolRef.current = muted ? 0 : volume;

  useEffect(() => {
    if (currentTrack && audioDuration === 0 && currentTrack.duration > 0) {
      setAudioDuration(currentTrack.duration);
    }
  }, [currentTrack, audioDuration]);

  const getTrackUrl = useCallback(
    async (track: AudioTrack): Promise<string | null> => {
      if (track.builtInPreset) {
        const cached = builtInBlobUrlCacheRef.current.get(track.builtInPreset);
        if (cached) return cached;
        const wav = generateStudioAmbientWavBlob(track.builtInPreset);
        const url = URL.createObjectURL(wav);
        builtInBlobUrlCacheRef.current.set(track.builtInPreset, url);
        return url;
      }
      return resolveMediaUrl({ driveId: track.driveId, localId: track.localBlobId });
    },
    [resolveMediaUrl]
  );

  const getEffectiveVolume = useCallback(() => (muted ? 0 : volume), [muted, volume]);

  const setVolume = useCallback((v: number) => {
    const clamped = Math.max(0, Math.min(1, v));
    setVolumeState(clamped);
    effectiveVolRef.current = muted ? 0 : clamped;
    const activeDeck = activeDeckRef.current === 'A' ? deckARef.current : deckBRef.current;
    if (activeDeck && !fadeTimerRef.current) {
      activeDeck.volume = muted ? 0 : clamped;
    }
  }, [muted]);

  const setMuted = useCallback((m: boolean) => {
    setMutedState(m);
    effectiveVolRef.current = m ? 0 : volume;
    const activeDeck = activeDeckRef.current === 'A' ? deckARef.current : deckBRef.current;
    if (activeDeck) activeDeck.volume = m ? 0 : volume;
    const otherDeck = activeDeckRef.current === 'A' ? deckBRef.current : deckARef.current;
    if (otherDeck && m) otherDeck.volume = 0;
  }, [volume]);

  const playTrack = useCallback(
    async (trackId: string) => {
      const track = audioTracks.find((t) => t.id === trackId);
      if (!track) return;
      const url = await getTrackUrl(track);
      if (!url) {
        notify(`File audio "${track.fileName}" tidak dapat dimuat.`, 'error');
        return;
      }

      const outgoing = activeDeckRef.current === 'A' ? deckARef.current : deckBRef.current;
      const incoming = activeDeckRef.current === 'A' ? deckBRef.current : deckARef.current;
      if (!incoming || !outgoing) return;

      if (fadeTimerRef.current) {
        window.clearInterval(fadeTimerRef.current);
        fadeTimerRef.current = null;
      }

      activeDeckRef.current = activeDeckRef.current === 'A' ? 'B' : 'A';
      setCurrentTrackId(track.id);
      setAudioTime(0);
      setAudioDuration(track.duration || 0);

      const useCrossfade = isPlayingAudio && !outgoing.paused && crossfadeSec > 0;
      const needsFade = useCrossfade || fadeInSec > 0;
      const fadeDurationMs = Math.max(150, (useCrossfade ? crossfadeSec : fadeInSec) * 1000);

      incoming.src = url;
      incoming.currentTime = 0;
      incoming.volume = needsFade ? 0.01 : effectiveVolRef.current;

      try {
        await incoming.play();
        setIsPlayingAudio(true);
      } catch (err) {
        console.error('Audio play error:', err);
        notify('Browser memblokir pemutaran otomatis. Klik Play kembali.', 'error');
        return;
      }

      if (!needsFade) {
        outgoing.pause();
        outgoing.currentTime = 0;
        incoming.volume = effectiveVolRef.current;
        return;
      }

      const startOutVol = outgoing.volume;
      const steps = 20;
      let step = 0;
      fadeTimerRef.current = window.setInterval(() => {
        step += 1;
        const progress = Math.min(1, step / steps);
        incoming.volume = effectiveVolRef.current * progress;
        if (useCrossfade) {
          outgoing.volume = Math.max(0, startOutVol * (1 - progress));
        }
        if (progress >= 1) {
          outgoing.pause();
          outgoing.currentTime = 0;
          if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
          fadeTimerRef.current = null;
        }
      }, fadeDurationMs / steps);
    },
    [audioTracks, getTrackUrl, isPlayingAudio, crossfadeSec, fadeInSec, notify]
  );

  const toggleAudioPlay = useCallback(() => {
    const activeDeck = activeDeckRef.current === 'A' ? deckARef.current : deckBRef.current;
    if (!activeDeck) return;

    if (fadeTimerRef.current) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }

    if (isPlayingAudio) {
      if (fadeOutSec > 0) {
        const startVol = activeDeck.volume;
        const steps = 12;
        let step = 0;
        fadeTimerRef.current = window.setInterval(() => {
          step += 1;
          const progress = Math.min(1, step / steps);
          activeDeck.volume = Math.max(0, startVol * (1 - progress));
          if (progress >= 1) {
            activeDeck.pause();
            setIsPlayingAudio(false);
            if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
            fadeTimerRef.current = null;
          }
        }, (fadeOutSec * 1000) / steps);
      } else {
        activeDeck.pause();
        setIsPlayingAudio(false);
      }
    } else if (activeDeck.src) {
      if (fadeInSec > 0) {
        activeDeck.volume = 0.01;
        void activeDeck.play().then(() => {
          setIsPlayingAudio(true);
          const steps = 15;
          let step = 0;
          fadeTimerRef.current = window.setInterval(() => {
            step += 1;
            const progress = Math.min(1, step / steps);
            activeDeck.volume = effectiveVolRef.current * progress;
            if (progress >= 1 && fadeTimerRef.current) {
              window.clearInterval(fadeTimerRef.current);
              fadeTimerRef.current = null;
            }
          }, (fadeInSec * 1000) / steps);
        }).catch(() => {});
      } else {
        activeDeck.volume = getEffectiveVolume();
        void activeDeck.play().then(() => setIsPlayingAudio(true)).catch(() => {});
      }
    } else if (currentTrackId) {
      void playTrack(currentTrackId);
    } else if (audioTracks[0]) {
      void playTrack(audioTracks[0].id);
    }
  }, [isPlayingAudio, fadeOutSec, fadeInSec, getEffectiveVolume, currentTrackId, audioTracks, playTrack]);

  const stopAudio = useCallback(() => {
    if (fadeTimerRef.current) {
      window.clearInterval(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
    [deckARef.current, deckBRef.current].forEach((d) => {
      if (d) {
        d.pause();
        d.currentTime = 0;
      }
    });
    setIsPlayingAudio(false);
    setAudioTime(0);
  }, []);

  const getActiveListTrackIds = useCallback(() => {
    const pl = musicPlaylists.find((p) => p.id === activePlaylistId);
    if (pl && pl.trackIds.length > 0) return pl.trackIds;
    return audioTracks.map((t) => t.id);
  }, [musicPlaylists, activePlaylistId, audioTracks]);

  const nextTrack = useCallback(() => {
    if (queueTrackIds.length > 0) {
      const [nextId, ...rest] = queueTrackIds;
      setQueueTrackIds(rest);
      void playTrack(nextId);
      return;
    }
    const list = getActiveListTrackIds();
    if (list.length === 0) return;
    if (shuffle && list.length > 1) {
      const candidates = list.filter((id) => id !== currentTrackId);
      const picked = candidates[Math.floor(Math.random() * candidates.length)];
      void playTrack(picked);
      return;
    }
    const idx = currentTrackId ? list.indexOf(currentTrackId) : -1;
    const nextIdx = idx + 1;
    if (nextIdx < list.length) {
      void playTrack(list[nextIdx]);
    } else if (repeatMode === 'all') {
      void playTrack(list[0]);
    } else {
      stopAudio();
    }
  }, [queueTrackIds, getActiveListTrackIds, shuffle, currentTrackId, repeatMode, playTrack, stopAudio]);

  const prevTrack = useCallback(() => {
    const list = getActiveListTrackIds();
    if (list.length === 0) return;
    const idx = currentTrackId ? list.indexOf(currentTrackId) : 0;
    const prevIdx = idx - 1 >= 0 ? idx - 1 : list.length - 1;
    void playTrack(list[prevIdx]);
  }, [getActiveListTrackIds, currentTrackId, playTrack]);

  const seekAudio = useCallback((sec: number) => {
    const activeDeck = activeDeckRef.current === 'A' ? deckARef.current : deckBRef.current;
    if (activeDeck && Number.isFinite(sec)) {
      if (!activeDeck.src && currentTrack) {
        void playTrack(currentTrack.id).then(() => {
          const deck = activeDeckRef.current === 'A' ? deckARef.current : deckBRef.current;
          if (deck) {
            deck.currentTime = Math.max(0, sec);
            setAudioTime(deck.currentTime);
          }
        });
        return;
      }
      activeDeck.currentTime = Math.max(0, sec);
      setAudioTime(activeDeck.currentTime);
    }
  }, [currentTrack, playTrack]);

  // Audio timeupdate & ended listener
  useEffect(() => {
    const interval = window.setInterval(() => {
      const activeDeck = activeDeckRef.current === 'A' ? deckARef.current : deckBRef.current;
      if (!activeDeck) return;
      if (!activeDeck.paused) {
        setAudioTime(activeDeck.currentTime || 0);
        setAudioDuration(
          Number.isFinite(activeDeck.duration) && activeDeck.duration > 0
            ? activeDeck.duration
            : currentTrack?.duration || 0
        );
      }
    }, 250);

    const handleEnded = (deckName: 'A' | 'B') => () => {
      if (activeDeckRef.current !== deckName) return;
      if (repeatMode === 'one' && currentTrackId) {
        void playTrack(currentTrackId);
      } else if (autoplayAudio) {
        nextTrack();
      } else {
        setIsPlayingAudio(false);
      }
    };

    const a = deckARef.current;
    const b = deckBRef.current;
    const onEndA = handleEnded('A');
    const onEndB = handleEnded('B');
    a?.addEventListener('ended', onEndA);
    b?.addEventListener('ended', onEndB);

    return () => {
      window.clearInterval(interval);
      a?.removeEventListener('ended', onEndA);
      b?.removeEventListener('ended', onEndB);
    };
  }, [repeatMode, currentTrackId, autoplayAudio, nextTrack, playTrack, currentTrack?.duration]);

  const addToQueue = useCallback((trackId: string) => {
    setQueueTrackIds((prev) => [...prev, trackId]);
    notify('Lagu ditambahkan ke antrian pemutaran.', 'info');
  }, [notify]);

  const removeFromQueue = useCallback((index: number) => {
    setQueueTrackIds((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearQueue = useCallback(() => {
    setQueueTrackIds([]);
    notify('Antrian pemutaran dikosongkan.', 'info');
  }, [notify]);

  const addAudioTrackFromMedia = useCallback(
    (media: MediaItem, category: MusicCategory = 'Playlist custom') => {
      const existing = audioTracks.find((t) => t.mediaId === media.id);
      if (existing) return existing;
      const track: AudioTrack = {
        id: `track_${media.id}`,
        title: media.name.replace(/\.[^.]+$/, ''),
        fileName: media.name,
        category,
        duration: media.duration || 0,
        mediaId: media.id,
        driveId: media.driveId,
        localBlobId: media.localBlobId,
      };
      setAudioTracks((prev) => [track, ...prev]);
      return track;
    },
    [audioTracks]
  );

  const renameAudioTrack = useCallback((trackId: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setAudioTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, title: clean } : t)));
  }, []);

  const updateAudioTrackCategory = useCallback((trackId: string, category: MusicCategory) => {
    setAudioTracks((prev) => prev.map((t) => (t.id === trackId ? { ...t, category } : t)));
  }, []);

  const createMusicPlaylist = useCallback(
    (name: string, category: MusicCategory) => {
      const pl: MusicPlaylist = {
        id: `pl_${Date.now()}`,
        name: name.trim() || 'Playlist Baru',
        category,
        trackIds: [],
        updatedAt: new Date().toISOString(),
      };
      setMusicPlaylists((prev) => [...prev, pl]);
      setActivePlaylistId(pl.id);
      notify(`Playlist "${pl.name}" dibuat.`, 'success');
      return pl;
    },
    [notify]
  );

  const deleteMusicPlaylist = useCallback(
    (playlistId: string) => {
      setMusicPlaylists((prev) => {
        const next = prev.filter((p) => p.id !== playlistId);
        if (activePlaylistId === playlistId) {
          setActivePlaylistId(next[0]?.id || '');
        }
        return next;
      });
      notify('Playlist dihapus.', 'info');
    },
    [activePlaylistId, notify]
  );

  const addTrackToPlaylist = useCallback((playlistId: string, trackId: string) => {
    setMusicPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId && !pl.trackIds.includes(trackId)
          ? { ...pl, trackIds: [...pl.trackIds, trackId], updatedAt: new Date().toISOString() }
          : pl
      )
    );
  }, []);

  const removeTrackFromPlaylist = useCallback((playlistId: string, trackId: string) => {
    setMusicPlaylists((prev) =>
      prev.map((pl) =>
        pl.id === playlistId
          ? { ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId), updatedAt: new Date().toISOString() }
          : pl
      )
    );
  }, []);

  const reorderPlaylistTrack = useCallback((playlistId: string, trackId: string, dir: 'up' | 'down') => {
    setMusicPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const idx = pl.trackIds.indexOf(trackId);
        if (idx === -1) return pl;
        const target = dir === 'up' ? idx - 1 : idx + 1;
        if (target < 0 || target >= pl.trackIds.length) return pl;
        const nextIds = [...pl.trackIds];
        const [moved] = nextIds.splice(idx, 1);
        nextIds.splice(target, 0, moved);
        return { ...pl, trackIds: nextIds, updatedAt: new Date().toISOString() };
      })
    );
  }, []);

  const deleteAudioTrack = useCallback(
    (trackId: string) => {
      if (currentTrackId === trackId) stopAudio();
      setAudioTracks((prev) => prev.filter((t) => t.id !== trackId));
      setMusicPlaylists((prev) =>
        prev.map((pl) => ({ ...pl, trackIds: pl.trackIds.filter((id) => id !== trackId) }))
      );
    },
    [currentTrackId, stopAudio]
  );

  // Sync Playlists to Google Sheets when changed & connected
  useEffect(() => {
    if (!driveState.connected || !driveState.spreadsheetId) return;
    const rows = musicPlaylists.map((pl) => [
      pl.id,
      pl.name,
      pl.category,
      'music',
      pl.updatedAt,
      JSON.stringify(pl.trackIds),
    ]);
    const timer = window.setTimeout(() => {
      void pushMetadataToSheets('Playlists', rows);
    }, 1200);
    return () => window.clearTimeout(timer);
  }, [musicPlaylists, driveState.connected, driveState.spreadsheetId, pushMetadataToSheets]);

  // Video & YouTube actions
  const addVideoFromMedia = useCallback(
    (media: MediaItem) => {
      const existing = videoItems.find((v) => v.mediaId === media.id);
      if (existing) {
        setActiveVideoId(existing.id);
        return existing;
      }
      const item: VideoItem = {
        id: `vid_${media.id}`,
        title: media.name.replace(/\.[^.]+$/, ''),
        fileName: media.name,
        mimeType: media.mimeType,
        duration: media.duration || 0,
        size: media.size,
        mediaId: media.id,
        driveId: media.driveId,
        localBlobId: media.localBlobId,
        thumbnailDataUrl: media.thumbnailDataUrl,
        order: videoItems.length,
      };
      setVideoItems((prev) => [...prev, item]);
      setActiveVideoId(item.id);
      return item;
    },
    [videoItems]
  );

  const reorderVideo = useCallback((id: string, dir: 'up' | 'down') => {
    setVideoItems((prev) => {
      const idx = prev.findIndex((v) => v.id === id);
      if (idx === -1) return prev;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy.map((v, i) => ({ ...v, order: i }));
    });
  }, []);

  const renameVideoItem = useCallback((id: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setVideoItems((prev) => prev.map((v) => (v.id === id ? { ...v, title: clean } : v)));
  }, []);

  const removeVideoItem = useCallback((id: string) => {
    setVideoItems((prev) => prev.filter((v) => v.id !== id));
    if (activeVideoId === id) setActiveVideoId(null);
  }, [activeVideoId]);

  const addYoutubeItem = useCallback(
    (item: Omit<YouTubeItem, 'id' | 'order'>) => {
      const created: YouTubeItem = {
        ...item,
        id: `yt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        order: youtubeItems.length,
      };
      setYoutubeItems((prev) => {
        const next = [...prev, created];
        if (driveState.connected && driveState.spreadsheetId) {
          void pushMetadataToSheets(
            'YouTubeLinks',
            next.map((y) => [y.id, y.videoId, y.url, y.title, y.thumbnail, y.category, String(y.order)])
          );
        }
        return next;
      });
      setActiveYoutubeId(created.id);
      notify('Tautan YouTube ditambahkan ke playlist.', 'success');
    },
    [youtubeItems.length, driveState.connected, driveState.spreadsheetId, pushMetadataToSheets, notify]
  );

  const updateYoutubeItem = useCallback(
    (id: string, updates: Partial<YouTubeItem>) => {
      setYoutubeItems((prev) => {
        const next = prev.map((y) => (y.id === id ? { ...y, ...updates } : y));
        if (driveState.connected && driveState.spreadsheetId) {
          void pushMetadataToSheets(
            'YouTubeLinks',
            next.map((y) => [y.id, y.videoId, y.url, y.title, y.thumbnail, y.category, String(y.order)])
          );
        }
        return next;
      });
    },
    [driveState.connected, driveState.spreadsheetId, pushMetadataToSheets]
  );

  const deleteYoutubeItem = useCallback(
    (id: string) => {
      setYoutubeItems((prev) => {
        const next = prev.filter((y) => y.id !== id);
        if (driveState.connected && driveState.spreadsheetId) {
          void pushMetadataToSheets(
            'YouTubeLinks',
            next.map((y) => [y.id, y.videoId, y.url, y.title, y.thumbnail, y.category, String(y.order)])
          );
        }
        return next;
      });
      if (activeYoutubeId === id) setActiveYoutubeId(null);
    },
    [activeYoutubeId, driveState.connected, driveState.spreadsheetId, pushMetadataToSheets]
  );

  const reorderYoutubeItem = useCallback((id: string, dir: 'up' | 'down') => {
    setYoutubeItems((prev) => {
      const idx = prev.findIndex((y) => y.id === id);
      if (idx === -1) return prev;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy.map((y, i) => ({ ...y, order: i }));
    });
  }, []);

  const updateStageOverlay = useCallback((updates: Partial<StageOverlayState>) => {
    setStageOverlay((prev) => ({ ...prev, ...updates }));
  }, []);

  const setStageTimer = useCallback((durationSec: number, label?: string, autoStart = false) => {
    const clean = Math.max(10, Math.min(86400, Math.round(durationSec)));
    setStageOverlay((prev) => ({
      ...prev,
      showTimer: true,
      timerDurationSec: clean,
      timerRemainingSec: clean,
      timerLabel: label !== undefined ? label : prev.timerLabel,
      timerRunning: autoStart,
    }));
  }, []);

  const resetStageTimer = useCallback(() => {
    setStageOverlay((prev) => ({
      ...prev,
      timerRemainingSec: prev.timerDurationSec,
      timerRunning: false,
    }));
  }, []);

  const addRundownCue = useCallback((cue: Omit<RundownCue, 'id'>) => {
    const created: RundownCue = {
      ...cue,
      id: `cue_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    };
    setRundownCues((prev) => [...prev, created]);
    return created;
  }, []);

  const updateRundownCue = useCallback((id: string, updates: Partial<RundownCue>) => {
    setRundownCues((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));
  }, []);

  const deleteRundownCue = useCallback(
    (id: string) => {
      setRundownCues((prev) => prev.filter((c) => c.id !== id));
      if (activeCueId === id) setActiveCueId(null);
    },
    [activeCueId]
  );

  const reorderRundownCue = useCallback((id: string, dir: 'up' | 'down') => {
    setRundownCues((prev) => {
      const idx = prev.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }, []);

  // Presentation Materials CRUD
  const addMaterialFromMedia = useCallback((media: MediaItem): MaterialItem => {
    const cleanTitle = media.name.replace(/\.[^/.]+$/, '');
    const kind = detectMaterialKind(media.name, media.mimeType);
    const created: MaterialItem = {
      id: `mat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle || media.name,
      fileName: media.name,
      mimeType: media.mimeType || 'application/octet-stream',
      kind,
      size: media.size,
      uploadedAt: media.uploadedAt || new Date().toISOString(),
      mediaId: media.id,
      driveId: media.driveId,
      localBlobId: media.localBlobId,
      order: Date.now(),
    };
    setMaterialItems((prev) => {
      const existing = prev.find((m) => m.mediaId === media.id);
      if (existing) return prev;
      return [...prev, { ...created, order: prev.length }];
    });
    setActiveMaterialId(created.id);
    return created;
  }, []);

  const addMaterialFromLink = useCallback(
    (opts: { title: string; url: string; notes?: string }): MaterialItem | null => {
      const built = buildMaterialEmbedUrl(opts.url);
      if (!built) {
        notify('Masukkan tautan HTTP/HTTPS yang valid.', 'error');
        return null;
      }
      const created: MaterialItem = {
        id: `mat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title: opts.title.trim() || `Materi ${built.providerLabel}`,
        fileName: built.providerLabel,
        mimeType: 'text/uri-list',
        kind: 'link',
        size: 0,
        uploadedAt: new Date().toISOString(),
        externalUrl: opts.url.trim(),
        embedUrl: built.embedUrl,
        notes: opts.notes?.trim() || undefined,
        order: Date.now(),
      };
      setMaterialItems((prev) => [...prev, { ...created, order: prev.length }]);
      setActiveMaterialId(created.id);
      notify(`Tautan materi "${created.title}" ditambahkan.`, 'success');
      return created;
    },
    [notify]
  );

  const renameMaterialItem = useCallback((id: string, title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setMaterialItems((prev) => prev.map((m) => (m.id === id ? { ...m, title: clean } : m)));
  }, []);

  const updateMaterialNotes = useCallback((id: string, notes: string) => {
    setMaterialItems((prev) => prev.map((m) => (m.id === id ? { ...m, notes: notes.trim() || undefined } : m)));
  }, []);

  const deleteMaterialItem = useCallback(
    (id: string) => {
      setMaterialItems((prev) => prev.filter((m) => m.id !== id));
      if (activeMaterialId === id) setActiveMaterialId(null);
      notify('Materi dihapus dari daftar.', 'info');
    },
    [activeMaterialId, notify]
  );

  const reorderMaterialItem = useCallback((id: string, dir: 'up' | 'down') => {
    setMaterialItems((prev) => {
      const idx = prev.findIndex((m) => m.id === id);
      if (idx === -1) return prev;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy.map((m, i) => ({ ...m, order: i }));
    });
  }, []);

  const launchRundownCue = useCallback(
    async (id: string, opts?: { openPresentation?: boolean; startTimer?: boolean }) => {
      const cue = rundownCues.find((c) => c.id === id);
      if (!cue) return;
      setActiveCueId(cue.id);
      setStageOverlay((prev) => ({ ...prev, screenBlank: 'none' }));

      setPresentationStageMode(cue.stageMode);
      if (cue.stageMode === 'design' && cue.projectId) {
        const exists = projects.some((p) => p.id === cue.projectId);
        if (exists) setActiveProjectId(cue.projectId);
      } else if (cue.stageMode === 'video' && cue.videoId) {
        setActiveVideoId(cue.videoId);
        if (settings.autoPauseMusicOnVideo && isPlayingAudio) {
          toggleAudioPlay();
        }
      } else if (cue.stageMode === 'youtube' && cue.youtubeId) {
        setActiveYoutubeId(cue.youtubeId);
        if (settings.autoPauseMusicOnVideo && isPlayingAudio) {
          toggleAudioPlay();
        }
      } else if (cue.stageMode === 'material' && cue.materialId) {
        setActiveMaterialId(cue.materialId);
      }

      if (cue.trackId && (cue.stageMode === 'design' || cue.stageMode === 'material')) {
        const trackExists = audioTracks.some((t) => t.id === cue.trackId);
        if (trackExists) {
          await playTrack(cue.trackId);
        }
      }

      if (cue.tickerText && cue.tickerText.trim()) {
        setStageOverlay((prev) => ({
          ...prev,
          showTicker: true,
          tickerText: cue.tickerText!.trim(),
        }));
      }

      if (opts?.startTimer && cue.durationMin > 0) {
        setStageTimer(cue.durationMin * 60, cue.title, true);
      }

      if (opts?.openPresentation) {
        setPresentationOpen(true);
      }
      notify(`Cue aktif: ${cue.title}`, 'success');
    },
    [
      rundownCues,
      projects,
      audioTracks,
      playTrack,
      settings.autoPauseMusicOnVideo,
      isPlayingAudio,
      toggleAudioPlay,
      setStageTimer,
      notify,
    ]
  );

  const updateSettings = useCallback((updates: Partial<StudioSettings>) => {
    setSettings((prev) => ({ ...prev, ...updates }));
  }, []);

  const exportWorkspaceBackup = useCallback(() => {
    const payload = {
      app: 'EVENT_STUDIO',
      version: 1,
      exportedAt: new Date().toISOString(),
      projects,
      rundownCues,
      musicPlaylists,
      youtubeItems,
      materialItems,
      settings,
      stageOverlay: { ...stageOverlay, timerRunning: false, screenBlank: 'none' },
    };
    return JSON.stringify(payload, null, 2);
  }, [projects, rundownCues, musicPlaylists, youtubeItems, materialItems, settings, stageOverlay]);

  const importWorkspaceBackup = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText) as Record<string, unknown>;
        if (!parsed || typeof parsed !== 'object' || parsed.app !== 'EVENT_STUDIO') {
          notify('File backup bukan format EVENT STUDIO yang valid.', 'error');
          return false;
        }
        if (Array.isArray(parsed.projects) && parsed.projects.length > 0) {
          const list = parsed.projects as DesignProject[];
          setProjects(list);
          setActiveProjectId(list[0].id);
          try {
            localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(list));
          } catch {
            // ignore
          }
        }
        if (Array.isArray(parsed.rundownCues)) {
          setRundownCues(parsed.rundownCues as RundownCue[]);
        }
        if (Array.isArray(parsed.musicPlaylists) && parsed.musicPlaylists.length > 0) {
          setMusicPlaylists(parsed.musicPlaylists as MusicPlaylist[]);
        }
        if (Array.isArray(parsed.youtubeItems)) {
          setYoutubeItems(parsed.youtubeItems as YouTubeItem[]);
        }
        if (Array.isArray(parsed.materialItems)) {
          setMaterialItems(parsed.materialItems as MaterialItem[]);
        }
        if (parsed.settings && typeof parsed.settings === 'object') {
          setSettings((prev) => ({ ...prev, ...(parsed.settings as Partial<StudioSettings>) }));
        }
        if (parsed.stageOverlay && typeof parsed.stageOverlay === 'object') {
          setStageOverlay((prev) => ({
            ...prev,
            ...(parsed.stageOverlay as Partial<StageOverlayState>),
            timerRunning: false,
            screenBlank: 'none',
          }));
        }
        notify('Backup workspace berhasil dipulihkan.', 'success');
        return true;
      } catch {
        notify('Gagal membaca file backup JSON.', 'error');
        return false;
      }
    },
    [notify]
  );

  const value: StudioContextValue = {
    activeMenu,
    setActiveMenu,
    presentationOpen,
    setPresentationOpen,
    presentationStageMode,
    setPresentationStageMode,
    projects,
    activeProjectId: activeProject?.id || '',
    activeProject,
    setActiveProjectId,
    updateActiveProject,
    pushUndoSnapshot,
    undo,
    redo,
    canUndo,
    canRedo,
    createNewProject,
    duplicateActiveProject,
    loadTemplateIntoNewProject,
    importProjectJson,
    importSharedProject,
    importProjectPackage,
    saveActiveProject,
    deleteProject,
    mediaItems,
    customFolders,
    uploadMediaFiles,
    saveBlobAsset,
    renameMediaItem,
    moveMediaItem,
    deleteMediaItem,
    createCustomFolder,
    resolveMediaUrl,
    resolveMediaBlob,
    audioTracks,
    musicPlaylists,
    activePlaylistId,
    setActivePlaylistId,
    currentTrackId,
    currentTrack,
    isPlayingAudio,
    audioTime,
    audioDuration,
    volume,
    setVolume,
    muted,
    setMuted,
    repeatMode,
    setRepeatMode,
    shuffle,
    setShuffle,
    autoplayAudio,
    setAutoplayAudio,
    fadeInSec,
    setFadeInSec,
    fadeOutSec,
    setFadeOutSec,
    crossfadeSec,
    setCrossfadeSec,
    queueTrackIds,
    addToQueue,
    removeFromQueue,
    clearQueue,
    playTrack,
    toggleAudioPlay,
    stopAudio,
    nextTrack,
    prevTrack,
    seekAudio,
    addAudioTrackFromMedia,
    renameAudioTrack,
    updateAudioTrackCategory,
    createMusicPlaylist,
    deleteMusicPlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    deleteAudioTrack,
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
    youtubeItems,
    activeYoutubeId,
    setActiveYoutubeId,
    addYoutubeItem,
    updateYoutubeItem,
    deleteYoutubeItem,
    reorderYoutubeItem,
    driveState,
    signInWithGoogle,
    signOutGoogle,
    syncWithDrive,
    materialItems,
    activeMaterialId,
    setActiveMaterialId,
    addMaterialFromMedia,
    addMaterialFromLink,
    renameMaterialItem,
    updateMaterialNotes,
    deleteMaterialItem,
    reorderMaterialItem,
    rundownCues,
    activeCueId,
    setActiveCueId,
    addRundownCue,
    updateRundownCue,
    deleteRundownCue,
    reorderRundownCue,
    launchRundownCue,
    stageOverlay,
    updateStageOverlay,
    setStageTimer,
    resetStageTimer,
    settings,
    updateSettings,
    exportWorkspaceBackup,
    importWorkspaceBackup,
    toasts,
    notify,
    confirmRequest,
    requestConfirm,
    closeConfirm,
  };

  return <StudioContext.Provider value={value}>{children}</StudioContext.Provider>;
};

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used within StudioProvider');
  return ctx;
}

export { CATEGORY_SUBCATEGORIES };
