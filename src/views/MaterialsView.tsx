import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Globe,
  Image as ImageIcon,
  Link2,
  MonitorPlay,
  Presentation,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { MaterialStage } from '../components/MaterialStage';
import { useStudio } from '../context/StudioContext';
import type { MaterialKind } from '../types/studio';
import { getMaterialKindLabel } from '../utils/documentParser';

type FilterKind = 'all' | 'pdf' | 'word' | 'excel' | 'powerpoint' | 'link' | 'other';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function renderKindIcon(kind: MaterialKind, className = 'h-4 w-4') {
  switch (kind) {
    case 'excel':
      return <FileSpreadsheet className={`${className} text-emerald-600 dark:text-emerald-400`} />;
    case 'powerpoint':
      return <Presentation className={`${className} text-amber-600 dark:text-amber-400`} />;
    case 'link':
      return <Globe className={`${className} text-sky-600 dark:text-sky-400`} />;
    case 'image':
      return <ImageIcon className={`${className} text-violet-600 dark:text-violet-400`} />;
    case 'pdf':
      return <FileText className={`${className} text-red-600 dark:text-red-400`} />;
    default:
      return <FileText className={`${className} text-indigo-600 dark:text-indigo-400`} />;
  }
}

export const MaterialsView: React.FC = () => {
  const {
    materialItems,
    activeMaterialId,
    setActiveMaterialId,
    addMaterialFromMedia,
    addMaterialFromLink,
    renameMaterialItem,
    updateMaterialNotes,
    deleteMaterialItem,
    reorderMaterialItem,
    mediaItems,
    uploadMediaFiles,
    setPresentationStageMode,
    setPresentationOpen,
    requestConfirm,
    notify,
  } = useStudio();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [search, setSearch] = useState('');
  const [filterKind, setFilterKind] = useState<FilterKind>('all');
  const [uploading, setUploading] = useState(false);

  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkNotes, setLinkNotes] = useState('');

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerSearch, setPickerSearch] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');

  const activeMaterial = useMemo(
    () => materialItems.find((m) => m.id === activeMaterialId) || materialItems[0] || null,
    [materialItems, activeMaterialId]
  );

  const filteredMaterials = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materialItems.filter((item) => {
      if (filterKind !== 'all') {
        if (filterKind === 'other') {
          if (['pdf', 'word', 'excel', 'powerpoint', 'link'].includes(item.kind)) return false;
        } else if (item.kind !== filterKind) {
          return false;
        }
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.fileName.toLowerCase().includes(q) ||
        getMaterialKindLabel(item.kind).toLowerCase().includes(q)
      );
    });
  }, [materialItems, search, filterKind]);

  const eligibleMedia = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return mediaItems.filter((m) => {
      if (m.category === 'Musik' || m.category === 'Video') return false;
      if (!q) return true;
      return m.name.toLowerCase().includes(q) || m.category.toLowerCase().includes(q);
    });
  }, [mediaItems, pickerSearch]);

  const handleUploadFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    try {
      const uploaded = await uploadMediaFiles(files, 'Dokumen', 'IMAGES');
      let lastAddedId: string | null = null;
      for (const media of uploaded) {
        const added = addMaterialFromMedia(media);
        lastAddedId = added.id;
      }
      if (lastAddedId) {
        setActiveMaterialId(lastAddedId);
      }
      notify(`${uploaded.length} file materi berhasil ditambahkan.`, 'success');
    } catch {
      notify('Sebagian file gagal diunggah.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleAddLink = (e: React.FormEvent) => {
    e.preventDefault();
    const created = addMaterialFromLink({
      title: linkTitle.trim() || 'Materi Online',
      url: linkUrl.trim(),
      notes: linkNotes.trim() || undefined,
    });
    if (!created) return;
    setLinkTitle('');
    setLinkUrl('');
    setLinkNotes('');
    setLinkModalOpen(false);
  };

  const handlePresentFullscreen = () => {
    if (!activeMaterial) {
      notify('Pilih atau unggah materi terlebih dahulu.', 'info');
      return;
    }
    setActiveMaterialId(activeMaterial.id);
    setPresentationStageMode('material');
    setPresentationOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#0b1120] lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Materi Presentasi
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {materialItems.length} materi tersimpan · Mendukung PDF, Word (.docx/.doc), Excel (.xlsx/.csv), PowerPoint (.pptx/.ppt), Teks, Gambar & Tautan Online
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ods,.ppt,.pptx,.odp,.txt,.md,.rtf,.odt,.json,image/*"
            onChange={(e) => void handleUploadFiles(e)}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            {uploading ? 'Mengunggah...' : 'Unggah File Materi'}
          </button>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Dari Media Organizer
          </button>
          <button
            type="button"
            onClick={() => setLinkModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Link2 className="h-3.5 w-3.5" />
            Tambah Tautan Online
          </button>
          <button
            type="button"
            disabled={!activeMaterial}
            onClick={handlePresentFullscreen}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100 disabled:opacity-40 dark:bg-blue-600/20 dark:text-blue-200 dark:hover:bg-blue-600/30"
          >
            <MonitorPlay className="h-3.5 w-3.5" />
            Tampilkan Layar Penuh
          </button>
        </div>
      </div>

      {/* 2-Column Main Workspace */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Live Preview Stage */}
        <div className="space-y-4 xl:col-span-8">
          {activeMaterial ? (
            <>
              <MaterialStage material={activeMaterial} />
              <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/80 dark:bg-[#0b1120]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Catatan Operator / Presenter
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {activeMaterial.fileName} · {getMaterialKindLabel(activeMaterial.kind)}
                      {activeMaterial.size > 0 ? ` · ${formatBytes(activeMaterial.size)}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePresentFullscreen}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                  >
                    <MonitorPlay className="h-3.5 w-3.5" />
                    Go Live Materi Ini
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={activeMaterial.notes || ''}
                  onChange={(e) => updateMaterialNotes(activeMaterial.id, e.target.value)}
                  placeholder="Tulis pengingat halaman penting, transisi slide, atau nama pembicara..."
                  className="mt-3 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </>
          ) : (
            <div className="flex h-[58vh] min-h-[380px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#0b1120]">
              <FileText className="h-10 w-10 text-indigo-500" />
              <h2 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
                Belum ada materi presentasi
              </h2>
              <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Unggah file PDF, Word (.docx), Excel (.xlsx/.csv), PowerPoint (.pptx), Teks, atau tautan Google Slides/Docs/Sheets & Canva untuk ditampilkan langsung di layar acara.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Unggah File Pertama
                </button>
                <button
                  type="button"
                  onClick={() => setLinkModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  Tambah Tautan Online
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Material Playlist / List */}
        <div className="flex flex-col space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/80 dark:bg-[#0b1120] xl:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Daftar Materi ({filteredMaterials.length})
            </h2>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau nama file..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap gap-1 border-b border-slate-200 pb-3 dark:border-slate-800">
            {(
              [
                { key: 'all', label: 'Semua' },
                { key: 'pdf', label: 'PDF' },
                { key: 'word', label: 'Word' },
                { key: 'excel', label: 'Excel' },
                { key: 'powerpoint', label: 'PPT' },
                { key: 'link', label: 'Tautan' },
                { key: 'other', label: 'Lainnya' },
              ] as Array<{ key: FilterKind; label: string }>
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilterKind(tab.key)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  filterKind === tab.key
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="max-h-[54vh] space-y-2 overflow-y-auto pr-1">
            {filteredMaterials.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                Tidak ada materi yang cocok dengan filter.
              </p>
            ) : (
              filteredMaterials.map((item, idx) => {
                const isActive = activeMaterial?.id === item.id;
                const isEditing = editingId === item.id;

                return (
                  <div
                    key={item.id}
                    className={`rounded-lg border p-3 transition-colors ${
                      isActive
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                        : 'border-slate-200 bg-slate-50/70 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950/50 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => setActiveMaterialId(item.id)}
                        className="mt-0.5 shrink-0"
                        title="Tampilkan materi"
                      >
                        {renderKindIcon(item.kind)}
                      </button>

                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (editingTitle.trim()) {
                                renameMaterialItem(item.id, editingTitle.trim());
                              }
                              setEditingId(null);
                            }}
                            className="flex items-center gap-1"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={editingTitle}
                              onChange={(e) => setEditingTitle(e.target.value)}
                              className="min-w-0 flex-1 rounded border border-indigo-500 bg-white px-2 py-0.5 text-xs text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                            />
                            <button
                              type="submit"
                              className="rounded bg-indigo-600 p-1 text-white hover:bg-indigo-500"
                              title="Simpan"
                            >
                              <Check className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="rounded border border-slate-300 p-1 text-slate-500 dark:border-slate-700"
                              title="Batal"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </form>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setActiveMaterialId(item.id)}
                            className="block w-full text-left"
                          >
                            <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {item.title}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                              {getMaterialKindLabel(item.kind)}
                              {item.size > 0 ? ` · ${formatBytes(item.size)}` : ''}
                              {item.driveId ? ' · Drive' : item.kind === 'link' ? ' · Embed' : ' · Lokal'}
                            </p>
                          </button>
                        )}
                      </div>
                    </div>

                    {!isEditing && (
                      <div className="mt-2 flex items-center justify-end gap-1 border-t border-slate-200/70 pt-2 dark:border-slate-800/70">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderMaterialItem(item.id, 'up')}
                          title="Geser ke atas"
                          className="rounded p-1 text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === filteredMaterials.length - 1}
                          onClick={() => reorderMaterialItem(item.id, 'down')}
                          title="Geser ke bawah"
                          className="rounded p-1 text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditingTitle(item.title);
                          }}
                          title="Ubah judul"
                          className="rounded p-1 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            requestConfirm({
                              title: 'Hapus Materi Presentasi?',
                              message: `Hapus "${item.title}" dari daftar materi presentasi? File asli di Media Organizer tetap aman.`,
                              confirmLabel: 'Hapus',
                              dangerous: true,
                              onConfirm: () => deleteMaterialItem(item.id),
                            })
                          }
                          title="Hapus dari daftar materi"
                          className="rounded p-1 text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Add Online Link Modal */}
      {linkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/75">
          <form
            onSubmit={handleAddLink}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0b1120]"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Tambah Tautan Materi Online
              </h3>
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Judul Materi *
                </label>
                <input
                  type="text"
                  required
                  value={linkTitle}
                  onChange={(e) => setLinkTitle(e.target.value)}
                  placeholder="Contoh: Slide Keynote Seminar Nasional"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  URL Dokumen / Slide *
                </label>
                <input
                  type="url"
                  required
                  value={linkUrl}
                  onChange={(e) => setLinkUrl(e.target.value)}
                  placeholder="https://docs.google.com/presentation/d/..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Otomatis dikonversi ke mode embed untuk Google Slides, Docs, Sheets, Drive, Canva, PDF langsung, dan file Office publik.
                </p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Catatan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={linkNotes}
                  onChange={(e) => setLinkNotes(e.target.value)}
                  placeholder="Catatan singkat untuk operator..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setLinkModalOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              >
                Simpan Tautan
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Pick from Media Organizer Modal */}
      {pickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/75">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0b1120]">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Pilih File dari Media Organizer
              </h3>
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mt-4">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={pickerSearch}
                onChange={(e) => setPickerSearch(e.target.value)}
                placeholder="Cari dokumen atau gambar..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {eligibleMedia.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                  Belum ada file dokumen atau gambar di Media Organizer.
                </p>
              ) : (
                eligibleMedia.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/60"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-medium text-slate-900 dark:text-slate-100">
                        {m.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {m.category} · {formatBytes(m.size)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const added = addMaterialFromMedia(m);
                        setActiveMaterialId(added.id);
                        notify(`"${m.name}" ditambahkan ke Materi Presentasi.`, 'success');
                        setPickerOpen(false);
                      }}
                      className="shrink-0 rounded-lg bg-indigo-600 px-3 py-1.5 text-[11px] font-medium text-white hover:bg-indigo-500"
                    >
                      Pilih
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 flex justify-end border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPickerOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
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
