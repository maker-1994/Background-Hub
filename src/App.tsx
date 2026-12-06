/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronRight,
  FileText,
  Film,
  FolderKanban,
  FolderOpen,
  Gem,
  Info,
  Layers,
  LayoutDashboard,
  LayoutTemplate,
  ListChecks,
  Menu,
  MonitorPlay,
  Moon,
  Music,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Search,
  Settings,
  Share2,
  SkipForward,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { PresentationOverlay } from './components/PresentationOverlay';
import { ShareDesignModal } from './components/ShareDesignModal';
import { SharedStageView } from './components/SharedStageView';
import { StudioProvider, useStudio } from './context/StudioContext';
import type { DesignProject, MenuKey } from './types/studio';
import { decodeDesignSharePayload, parseShareHash } from './utils/shareLink';
import { AnimationStudioView } from './views/AnimationStudioView';
import { BackgroundDesignerView } from './views/BackgroundDesignerView';
import { DashboardView } from './views/DashboardView';
import { FileManagerView } from './views/FileManagerView';
import { MaterialsView } from './views/MaterialsView';
import { MediaOrganizerView } from './views/MediaOrganizerView';
import { MusicPlayerView } from './views/MusicPlayerView';
import { OrnamentsView } from './views/OrnamentsView';
import { RundownView } from './views/RundownView';
import { SettingsView } from './views/SettingsView';
import { TemplateLibraryView } from './views/TemplateLibraryView';
import { VideoPlayerView } from './views/VideoPlayerView';

interface NavItemDef {
  key: MenuKey;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

interface NavGroupDef {
  title: string;
  items: NavItemDef[];
}

const NAV_GROUPS: NavGroupDef[] = [
  {
    title: 'Studio',
    items: [
      { key: 'dashboard', label: 'Dashboard', subtitle: 'Ringkasan workspace acara', icon: LayoutDashboard },
      { key: 'designer', label: 'Background Designer', subtitle: 'Editor kanvas visual', icon: Palette },
      { key: 'templates', label: 'Template Desain', subtitle: 'Koleksi latar siap pakai', icon: LayoutTemplate },
      { key: 'animations', label: 'Animation Studio', subtitle: 'Efek gerak panggung', icon: Sparkles },
      { key: 'ornaments', label: 'Ornamen & Dekorasi', subtitle: 'Elemen dekoratif vektor', icon: Gem },
    ],
  },
  {
    title: 'Panggung & Media',
    items: [
      { key: 'music', label: 'Music Player', subtitle: 'Audio & playlist acara', icon: Music },
      { key: 'video', label: 'Video Player', subtitle: 'Video lokal & YouTube', icon: Film },
      { key: 'materials', label: 'Materi Presentasi', subtitle: 'PDF, Word, Excel & PPT', icon: FileText },
      { key: 'rundown', label: 'Rundown & Cue', subtitle: 'Susunan sesi & timer', icon: ListChecks },
    ],
  },
  {
    title: 'Arsip & Sistem',
    items: [
      { key: 'media', label: 'Media Organizer', subtitle: 'Pustaka aset lokal', icon: FolderOpen },
      { key: 'files', label: 'File Manager', subtitle: 'Kelola folder & berkas', icon: FolderKanban },
      { key: 'settings', label: 'Pengaturan', subtitle: 'Tema, penyimpanan & akun', icon: Settings },
    ],
  },
];

const ALL_NAV_ITEMS: NavItemDef[] = NAV_GROUPS.flatMap((g) => g.items);

const BrandMark: React.FC<{ className?: string }> = ({ className = 'h-7 w-7' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="esBrandGrad" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#4f46e5" />
        <stop offset="100%" stopColor="#0ea5e9" />
      </linearGradient>
    </defs>
    <rect x="2" y="2" width="28" height="28" rx="8" fill="url(#esBrandGrad)" />
    <rect x="7" y="9" width="18" height="11" rx="2.5" stroke="#ffffff" strokeWidth="1.9" />
    <path d="M13.8 12.4L18.6 14.5L13.8 16.6V12.4Z" fill="#ffffff" />
    <path d="M11 23.2H21" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" strokeOpacity="0.85" />
  </svg>
);

const StudioShell: React.FC = () => {
  const {
    activeMenu,
    setActiveMenu,
    setPresentationOpen,
    setPresentationStageMode,
    driveState,
    signInWithGoogle,
    projects,
    activeProject,
    setActiveProjectId,
    importSharedProject,
    currentTrack,
    isPlayingAudio,
    audioTime,
    audioDuration,
    toggleAudioPlay,
    nextTrack,
    settings,
    updateSettings,
    toasts,
    notify,
    confirmRequest,
    closeConfirm,
  } = useStudio();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [sharedStageProject, setSharedStageProject] = useState<DesignProject | null>(null);
  const [shareActiveOpen, setShareActiveOpen] = useState(false);
  const paletteInputRef = useRef<HTMLInputElement | null>(null);
  const lastHandledHashRef = useRef<string>('');

  // Handle cross-device shared design URLs (#share=stage:... or #share=edit:...)
  useEffect(() => {
    const processHash = async () => {
      const hash = window.location.hash;
      if (!hash || hash === lastHandledHashRef.current) return;
      const parsed = parseShareHash(hash);
      if (!parsed) return;
      lastHandledHashRef.current = hash;

      const decoded = await decodeDesignSharePayload(parsed.payload);
      if (!decoded) {
        notify('Link desain tidak valid atau sudah rusak.', 'error');
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        return;
      }

      if (parsed.mode === 'stage') {
        setSharedStageProject(decoded);
      } else {
        await importSharedProject(decoded, { nameSuffix: ' (Bersama)', silent: true });
        setActiveMenu('designer');
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
        notify(`Desain "${decoded.name}" berhasil dimuat beserta gambar & logonya.`, 'success');
      }
    };

    void processHash();
    const onHashChange = () => void processHash();
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [importSharedProject, notify, setActiveMenu]);

  const currentNav = ALL_NAV_ITEMS.find((n) => n.key === activeMenu) || ALL_NAV_ITEMS[0];
  const isDark = (settings.theme ?? 'dark') === 'dark';
  const storageMode = settings.storageMode ?? 'local';
  const audioProgressPct =
    audioDuration > 0 ? Math.min(100, Math.max(0, (audioTime / audioDuration) * 100)) : 0;

  // Global Cmd/Ctrl + K shortcut for quick command palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
      } else if (e.key === 'Escape' && paletteOpen) {
        setPaletteOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen]);

  useEffect(() => {
    if (paletteOpen) {
      setPaletteQuery('');
      window.setTimeout(() => paletteInputRef.current?.focus(), 20);
    }
  }, [paletteOpen]);

  const paletteResults = useMemo(() => {
    const q = paletteQuery.trim().toLowerCase();
    const navMatches = ALL_NAV_ITEMS.filter(
      (item) =>
        !q ||
        item.label.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
    );
    const projectMatches = projects
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.subCategory.toLowerCase().includes(q)
      )
      .slice(0, 5);
    return { navMatches, projectMatches };
  }, [paletteQuery, projects]);

