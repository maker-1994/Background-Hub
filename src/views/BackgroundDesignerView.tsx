import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Download,
  FileJson,
  Film,
  FolderOpen,
  Grid3X3,
  Image as ImageIcon,
  Layers,
  Lock,
  Minus,
  MonitorPlay,
  Palette,
  Plus,
  Redo2,
  Save,
  Shapes,
  Share2,
  Sparkles,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
} from 'lucide-react';
import { DesignStage } from '../components/DesignStage';
import { ShareDesignModal } from '../components/ShareDesignModal';
import { useStudio } from '../context/StudioContext';
import { ORNAMENT_LIBRARY } from '../data/ornaments';
import { CATEGORY_SUBCATEGORIES, TEMPLATE_LIBRARY } from '../data/templates';
import type {
  AspectRatioPreset,
  CanvasElement,
  DesignCategoryGroup,
  LineVariant,
  ShapeVariant,
  TextAnimationType,
  TextVisualEffect,
} from '../types/studio';
import { exportProjectAsImage, exportProjectAsVideo } from '../utils/canvasExporter';

const FONT_OPTIONS = [
  'Plus Jakarta Sans',
  'DM Sans',
  'Outfit',
  'Oswald',
  'Playfair Display',
  'Lora',
  'Cormorant Garamond',
  'Cinzel',
  'JetBrains Mono',
  'Georgia',
  'Arial',
];

const STAGE_COLOR_PRESETS: Array<{
  label: string;
  angle: number;
  stops: [string, string, string];
}> = [
  { label: 'Royal Indigo', angle: 135, stops: ['#0b1120', '#1e1b4b', '#312e81'] },
  { label: 'Emerald Summit', angle: 135, stops: ['#042f2e', '#064e3b', '#0f766e'] },
  { label: 'Midnight Gold', angle: 145, stops: ['#111111', '#292014', '#78350f'] },
  { label: 'Crimson Keynote', angle: 130, stops: ['#170910', '#4c0519', '#881337'] },
  { label: 'Oceanic Tech', angle: 120, stops: ['#090d16', '#0c4a6e', '#1d4ed8'] },
  { label: 'Obsidian Clean', angle: 160, stops: ['#09090b', '#18181b', '#27272a'] },
];

const BUILTIN_IMAGES = [
  { label: 'Panggung Konferensi', url: '/src/assets/images/bg_formal_conference_stage_1795824560297.jpg' },
  { label: 'Gala Emas Luxury', url: '/src/assets/images/bg_luxury_gala_gold_1795824559367.jpg' },
  { label: 'Prisma Teknologi', url: '/src/assets/images/bg_futuristic_tech_grid_1795824560477.jpg' },
  { label: 'Taman Pernikahan', url: '/src/assets/images/bg_wedding_floral_ivory_1795824561384.jpg' },
  { label: 'Aurora Pegunungan', url: '/src/assets/images/bg_nature_aurora_night_1795824561919.jpg' },
  { label: 'Sorot Lampu Panggung', url: '/src/assets/images/bg_cinematic_stage_beams_1795824560960.jpg' },
];

const TEXT_EFFECT_OPTIONS: Array<{ id: TextVisualEffect; label: string }> = [
  { id: 'none', label: 'Normal (Tanpa Efek)' },
  { id: 'neon-glow', label: 'Neon Glow (Pijar)' },
  { id: 'soft-bloom', label: 'Soft Bloom (Cahaya Lembut)' },
  { id: 'gradient-gold', label: 'Gradien Emas Mewah' },
  { id: 'gradient-sunset', label: 'Gradien Sunset Hangat' },
  { id: 'gradient-cyber', label: 'Gradien Cyber Neon' },
  { id: 'gradient-royal', label: 'Gradien Royal Indigo' },
  { id: 'metallic', label: 'Krom Metalik Perak' },
  { id: 'outline', label: 'Garis Tepi (Outline)' },
  { id: 'shadow-3d', label: 'Teks 3D Ekstrusi' },
  { id: 'retro-split', label: 'Retro Chromatic Split' },
  { id: 'glass-badge', label: 'Lencana Kaca (Glass)' },
  { id: 'solid-badge', label: 'Lencana Sorot Solid' },
];

const TEXT_ANIMATION_OPTIONS: Array<{ id: TextAnimationType; label: string; isEntrance?: boolean }> = [
  { id: 'none', label: 'Statis (Tanpa Gerak)' },
  { id: 'fade-up', label: 'Muncul Naik (Fade Up)', isEntrance: true },
  { id: 'fade-down', label: 'Muncul Turun (Fade Down)', isEntrance: true },
  { id: 'zoom-in', label: 'Zoom Masuk (Zoom In)', isEntrance: true },
  { id: 'tracking-expand', label: 'Rentang Huruf Sinematik', isEntrance: true },
  { id: 'slide-left', label: 'Geser dari Kanan', isEntrance: true },
  { id: 'slide-right', label: 'Geser dari Kiri', isEntrance: true },
  { id: 'typewriter', label: 'Ketik Bertahap (Typewriter)', isEntrance: true },
  { id: 'float', label: 'Melayang Halus (Float)' },
  { id: 'pulse-glow', label: 'Denyut Cahaya (Pulse)' },
  { id: 'shimmer', label: 'Kilau Menyapu (Shimmer)' },
  { id: 'wave-drift', label: 'Alunan Gelombang (Drift)' },
  { id: 'bounce-soft', label: 'Pantul Lembut (Bounce)' },
  { id: 'swing-tilt', label: 'Ayunan Halus (Swing)' },
  { id: 'glitch', label: 'Glitch Digital Cyber' },
];

