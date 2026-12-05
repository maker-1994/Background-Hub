import React, { useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  FileText,
  Film,
  Image as ImageIcon,
  ListPlus,
  Music,
  Play,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { MediaCategory, MediaItem } from '../types/studio';

const MEDIA_CATEGORIES: Array<'Semua' | MediaCategory> = [
  'Semua',
  'Background',
  'Gambar',
  'Ornamen',
  'Animasi',
  'Musik',
  'Video',
  'Logo',
  'Dokumen',
  'File lainnya',
];

function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let val = bytes;
  let u = 0;
  while (val >= 1024 && u < units.length - 1) {
    val /= 1024;
    u++;
  }
  return `${val.toFixed(u >= 2 ? 1 : 0)} ${units[u]}`;
}

export const MediaOrganizerView: React.FC = () => {
  const {
    mediaItems,
    uploadMediaFiles,
    deleteMediaItem,
    resolveMediaUrl,
    addAudioTrackFromMedia,
    playTrack,
    addVideoFromMedia,
    setActiveMenu,
    notify,
  } = useStudio();

  const [categoryFilter, setCategoryFilter] = useState<'Semua' | MediaCategory>('Semua');
  const [uploadCategory, setUploadCategory] = useState<'Auto' | MediaCategory>('Auto');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'size'>('newest');
  const [dragOver, setDragOver] = useState(false);
  const [previewModal, setPreviewModal] = useState<{ item: MediaItem; url: string } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const list = mediaItems.filter((m) => {
      if (categoryFilter !== 'Semua' && m.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return m.name.toLowerCase().includes(q) || m.mimeType.toLowerCase().includes(q);
      }
      return true;
    });
    return [...list].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'size') return b.size - a.size;
      return b.uploadedAt.localeCompare(a.uploadedAt);
    });
  }, [mediaItems, categoryFilter, search, sortBy]);

  const handleFiles = async (files: File[]) => {
    if (files.length === 0) return;
    await uploadMediaFiles(files, uploadCategory === 'Auto' ? undefined : uploadCategory);
  };

  const handlePreview = async (item: MediaItem) => {
    const url = await resolveMediaUrl({ driveId: item.driveId, localId: item.localBlobId });
    if (!url) {
      notify('Tidak dapat memuat pratinjau file ini.', 'error');
      return;
    }
    setPreviewModal({ item, url });
  };

  const handleDownload = async (item: MediaItem) => {
    const url = await resolveMediaUrl({ driveId: item.driveId, localId: item.localBlobId });
    if (!url) {
      notify('File tidak tersedia untuk diunduh.', 'error');
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = item.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Media Organizer Terpusat
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Kelola seluruh aset acara dalam satu tempat dan gunakan langsung pada Editor, Music Player, atau Video Player.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={uploadCategory}
            onChange={(e) => setUploadCategory(e.target.value as 'Auto' | MediaCategory)}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="Auto">Kategori Otomatis</option>
            {MEDIA_CATEGORIES.filter((c) => c !== 'Semua').map((c) => (
              <option key={c} value={c}>
                Simpan ke: {c}
              </option>
            ))}
          </select>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            onChange={(e) => {
              void handleFiles(Array.from(e.target.files || []));
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Multi-File
          </button>
        </div>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFiles(Array.from(e.dataTransfer.files || []));
        }}
        onClick={() => fileInputRef.current?.click()}
        className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
          dragOver
            ? 'border-indigo-400 bg-indigo-600/10 dark:bg-indigo-600/15'
            : 'border-slate-300 dark:border-slate-800 bg-white/70 dark:bg-[#0b1120]/60 hover:border-slate-400 dark:hover:border-slate-700'
        }`}
      >
        <Upload className="mx-auto h-7 w-7 text-indigo-500 dark:text-indigo-400" />
        <p className="mt-2 text-sm font-medium text-slate-800 dark:text-slate-200">
          Seret & lepas beberapa file sekaligus ke sini, atau klik untuk memilih
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Mendukung gambar, ornamen, audio (MP3/WAV/OGG), video (MP4/WebM), logo, dan dokumen acara.
        </p>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
        <div className="flex flex-wrap gap-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-1">
          {MEDIA_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                categoryFilter === cat
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama file..."
              className="w-52 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'name' | 'size')}
            className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200"
          >
            <option value="newest">Terbaru</option>
            <option value="name">Nama (A-Z)</option>
            <option value="size">Ukuran Terbesar</option>
          </select>
        </div>
      </div>

      {/* Media Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 p-12 text-center text-sm text-slate-500 dark:text-slate-400">
          Belum ada file pada kategori ini. Unggah file untuk memulai.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((item) => {
            const isAudio = item.category === 'Musik' || item.mimeType.startsWith('audio/');
            const isVideo = item.category === 'Video' || item.mimeType.startsWith('video/');
            const isImage = item.mimeType.startsWith('image/');
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120]"
              >
                <div className="relative flex h-36 items-center justify-center bg-slate-100 dark:bg-[#060913]">
                  {item.thumbnailDataUrl ? (
                    <img
                      src={item.thumbnailDataUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : isAudio ? (
                    <Music className="h-10 w-10 text-violet-500 dark:text-violet-400" />
                  ) : isVideo ? (
                    <Film className="h-10 w-10 text-sky-500 dark:text-sky-400" />
                  ) : isImage ? (
                    <ImageIcon className="h-10 w-10 text-indigo-500 dark:text-indigo-400" />
                  ) : (
                    <FileText className="h-10 w-10 text-slate-400 dark:text-slate-500" />
                  )}
                </div>

                <div className="space-y-3 p-4">
                  <div>
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {item.category} ·{' '}
                      <span className="font-mono-tabular">{formatBytes(item.size)}</span>
                    </p>
                    <p className="mt-0.5 font-mono-tabular text-[11px] text-slate-500">
                      {new Date(item.uploadedAt).toLocaleDateString('id-ID')} · {item.mimeType || 'file'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(isImage || isVideo) && (
                      <button
                        type="button"
                        onClick={() => void handlePreview(item)}
                        className="inline-flex items-center gap-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1 text-[11px] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-3 w-3" />
                        Preview
                      </button>
                    )}

                    {isAudio && (
                      <button
                        type="button"
                        onClick={() => {
                          const t = addAudioTrackFromMedia(item);
                          void playTrack(t.id);
                        }}
                        className="inline-flex items-center gap-1 rounded bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500"
                      >
                        <Play className="h-3 w-3" />
                        Putar Musik
                      </button>
                    )}

                    {isVideo && (
                      <button
                        type="button"
                        onClick={() => {
                          addVideoFromMedia(item);
                          setActiveMenu('video');
                        }}
                        className="inline-flex items-center gap-1 rounded bg-indigo-600 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-indigo-500"
                      >
                        <ListPlus className="h-3 w-3" />
                        Ke Video Player
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void handleDownload(item)}
                      className="rounded border border-slate-300 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      title="Unduh"
                    >
                      <Download className="h-3 w-3" />
                    </button>

                    <button
                      type="button"
                      onClick={() => void deleteMediaItem(item.id)}
                      className="ml-auto rounded border border-slate-200 dark:border-slate-800 p-1.5 text-slate-400 dark:text-slate-500 hover:border-red-500/40 hover:text-red-500 dark:hover:text-red-400"
                      title="Hapus"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Preview Modal */}
      {previewModal && (
        <div
          onClick={() => setPreviewModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-4 shadow-2xl"
          >
            <div className="mb-3 flex items-center justify-between">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {previewModal.item.name}
              </p>
              <button
                type="button"
                onClick={() => setPreviewModal(null)}
                className="rounded border border-slate-300 dark:border-slate-700 px-3 py-1 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
            <div className="flex max-h-[70vh] items-center justify-center overflow-hidden rounded-lg bg-black">
              {previewModal.item.mimeType.startsWith('video/') ? (
                <video src={previewModal.url} controls autoPlay className="max-h-[68vh] w-full" />
              ) : (
                <img
                  src={previewModal.url}
                  alt={previewModal.item.name}
                  referrerPolicy="no-referrer"
                  className="max-h-[68vh] object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