  const renderView = () => {
    switch (activeMenu) {
      case 'dashboard':
        return <DashboardView />;
      case 'designer':
        return <BackgroundDesignerView />;
      case 'templates':
        return <TemplateLibraryView />;
      case 'animations':
        return <AnimationStudioView />;
      case 'ornaments':
        return <OrnamentsView />;
      case 'music':
        return <MusicPlayerView />;
      case 'video':
        return <VideoPlayerView />;
      case 'materials':
        return <MaterialsView />;
      case 'rundown':
        return <RundownView />;
      case 'media':
        return <MediaOrganizerView />;
      case 'files':
        return <FileManagerView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  if (sharedStageProject) {
    return (
      <SharedStageView
        project={sharedStageProject}
        onImportAndEdit={async (proj) => {
          await importSharedProject(proj, { nameSuffix: ' (Bersama)', silent: true });
          setSharedStageProject(null);
          setActiveMenu('designer');
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
          notify(`Desain "${proj.name}" disimpan ke studio lokal Anda beserta asetnya.`, 'success');
        }}
        onExitToStudio={() => {
          setSharedStageProject(null);
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }}
      />
    );
  }

  return (
    <div className="flex min-h-screen studio-canvas-bg text-[#1e2430] dark:text-[#d8dee9]">
      {/* Desktop Sidebar */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 flex-col justify-between border-r border-stone-200/80 bg-[#fdfcf9]/95 backdrop-blur-xl transition-[width] duration-200 dark:border-slate-800/75 dark:bg-[#10151f]/95 lg:flex ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[252px]'
        }`}
      >
        {/* Top Brand Header */}
        <div className="flex min-h-0 flex-1 flex-col">
          <div
            className={`flex h-16 shrink-0 items-center border-b border-slate-200/75 dark:border-slate-800/75 ${
              sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-4'
            }`}
          >
            <button
              type="button"
              onClick={() => setActiveMenu('dashboard')}
              className="flex min-w-0 items-center gap-2.5 text-left"
              title="EVENT STUDIO"
            >
              <BrandMark className="h-7 w-7 shrink-0" />
              {!sidebarCollapsed && (
                <span className="truncate font-display text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-50">
                  EVENT STUDIO
                </span>
              )}
            </button>
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                title="Ringkas sidebar"
                aria-label="Ringkas sidebar"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800/70 dark:hover:text-slate-200"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
            )}
          </div>

          {sidebarCollapsed && (
            <div className="flex justify-center pt-2.5">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(false)}
                title="Perluas sidebar"
                aria-label="Perluas sidebar"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800/70 dark:hover:text-slate-200"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Grouped Navigation */}
          <nav className="min-h-0 flex-1 space-y-5 overflow-y-auto px-2.5 py-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                {!sidebarCollapsed && (
                  <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                    {group.title}
                  </p>
                )}
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = activeMenu === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => setActiveMenu(item.key)}
                        title={sidebarCollapsed ? item.label : undefined}
                        className={`group relative flex w-full items-center rounded-lg text-left text-[12.5px] font-medium whitespace-nowrap ${
                          sidebarCollapsed
                            ? 'justify-center px-0 py-2.5'
                            : 'gap-3 px-3 py-2'
                        } ${
                          active
                            ? 'bg-indigo-50/90 text-indigo-700 dark:bg-indigo-500/[0.14] dark:text-indigo-200'
                            : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/55 dark:hover:text-slate-100'
                        }`}
                      >
                        {active && (
                          <span
                            aria-hidden="true"
                            className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full bg-indigo-600 dark:bg-indigo-400"
                          />
                        )}
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            active
                              ? 'text-indigo-600 dark:text-indigo-400'
                              : 'text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-200'
                          }`}
                        />
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Persistent Mini Music Controller & Account */}
        <div className="shrink-0 space-y-2.5 border-t border-slate-200/75 p-3 dark:border-slate-800/75">
          {currentTrack && !sidebarCollapsed && (
            <div className="overflow-hidden rounded-xl border border-slate-200/80 bg-slate-50/90 p-2.5 dark:border-slate-800 dark:bg-slate-900/70">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    {isPlayingAudio && (
                      <span className="flex h-3 items-end gap-[2px] shrink-0" aria-hidden="true">
                        <span className="eq-bar h-full bg-indigo-500" style={{ animationDelay: '0ms' }} />
                        <span className="eq-bar h-full bg-indigo-500" style={{ animationDelay: '180ms' }} />
                        <span className="eq-bar h-full bg-indigo-500" style={{ animationDelay: '340ms' }} />
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveMenu('music')}
                      className="truncate text-left text-[11.5px] font-semibold text-slate-800 hover:text-indigo-600 dark:text-slate-100 dark:hover:text-indigo-300"
                    >
                      {currentTrack.title}
                    </button>
                  </div>
                  <p className="mt-0.5 text-[10px] text-slate-500 dark:text-slate-400">
                    {isPlayingAudio ? 'Sedang diputar' : 'Jeda'}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={toggleAudioPlay}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm hover:bg-indigo-500"
                    title={isPlayingAudio ? 'Pause' : 'Play'}
                  >
                    {isPlayingAudio ? (
                      <Pause className="h-3.5 w-3.5" />
                    ) : (
                      <Play className="ml-0.5 h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={nextTrack}
                    className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                    title="Lagu berikutnya"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-indigo-500 transition-[width] duration-300"
                  style={{ width: `${audioProgressPct}%` }}
                />
              </div>
            </div>
          )}

          {currentTrack && sidebarCollapsed && (
            <button
              type="button"
              onClick={toggleAudioPlay}
              title={`${isPlayingAudio ? 'Jeda' : 'Putar'}: ${currentTrack.title}`}
              className="mx-auto flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm hover:bg-indigo-500"
            >
              {isPlayingAudio ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>
          )}

          {!sidebarCollapsed &&
            (driveState.connected ? (
              <button
                type="button"
                onClick={() => setActiveMenu('settings')}
                className="flex w-full items-center gap-2.5 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-left text-xs hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900/50 dark:hover:bg-slate-800/80"
              >
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600/15 font-display text-[11px] font-bold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                  {(driveState.userName || driveState.userEmail || 'G').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {driveState.userName || 'Google Drive Aktif'}
                  </p>
                  <p className="truncate text-[10.5px] text-slate-500 dark:text-slate-400">
                    {driveState.userEmail}
                  </p>
                </div>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="gsi-material-button w-full"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg version="1.1" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" style={{ display: 'block' }}>
                      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">Sign in with Google</span>
                </div>
              </button>
            ))}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 flex w-72 flex-col border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-[#080c17]">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <BrandMark className="h-7 w-7" />
                <span className="font-display text-sm font-bold text-slate-900 dark:text-slate-50">
                  EVENT STUDIO
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-5 overflow-y-auto p-3">
              {NAV_GROUPS.map((group) => (
                <div key={group.title}>
                  <p className="mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                    {group.title}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeMenu === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => {
                            setActiveMenu(item.key);
                            setMobileMenuOpen(false);
                          }}
                          className={`relative flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium ${
                            active
                              ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-200'
                              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          {active && (
                            <span
                              aria-hidden="true"
                              className="absolute top-1.5 bottom-1.5 left-0 w-[3px] rounded-r-full bg-indigo-600 dark:bg-indigo-400"
                            />
                          )}
                          <Icon className="h-4 w-4 shrink-0" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Refined Glassmorphic Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-stone-200/80 bg-[#fdfcf9]/82 px-4 backdrop-blur-xl dark:border-slate-800/70 dark:bg-[#0d1117]/82 lg:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[13px] font-medium">
                <span className="hidden text-slate-400 dark:text-slate-500 sm:inline">
                  EVENT STUDIO
                </span>
                <ChevronRight className="hidden h-3.5 w-3.5 text-slate-300 dark:text-slate-700 sm:inline" />
                <span className="truncate font-display font-semibold text-slate-900 dark:text-slate-50">
                  {currentNav.label}
                </span>
              </div>
              <p className="hidden truncate text-[11px] text-slate-500 dark:text-slate-400 md:block">
                {currentNav.subtitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {/* Quick Jump Command Palette Trigger */}
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              title="Pencarian cepat (Ctrl+K)"
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200/90 bg-slate-50/90 px-2.5 text-xs text-slate-500 hover:border-slate-300 hover:bg-white hover:text-slate-800 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200 sm:px-3"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Cari cepat...</span>
              <span className="hidden font-mono-tabular text-[10px] text-slate-400 dark:text-slate-500 md:inline">
                Ctrl K
              </span>
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
              aria-label="Ubah tema terang atau gelap"
              title={isDark ? 'Aktifkan Tema Terang' : 'Aktifkan Tema Gelap'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200/90 bg-slate-50/90 px-2.5 text-xs font-medium text-slate-700 hover:border-slate-300 hover:bg-white dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-slate-700 dark:hover:bg-slate-800 sm:px-3 whitespace-nowrap shrink-0"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Moon className="h-3.5 w-3.5 text-indigo-600" />
              )}
              <span className="hidden sm:inline">{isDark ? 'Terang' : 'Gelap'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPresentationStageMode(activeMenu === 'materials' ? 'material' : 'design');
                setPresentationOpen(true);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-indigo-600 px-3.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/25 hover:bg-indigo-500 active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <MonitorPlay className="h-3.5 w-3.5" />
              <span>Mode Presentasi</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <div key={activeMenu} className="studio-view-enter mx-auto max-w-[1440px]">
            {renderView()}
          </div>
        </main>

        <footer className="border-t border-stone-200/75 px-4 py-3.5 dark:border-slate-800/65 lg:px-6">
          <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
            <span>
              EVENT STUDIO <span aria-hidden="true">·</span>{' '}
              {storageMode === 'drive' && driveState.connected
                ? 'Penyimpanan Lokal & Drive'
                : 'Penyimpanan Lokal Perangkat'}
            </span>
            <div className="footer-credit-scene" title="Created by Karakter Figuran">
              <span className="footer-credit-flip tracking-wide text-slate-500 dark:text-slate-400">
                <span>Created by</span>
                <span className="font-display font-semibold text-indigo-600 dark:text-indigo-400">
                  Karakter Figuran
                </span>
              </span>
            </div>
          </div>
        </footer>
      </div>

      {/* Quick Command Palette Modal (Ctrl+K) */}
      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 px-4 pt-[12vh] backdrop-blur-sm dark:bg-black/75"
          onClick={() => setPaletteOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0c1222]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
              <Search className="h-4 w-4 shrink-0 text-slate-400" />
              <input
                ref={paletteInputRef}
                type="text"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                placeholder="Loncat ke menu, buka desain, atau jalankan aksi..."
                className="min-w-0 flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[56vh] overflow-y-auto p-2">
              {paletteResults.navMatches.length > 0 && (
                <div className="mb-2">
                  <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                    Navigasi Menu
                  </p>
                  {paletteResults.navMatches.map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => {
                          setActiveMenu(item.key);
                          setPaletteOpen(false);
                        }}
                        className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                          <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                            {item.label}
                          </span>
                        </span>
                        <span className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                          {item.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {paletteResults.projectMatches.length > 0 && (
                <div className="border-t border-slate-100 pt-2 dark:border-slate-800/80">
                  <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                    Desain Tersimpan
                  </p>
                  {paletteResults.projectMatches.map((proj) => (
                    <button
                      key={proj.id}
                      type="button"
                      onClick={() => {
                        setActiveProjectId(proj.id);
                        setActiveMenu('designer');
                        setPaletteOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-xs hover:bg-indigo-50 dark:hover:bg-indigo-500/15"
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Layers className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                        <span className="truncate font-medium text-slate-800 dark:text-slate-100">
                          {proj.name}
                        </span>
                      </span>
                      <span className="truncate text-[11px] text-slate-400 dark:text-slate-500">
                        {proj.subCategory} · {proj.aspectRatio}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="mt-2 border-t border-slate-100 pt-2 dark:border-slate-800/80">
                <p className="px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
                  Aksi Cepat
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setPresentationStageMode('design');
                    setPresentationOpen(true);
                    setPaletteOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-indigo-50 dark:text-slate-100 dark:hover:bg-indigo-500/15"
                >
                  <MonitorPlay className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Buka Mode Presentasi Layar Penuh
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShareActiveOpen(true);
                    setPaletteOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-indigo-50 dark:text-slate-100 dark:hover:bg-indigo-500/15"
                >
                  <Share2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  Bagikan Link Desain Aktif ({activeProject.name})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    updateSettings({ theme: isDark ? 'light' : 'dark' });
                    setPaletteOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-slate-800 hover:bg-indigo-50 dark:text-slate-100 dark:hover:bg-indigo-500/15"
                >
                  {isDark ? (
                    <Sun className="h-4 w-4 text-amber-400" />
                  ) : (
                    <Moon className="h-4 w-4 text-indigo-600" />
                  )}
                  Ganti ke {isDark ? 'Tema Terang' : 'Tema Gelap'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Quick Share Modal triggered from Command Palette */}
      <ShareDesignModal
        project={shareActiveOpen ? activeProject : null}
        onClose={() => setShareActiveOpen(false)}
      />

      {/* Fullscreen Live Event Mode */}
      <PresentationOverlay />

      {/* Explicit Confirmation Modal for Destructive Actions */}
      {confirmRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm dark:bg-black/75">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0c1222]">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {confirmRequest.title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              {confirmRequest.message}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                disabled={confirmBusy}
                onClick={closeConfirm}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={confirmBusy}
                onClick={async () => {
                  setConfirmBusy(true);
                  try {
                    await confirmRequest.onConfirm();
                  } finally {
                    setConfirmBusy(false);
                    closeConfirm();
                  }
                }}
                className={`rounded-lg px-4 py-2 text-xs font-medium text-white ${
                  confirmRequest.dangerous
                    ? 'bg-red-600 hover:bg-red-500'
                    : 'bg-indigo-600 hover:bg-indigo-500'
                }`}
              >
                {confirmBusy ? 'Memproses...' : confirmRequest.confirmLabel || 'Konfirmasi'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div className="fixed right-4 bottom-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`studio-view-enter flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-xs shadow-xl backdrop-blur-md ${
              t.type === 'success'
                ? 'border-emerald-300/80 bg-emerald-50/95 text-emerald-900 dark:border-emerald-500/35 dark:bg-emerald-950/90 dark:text-emerald-200'
                : t.type === 'error'
                ? 'border-red-300/80 bg-red-50/95 text-red-900 dark:border-red-500/35 dark:bg-red-950/90 dark:text-red-200'
                : 'border-slate-200 bg-white/95 text-slate-800 dark:border-slate-700 dark:bg-slate-900/95 dark:text-slate-200'
            }`}
          >
            {t.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : t.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            ) : (
              <Info className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            )}
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <StudioProvider>
      <StudioShell />
    </StudioProvider>
  );
}
