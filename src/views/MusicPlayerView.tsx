import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  FolderPlus,
  ListMusic,
  Pause,
  Play,
  Plus,
  Repeat,
  Repeat1,
  Search,
  Shuffle,
  SkipBack,
  SkipForward,
  Square,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { MusicCategory } from '../types/studio';
import { SOUNDBOARD_PRESETS } from '../utils/soundboard';

const MUSIC_CATEGORIES: MusicCategory[] = [
  'Musik pembukaan acara',
  'Musik penyambutan tamu',
  'Musik formal',
  'Musik instrumental',
  'Musik santai',
  'Musik motivasi',
  'Musik hiburan',
  'Musik penutup acara',
  'Playlist custom',
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const MusicPlayerView: React.FC = () => {
  const {
    audioTracks,
    musicPlaylists,
    activePlaylistId,
    setActivePlaylistId,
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
    uploadMediaFiles,
    mediaItems,
    addAudioTrackFromMedia,
    renameAudioTrack,
    updateAudioTrackCategory,
    createMusicPlaylist,
    deleteMusicPlaylist,
    addTrackToPlaylist,
    removeTrackFromPlaylist,
    reorderPlaylistTrack,
    deleteAudioTrack,
    triggerSoundEffect,
  } = useStudio();

  const [selectedCategory, setSelectedCategory] = useState<'Semua' | MusicCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingTrackId, setEditingTrackId] = useState<string | null>(null);
  const [editingTrackTitle, setEditingTrackTitle] = useState('');
  const [newPlName, setNewPlName] = useState('');
  const [newPlCat, setNewPlCat] = useState<MusicCategory>('Playlist custom');
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const audioUploadRef = useRef<HTMLInputElement | null>(null);

  const activePlaylist = useMemo(
    () => musicPlaylists.find((p) => p.id === activePlaylistId) || null,
    [musicPlaylists, activePlaylistId]
  );

  const mediaAudioFiles = useMemo(
    () => mediaItems.filter((m) => m.category === 'Musik' || m.mimeType.startsWith('audio/')),
    [mediaItems]
  );

  const filteredTracks = useMemo(() => {
    return audioTracks.filter((t) => {
      if (selectedCategory !== 'Semua' && t.category !== selectedCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          t.title.toLowerCase().includes(q) ||
          t.fileName.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [audioTracks, selectedCategory, searchQuery]);

  const handleUploadAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    await uploadMediaFiles(files, 'Musik', 'MUSIC');
    e.target.value = '';
  };

  const handleCreatePlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlName.trim()) return;
    createMusicPlaylist(newPlName, newPlCat);
    setNewPlName('');
  };

  const cycleRepeat = () => {
    if (repeatMode === 'off') setRepeatMode('all');
    else if (repeatMode === 'all') setRepeatMode('one');
    else setRepeatMode('off');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Music Player & Audio Acara
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Musik tetap berjalan mulus saat Anda berpindah ke Background Designer atau Mode Presentasi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={audioUploadRef}
            type="file"
            accept="audio/*"
            multiple
            onChange={handleUploadAudio}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => setShowMediaPicker(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <FolderPlus className="h-3.5 w-3.5 text-blue-500 dark:text-blue-400" />
            Ambil dari Media Organizer
          </button>
          <button
            type="button"
            onClick={() => audioUploadRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
          >
            <Upload className="h-3.5 w-3.5" />
            Unggah File Musik
          </button>
        </div>
      </div>

      {/* Main Player Console + Fade Settings */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-6 xl:col-span-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="min-w-0">
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                {currentTrack ? currentTrack.category : 'Belum Ada Lagu Dipilih'}
              </p>
              <h2 className="mt-1 truncate text-xl font-bold text-slate-900 dark:text-slate-50">
                {currentTrack ? currentTrack.title : 'Pilih lagu untuk memutar'}
              </h2>
              <p className="mt-0.5 truncate font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {currentTrack ? currentTrack.fileName : '—'}
              </p>
            </div>

            {/* Playback Transport Buttons */}
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setShuffle(!shuffle)}
                title="Acak (Shuffle)"
                className={`rounded-lg border p-2 transition-colors ${
                  shuffle
                    ? 'border-indigo-500 bg-indigo-600/15 text-indigo-600 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Shuffle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={prevTrack}
                title="Lagu Sebelumnya"
                className="rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={toggleAudioPlay}
                title={isPlayingAudio ? 'Pause' : 'Play'}
                className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo-600 text-white hover:bg-indigo-500"
              >
                {isPlayingAudio ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={stopAudio}
                title="Stop"
                className="rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Square className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={nextTrack}
                title="Lagu Berikutnya"
                className="rounded-lg border border-slate-200 dark:border-slate-800 p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={cycleRepeat}
                title={`Repeat: ${repeatMode}`}
                className={`rounded-lg border p-2 transition-colors ${
                  repeatMode !== 'off'
                    ? 'border-indigo-500 bg-indigo-600/15 text-indigo-600 dark:text-indigo-300'
                    : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {repeatMode === 'one' ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Seek Bar & Volume */}
          <div className="mt-6 space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-12 font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {formatTime(audioTime)}
              </span>
              <input
                type="range"
                min={0}
                max={Math.max(1, audioDuration || currentTrack?.duration || 1)}
                step={0.5}
                value={audioTime}
                onChange={(e) => seekAudio(Number(e.target.value))}
                className="flex-1 accent-indigo-500"
              />
              <span className="w-12 text-right font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                {formatTime(audioDuration || currentTrack?.duration || 0)}
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-800/80 pt-4">
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setMuted(!muted)}
                  className="rounded-md p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {muted || volume === 0 ? (
                    <VolumeX className="h-4 w-4 text-red-500 dark:text-red-400" />
                  ) : (
                    <Volume2 className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={muted ? 0 : volume}
                  onChange={(e) => {
                    if (muted) setMuted(false);
                    setVolume(Number(e.target.value));
                  }}
                  className="w-36 accent-indigo-500"
                />
                <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                  {Math.round((muted ? 0 : volume) * 100)}%
                </span>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={autoplayAudio}
                  onChange={(e) => setAutoplayAudio(e.target.checked)}
                  className="h-4 w-4 accent-indigo-600"
                />
                Autoplay lagu berikutnya
              </label>
            </div>
          </div>
        </div>

        {/* Transition & Crossfade Settings */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 xl:col-span-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Pengaturan Transisi Audio
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Kontrol kehalusan suara untuk acara live.
          </p>

          <div className="mt-4 space-y-4">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300">Fade In</span>
                <span className="font-mono-tabular text-indigo-600 dark:text-indigo-300">
                  {fadeInSec.toFixed(1)} dtk
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={0.2}
                value={fadeInSec}
                onChange={(e) => setFadeInSec(Number(e.target.value))}
                className="mt-1 w-full accent-indigo-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300">Fade Out</span>
                <span className="font-mono-tabular text-indigo-600 dark:text-indigo-300">
                  {fadeOutSec.toFixed(1)} dtk
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={5}
                step={0.2}
                value={fadeOutSec}
                onChange={(e) => setFadeOutSec(Number(e.target.value))}
                className="mt-1 w-full accent-indigo-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300">Crossfade Antar Lagu</span>
                <span className="font-mono-tabular text-indigo-600 dark:text-indigo-300">
                  {crossfadeSec.toFixed(1)} dtk
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={8}
                step={0.5}
                value={crossfadeSec}
                onChange={(e) => setCrossfadeSec(Number(e.target.value))}
                className="mt-1 w-full accent-indigo-500"
              />
            </div>

            <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
                  <Zap className="h-3.5 w-3.5 text-amber-500" />
                  Efek Suara Instan (SFX)
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {SOUNDBOARD_PRESETS.slice(0, 4).map((pad) => (
                  <button
                    key={pad.id}
                    type="button"
                    onClick={() => triggerSoundEffect(pad.id)}
                    className="truncate rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-[11px] font-medium text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                  >
                    {pad.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Playlists, Track Library & Queue */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Playlists Sidebar */}
        <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 xl:col-span-4">
          <div className="flex items-center gap-2">
            <ListMusic className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Daftar Playlist Acara
            </h3>
          </div>

          <div className="space-y-1.5">
            {musicPlaylists.map((pl) => (
              <div
                key={pl.id}
                onClick={() => setActivePlaylistId(pl.id)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  activePlaylistId === pl.id
                    ? 'border-indigo-500 bg-indigo-600/10 dark:bg-indigo-600/15 text-slate-900 dark:text-slate-50'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{pl.name}</p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{pl.category}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                    {pl.trackIds.length} lagu
                  </span>
                  {musicPlaylists.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteMusicPlaylist(pl.id);
                      }}
                      title="Hapus playlist"
                      className="rounded p-1 text-slate-400 hover:text-red-500 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleCreatePlaylist}
            className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-4"
          >
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Buat Playlist Baru</p>
            <input
              type="text"
              value={newPlName}
              onChange={(e) => setNewPlName(e.target.value)}
              placeholder="Nama playlist..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <select
              value={newPlCat}
              onChange={(e) => setNewPlCat(e.target.value as MusicCategory)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
            >
              {MUSIC_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="w-full rounded-lg bg-slate-100 dark:bg-slate-800 py-1.5 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              + Tambah Playlist
            </button>
          </form>

          {activePlaylist && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
              <div className="flex items-center justify-between gap-2">
                <h4 className="truncate text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Urutan Lagu: {activePlaylist.name} ({activePlaylist.trackIds.length})
                </h4>
                {activePlaylist.trackIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void playTrack(activePlaylist.trackIds[0])}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md bg-indigo-600 px-2 py-1 text-[10px] font-semibold text-white hover:bg-indigo-500"
                  >
                    <Play className="h-2.5 w-2.5" />
                    Putar
                  </button>
                )}
              </div>
              {activePlaylist.trackIds.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">Belum ada lagu di playlist ini.</p>
              ) : (
                <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
                  {activePlaylist.trackIds.map((tid, idx) => {
                    const t = audioTracks.find((x) => x.id === tid);
                    if (!t) return null;
                    return (
                      <div
                        key={`${activePlaylist.id}-${tid}`}
                        className="flex items-center justify-between gap-2 rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => void playTrack(t.id)}
                          className="min-w-0 flex-1 truncate text-left text-slate-800 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-300"
                        >
                          <span className="font-mono-tabular text-slate-400 dark:text-slate-500 mr-1.5">
                            {idx + 1}.
                          </span>
                          {t.title}
                        </button>
                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => reorderPlaylistTrack(activePlaylist.id, tid, 'up')}
                            disabled={idx === 0}
                            title="Geser naik"
                            className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => reorderPlaylistTrack(activePlaylist.id, tid, 'down')}
                            disabled={idx === activePlaylist.trackIds.length - 1}
                            title="Geser turun"
                            className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Queue */}
          <div className="border-t border-slate-200 dark:border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Antrian Pemutaran ({queueTrackIds.length})
              </h4>
              {queueTrackIds.length > 0 && (
                <button
                  type="button"
                  onClick={clearQueue}
                  className="text-[11px] font-medium text-red-600 dark:text-red-400 hover:underline"
                >
                  Kosongkan
                </button>
              )}
            </div>
            {queueTrackIds.length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">Antrian kosong. Klik + Antrian pada lagu.</p>
            ) : (
              <div className="mt-2 space-y-1.5">
                {queueTrackIds.map((tid, idx) => {
                  const t = audioTracks.find((x) => x.id === tid);
                  return (
                    <div
                      key={`${tid}-${idx}`}
                      className="flex items-center justify-between rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 text-xs"
                    >
                      <span className="truncate text-slate-700 dark:text-slate-300">{t?.title || tid}</span>
                      <button
                        type="button"
                        onClick={() => removeFromQueue(idx)}
                        className="text-slate-400 hover:text-red-500 dark:hover:text-red-400"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Track Library */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 xl:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Daftar Lagu ({filteredTracks.length})
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari judul lagu..."
                  className="w-44 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                />
              </div>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as 'Semua' | MusicCategory)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              >
                <option value="Semua">Semua Kategori Musik</option>
                {MUSIC_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
            {filteredTracks.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-500">
                Tidak ada lagu yang sesuai dengan filter atau pencarian.
              </p>
            ) : (
              filteredTracks.map((track) => {
                const isCurrent = currentTrack?.id === track.id;
                const inActivePl = activePlaylist?.trackIds.includes(track.id);
                return (
                  <div
                    key={track.id}
                    className={`flex flex-wrap items-center justify-between gap-3 py-3 px-2 rounded-lg ${
                      isCurrent ? 'bg-indigo-600/10' : ''
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <button
                        type="button"
                        onClick={() => void playTrack(track.id)}
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          isCurrent && isPlayingAudio
                            ? 'bg-indigo-600 text-white'
                            : 'border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isCurrent && isPlayingAudio ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4 ml-0.5" />
                        )}
                      </button>
                      <div className="min-w-0 flex-1">
                        {editingTrackId === track.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editingTrackTitle}
                              onChange={(e) => setEditingTrackTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  renameAudioTrack(track.id, editingTrackTitle);
                                  setEditingTrackId(null);
                                }
                              }}
                              className="w-full max-w-xs rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-0.5 text-xs text-slate-900 dark:text-slate-100"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                renameAudioTrack(track.id, editingTrackTitle);
                                setEditingTrackId(null);
                              }}
                              className="rounded bg-indigo-600 p-1 text-white"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-2">
                              <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                                {track.title}
                              </p>
                              {isCurrent && isPlayingAudio && (
                                <span className="inline-flex h-3 items-end gap-[2px] shrink-0" aria-label="Sedang diputar">
                                  <span className="eq-bar h-full bg-indigo-500 dark:bg-indigo-400" style={{ animationDelay: '0ms' }} />
                                  <span className="eq-bar h-full bg-indigo-400 dark:bg-indigo-300" style={{ animationDelay: '180ms' }} />
                                  <span className="eq-bar h-full bg-indigo-500 dark:bg-indigo-400" style={{ animationDelay: '340ms' }} />
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                              {track.fileName} ·{' '}
                              <span className="font-mono-tabular">{formatTime(track.duration)}</span>
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <select
                        value={track.category}
                        onChange={(e) => updateAudioTrackCategory(track.id, e.target.value as MusicCategory)}
                        aria-label={`Kategori ${track.title}`}
                        className="max-w-[165px] rounded border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-950 px-2 py-1 text-[11px] text-slate-700 dark:text-slate-300"
                      >
                        {MUSIC_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => addToQueue(track.id)}
                        className="rounded border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        + Antrian
                      </button>
                      {activePlaylist && (
                        <button
                          type="button"
                          onClick={() =>
                            inActivePl
                              ? removeTrackFromPlaylist(activePlaylist.id, track.id)
                              : addTrackToPlaylist(activePlaylist.id, track.id)
                          }
                          className={`rounded border px-2.5 py-1 text-[11px] ${
                            inActivePl
                              ? 'border-indigo-500/50 bg-indigo-600/15 text-indigo-700 dark:text-indigo-300'
                              : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          {inActivePl ? 'Di Playlist' : '+ Playlist'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setEditingTrackId(track.id);
                          setEditingTrackTitle(track.title);
                        }}
                        title="Ubah judul lagu"
                        className="rounded p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      {!track.builtInPreset && (
                        <button
                          type="button"
                          onClick={() => deleteAudioTrack(track.id)}
                          className="rounded p-1.5 text-slate-400 dark:text-slate-500 hover:text-red-500 dark:hover:text-red-400"
                          title="Hapus dari pemutar"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Media Organizer Audio Picker Modal */}
      {showMediaPicker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-6 shadow-2xl">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Pilih Audio dari Media Organizer
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Gunakan file musik yang sudah tersimpan tanpa mengunggah ulang.
            </p>
            <div className="mt-4 max-h-72 space-y-2 overflow-y-auto">
              {mediaAudioFiles.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-500">
                  Belum ada file musik di Media Organizer.
                </p>
              ) : (
                mediaAudioFiles.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                        {m.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">{m.folderKey}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const t = addAudioTrackFromMedia(m);
                        if (activePlaylist) addTrackToPlaylist(activePlaylist.id, t.id);
                        setShowMediaPicker(false);
                      }}
                      className="inline-flex items-center gap-1 rounded bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                    >
                      <Plus className="h-3 w-3" />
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
