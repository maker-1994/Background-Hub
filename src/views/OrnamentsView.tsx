import React, { useMemo, useRef, useState } from 'react';
import { Plus, Upload } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { ORNAMENT_LIBRARY, buildOrnamentSvgDataUrl } from '../data/ornaments';
import type { CanvasElement } from '../types/studio';

export const OrnamentsView: React.FC = () => {
  const {
    activeProject,
    updateActiveProject,
    setActiveMenu,
    mediaItems,
    uploadMediaFiles,
    resolveMediaUrl,
    notify,
  } = useStudio();

  const [categoryFilter, setCategoryFilter] = useState<string>('Semua');
  const [customColor, setCustomColor] = useState<string>('#fbbf24');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const categories = [
    'Semua',
    'Cahaya & Partikel',
    'Geometris & Modern',
    'Floral & Alam',
    'Mewah & Klasik',
    'Kultural & Religi',
  ];

  const filtered = useMemo(() => {
    if (categoryFilter === 'Semua') return ORNAMENT_LIBRARY;
    return ORNAMENT_LIBRARY.filter((o) => o.category === categoryFilter);
  }, [categoryFilter]);

  const customOrnaments = useMemo(
    () => mediaItems.filter((m) => m.category === 'Ornamen' || m.folderKey === 'ORNAMENTS'),
    [mediaItems]
  );

  const addOrnamentToCanvas = (ornamentId: string, name: string, color: string, w: number, h: number) => {
    const maxZ = activeProject.elements.reduce((acc, el) => Math.max(acc, el.zIndex), 0);
    const el: CanvasElement = {
      id: `el-orn-${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      type: 'ornament',
      name,
      x: Math.round((100 - w) / 2),
      y: Math.round((100 - h) / 2),
      width: w,
      height: h,
      rotation: 0,
      opacity: 0.9,
      zIndex: maxZ + 1,
      ornamentId,
      accentColor: color,
    };
    updateActiveProject((prev) => ({ ...prev, elements: [...prev.elements, el] }));
    notify(`Ornamen "${name}" ditambahkan ke ${activeProject.name}.`, 'success');
    setActiveMenu('designer');
  };

  const addUploadedOrnamentToCanvas = async (mediaId: string) => {
    const item = customOrnaments.find((m) => m.id === mediaId);
    if (!item) return;
    await resolveMediaUrl({ driveId: item.driveId, localId: item.localBlobId });
    const maxZ = activeProject.elements.reduce((acc, el) => Math.max(acc, el.zIndex), 0);
    const el: CanvasElement = {
      id: `el-img-${Date.now()}`,
      type: 'image',
      name: item.name,
      x: 35,
      y: 30,
      width: 30,
      height: 30,
      rotation: 0,
      opacity: 1,
      zIndex: maxZ + 1,
      driveId: item.driveId,
      localId: item.localBlobId,
      objectFit: 'contain',
    };
    updateActiveProject((prev) => ({ ...prev, elements: [...prev.elements, el] }));
    notify(`Ornamen kustom "${item.name}" ditambahkan ke kanvas.`, 'success');
    setActiveMenu('designer');
  };

  const handleUploadCustom = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    await uploadMediaFiles(files, 'Ornamen', 'ORNAMENTS');
    e.target.value = '';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Ornamen & Dekorasi Visual
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Tambahkan ornamen ke desain aktif, lalu atur ukuran, rotasi, dan posisinya di Background Designer.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-3 py-1.5">
            <span className="text-xs text-slate-700 dark:text-slate-300">Warna Kustom:</span>
            <input
              type="color"
              value={customColor}
              onChange={(e) => setCustomColor(e.target.value)}
              className="h-6 w-8 cursor-pointer rounded bg-transparent"
            />
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/svg+xml,image/webp"
            multiple
            onChange={handleUploadCustom}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
          >
            <Upload className="h-3.5 w-3.5" />
            Unggah Ornamen PNG/SVG
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0b1120] p-1 w-fit">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategoryFilter(c)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              categoryFilter === c
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {/* Built-in Vector Ornaments Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {filtered.map((orn) => (
          <div
            key={orn.id}
            className="flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-4 transition-colors hover:border-indigo-500/50"
          >
            <div className="flex h-28 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800/70 bg-slate-900 dark:bg-[#060913] p-3">
              <img
                src={buildOrnamentSvgDataUrl(orn.id, orn.defaultColor)}
                alt={orn.name}
                className="h-full w-full object-contain"
              />
            </div>

            <div className="mt-3">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{orn.category}</p>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">{orn.name}</h3>
            </div>

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={() =>
                  addOrnamentToCanvas(
                    orn.id,
                    orn.name,
                    orn.defaultColor,
                    orn.defaultSizePct.w,
                    orn.defaultSizePct.h
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Pakai
              </button>
              <button
                type="button"
                title="Tambahkan dengan warna kustom"
                onClick={() =>
                  addOrnamentToCanvas(
                    orn.id,
                    orn.name,
                    customColor,
                    orn.defaultSizePct.w,
                    orn.defaultSizePct.h
                  )
                }
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-2.5 py-1.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Kustom
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Uploaded Custom Ornaments */}
      {customOrnaments.length > 0 && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Ornamen Kustom Terunggah
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-6">
            {customOrnaments.map((item) => (
              <div
                key={item.id}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3"
              >
                <div className="flex h-20 items-center justify-center overflow-hidden rounded bg-slate-900 dark:bg-[#060913]">
                  {item.thumbnailDataUrl ? (
                    <img
                      src={item.thumbnailDataUrl}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">Ornamen</span>
                  )}
                </div>
                <p className="mt-2 truncate text-xs text-slate-800 dark:text-slate-200">{item.name}</p>
                <button
                  type="button"
                  onClick={() => void addUploadedOrnamentToCanvas(item.id)}
                  className="mt-2 w-full rounded bg-indigo-600 py-1 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  Tambahkan
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
