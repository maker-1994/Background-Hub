/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Film,
  FolderKanban,
  FolderOpen,
  Gem,
  Info,
  LayoutDashboard,
  LayoutTemplate,
  ListChecks,
  Menu,
  MonitorPlay,
  Moon,
  Music,
  Palette,
  Pause,
  Play,
  Settings,
  SkipForward,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { PresentationOverlay } from './components/PresentationOverlay';
import { StudioProvider, useStudio } from './context/StudioContext';
import type { MenuKey } from './types/studio';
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

const NAV_ITEMS: Array<{ key: MenuKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'designer', label: 'Background Designer', icon: Palette },
  { key: 'templates', label: 'Template Desain', icon: LayoutTemplate },
  { key: 'animations', label: 'Animation Studio', icon: Sparkles },
  { key: 'ornaments', label: 'Ornamen & Dekorasi', icon: Gem },
  { key: 'music', label: 'Music Player', icon: Music },
  { key: 'video', label: 'Video Player', icon: Film },
  { key: 'materials', label: 'Materi Presentasi', icon: FileText },
  { key: 'rundown', label: 'Rundown & Cue', icon: ListChecks },
  { key: 'media', label: 'Media Organizer', icon: FolderOpen },
  { key: 'files', label: 'File Manager', icon: FolderKanban },
  { key: 'settings', label: 'Pengaturan', icon: Settings },
];

const StudioShell: React.FC = () => {
  const {
    activeMenu,
    setActiveMenu,
    setPresentationOpen,
    setPresentationStageMode,
    driveState,
    signInWithGoogle,
    currentTrack,
    isPlayingAudio,
    toggleAudioPlay,
    nextTrack,
    settings,
    updateSettings,
    toasts,
    confirmRequest,
    closeConfirm,
  } = useStudio();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.key === activeMenu) || NAV_ITEMS[0];
  const isDark = (settings.theme ?? 'dark') === 'dark';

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

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060913] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#080d1a] lg:flex">
        <div>
          <div className="flex h-16 items-center px-5 border-b border-slate-200 dark:border-slate-800/80">
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap">
              EVENT STUDIO
            </span>
          </div>

          <nav className="space-y-1 p-3">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeMenu === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveMenu(item.key)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Persistent Mini Music Controller */}
        <div className="border-t border-slate-200 dark:border-slate-800/80 p-3">
          {currentTrack && (
            <div className="mb-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 p-2.5">
              <p className="truncate text-[11px] font-medium text-slate-800 dark:text-slate-200">
                {currentTrack.title}
              </p>
              <div className="mt-2 flex items-center justify-between">
                <span className="text-[10px] text-slate-500 dark:text-slate-400">
                  {isPlayingAudio ? 'Sedang diputar' : 'Jeda'}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={toggleAudioPlay}
                    className="rounded bg-indigo-600 p-1 text-white hover:bg-indigo-500"
                    title={isPlayingAudio ? 'Pause' : 'Play'}
                  >
                    {isPlayingAudio ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                  </button>
                  <button
                    type="button"
                    onClick={nextTrack}
                    className="rounded border border-slate-300 dark:border-slate-700 p-1 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800"
                    title="Lagu berikutnya"
                  >
                    <SkipForward className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {driveState.connected ? (
            <button
              type="button"
              onClick={() => setActiveMenu('settings')}
              className="flex w-full items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-900"
            >
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-slate-800 dark:text-slate-200">
                  {driveState.userName || 'Google Drive Aktif'}
                </p>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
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
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-50 flex w-64 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#080d1a] p-4">
            <div className="mb-4 flex items-center justify-between">
              <span className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                EVENT STUDIO
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded p-1 text-slate-500 dark:text-slate-400"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="space-y-1">
              {NAV_ITEMS.map((item) => {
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
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean 3-Zone Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#060913]/90 px-4 backdrop-blur-md lg:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-slate-600 dark:text-slate-300 lg:hidden"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="truncate text-sm font-medium text-slate-500 dark:text-slate-300">
              EVENT STUDIO <span className="text-slate-300 dark:text-slate-600">/</span>{' '}
              <span className="text-slate-900 dark:text-slate-100">{currentNav.label}</span>
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => updateSettings({ theme: isDark ? 'light' : 'dark' })}
              aria-label="Ubah tema terang atau gelap"
              title={isDark ? 'Aktifkan Tema Terang' : 'Aktifkan Tema Gelap'}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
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
                setPresentationStageMode('design');
                setPresentationOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-indigo-500 whitespace-nowrap shrink-0"
            >
              <MonitorPlay className="h-3.5 w-3.5" />
              Mode Presentasi
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6">
          <div className="mx-auto max-w-[1440px]">{renderView()}</div>
        </main>

        <footer className="border-t border-slate-200/80 px-4 py-3 dark:border-slate-800/70 lg:px-6">
          <div className="mx-auto flex max-w-[1440px] items-center justify-end">
            <div className="footer-credit-scene">
              <span className="footer-credit-flip text-[11px] tracking-wide text-slate-500 dark:text-slate-400">
                <span>Created by</span>
                <span className="font-display font-semibold text-indigo-600 dark:text-indigo-400">
                  Karakter Figuran
                </span>
              </span>
            </div>
          </div>
        </footer>
      </div>

      {/* Fullscreen Live Event Mode */}
      <PresentationOverlay />

      {/* Explicit Confirmation Modal for Destructive Actions */}
      {confirmRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-6 shadow-2xl">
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
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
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
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 rounded-lg border px-4 py-2.5 text-xs shadow-xl backdrop-blur-md ${
              t.type === 'success'
                ? 'border-emerald-300 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-950/90 text-emerald-900 dark:text-emerald-200'
                : t.type === 'error'
                ? 'border-red-300 dark:border-red-500/40 bg-red-50 dark:bg-red-950/90 text-red-900 dark:text-red-200'
                : 'border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-slate-800 dark:text-slate-200'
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