export const BackgroundDesignerView: React.FC = () => {
  const {
    projects,
    activeProject,
    setActiveProjectId,
    updateActiveProject,
    undo,
    redo,
    canUndo,
    canRedo,
    saveActiveProject,
    deleteProject,
    createNewProject,
    duplicateActiveProject,
    importProjectPackage,
    mediaItems,
    uploadMediaFiles,
    saveBlobAsset,
    resolveMediaUrl,
    setPresentationOpen,
    setPresentationStageMode,
    setActiveMenu,
    notify,
  } = useStudio();

  const [leftTab, setLeftTab] = useState<'background' | 'elements' | 'layers'>('background');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [mediaPickerKind, setMediaPickerKind] = useState<null | 'Logo' | 'Gambar'>(null);
  const [exportingState, setExportingState] = useState<{ active: boolean; label: string; progress: number }>({
    active: false,
    label: '',
    progress: 0,
  });
  const [saveExportLocal, setSaveExportLocal] = useState(false);

  const bgUploadRef = useRef<HTMLInputElement | null>(null);
  const logoUploadRef = useRef<HTMLInputElement | null>(null);
  const photoUploadRef = useRef<HTMLInputElement | null>(null);
  const jsonImportRef = useRef<HTMLInputElement | null>(null);
  const textInputRef = useRef<HTMLTextAreaElement | null>(null);

  const selectedElement = useMemo(
    () => activeProject.elements.find((e) => e.id === selectedId) || null,
    [activeProject.elements, selectedId]
  );

  const imageMediaList = useMemo(
    () => mediaItems.filter((m) => m.mimeType.startsWith('image/')),
    [mediaItems]
  );

  // Keyboard shortcuts for Undo/Redo/Delete/Duplicate/Arrow Nudge/Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd' && selectedId) {
        e.preventDefault();
        duplicateSelected();
      } else if (e.key === 'Escape' && selectedId) {
        setSelectedId(null);
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        deleteElementById(selectedId);
      } else if (
        selectedElement &&
        !selectedElement.locked &&
        (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')
      ) {
        e.preventDefault();
        const step = e.shiftKey ? 4 : 0.5;
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0;
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0;
        handleElementChange(
          selectedElement.id,
          {
            x: Number(Math.max(-20, Math.min(95, selectedElement.x + dx)).toFixed(2)),
            y: Number(Math.max(-20, Math.min(95, selectedElement.y + dy)).toFixed(2)),
          },
          true
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleElementChange = (id: string, updates: Partial<CanvasElement>, pushHistory = true) => {
    updateActiveProject(
      (prev) => ({
        ...prev,
        elements: prev.elements.map((el) => (el.id === id ? { ...el, ...updates } : el)),
      }),
      pushHistory
    );
  };

  const addElement = (partial: Omit<CanvasElement, 'id' | 'zIndex'>) => {
    const maxZ = activeProject.elements.reduce((acc, el) => Math.max(acc, el.zIndex), 0);
    const created: CanvasElement = {
      ...partial,
      id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      zIndex: maxZ + 1,
    };
    updateActiveProject((prev) => ({ ...prev, elements: [...prev.elements, created] }), true);
    setSelectedId(created.id);
  };

  const addTextElement = () => {
    addElement({
      type: 'text',
      name: 'Teks Baru',
      x: 20,
      y: 42,
      width: 60,
      height: 14,
      rotation: 0,
      opacity: 1,
      text: 'Judul atau Informasi Acara',
      fontFamily: 'Plus Jakarta Sans',
      fontSize: 52,
      fontWeight: '700',
      color: '#f8fafc',
      textAlign: 'center',
      letterSpacing: 0,
      textShadow: true,
    });
  };

  const addShapeElement = (variant: ShapeVariant) => {
    const labels: Record<ShapeVariant, string> = {
      rectangle: 'Persegi',
      circle: 'Lingkaran',
      triangle: 'Segitiga',
      diamond: 'Berlian',
      hexagon: 'Segienam',
      star: 'Bintang',
      frame: 'Bingkai',
    };
    addElement({
      type: 'shape',
      name: `Bentuk ${labels[variant]}`,
      x: 40,
      y: 35,
      width: 20,
      height: 28,
      rotation: 0,
      opacity: 0.9,
      shapeVariant: variant,
      fillColor: 'rgba(99, 102, 241, 0.25)',
      strokeColor: '#818cf8',
      strokeWidth: 3,
    });
  };

  const addLineElement = (variant: LineVariant) => {
    addElement({
      type: 'line',
      name: `Garis ${variant}`,
      x: 25,
      y: 50,
      width: 50,
      height: 3,
      rotation: 0,
      opacity: 0.9,
      lineVariant: variant,
      strokeColor: '#818cf8',
      strokeWidth: 4,
    });
  };

  const duplicateSelected = () => {
    if (!selectedElement) return;
    const maxZ = activeProject.elements.reduce((acc, el) => Math.max(acc, el.zIndex), 0);
    const clone: CanvasElement = {
      ...JSON.parse(JSON.stringify(selectedElement)),
      id: `el_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      name: `${selectedElement.name} (Salinan)`,
      x: Math.min(85, selectedElement.x + 3),
      y: Math.min(85, selectedElement.y + 3),
      zIndex: maxZ + 1,
    };
    updateActiveProject((prev) => ({ ...prev, elements: [...prev.elements, clone] }), true);
    setSelectedId(clone.id);
  };

  const deleteElementById = (id: string) => {
    updateActiveProject(
      (prev) => ({ ...prev, elements: prev.elements.filter((e) => e.id !== id) }),
      true
    );
    if (selectedId === id) setSelectedId(null);
  };

  const moveLayer = (id: string, action: 'up' | 'down' | 'front' | 'back') => {
    const sorted = [...activeProject.elements].sort((a, b) => a.zIndex - b.zIndex);
    const idx = sorted.findIndex((e) => e.id === id);
    if (idx === -1) return;
    const [target] = sorted.splice(idx, 1);
    if (action === 'up') sorted.splice(Math.min(sorted.length, idx + 1), 0, target);
    else if (action === 'down') sorted.splice(Math.max(0, idx - 1), 0, target);
    else if (action === 'front') sorted.push(target);
    else sorted.unshift(target);

    const reindexed = sorted.map((e, i) => ({ ...e, zIndex: i + 1 }));
    updateActiveProject((prev) => ({ ...prev, elements: reindexed }), true);
  };

  const setAspectRatio = (preset: AspectRatioPreset) => {
    let w = activeProject.width;
    let h = activeProject.height;
    if (preset === '16:9') {
      w = 1920;
      h = 1080;
    } else if (preset === '9:16') {
      w = 1080;
      h = 1920;
    } else if (preset === '4:3') {
      w = 1440;
      h = 1080;
    }
    updateActiveProject((prev) => ({ ...prev, aspectRatio: preset, width: w, height: h }), true);
  };

  const handleUploadBgImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const uploaded = await uploadMediaFiles([files[0]], 'Background', 'BACKGROUNDS');
    if (uploaded[0]) {
      updateActiveProject(
        (prev) => ({
          ...prev,
          background: {
            ...prev.background,
            type: 'image',
            imageUrl: undefined,
            imageLocalId: uploaded[0].localBlobId,
          },
        }),
        true
      );
    }
    e.target.value = '';
  };

  const handleUploadElementImage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    kind: 'Logo' | 'Gambar'
  ) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const uploaded = await uploadMediaFiles(
      [files[0]],
      kind,
      kind === 'Logo' ? 'LOGOS' : 'IMAGES'
    );
    if (uploaded[0]) {
      addElement({
        type: 'image',
        name: uploaded[0].name,
        x: kind === 'Logo' ? 42 : 30,
        y: kind === 'Logo' ? 8 : 28,
        width: kind === 'Logo' ? 16 : 40,
        height: kind === 'Logo' ? 16 : 40,
        rotation: 0,
        opacity: 1,
        localId: uploaded[0].localBlobId,
        objectFit: kind === 'Logo' ? 'contain' : 'cover',
      });
    }
    e.target.value = '';
  };

  const triggerDownload = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleExport = async (kind: 'png' | 'jpeg' | 'video') => {
    setExportingState({ active: true, label: `Menyiapkan export ${kind.toUpperCase()}...`, progress: 10 });
    try {
      if (kind === 'png' || kind === 'jpeg') {
        const result = await exportProjectAsImage(activeProject, kind, resolveMediaUrl);
        triggerDownload(result.blob, result.filename);
        if (saveExportLocal) {
          await saveBlobAsset(result.blob, result.filename, 'Background', 'BACKGROUNDS');
        }
        notify(`Desain berhasil diexport sebagai ${result.filename}.`, 'success');
      } else {
        const result = await exportProjectAsVideo(
          activeProject,
          activeProject.animation.duration || 6,
          resolveMediaUrl,
          (pct) => setExportingState({ active: true, label: 'Merekam video animasi...', progress: pct })
        );
        triggerDownload(result.blob, result.filename);
        if (saveExportLocal) {
          await saveBlobAsset(result.blob, result.filename, 'Animasi', 'ANIMATIONS');
        }
        notify(`Video animasi berhasil diexport sebagai ${result.filename}.`, 'success');
      }
      setShowExportModal(false);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengekspor desain';
      notify(msg, 'error');
    } finally {
      setExportingState({ active: false, label: '', progress: 0 });
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Studio Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs dark:border-slate-800/80 dark:bg-[#0b1120] dark:shadow-none">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={activeProject.id}
            onChange={(e) => {
              setActiveProjectId(e.target.value);
              setSelectedId(null);
            }}
            className="max-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <input
            type="text"
            value={activeProject.name}
            onChange={(e) =>
              updateActiveProject((prev) => ({ ...prev, name: e.target.value }), false)
            }
            aria-label="Nama desain"
            className="w-44 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-200"
          />

          <button
            type="button"
            onClick={() => {
              createNewProject({
                name: `Desain Acara ${projects.length + 1}`,
                category: activeProject.category,
                subCategory: activeProject.subCategory,
              });
              setSelectedId(null);
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" />
            Baru
          </button>

          <button
            type="button"
            onClick={() => {
              duplicateActiveProject();
              setSelectedId(null);
            }}
            title="Duplikasi desain aktif"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Copy className="h-3.5 w-3.5" />
            Duplikasi
          </button>

          <input
            ref={jsonImportRef}
            type="file"
            accept=".estd,.zip,.json,application/zip,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              await importProjectPackage(file);
              setSelectedId(null);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => jsonImportRef.current?.click()}
            title="Impor paket desain (.estd / .zip / .json)"
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <FileJson className="h-3.5 w-3.5" />
            Impor
          </button>

          <button
            type="button"
            onClick={() => deleteProject(activeProject.id)}
            title="Hapus desain aktif"
            className="rounded-lg border border-slate-300 p-1.5 text-slate-500 hover:border-red-500/40 hover:text-red-600 dark:border-slate-800 dark:text-slate-400 dark:hover:text-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Aspect Ratio & History & Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-950">
            {(['16:9', '9:16', '4:3', 'custom'] as AspectRatioPreset[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setAspectRatio(r)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  activeProject.aspectRatio === r
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                {r === 'custom' ? 'Custom' : r}
              </button>
            ))}
          </div>

          {activeProject.aspectRatio === 'custom' && (
            <div className="flex items-center gap-1 font-mono-tabular text-xs">
              <input
                type="number"
                min={320}
                max={3840}
                value={activeProject.width}
                onChange={(e) =>
                  updateActiveProject((p) => ({ ...p, width: Math.max(320, Number(e.target.value) || 1280) }))
                }
                className="w-16 rounded border border-slate-300 bg-white px-1.5 py-1 text-center text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <span className="text-slate-500">×</span>
              <input
                type="number"
                min={320}
                max={3840}
                value={activeProject.height}
                onChange={(e) =>
                  updateActiveProject((p) => ({ ...p, height: Math.max(320, Number(e.target.value) || 720) }))
                }
                className="w-16 rounded border border-slate-300 bg-white px-1.5 py-1 text-center text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>
          )}

          <div className="flex items-center gap-1 border-l border-slate-200 pl-2 dark:border-slate-800">
            <button
              type="button"
              onClick={undo}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              className="rounded-lg border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-35 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={!canRedo}
              title="Redo (Ctrl+Y)"
              className="rounded-lg border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-35 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => void saveActiveProject()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan
          </button>

          <button
            type="button"
            onClick={() => setShowShareModal(true)}
            title="Buat link untuk dipakai di perangkat lain"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-50/90 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25"
          >
            <Share2 className="h-3.5 w-3.5" />
            Bagikan Link
          </button>

          <button
            type="button"
            onClick={() => setShowExportModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>

          <button
            type="button"
            onClick={() => {
              setPresentationStageMode('design');
              setPresentationOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100 dark:bg-blue-600/20 dark:text-blue-200 dark:hover:bg-blue-600/30"
          >
            <MonitorPlay className="h-3.5 w-3.5" />
            Presentasi
          </button>
        </div>
      </div>

      {/* Main 3-Column Studio Workspace */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* LEFT SIDEBAR: Background / Elements / Layers */}
        <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-xs dark:border-slate-800/80 dark:bg-[#0b1120] dark:shadow-none xl:col-span-3">
          <div className="grid grid-cols-3 border-b border-slate-200 p-1 dark:border-slate-800">
            {(
              [
                { id: 'background', label: 'Latar', icon: Palette },
                { id: 'elements', label: 'Elemen', icon: Shapes },
                { id: 'layers', label: 'Layer', icon: Layers },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTab(t.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition-colors ${
                    leftTab === t.id
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="max-h-[640px] space-y-5 overflow-y-auto p-4">
            {leftTab === 'background' && (
              <>
                {/* Category & Subcategory */}
                <div className="space-y-2.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Kategori Acara</label>
                  <select
                    value={activeProject.category}
                    onChange={(e) => {
                      const cat = e.target.value as DesignCategoryGroup;
                      updateActiveProject((p) => ({
                        ...p,
                        category: cat,
                        subCategory: CATEGORY_SUBCATEGORIES[cat][0],
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="Acara Formal">Acara Formal</option>
                    <option value="Acara Nonformal">Acara Nonformal</option>
                    <option value="Desain Khusus">Desain Khusus</option>
                  </select>

                  <select
                    value={activeProject.subCategory}
                    onChange={(e) => {
                      const sub = e.target.value;
                      const matching = TEMPLATE_LIBRARY.find((t) => t.subCategory === sub);
                      updateActiveProject((p) => ({
                        ...p,
                        subCategory: sub,
                        ...(matching
                          ? {
                              background: JSON.parse(JSON.stringify(matching.background)),
                              animation: JSON.parse(JSON.stringify(matching.animation)),
                            }
                          : {}),
                      }));
                    }}
                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    {CATEGORY_SUBCATEGORIES[activeProject.category].map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Background Mode */}
                <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800/80">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Tipe Background</label>
                  <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-950">
                    {(['solid', 'gradient', 'image'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          updateActiveProject((p) => ({
                            ...p,
                            background: { ...p.background, type: mode },
                          }))
                        }
                        className={`rounded py-1.5 text-xs font-medium capitalize ${
                          activeProject.background.type === mode
                            ? 'bg-indigo-600 text-white'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                        }`}
                      >
                        {mode === 'solid' ? 'Warna' : mode === 'gradient' ? 'Gradasi' : 'Gambar'}
                      </button>
                    ))}
                  </div>

                  {activeProject.background.type === 'solid' && (
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-600 dark:text-slate-400">Warna Latar</span>
                      <input
                        type="color"
                        value={activeProject.background.solidColor}
                        onChange={(e) =>
                          updateActiveProject((p) => ({
                            ...p,
                            background: { ...p.background, solidColor: e.target.value },
                          }), false)
                        }
                        className="h-8 w-14 cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700"
                      />
                    </div>
                  )}

                  {activeProject.background.type === 'gradient' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveProject((p) => ({
                              ...p,
                              background: { ...p.background, gradientType: 'linear' },
                            }))
                          }
                          className={`rounded border py-1 text-xs ${
                            activeProject.background.gradientType === 'linear'
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-600/20 dark:text-indigo-200'
                              : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                          }`}
                        >
                          Linear
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateActiveProject((p) => ({
                              ...p,
                              background: { ...p.background, gradientType: 'radial' },
                            }))
                          }
                          className={`rounded border py-1 text-xs ${
                            activeProject.background.gradientType === 'radial'
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-600/20 dark:text-indigo-200'
                              : 'border-slate-200 text-slate-600 dark:border-slate-800 dark:text-slate-400'
                          }`}
                        >
                          Radial
                        </button>
                      </div>

                      {activeProject.background.gradientType === 'linear' && (
                        <div>
                          <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                            <span>Sudut Gradasi</span>
                            <span className="font-mono-tabular">{activeProject.background.gradientAngle}°</span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={360}
                            value={activeProject.background.gradientAngle}
                            onChange={(e) =>
                              updateActiveProject((p) => ({
                                ...p,
                                background: { ...p.background, gradientAngle: Number(e.target.value) },
                              }), false)
                            }
                            className="mt-1 w-full accent-indigo-500"
                          />
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2">
                        {[0, 1, 2].map((idx) => (
                          <div key={idx} className="space-y-1">
                            <span className="block text-[11px] text-slate-600 dark:text-slate-400">Warna {idx + 1}</span>
                            <input
                              type="color"
                              value={activeProject.background.gradientStops[idx] || '#0f172a'}
                              onChange={(e) => {
                                const stops = [...activeProject.background.gradientStops] as [
                                  string,
                                  string,
                                  string?,
                                ];
                                stops[idx] = e.target.value;
                                updateActiveProject((p) => ({
                                  ...p,
                                  background: { ...p.background, gradientStops: stops },
                                }), false);
                              }}
                              className="h-8 w-full cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700"
                            />
                          </div>
                        ))}
                      </div>

                      <div className="pt-1">
                        <span className="mb-1.5 block text-[11px] font-medium text-slate-600 dark:text-slate-400">
                          Palet Panggung Siap Pakai
                        </span>
                        <div className="grid grid-cols-3 gap-1.5">
                          {STAGE_COLOR_PRESETS.map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() =>
                                updateActiveProject((p) => ({
                                  ...p,
                                  background: {
                                    ...p.background,
                                    type: 'gradient',
                                    gradientType: 'linear',
                                    gradientAngle: preset.angle,
                                    gradientStops: preset.stops,
                                  },
                                }))
                              }
                              title={preset.label}
                              className="group overflow-hidden rounded-lg border border-slate-200 text-left hover:border-indigo-400 dark:border-slate-800"
                            >
                              <div
                                className="h-5 w-full"
                                style={{
                                  background: `linear-gradient(${preset.angle}deg, ${preset.stops.join(', ')})`,
                                }}
                              />
                              <span className="block truncate bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-950 dark:text-slate-300">
                                {preset.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {activeProject.background.type === 'image' && (
                    <div className="space-y-3">
                      <input
                        ref={bgUploadRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadBgImage}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => bgUploadRef.current?.click()}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-slate-100 py-2 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Upload className="h-3.5 w-3.5" />
                        Unggah Gambar Background
                      </button>

                      <div>
                        <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                          <span>Transparansi Gambar</span>
                          <span className="font-mono-tabular">
                            {Math.round((activeProject.background.imageOpacity ?? 1) * 100)}%
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0.1}
                          max={1}
                          step={0.05}
                          value={activeProject.background.imageOpacity ?? 1}
                          onChange={(e) =>
                            updateActiveProject((p) => ({
                              ...p,
                              background: { ...p.background, imageOpacity: Number(e.target.value) },
                            }), false)
                          }
                          className="mt-1 w-full accent-indigo-500"
                        />
                      </div>

                      <div>
                        <p className="mb-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">Latar Bawaan Studio</p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {BUILTIN_IMAGES.map((bi) => (
                            <button
                              key={bi.url}
                              type="button"
                              onClick={() =>
                                updateActiveProject((p) => ({
                                  ...p,
                                  background: {
                                    ...p.background,
                                    type: 'image',
                                    imageUrl: bi.url,
                                    imageLocalId: undefined,
                                  },
                                }))
                              }
                              className="group relative overflow-hidden rounded border border-slate-200 text-left dark:border-slate-800"
                            >
                              <img
                                src={bi.url}
                                alt={bi.label}
                                referrerPolicy="no-referrer"
                                className="h-12 w-full object-cover"
                              />
                              <span className="block truncate bg-slate-900/90 px-1.5 py-0.5 text-[10px] text-slate-100 dark:bg-slate-950/90 dark:text-slate-300">
                                {bi.label}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {imageMediaList.length > 0 && (
                        <div>
                          <p className="mb-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400">Dari Media Organizer</p>
                          <div className="grid grid-cols-3 gap-1.5">
                            {imageMediaList.slice(0, 6).map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() =>
                                  updateActiveProject((p) => ({
                                    ...p,
                                    background: {
                                      ...p.background,
                                      type: 'image',
                                      imageUrl: undefined,
                                      imageLocalId: m.localBlobId,
                                    },
                                  }))
                                }
                                className="overflow-hidden rounded border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-950"
                              >
                                {m.thumbnailDataUrl ? (
                                  <img
                                    src={m.thumbnailDataUrl}
                                    alt={m.name}
                                    referrerPolicy="no-referrer"
                                    className="h-10 w-full object-cover"
                                  />
                                ) : (
                                  <span className="block truncate p-2 text-[10px] text-slate-600 dark:text-slate-300">{m.name}</span>
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Overlay tint */}
                  <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800/80">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-400">Lapisan Overlay Gelap</span>
                      <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                        {Math.round(activeProject.background.overlayOpacity * 100)}%
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={activeProject.background.overlayColor}
                        onChange={(e) =>
                          updateActiveProject((p) => ({
                            ...p,
                            background: { ...p.background, overlayColor: e.target.value },
                          }), false)
                        }
                        className="h-6 w-8 cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700"
                      />
                      <input
                        type="range"
                        min={0}
                        max={0.85}
                        step={0.05}
                        value={activeProject.background.overlayOpacity}
                        onChange={(e) =>
                          updateActiveProject((p) => ({
                            ...p,
                            background: { ...p.background, overlayOpacity: Number(e.target.value) },
                          }), false)
                        }
                        className="flex-1 accent-indigo-500"
                      />
                    </div>
                  </div>
                </div>
              </>
            )}

            {leftTab === 'elements' && (
              <div className="space-y-5">
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Teks & Media</p>
                  <button
                    type="button"
                    onClick={addTextElement}
                    className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 hover:border-indigo-500/50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                  >
                    <Type className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
                    Tambah Teks Acara
                  </button>

                  <input
                    ref={logoUploadRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleUploadElementImage(e, 'Logo')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => logoUploadRef.current?.click()}
                    className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 hover:border-indigo-500/50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                  >
                    <Upload className="h-4 w-4 text-blue-500 dark:text-blue-400" />
                    Tambah Logo Instansi
                  </button>

                  <input
                    ref={photoUploadRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleUploadElementImage(e, 'Gambar')}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => photoUploadRef.current?.click()}
                    className="flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 hover:border-indigo-500/50 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-900"
                  >
                    <ImageIcon className="h-4 w-4 text-sky-500 dark:text-sky-400" />
                    Tambah Foto / Gambar
                  </button>

                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setMediaPickerKind('Logo')}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 text-[11px] text-slate-700 hover:border-indigo-500/50 hover:text-slate-950 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:text-white"
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                      Logo Tersimpan
                    </button>
                    <button
                      type="button"
                      onClick={() => setMediaPickerKind('Gambar')}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 text-[11px] text-slate-700 hover:border-indigo-500/50 hover:text-slate-950 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-300 dark:hover:text-white"
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-sky-500 dark:text-sky-400" />
                      Foto Tersimpan
                    </button>
                  </div>
                </div>

                {/* Geometric Shapes */}
                <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800/80">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Bentuk Geometris</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['rectangle', 'Persegi'],
                        ['circle', 'Lingkaran'],
                        ['triangle', 'Segitiga'],
                        ['diamond', 'Berlian'],
                        ['hexagon', 'Segienam'],
                        ['star', 'Bintang'],
                        ['frame', 'Bingkai'],
                      ] as Array<[ShapeVariant, string]>
                    ).map(([variant, label]) => (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => addShapeElement(variant)}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-left text-xs text-slate-700 hover:border-indigo-500/50 hover:text-slate-950 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:text-white"
                      >
                        + {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Decorative Lines */}
                <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800/80">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Garis Dekoratif</p>
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        ['solid', 'Garis Lurus'],
                        ['dashed', 'Garis Putus'],
                        ['double', 'Garis Ganda'],
                        ['gradient', 'Garis Pudar'],
                        ['brackets', 'Garis Siku'],
                      ] as Array<[LineVariant, string]>
                    ).map(([variant, label]) => (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => addLineElement(variant)}
                        className="flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 hover:border-indigo-500/50 hover:text-slate-950 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:text-white"
                      >
                        <Minus className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Quick Ornaments */}
                <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800/80">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Ornamen Cepat</p>
                    <button
                      type="button"
                      onClick={() => setActiveMenu('ornaments')}
                      className="text-[11px] text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      Lihat Semua
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {ORNAMENT_LIBRARY.slice(0, 8).map((orn) => (
                      <button
                        key={orn.id}
                        type="button"
                        onClick={() =>
                          addElement({
                            type: 'ornament',
                            name: orn.name,
                            x: 36,
                            y: 25,
                            width: orn.defaultSizePct.w,
                            height: orn.defaultSizePct.h,
                            rotation: 0,
                            opacity: 0.9,
                            ornamentId: orn.id,
                            accentColor: orn.defaultColor,
                          })
                        }
                        className="truncate rounded-md border border-slate-200 bg-slate-50 px-2 py-1.5 text-left text-[11px] text-slate-700 hover:border-indigo-500/50 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                      >
                        + {orn.name}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {leftTab === 'layers' && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Urutan Layer ({activeProject.elements.length})
                </p>
                {activeProject.elements.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">Belum ada elemen di kanvas.</p>
                ) : (
                  [...activeProject.elements]
                    .sort((a, b) => b.zIndex - a.zIndex)
                    .map((el) => (
                      <div
                        key={el.id}
                        onClick={() => setSelectedId(el.id)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                          selectedId === el.id
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-950 dark:bg-indigo-600/15 dark:text-slate-50'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300 dark:hover:bg-slate-900'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{el.name}</p>
                          <p className="text-[10px] text-slate-500 capitalize">
                            {el.type} · Z:{el.zIndex}
                          </p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveLayer(el.id, 'up');
                            }}
                            title="Naikkan layer"
                            className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveLayer(el.id, 'down');
                            }}
                            title="Turunkan layer"
                            className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleElementChange(el.id, { locked: !el.locked });
                            }}
                            title={el.locked ? 'Buka kunci' : 'Kunci posisi'}
                            className="rounded p-1 hover:bg-slate-200 dark:hover:bg-slate-800"
                          >
                            {el.locked ? <Lock className="h-3 w-3 text-amber-500 dark:text-amber-400" /> : <Unlock className="h-3 w-3" />}
                          </button>
                        </div>
                      </div>
                    ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* CENTER CANVAS STAGE */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-100 p-4 shadow-xs dark:border-slate-800/80 dark:bg-[#050811] dark:shadow-none xl:col-span-6">
          <div className="mb-2 flex w-full flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600 dark:text-slate-400">
            <span>
              Seret elemen · Panah keyboard untuk geser presisi · Ctrl+D duplikasi
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGrid((g) => !g)}
                title="Tampilkan garis bantu & area aman layar LED"
                className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors ${
                  showGrid
                    ? 'border-indigo-500 bg-indigo-600 text-white'
                    : 'border-slate-300 bg-white text-slate-600 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                <Grid3X3 className="h-3 w-3" />
                Grid LED
              </button>
              <span className="font-mono-tabular">
                {activeProject.width} × {activeProject.height} px
              </span>
            </div>
          </div>

          <div className="flex w-full flex-1 items-center justify-center overflow-hidden">
            <div
              className="w-full"
              style={{
                maxWidth: activeProject.aspectRatio === '9:16' ? '340px' : '100%',
              }}
            >
              <DesignStage
                project={activeProject}
                interactive
                showGrid={showGrid}
                selectedElementId={selectedId}
                onSelectElement={setSelectedId}
                onChangeElement={handleElementChange}
                onDoubleClickText={(id) => {
                  setSelectedId(id);
                  setTimeout(() => textInputRef.current?.focus(), 50);
                }}
                className="w-full rounded-lg border border-slate-300 shadow-sm dark:border-slate-800 dark:shadow-none"
              />
            </div>
          </div>
        </div>

        {/* RIGHT INSPECTOR PANEL */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800/80 dark:bg-[#0b1120] dark:shadow-none xl:col-span-3">
          {selectedElement ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                <div className="min-w-0">
                  <p className="text-[11px] uppercase tracking-wider text-indigo-600 dark:text-indigo-400">{selectedElement.type}</p>
                  <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{selectedElement.name}</h3>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={duplicateSelected}
                    title="Duplikasi objek"
                    className="rounded-md border border-slate-300 p-1.5 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteElementById(selectedElement.id)}
                    title="Hapus objek"
                    className="rounded-md border border-slate-300 p-1.5 text-red-600 hover:bg-red-50 dark:border-slate-700 dark:text-red-400 dark:hover:bg-red-950/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Text Controls */}
              {selectedElement.type === 'text' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400">Isi Teks</label>
                    <textarea
                      ref={textInputRef}
                      rows={2}
                      value={selectedElement.text || ''}
                      onChange={(e) => handleElementChange(selectedElement.id, { text: e.target.value }, false)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400">Jenis Font</label>
                    <select
                      value={selectedElement.fontFamily || 'Plus Jakarta Sans'}
                      onChange={(e) => handleElementChange(selectedElement.id, { fontFamily: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      {FONT_OPTIONS.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400">Ukuran Teks</label>
                      <input
                        type="number"
                        min={14}
                        max={220}
                        value={selectedElement.fontSize || 48}
                        onChange={(e) =>
                          handleElementChange(selectedElement.id, { fontSize: Number(e.target.value) || 48 })
                        }
                        className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 font-mono-tabular text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400">Warna Teks</label>
                      <input
                        type="color"
                        value={selectedElement.color || '#ffffff'}
                        onChange={(e) => handleElementChange(selectedElement.id, { color: e.target.value }, false)}
                        className="mt-1 h-7 w-full cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400">Ketebalan Font</label>
                      <select
                        value={selectedElement.fontWeight || '600'}
                        onChange={(e) =>
                          handleElementChange(selectedElement.id, {
                            fontWeight: e.target.value as CanvasElement['fontWeight'],
                          })
                        }
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                      >
                        <option value="400">Regular (400)</option>
                        <option value="500">Medium (500)</option>
                        <option value="600">SemiBold (600)</option>
                        <option value="700">Bold (700)</option>
                        <option value="800">ExtraBold (800)</option>
                      </select>
                    </div>
                    <div>
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                        <span>Spasi Huruf</span>
                        <span className="font-mono-tabular">{selectedElement.letterSpacing || 0}px</span>
                      </div>
                      <input
                        type="range"
                        min={-2}
                        max={16}
                        step={1}
                        value={selectedElement.letterSpacing || 0}
                        onChange={(e) =>
                          handleElementChange(selectedElement.id, { letterSpacing: Number(e.target.value) }, false)
                        }
                        className="mt-2 w-full accent-indigo-500"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                        <span>Tinggi Baris</span>
                        <span className="font-mono-tabular">
                          {(selectedElement.lineHeight || 1.2).toFixed(2)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.9}
                        max={2}
                        step={0.05}
                        value={selectedElement.lineHeight || 1.2}
                        onChange={(e) =>
                          handleElementChange(
                            selectedElement.id,
                            { lineHeight: Number(e.target.value) },
                            false
                          )
                        }
                        className="mt-2 w-full accent-indigo-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400">Huruf</label>
                      <div className="mt-1 grid grid-cols-3 gap-1">
                        {(
                          [
                            ['none', 'Aa'],
                            ['uppercase', 'AA'],
                            ['capitalize', 'Ab'],
                          ] as const
                        ).map(([mode, label]) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => handleElementChange(selectedElement.id, { textTransform: mode })}
                            className={`rounded py-1 text-[11px] font-medium ${
                              (selectedElement.textTransform || 'none') === mode
                                ? 'bg-indigo-600 text-white'
                                : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                    <span>Bayangan Teks (Shadow)</span>
                    <input
                      type="checkbox"
                      checked={Boolean(selectedElement.textShadow)}
                      onChange={(e) => handleElementChange(selectedElement.id, { textShadow: e.target.checked })}
                      className="h-4 w-4 accent-indigo-600"
                    />
                  </label>

                  <div className="grid grid-cols-3 gap-1">
                    {(['left', 'center', 'right'] as const).map((al) => (
                      <button
                        key={al}
                        type="button"
                        onClick={() => handleElementChange(selectedElement.id, { textAlign: al })}
                        className={`rounded py-1 text-xs capitalize ${
                          (selectedElement.textAlign || 'center') === al
                            ? 'bg-indigo-600 text-white'
                            : 'border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400'
                        }`}
                      >
                        {al === 'left' ? 'Kiri' : al === 'center' ? 'Tengah' : 'Kanan'}
                      </button>
                    ))}
                  </div>

                  {/* Efek Visual Teks */}
                  <div className="space-y-2.5 border-t border-slate-200 pt-3 dark:border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                        Efek Visual Teks
                      </span>
                      <Sparkles className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
                    </div>
                    <select
                      value={selectedElement.textEffect || 'none'}
                      onChange={(e) =>
                        handleElementChange(selectedElement.id, {
                          textEffect: e.target.value as TextVisualEffect,
                          textEffectColor: selectedElement.textEffectColor || '#38bdf8',
                          textEffectIntensity: selectedElement.textEffectIntensity ?? 1,
                        })
                      }
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      {TEXT_EFFECT_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    {selectedElement.textEffect && selectedElement.textEffect !== 'none' && (
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="block text-[11px] text-slate-600 dark:text-slate-400">
                            Warna Efek
                          </label>
                          <input
                            type="color"
                            value={selectedElement.textEffectColor || '#38bdf8'}
                            onChange={(e) =>
                              handleElementChange(
                                selectedElement.id,
                                { textEffectColor: e.target.value },
                                false
                              )
                            }
                            className="mt-1 h-7 w-full cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                            <span>Intensitas</span>
                            <span className="font-mono-tabular">
                              {Math.round((selectedElement.textEffectIntensity ?? 1) * 100)}%
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0.3}
                            max={2}
                            step={0.1}
                            value={selectedElement.textEffectIntensity ?? 1}
                            onChange={(e) =>
                              handleElementChange(
                                selectedElement.id,
                                { textEffectIntensity: Number(e.target.value) },
                                false
                              )
                            }
                            className="mt-2 w-full accent-indigo-500"
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Animasi Tulisan */}
                  <div className="space-y-2.5 border-t border-slate-200 pt-3 dark:border-slate-800/80">
                    <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Animasi Tulisan
                    </span>
                    <select
                      value={selectedElement.textAnimation || 'none'}
                      onChange={(e) => {
                        const nextAnim = e.target.value as TextAnimationType;
                        const meta = TEXT_ANIMATION_OPTIONS.find((a) => a.id === nextAnim);
                        handleElementChange(selectedElement.id, {
                          textAnimation: nextAnim,
                          textAnimationSpeed: selectedElement.textAnimationSpeed ?? 1,
                          textAnimationDelay: selectedElement.textAnimationDelay ?? 0,
                          textAnimationLoop: !meta?.isEntrance,
                        });
                      }}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      {TEXT_ANIMATION_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>

                    {selectedElement.textAnimation && selectedElement.textAnimation !== 'none' && (
                      <div className="space-y-2.5">
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                              <span>Kecepatan</span>
                              <span className="font-mono-tabular">
                                {(selectedElement.textAnimationSpeed ?? 1).toFixed(1)}x
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0.4}
                              max={2.5}
                              step={0.1}
                              value={selectedElement.textAnimationSpeed ?? 1}
                              onChange={(e) =>
                                handleElementChange(
                                  selectedElement.id,
                                  { textAnimationSpeed: Number(e.target.value) },
                                  false
                                )
                              }
                              className="mt-1 w-full accent-indigo-500"
                            />
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px] text-slate-600 dark:text-slate-400">
                              <span>Jeda Awal</span>
                              <span className="font-mono-tabular">
                                {(selectedElement.textAnimationDelay ?? 0).toFixed(1)}s
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={5}
                              step={0.2}
                              value={selectedElement.textAnimationDelay ?? 0}
                              onChange={(e) =>
                                handleElementChange(
                                  selectedElement.id,
                                  { textAnimationDelay: Number(e.target.value) },
                                  false
                                )
                              }
                              className="mt-1 w-full accent-indigo-500"
                            />
                          </div>
                        </div>

                        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-700 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-300">
                          <span>Ulang Terus-Menerus (Loop)</span>
                          <input
                            type="checkbox"
                            checked={selectedElement.textAnimationLoop !== false}
                            onChange={(e) =>
                              handleElementChange(selectedElement.id, {
                                textAnimationLoop: e.target.checked,
                              })
                            }
                            className="h-3.5 w-3.5 accent-indigo-600"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Shape / Line / Ornament colors & stroke */}
              {(selectedElement.type === 'shape' || selectedElement.type === 'line') && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    {selectedElement.type === 'shape' && (
                      <div>
                        <label className="block text-xs text-slate-600 dark:text-slate-400">Warna Isi</label>
                        <input
                          type="color"
                          value={selectedElement.fillColor?.startsWith('#') ? selectedElement.fillColor : '#6366f1'}
                          onChange={(e) => handleElementChange(selectedElement.id, { fillColor: e.target.value }, false)}
                          className="mt-1 h-7 w-full cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700"
                        />
                      </div>
                    )}
                    <div>
                      <label className="block text-xs text-slate-600 dark:text-slate-400">Warna Garis</label>
                      <input
                        type="color"
                        value={selectedElement.strokeColor || '#818cf8'}
                        onChange={(e) => handleElementChange(selectedElement.id, { strokeColor: e.target.value }, false)}
                        className="mt-1 h-7 w-full cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700"
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>Ketebalan Garis</span>
                      <span className="font-mono-tabular">{selectedElement.strokeWidth ?? 3}px</span>
                    </div>
                    <input
                      type="range"
                      min={selectedElement.type === 'shape' ? 0 : 1}
                      max={selectedElement.type === 'shape' ? 12 : 16}
                      step={1}
                      value={selectedElement.strokeWidth ?? 3}
                      onChange={(e) =>
                        handleElementChange(selectedElement.id, { strokeWidth: Number(e.target.value) }, false)
                      }
                      className="mt-1 w-full accent-indigo-500"
                    />
                  </div>
                </div>
              )}

              {selectedElement.type === 'image' && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-slate-600 dark:text-slate-400">Mode Penyesuaian Gambar</label>
                    <div className="mt-1 grid grid-cols-2 gap-1.5">
                      {(
                        [
                          ['contain', 'Utuh (Contain)'],
                          ['cover', 'Penuhi (Cover)'],
                        ] as const
                      ).map(([fit, label]) => (
                        <button
                          key={fit}
                          type="button"
                          onClick={() => handleElementChange(selectedElement.id, { objectFit: fit })}
                          className={`rounded border py-1.5 text-[11px] font-medium ${
                            (selectedElement.objectFit || 'contain') === fit
                              ? 'border-indigo-500 bg-indigo-600 text-white'
                              : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                      <span>Sudut Melengkung (Radius)</span>
                      <span className="font-mono-tabular">{selectedElement.borderRadius || 0}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={160}
                      step={4}
                      value={selectedElement.borderRadius || 0}
                      onChange={(e) =>
                        handleElementChange(selectedElement.id, { borderRadius: Number(e.target.value) }, false)
                      }
                      className="mt-1 w-full accent-indigo-500"
                    />
                  </div>
                </div>
              )}

              {selectedElement.type === 'ornament' && (
                <div>
                  <label className="block text-xs text-slate-600 dark:text-slate-400">Warna Ornamen</label>
                  <input
                    type="color"
                    value={selectedElement.accentColor || '#818cf8'}
                    onChange={(e) => handleElementChange(selectedElement.id, { accentColor: e.target.value }, false)}
                    className="mt-1 h-8 w-full cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700"
                  />
                </div>
              )}

              {/* 6-Way Quick Canvas Alignment */}
              <div className="space-y-1.5 border-t border-slate-200 pt-3 dark:border-slate-800/80">
                <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  Perataan Terhadap Kanvas
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleElementChange(selectedElement.id, { x: 4 })}
                    className="rounded border border-slate-200 bg-slate-50 py-1.5 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Rata Kiri
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleElementChange(selectedElement.id, {
                        x: Number((50 - selectedElement.width / 2).toFixed(2)),
                      })
                    }
                    className="rounded border border-slate-200 bg-slate-50 py-1.5 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Tengah H
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleElementChange(selectedElement.id, {
                        x: Number((96 - selectedElement.width).toFixed(2)),
                      })
                    }
                    className="rounded border border-slate-200 bg-slate-50 py-1.5 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Rata Kanan
                  </button>
                  <button
                    type="button"
                    onClick={() => handleElementChange(selectedElement.id, { y: 5 })}
                    className="rounded border border-slate-200 bg-slate-50 py-1.5 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Rata Atas
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleElementChange(selectedElement.id, {
                        y: Number((50 - selectedElement.height / 2).toFixed(2)),
                      })
                    }
                    className="rounded border border-slate-200 bg-slate-50 py-1.5 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Tengah V
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleElementChange(selectedElement.id, {
                        y: Number((95 - selectedElement.height).toFixed(2)),
                      })
                    }
                    className="rounded border border-slate-200 bg-slate-50 py-1.5 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Rata Bawah
                  </button>
                </div>
              </div>

              {/* Position, Size, Rotation, Opacity */}
              <div className="space-y-3 border-t border-slate-200 pt-3 dark:border-slate-800/80">
                <div className="grid grid-cols-2 gap-2 font-mono-tabular text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400">Posisi X (%)</label>
                    <input
                      type="number"
                      value={Math.round(selectedElement.x)}
                      onChange={(e) => handleElementChange(selectedElement.id, { x: Number(e.target.value) })}
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400">Posisi Y (%)</label>
                    <input
                      type="number"
                      value={Math.round(selectedElement.y)}
                      onChange={(e) => handleElementChange(selectedElement.id, { y: Number(e.target.value) })}
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400">Lebar (%)</label>
                    <input
                      type="number"
                      min={2}
                      max={100}
                      value={Math.round(selectedElement.width)}
                      onChange={(e) => handleElementChange(selectedElement.id, { width: Number(e.target.value) || 10 })}
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 dark:text-slate-400">Tinggi (%)</label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={Math.round(selectedElement.height)}
                      onChange={(e) => handleElementChange(selectedElement.id, { height: Number(e.target.value) || 10 })}
                      className="mt-1 w-full rounded border border-slate-300 bg-white px-2 py-1 text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>Rotasi</span>
                    <span className="font-mono-tabular">{selectedElement.rotation}°</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    value={selectedElement.rotation}
                    onChange={(e) => handleElementChange(selectedElement.id, { rotation: Number(e.target.value) }, false)}
                    className="mt-1 w-full accent-indigo-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span>Transparansi</span>
                    <span className="font-mono-tabular">{Math.round(selectedElement.opacity * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0.05}
                    max={1}
                    step={0.05}
                    value={selectedElement.opacity}
                    onChange={(e) => handleElementChange(selectedElement.id, { opacity: Number(e.target.value) }, false)}
                    className="mt-1 w-full accent-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={() => moveLayer(selectedElement.id, 'front')}
                    className="rounded border border-slate-200 bg-slate-50 py-1.5 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Paling Depan
                  </button>
                  <button
                    type="button"
                    onClick={() => moveLayer(selectedElement.id, 'back')}
                    className="rounded border border-slate-200 bg-slate-50 py-1.5 text-[11px] text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Paling Belakang
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Inspektur Properti</h3>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                Klik elemen apa saja pada kanvas (teks, logo, bentuk, garis, atau ornamen) untuk
                mengubah font, warna, ukuran, rotasi, dan urutan layernya.
              </p>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/70">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-800 dark:text-slate-200">Animasi Aktif</span>
                  <Sparkles className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
                </div>
                <p className="mt-1 text-xs capitalize text-slate-600 dark:text-slate-400">
                  {activeProject.animation.enabled ? activeProject.animation.type.replace('-', ' ') : 'Nonaktif'}
                </p>
                <button
                  type="button"
                  onClick={() => setActiveMenu('animations')}
                  className="mt-2.5 w-full rounded-md bg-slate-200 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Atur di Animation Studio
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/75">
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0b1120]">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Export & Download Desain</h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Unduh hasil desain resolusi penuh ({activeProject.width}×{activeProject.height}px) atau rekam animasi bergerak.
            </p>

            <label className="mt-4 flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950">
              <input
                type="checkbox"
                checked={saveExportLocal}
                onChange={(e) => setSaveExportLocal(e.target.checked)}
                className="h-4 w-4 accent-indigo-600"
              />
              <span className="text-xs text-slate-700 dark:text-slate-200">
                Simpan salinan juga ke Media Organizer lokal
              </span>
            </label>

            {exportingState.active ? (
              <div className="mt-5 space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950">
                <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300">
                  <span>{exportingState.label}</span>
                  <span className="font-mono-tabular">{exportingState.progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full bg-indigo-500 transition-all"
                    style={{ width: `${exportingState.progress}%` }}
                  />
                </div>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-2.5">
                <button
                  type="button"
                  onClick={() => void handleExport('png')}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left hover:border-indigo-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Export Gambar PNG</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">Kualitas lossless tajam untuk layar LED & presentasi</p>
                  </div>
                  <Download className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleExport('jpeg')}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left hover:border-indigo-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Export Gambar JPG</p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">Ukuran ringkas, kompatibel di semua perangkat</p>
                  </div>
                  <Download className="h-4 w-4 text-blue-500 dark:text-blue-400" />
                </button>

                <button
                  type="button"
                  onClick={() => void handleExport('video')}
                  className="flex items-center justify-between rounded-lg border border-indigo-500/40 bg-indigo-50 px-4 py-3 text-left hover:bg-indigo-100 dark:bg-indigo-600/15 dark:hover:bg-indigo-600/25"
                >
                  <div>
                    <p className="text-sm font-medium text-indigo-900 dark:text-indigo-100">
                      Export Video Animasi ({activeProject.animation.duration || 6} detik)
                    </p>
                    <p className="text-xs text-indigo-700/80 dark:text-indigo-300/80">
                      Rekam desain beserta efek animasi bergerak (MP4 / WebM)
                    </p>
                  </div>
                  <Film className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const slug =
                      activeProject.name
                        .toLowerCase()
                        .replace(/[^a-z0-9]+/g, '-')
                        .replace(/^-|-$/g, '') || 'desain-acara';
                    const blob = new Blob([JSON.stringify(activeProject, null, 2)], {
                      type: 'application/json',
                    });
                    triggerDownload(blob, `${slug}.json`);
                    notify(`File proyek ${slug}.json berhasil diunduh.`, 'success');
                    setShowExportModal(false);
                  }}
                  className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-left hover:border-indigo-500 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      Export File Proyek (.json)
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-400">
                      Bagikan atau buka ulang desain yang masih bisa diedit di perangkat lain
                    </p>
                  </div>
                  <FileJson className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                </button>
              </div>
            )}

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                disabled={exportingState.active}
                onClick={() => setShowExportModal(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Organizer Logo/Photo Picker Modal */}
      {mediaPickerKind && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/75">
          <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0b1120]">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Pilih {mediaPickerKind} dari Media Organizer
            </h3>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Tambahkan gambar atau logo yang sudah tersimpan langsung ke kanvas aktif.
            </p>
            <div className="mt-4 grid max-h-80 grid-cols-2 gap-2.5 overflow-y-auto sm:grid-cols-3">
              {imageMediaList.length === 0 ? (
                <p className="col-span-full py-8 text-center text-xs text-slate-500">
                  Belum ada file gambar/logo tersimpan di Media Organizer.
                </p>
              ) : (
                imageMediaList.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      addElement({
                        type: 'image',
                        name: m.name,
                        x: mediaPickerKind === 'Logo' ? 42 : 30,
                        y: mediaPickerKind === 'Logo' ? 8 : 28,
                        width: mediaPickerKind === 'Logo' ? 16 : 40,
                        height: mediaPickerKind === 'Logo' ? 16 : 40,
                        rotation: 0,
                        opacity: 1,
                        localId: m.localBlobId,
                        objectFit: mediaPickerKind === 'Logo' ? 'contain' : 'cover',
                      });
                      setMediaPickerKind(null);
                    }}
                    className="group overflow-hidden rounded-lg border border-slate-200 bg-slate-50 text-left hover:border-indigo-500 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="h-20 w-full bg-slate-200 dark:bg-slate-900">
                      {m.thumbnailDataUrl ? (
                        <img
                          src={m.thumbnailDataUrl}
                          alt={m.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-[10px] text-slate-500">
                          Gambar
                        </div>
                      )}
                    </div>
                    <p className="truncate px-2 py-1.5 text-[11px] text-slate-800 dark:text-slate-200">{m.name}</p>
                  </button>
                ))
              )}
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setMediaPickerKind(null)}
                className="rounded-lg border border-slate-300 px-4 py-1.5 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <ShareDesignModal
        project={showShareModal ? activeProject : null}
        onClose={() => setShowShareModal(false)}
      />
    </div>
  );
};
