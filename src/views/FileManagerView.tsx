import React, { useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Eye,
  Folder,
  FolderPlus,
  HardDrive,
  MoveRight,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { DriveFolderKey, MediaItem } from '../types/studio';

const SYSTEM_FOLDERS: DriveFolderKey[] = [
  'BACKGROUNDS',
  'TEMPLATES',
  'IMAGES',
  'ORNAMENTS',
  'ANIMATIONS',
  'MUSIC',
  'VIDEOS',
  'LOGOS',
  'PROJECTS',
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

export const FileManagerView: React.FC = () => {
  const {
    mediaItems,
    customFolders,
    createCustomFolder,
    renameMediaItem,
    moveMediaItem,
    deleteMediaItem,
    resolveMediaUrl,
    driveState,
    signInWithGoogle,
    syncWithDrive,
    notify,
  } = useStudio();

  const [activeFolder, setActiveFolder] = useState<'ALL' | DriveFolderKey>('ALL');
  const [activeCustomFolder, setActiveCustomFolder] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'size'>('newest');
  const [newFolderName, setNewFolderName] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [movingId, setMovingId] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{ item: MediaItem; url: string } | null>(null);

  const visibleFiles = useMemo(() => {
    const filtered = mediaItems.filter((item) => {
      if (activeFolder !== 'ALL' && item.folderKey !== activeFolder) return false;
      if (activeCustomFolder && item.customFolderName !== activeCustomFolder) return false;
      if (search.trim()) {
        return item.name.toLowerCase().includes(search.toLowerCase());
      }
      return true;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'size') return b.size - a.size;
      return b.uploadedAt.localeCompare(a.uploadedAt);
    });
  }, [mediaItems, activeFolder, activeCustomFolder, search, sortBy]);

  const handleOpenPreview = async (item: MediaItem) => {
    const url = await resolveMediaUrl({ driveId: item.driveId, localId: item.localBlobId });
    if (!url) {
      notify('File preview tidak tersedia atau perlu sinkronisasi Drive.', 'error');
      return;
    }
    setPreviewState({ item, url });
  };

  const handleDownloadFile = async (item: MediaItem) => {
    const url = await resolveMediaUrl({ driveId: item.driveId, localId: item.localBlobId });
    if (!url) {
      notify('Gagal mengunduh file. Pastikan sesi Drive aktif jika file tersimpan di cloud.', 'error');
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = item.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await createCustomFolder(newFolderName, activeFolder === 'ALL' ? 'IMAGES' : activeFolder);
    setNewFolderName('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            File Manager & Struktur Google Drive
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Struktur folder otomatis:{' '}
            <span className="font-mono-tabular text-indigo-600 dark:text-indigo-300">
              EVENT_STUDIO/
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {driveState.connected ? (
            <button
              type="button"
              onClick={() => void syncWithDrive()}
              disabled={driveState.syncing}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400 dark:border-emerald-500/40 bg-emerald-50 dark:bg-emerald-600/15 px-3.5 py-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-600/25"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${driveState.syncing ? 'animate-spin' : ''}`} />
              {driveState.syncing ? 'Menyinkronkan...' : 'Sinkronkan Google Drive'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
            >
              <HardDrive className="h-3.5 w-3.5" />
              {driveState.needsReauth ? 'Aktifkan Kembali Sesi Drive' : 'Hubungkan Google Drive'}
            </button>
          )}
        </div>
      </div>

      {driveState.needsReauth && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-950/20 px-4 py-3 text-xs text-amber-900 dark:text-amber-200">
          <span>
            Sesi akun Google ({driveState.userEmail}) terdeteksi, namun izin akses Google Drive perlu diaktifkan kembali setelah memuat ulang halaman.
          </span>
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="rounded-lg bg-amber-500/20 px-3 py-1.5 font-medium text-amber-900 dark:text-amber-100 hover:bg-amber-500/30"
          >
            Aktifkan Kembali
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Folder Tree */}
        <div className="space-y-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-4 xl:col-span-3">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Direktori EVENT_STUDIO
          </p>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => {
                setActiveFolder('ALL');
                setActiveCustomFolder(null);
              }}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium ${
                activeFolder === 'ALL' && !activeCustomFolder
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
              }`}
            >
              <span className="flex items-center gap-2">
                <Folder className="h-3.5 w-3.5" />
                Semua File
              </span>
              <span className="font-mono-tabular">{mediaItems.length}</span>
            </button>

            {SYSTEM_FOLDERS.map((fk) => {
              const count = mediaItems.filter((m) => m.folderKey === fk).length;
              return (
                <button
                  key={fk}
                  type="button"
                  onClick={() => {
                    setActiveFolder(fk);
                    setActiveCustomFolder(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs ${
                    activeFolder === fk && !activeCustomFolder
                      ? 'bg-indigo-600 text-white font-medium'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Folder className="h-3.5 w-3.5 shrink-0" />
                    {fk}
                  </span>
                  <span className="font-mono-tabular">{count}</span>
                </button>
              );
            })}
          </div>

          {customFolders.length > 0 && (
            <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-1">
              <p className="mb-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Subfolder Kustom
              </p>
              {customFolders.map((cf) => {
                const active = activeFolder === cf.parentKey && activeCustomFolder === cf.name;
                return (
                  <button
                    key={cf.id}
                    type="button"
                    onClick={() => {
                      setActiveFolder(cf.parentKey);
                      setActiveCustomFolder(cf.name);
                    }}
                    className={`flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <Folder className="h-3 w-3 shrink-0 text-indigo-500 dark:text-indigo-400" />
                    <span className="truncate">
                      {cf.parentKey}/{cf.name}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          <form
            onSubmit={handleCreateFolder}
            className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3"
          >
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
              Buat Subfolder Baru
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Nama folder..."
                className="min-w-0 flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-100 dark:bg-slate-800 p-1.5 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                title="Buat Folder"
              >
                <FolderPlus className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>

        {/* File Table */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 xl:col-span-9">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {activeFolder === 'ALL'
                ? 'Semua Folder'
                : activeCustomFolder
                ? `EVENT_STUDIO / ${activeFolder} / ${activeCustomFolder}`
                : `EVENT_STUDIO / ${activeFolder}`}{' '}
              ({visibleFiles.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'newest' | 'name' | 'size')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200"
              >
                <option value="newest">Terbaru</option>
                <option value="name">Nama (A-Z)</option>
                <option value="size">Ukuran Terbesar</option>
              </select>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari file di folder..."
                  className="w-56 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>
          </div>

          {visibleFiles.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 dark:border-slate-800 py-14 text-center text-xs text-slate-500">
              Folder ini belum memiliki file.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3 font-medium">Nama File</th>
                    <th className="py-2.5 px-3 font-medium">Folder</th>
                    <th className="py-2.5 px-3 font-medium">Ukuran</th>
                    <th className="py-2.5 px-3 font-medium">Penyimpanan</th>
                    <th className="py-2.5 pl-3 text-right font-medium">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60">
                  {visibleFiles.map((file) => (
                    <tr key={file.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                      <td className="py-2.5 pr-3">
                        {renamingId === file.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={renameText}
                              onChange={(e) => setRenameText(e.target.value)}
                              className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                void renameMediaItem(file.id, renameText);
                                setRenamingId(null);
                              }}
                              className="rounded bg-indigo-600 px-2 py-1 text-[11px] text-white"
                            >
                              Simpan
                            </button>
                          </div>
                        ) : (
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {file.name}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-500 dark:text-slate-400">
                        {movingId === file.id ? (
                          <select
                            defaultValue={
                              file.customFolderName
                                ? `${file.folderKey}::${file.customFolderName}`
                                : file.folderKey
                            }
                            onChange={(e) => {
                              const [fk, cfName] = e.target.value.split('::');
                              void moveMediaItem(file.id, fk as DriveFolderKey, cfName || undefined);
                              setMovingId(null);
                            }}
                            className="rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs text-slate-800 dark:text-slate-200"
                          >
                            {SYSTEM_FOLDERS.map((fk) => (
                              <option key={fk} value={fk}>
                                {fk}
                              </option>
                            ))}
                            {customFolders.map((cf) => (
                              <option key={cf.id} value={`${cf.parentKey}::${cf.name}`}>
                                {cf.parentKey}/{cf.name}
                              </option>
                            ))}
                          </select>
                        ) : file.customFolderName ? (
                          `${file.folderKey}/${file.customFolderName}`
                        ) : (
                          file.folderKey
                        )}
                      </td>
                      <td className="py-2.5 px-3 font-mono-tabular text-slate-500 dark:text-slate-400">
                        {formatBytes(file.size)}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 dark:text-slate-400">
                        {file.driveId ? 'Google Drive + Lokal' : 'Penyimpanan Lokal'}
                      </td>
                      <td className="py-2.5 pl-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void handleOpenPreview(file)}
                            title="Pratinjau file"
                            className="rounded p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDownloadFile(file)}
                            title="Unduh file"
                            className="rounded p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(file.id);
                              setRenameText(file.name);
                            }}
                            title="Ganti nama"
                            className="rounded p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setMovingId(movingId === file.id ? null : file.id)}
                            title="Pindah folder"
                            className="rounded p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100"
                          >
                            <MoveRight className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteMediaItem(file.id)}
                            title="Hapus file"
                            className="rounded p-1.5 text-slate-400 dark:text-slate-500 hover:bg-red-50 dark:hover:bg-red-950/50 hover:text-red-500 dark:hover:text-red-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Preview Modal */}
      {previewState && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-5 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {previewState.item.name}
                </h3>
                <p className="font-mono-tabular text-[11px] text-slate-500 dark:text-slate-400">
                  {previewState.item.folderKey} · {formatBytes(previewState.item.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewState(null)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
            <div className="flex max-h-[65vh] items-center justify-center overflow-hidden rounded-lg border border-slate-300 dark:border-slate-800 bg-black p-4">
              {previewState.item.mimeType.startsWith('image/') ? (
                <img
                  src={previewState.url}
                  alt={previewState.item.name}
                  referrerPolicy="no-referrer"
                  className="max-h-[55vh] w-auto object-contain"
                />
              ) : previewState.item.mimeType.startsWith('video/') ? (
                <video src={previewState.url} controls autoPlay className="max-h-[55vh] w-full" />
              ) : previewState.item.mimeType.startsWith('audio/') ? (
                <audio src={previewState.url} controls autoPlay className="w-full" />
              ) : (
                <p className="py-10 text-xs text-slate-400">
                  Pratinjau langsung tidak tersedia untuk tipe file ini. Gunakan tombol Unduh.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
