import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Loader2,
  Presentation,
  Search,
  StickyNote,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { MaterialItem } from '../types/studio';
import {
  getMaterialKindLabel,
  isSafeHttpUrl,
  parseDocxBlob,
  parsePptxBlob,
  parseSpreadsheetBlob,
  type ParsedPptSlide,
  type ParsedSheet,
  type SafeDocNode,
} from '../utils/documentParser';

interface MaterialStageProps {
  material: MaterialItem;
  fullscreen?: boolean;
  cleanScreen?: boolean;
  className?: string;
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function renderSafeDocNode(node: SafeDocNode, key: string): React.ReactNode {
  if (node.type === 'text') {
    return node.text || '';
  }

  const tag = node.tag || 'span';
  if (tag === 'br') return <br key={key} />;
  if (tag === 'hr') return <hr key={key} className="my-4 border-slate-200 dark:border-slate-700" />;
  if (tag === 'img') {
    if (!node.src || !node.src.startsWith('data:image/')) return null;
    return (
      <img
        key={key}
        src={node.src}
        alt={node.alt || 'Gambar dokumen'}
        referrerPolicy="no-referrer"
        className="my-3 max-h-[480px] max-w-full rounded-lg border border-slate-200 object-contain dark:border-slate-700"
      />
    );
  }

  const children = (node.children || []).map((child, idx) =>
    renderSafeDocNode(child, `${key}-${idx}`)
  );

  switch (tag) {
    case 'h1':
      return (
        <h1 key={key} className="mt-5 mb-2.5 text-[1.65em] font-bold leading-tight text-slate-900 dark:text-slate-50">
          {children}
        </h1>
      );
    case 'h2':
      return (
        <h2 key={key} className="mt-4 mb-2 text-[1.35em] font-bold leading-snug text-slate-900 dark:text-slate-100">
          {children}
        </h2>
      );
    case 'h3':
      return (
        <h3 key={key} className="mt-3.5 mb-1.5 text-[1.15em] font-semibold text-slate-900 dark:text-slate-100">
          {children}
        </h3>
      );
    case 'h4':
    case 'h5':
    case 'h6':
      return (
        <h4 key={key} className="mt-3 mb-1 text-[1.05em] font-semibold text-slate-800 dark:text-slate-200">
          {children}
        </h4>
      );
    case 'p':
      return (
        <p key={key} className="mb-3 leading-relaxed text-slate-800 dark:text-slate-200">
          {children.length > 0 ? children : '\u00A0'}
        </p>
      );
    case 'ul':
      return (
        <ul key={key} className="mb-3 list-disc space-y-1 pl-6 text-slate-800 dark:text-slate-200">
          {children}
        </ul>
      );
    case 'ol':
      return (
        <ol key={key} className="mb-3 list-decimal space-y-1 pl-6 text-slate-800 dark:text-slate-200">
          {children}
        </ol>
      );
    case 'li':
      return (
        <li key={key} className="leading-relaxed">
          {children}
        </li>
      );
    case 'strong':
    case 'b':
      return (
        <strong key={key} className="font-semibold text-slate-950 dark:text-white">
          {children}
        </strong>
      );
    case 'em':
    case 'i':
      return (
        <em key={key} className="italic">
          {children}
        </em>
      );
    case 'u':
      return (
        <u key={key} className="underline">
          {children}
        </u>
      );
    case 's':
      return (
        <s key={key} className="line-through">
          {children}
        </s>
      );
    case 'blockquote':
      return (
        <blockquote
          key={key}
          className="my-3 border-l-4 border-indigo-500 pl-4 italic text-slate-700 dark:text-slate-300"
        >
          {children}
        </blockquote>
      );
    case 'code':
      return (
        <code
          key={key}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[0.9em] text-indigo-700 dark:bg-slate-800 dark:text-indigo-300"
        >
          {children}
        </code>
      );
    case 'pre':
      return (
        <pre
          key={key}
          className="my-3 overflow-x-auto rounded-lg bg-slate-100 p-3 font-mono text-[0.88em] text-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          {children}
        </pre>
      );
    case 'table':
      return (
        <div key={key} className="my-4 overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-700">
          <table className="w-full border-collapse text-left text-[0.92em]">{children}</table>
        </div>
      );
    case 'thead':
      return (
        <thead key={key} className="bg-slate-100 dark:bg-slate-800/80">
          {children}
        </thead>
      );
    case 'tbody':
      return <tbody key={key}>{children}</tbody>;
    case 'tr':
      return (
        <tr key={key} className="border-b border-slate-200 last:border-b-0 dark:border-slate-700/80">
          {children}
        </tr>
      );
    case 'th':
      return (
        <th key={key} className="border-r border-slate-200 px-3 py-2 font-semibold last:border-r-0 dark:border-slate-700">
          {children}
        </th>
      );
    case 'td':
      return (
        <td key={key} className="border-r border-slate-200 px-3 py-2 align-top last:border-r-0 dark:border-slate-700">
          {children}
        </td>
      );
    case 'sup':
      return <sup key={key}>{children}</sup>;
    case 'sub':
      return <sub key={key}>{children}</sub>;
    default:
      return <span key={key}>{children}</span>;
  }
}

export const MaterialStage: React.FC<MaterialStageProps> = ({
  material,
  fullscreen = false,
  cleanScreen = false,
  className = '',
}) => {
  const { resolveMediaBlob, resolveMediaUrl } = useStudio();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string>('');
  const [docNodes, setDocNodes] = useState<SafeDocNode[]>([]);
  const [sheets, setSheets] = useState<ParsedSheet[]>([]);
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [sheetSearch, setSheetSearch] = useState('');
  const [slides, setSlides] = useState<ParsedPptSlide[]>([]);
  const [slideIdx, setSlideIdx] = useState(0);
  const [showSpeakerNotes, setShowSpeakerNotes] = useState(false);
  const [zoom, setZoom] = useState(100);
  const [legacyFallback, setLegacyFallback] = useState<'drive' | 'unsupported' | null>(null);

  const drivePreviewUrl = material.driveId
    ? `https://drive.google.com/file/d/${encodeURIComponent(material.driveId)}/preview`
    : null;

  const lowerName = material.fileName.toLowerCase();

  useEffect(() => {
    let active = true;
    let ownedObjectUrl: string | null = null;

    setLoading(true);
    setError(null);
    setBlobUrl(null);
    setTextContent('');
    setDocNodes([]);
    setSheets([]);
    setActiveSheetIdx(0);
    setSheetSearch('');
    setSlides([]);
    setSlideIdx(0);
    setLegacyFallback(null);
    setZoom(100);

    const load = async () => {
      try {
        if (material.kind === 'link') {
          if (!material.embedUrl && !material.externalUrl) {
            throw new Error('Tautan materi tidak valid.');
          }
          if (active) setLoading(false);
          return;
        }

        if (material.kind === 'pdf' || material.kind === 'image') {
          const resolved = await resolveMediaUrl({
            driveId: material.driveId,
            localId: material.localBlobId,
          });
          if (!active) return;
          if (resolved) {
            setBlobUrl(resolved);
          } else if (drivePreviewUrl) {
            setLegacyFallback('drive');
          } else {
            throw new Error('File materi tidak ditemukan di penyimpanan lokal maupun Google Drive.');
          }
          setLoading(false);
          return;
        }

        const isLegacyWord = material.kind === 'word' && !lowerName.endsWith('.docx');
        const isLegacyPpt = material.kind === 'powerpoint' && !lowerName.endsWith('.pptx');

        if (isLegacyWord || isLegacyPpt || material.kind === 'other') {
          const resolved = await resolveMediaUrl({
            driveId: material.driveId,
            localId: material.localBlobId,
          });
          if (!active) return;
          if (resolved) setBlobUrl(resolved);
          setLegacyFallback(drivePreviewUrl ? 'drive' : 'unsupported');
          setLoading(false);
          return;
        }

        const blob = await resolveMediaBlob({
          driveId: material.driveId,
          localId: material.localBlobId,
        });
        if (!active) return;

        if (!blob) {
          if (drivePreviewUrl) {
            setLegacyFallback('drive');
            setLoading(false);
            return;
          }
          throw new Error('File materi belum tersedia. Pastikan file tersimpan lokal atau akun Google Drive terhubung.');
        }

        ownedObjectUrl = URL.createObjectURL(blob);
        setBlobUrl(ownedObjectUrl);

        if (material.kind === 'word') {
          const parsed = await parseDocxBlob(blob);
          if (!active) return;
          setDocNodes(parsed);
        } else if (material.kind === 'excel') {
          const parsed = await parseSpreadsheetBlob(blob);
          if (!active) return;
          setSheets(parsed);
          setActiveSheetIdx(0);
        } else if (material.kind === 'powerpoint') {
          const parsed = await parsePptxBlob(blob);
          if (!active) return;
          if (parsed.length === 0) {
            setLegacyFallback(drivePreviewUrl ? 'drive' : 'unsupported');
          } else {
            setSlides(parsed);
            setSlideIdx(0);
          }
        } else if (material.kind === 'text') {
          const txt = await blob.text();
          if (!active) return;
          setTextContent(txt);
        }
        setLoading(false);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Gagal memuat isi dokumen.');
        setLoading(false);
      }
    };

    void load();

    return () => {
      active = false;
      if (ownedObjectUrl) {
        URL.revokeObjectURL(ownedObjectUrl);
      }
    };
  }, [material.id, material.kind, material.driveId, material.localBlobId, material.embedUrl, material.externalUrl, lowerName, drivePreviewUrl, resolveMediaBlob, resolveMediaUrl]);

  const stepSlide = useCallback(
    (dir: -1 | 1) => {
      setSlideIdx((cur) => {
        if (slides.length === 0) return 0;
        const next = cur + dir;
        if (next < 0) return 0;
        if (next >= slides.length) return slides.length - 1;
        return next;
      });
    },
    [slides.length]
  );

  // Keyboard navigation for PPTX slides
  useEffect(() => {
    if (material.kind !== 'powerpoint' || slides.length <= 1) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        e.stopPropagation();
        stepSlide(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        e.stopPropagation();
        stepSlide(-1);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [material.kind, slides.length, stepSlide]);

  const handleDownload = useCallback(async () => {
    const url =
      blobUrl ||
      (await resolveMediaUrl({
        driveId: material.driveId,
        localId: material.localBlobId,
      }));
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = material.fileName || `${material.title}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }, [blobUrl, material.driveId, material.fileName, material.localBlobId, material.title, resolveMediaUrl]);

  const activeSheet = sheets[activeSheetIdx] || null;
  const filteredSheetRows = useMemo(() => {
    if (!activeSheet) return [];
    const rows = activeSheet.rows;
    const q = sheetSearch.trim().toLowerCase();
    if (!q) return rows;
    if (rows.length <= 1) return rows;
    return [rows[0], ...rows.slice(1).filter((r) => r.some((cell) => cell.toLowerCase().includes(q)))];
  }, [activeSheet, sheetSearch]);

  const currentSlide = slides[slideIdx] || null;
  const safeExternalUrl =
    material.externalUrl && isSafeHttpUrl(material.externalUrl) ? material.externalUrl : null;
  const safeEmbedUrl =
    material.embedUrl && isSafeHttpUrl(material.embedUrl)
      ? material.embedUrl
      : safeExternalUrl;

  const showToolbar = !cleanScreen;

  return (
    <div
      className={`flex flex-col overflow-hidden bg-slate-100 dark:bg-[#050811] ${
        fullscreen ? 'h-full w-full' : 'h-[62vh] min-h-[420px] rounded-xl border border-slate-200 dark:border-slate-800'
      } ${className}`}
    >
      {/* Contextual Top Bar */}
      {showToolbar && (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3.5 py-2 text-xs dark:border-slate-800 dark:bg-[#0b1120]/95">
          <div className="flex min-w-0 items-center gap-2">
            {material.kind === 'excel' ? (
              <FileSpreadsheet className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : material.kind === 'powerpoint' ? (
              <Presentation className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
            ) : (
              <FileText className="h-4 w-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
            )}
            <span className="truncate font-semibold text-slate-900 dark:text-slate-100">
              {material.title}
            </span>
            <span className="hidden text-slate-400 sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="hidden shrink-0 text-[11px] text-slate-500 dark:text-slate-400 sm:inline">
              {getMaterialKindLabel(material.kind)}
              {material.size > 0 ? ` · ${formatFileSize(material.size)}` : ''}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(material.kind === 'word' ||
              material.kind === 'excel' ||
              material.kind === 'text' ||
              material.kind === 'image') &&
              !legacyFallback && (
                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1 py-0.5 dark:border-slate-700 dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.max(60, z - 10))}
                    title="Perkecil"
                    className="rounded p-1 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[38px] text-center font-mono-tabular text-[11px] text-slate-700 dark:text-slate-200">
                    {zoom}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoom((z) => Math.min(200, z + 10))}
                    title="Perbesar"
                    className="rounded p-1 text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

            {material.kind === 'powerpoint' && slides.length > 0 && (
              <>
                <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1 py-0.5 dark:border-slate-700 dark:bg-slate-900">
                  <button
                    type="button"
                    disabled={slideIdx === 0}
                    onClick={() => stepSlide(-1)}
                    title="Slide Sebelumnya (Panah Kiri)"
                    className="rounded p-1 text-slate-700 hover:bg-slate-200 disabled:opacity-35 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[56px] text-center font-mono-tabular text-[11px] font-medium text-slate-800 dark:text-slate-100">
                    {slideIdx + 1} / {slides.length}
                  </span>
                  <button
                    type="button"
                    disabled={slideIdx >= slides.length - 1}
                    onClick={() => stepSlide(1)}
                    title="Slide Berikutnya (Panah Kanan)"
                    className="rounded p-1 text-slate-700 hover:bg-slate-200 disabled:opacity-35 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
                {currentSlide?.notes && (
                  <button
                    type="button"
                    onClick={() => setShowSpeakerNotes((s) => !s)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-medium ${
                      showSpeakerNotes
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <StickyNote className="h-3 w-3" />
                    Catatan
                  </button>
                )}
              </>
            )}

            {material.kind === 'link' && safeExternalUrl && (
              <a
                href={safeExternalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <ExternalLink className="h-3 w-3" />
                Buka Tab Baru
              </a>
            )}

            {material.kind !== 'link' && (blobUrl || material.localBlobId || material.driveId) && (
              <button
                type="button"
                onClick={() => void handleDownload()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Download className="h-3 w-3" />
                Unduh
              </button>
            )}
          </div>
        </div>
      )}

      {/* Stage Body */}
      <div className="relative min-h-0 flex-1 overflow-auto">
        {loading && (
          <div className="flex h-full items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
            Memuat dan memproses dokumen...
          </div>
        )}

        {!loading && error && (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <AlertCircle className="h-8 w-8 text-red-500" />
            <p className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              Materi tidak dapat ditampilkan
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-600 dark:text-slate-400">{error}</p>
            {material.kind !== 'link' && (
              <button
                type="button"
                onClick={() => void handleDownload()}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh File Asli
              </button>
            )}
          </div>
        )}

        {/* PDF Viewer */}
        {!loading && !error && material.kind === 'pdf' && (blobUrl || drivePreviewUrl) && (
          <iframe
            title={material.title}
            src={blobUrl || drivePreviewUrl || ''}
            className="h-full w-full border-0 bg-white"
          />
        )}

        {/* Image Viewer */}
        {!loading && !error && material.kind === 'image' && blobUrl && (
          <div className="flex h-full w-full items-center justify-center overflow-auto bg-slate-950 p-4">
            <img
              src={blobUrl}
              alt={material.title}
              referrerPolicy="no-referrer"
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center center' }}
              className="max-h-full max-w-full object-contain transition-transform duration-150"
            />
          </div>
        )}

        {/* Online Link Embed */}
        {!loading && !error && material.kind === 'link' && safeEmbedUrl && (
          <iframe
            title={material.title}
            src={safeEmbedUrl}
            sandbox="allow-scripts allow-same-origin allow-popups allow-presentation"
            allowFullScreen
            className="h-full w-full border-0 bg-white"
          />
        )}

        {/* Google Drive Preview Fallback for Legacy .doc / .ppt / other */}
        {!loading && !error && legacyFallback === 'drive' && drivePreviewUrl && (
          <iframe
            title={material.title}
            src={drivePreviewUrl}
            allowFullScreen
            className="h-full w-full border-0 bg-white"
          />
        )}

        {/* Unsupported Offline Binary Guidance */}
        {!loading && !error && legacyFallback === 'unsupported' && (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <FileText className="h-10 w-10 text-indigo-500" />
            <h3 className="mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              Pratinjau langsung tidak tersedia untuk format {material.fileName.split('.').pop()?.toUpperCase() || 'ini'}
            </h3>
            <p className="mt-1.5 max-w-lg text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Browser hanya dapat membaca dokumen modern secara offline (PDF, DOCX, XLSX, CSV, PPTX, TXT, dan Gambar).
              Simpan ulang file ke format <strong>.pdf</strong>, <strong>.docx</strong>, atau <strong>.pptx</strong>,
              atau unggah ke Google Drive agar dapat dipratinjau otomatis.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => void handleDownload()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Download className="h-3.5 w-3.5" />
                Unduh File ({material.fileName})
              </button>
            </div>
          </div>
        )}

        {/* Word (.docx) Safe DOM Viewer */}
        {!loading && !error && !legacyFallback && material.kind === 'word' && (
          <div className="min-h-full bg-slate-200/70 p-4 dark:bg-[#050811] sm:p-8">
            <article
              style={{ fontSize: `${(15 * zoom) / 100}px` }}
              className="mx-auto max-w-4xl rounded-xl border border-slate-200 bg-white px-6 py-8 shadow-sm dark:border-slate-800 dark:bg-[#0d1424] sm:px-12 sm:py-10"
            >
              {docNodes.length === 0 ? (
                <p className="text-center text-sm text-slate-500 dark:text-slate-400">
                  Dokumen Word tidak memiliki konten teks yang dapat ditampilkan.
                </p>
              ) : (
                docNodes.map((node, idx) => renderSafeDocNode(node, `doc-${idx}`))
              )}
            </article>
          </div>
        )}

        {/* Excel / CSV Spreadsheet Viewer */}
        {!loading && !error && !legacyFallback && material.kind === 'excel' && (
          <div className="flex h-full flex-col bg-white dark:bg-[#080d1a]">
            {showToolbar && (
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex flex-wrap items-center gap-1">
                  {sheets.map((s, idx) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => {
                        setActiveSheetIdx(idx);
                        setSheetSearch('');
                      }}
                      className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        idx === activeSheetIdx
                          ? 'bg-emerald-600 text-white'
                          : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={sheetSearch}
                    onChange={(e) => setSheetSearch(e.target.value)}
                    placeholder="Cari baris..."
                    className="w-44 rounded-lg border border-slate-200 bg-white py-1 pr-2.5 pl-8 text-[11px] text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-auto">
              {filteredSheetRows.length === 0 ? (
                <div className="flex h-full items-center justify-center text-xs text-slate-500 dark:text-slate-400">
                  Sheet kosong atau tidak ada baris yang cocok.
                </div>
              ) : (
                <table
                  style={{ fontSize: `${(12.5 * zoom) / 100}px` }}
                  className="w-full border-collapse text-left"
                >
                  <thead className="sticky top-0 z-10 bg-slate-100 text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                    <tr>
                      <th className="w-10 border border-slate-200 px-2 py-1.5 text-center font-mono-tabular text-[10px] text-slate-500 dark:border-slate-800 dark:text-slate-400">
                        #
                      </th>
                      {filteredSheetRows[0].map((header, ci) => (
                        <th
                          key={ci}
                          className="border border-slate-200 px-3 py-1.5 font-semibold whitespace-nowrap dark:border-slate-800"
                        >
                          {header || `Kolom ${ci + 1}`}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSheetRows.slice(1).map((row, ri) => (
                      <tr
                        key={ri}
                        className="odd:bg-white even:bg-slate-50/70 hover:bg-indigo-50/60 dark:odd:bg-[#080d1a] dark:even:bg-slate-950/60 dark:hover:bg-indigo-950/30"
                      >
                        <td className="border border-slate-200 px-2 py-1.5 text-center font-mono-tabular text-[10px] text-slate-400 dark:border-slate-800">
                          {ri + 1}
                        </td>
                        {filteredSheetRows[0].map((_, ci) => (
                          <td
                            key={ci}
                            className="border border-slate-200 px-3 py-1.5 align-top text-slate-800 dark:border-slate-800 dark:text-slate-200"
                          >
                            {row[ci] ?? ''}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* PowerPoint (.pptx) Interactive 16:9 Slide Stage */}
        {!loading && !error && !legacyFallback && material.kind === 'powerpoint' && currentSlide && (
          <div className="flex h-full flex-col bg-slate-900 dark:bg-black">
            <div className="relative flex min-h-0 flex-1 items-center justify-center p-3 sm:p-6">
              <div className="flex aspect-video max-h-full w-full max-w-[1280px] flex-col justify-between overflow-hidden rounded-xl border border-slate-700/60 bg-gradient-to-br from-[#0f172a] via-[#111c36] to-[#0b1120] p-6 text-slate-50 shadow-2xl sm:p-10 lg:p-12">
                <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                  <div className="border-b border-white/10 pb-3 sm:pb-4">
                    <p className="font-mono-tabular text-[11px] uppercase tracking-[0.2em] text-indigo-300">
                      Slide {slideIdx + 1} dari {slides.length}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-bold leading-tight text-white sm:text-3xl lg:text-4xl">
                      {currentSlide.title}
                    </h2>
                  </div>

                  <div
                    className={`mt-5 grid gap-6 ${
                      currentSlide.images.length > 0 &&
                      (currentSlide.paragraphs.length > 0 || currentSlide.tables.length > 0)
                        ? 'grid-cols-1 lg:grid-cols-12'
                        : 'grid-cols-1'
                    }`}
                  >
                    {(currentSlide.paragraphs.length > 0 || currentSlide.tables.length > 0) && (
                      <div
                        className={`space-y-3 ${
                          currentSlide.images.length > 0 ? 'lg:col-span-7' : ''
                        }`}
                      >
                        {currentSlide.paragraphs.length > 0 && (
                          <ul className="space-y-2.5 text-sm leading-relaxed text-slate-100 sm:text-base lg:text-lg">
                            {currentSlide.paragraphs.map((line, i) => (
                              <li key={i} className="flex items-start gap-2.5">
                                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-400" />
                                <span>{line}</span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {currentSlide.tables.map((tbl, ti) => (
                          <div
                            key={ti}
                            className="mt-4 overflow-x-auto rounded-lg border border-white/15 bg-black/25"
                          >
                            <table className="w-full border-collapse text-left text-xs sm:text-sm">
                              <tbody>
                                {tbl.map((row, ri) => (
                                  <tr
                                    key={ri}
                                    className={
                                      ri === 0
                                        ? 'border-b border-white/20 bg-indigo-500/20 font-semibold'
                                        : 'border-b border-white/10 last:border-b-0'
                                    }
                                  >
                                    {row.map((cell, ci) => (
                                      <td
                                        key={ci}
                                        className="border-r border-white/10 px-3 py-2 last:border-r-0"
                                      >
                                        {cell}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ))}
                      </div>
                    )}

                    {currentSlide.images.length > 0 && (
                      <div
                        className={`grid gap-3 ${
                          currentSlide.paragraphs.length > 0 || currentSlide.tables.length > 0
                            ? 'lg:col-span-5'
                            : 'grid-cols-1 sm:grid-cols-2'
                        }`}
                      >
                        {currentSlide.images.slice(0, 4).map((imgUrl, ii) => (
                          <img
                            key={ii}
                            src={imgUrl}
                            alt={`Slide ${slideIdx + 1} gambar ${ii + 1}`}
                            referrerPolicy="no-referrer"
                            className="max-h-72 w-full rounded-lg border border-white/15 bg-black/30 object-contain"
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-2.5 text-[11px] text-slate-400">
                  <span className="truncate">{material.title}</span>
                  <span className="font-mono-tabular">
                    {slideIdx + 1} / {slides.length}
                  </span>
                </div>
              </div>

              {/* On-stage subtle navigation arrows */}
              {!cleanScreen && slides.length > 1 && (
                <>
                  <button
                    type="button"
                    disabled={slideIdx === 0}
                    onClick={() => stepSlide(-1)}
                    aria-label="Slide sebelumnya"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/55 p-2 text-white backdrop-blur-sm transition hover:bg-black/80 disabled:opacity-20"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    disabled={slideIdx >= slides.length - 1}
                    onClick={() => stepSlide(1)}
                    aria-label="Slide berikutnya"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-white/15 bg-black/55 p-2 text-white backdrop-blur-sm transition hover:bg-black/80 disabled:opacity-20"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            {showToolbar && showSpeakerNotes && currentSlide.notes && (
              <div className="shrink-0 border-t border-slate-800 bg-slate-950 px-4 py-2.5 text-xs text-slate-200">
                <span className="font-semibold text-indigo-300">Catatan Pembicara: </span>
                {currentSlide.notes}
              </div>
            )}
          </div>
        )}

        {/* Plain Text / Markdown Viewer */}
        {!loading && !error && !legacyFallback && material.kind === 'text' && (
          <div className="min-h-full bg-slate-100 p-4 dark:bg-[#050811] sm:p-6">
            <pre
              style={{ fontSize: `${(13.5 * zoom) / 100}px` }}
              className="mx-auto max-w-4xl overflow-x-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-white p-6 font-mono leading-relaxed text-slate-800 shadow-sm dark:border-slate-800 dark:bg-[#0d1424] dark:text-slate-200"
            >
              {textContent || '(File kosong)'}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
