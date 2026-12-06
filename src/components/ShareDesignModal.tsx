import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Link2,
  Loader2,
  MonitorPlay,
  Package,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { DesignProject } from '../types/studio';
import {
  buildDesignShareUrl,
  exportDesignPackageBlob,
  type ShareLinkMode,
  type ShareQualityPreset,
} from '../utils/shareLink';

interface ShareDesignModalProps {
  project: DesignProject | null;
  onClose: () => void;
}

function formatSizeKB(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const ShareDesignModal: React.FC<ShareDesignModalProps> = ({ project, onClose }) => {
  const {
    resolveMediaBlob,
    importProjectPackage,
    setActiveMenu,
    setPresentationStageMode,
    setPresentationOpen,
    notify,
  } = useStudio();

  const [tab, setTab] = useState<'link' | 'package'>('link');
  const [mode, setMode] = useState<ShareLinkMode>('stage');
  const [quality, setQuality] = useState<ShareQualityPreset>('compact');
  const [shareUrl, setShareUrl] = useState('');
  const [embeddedCount, setEmbeddedCount] = useState(0);
  const [failedCount, setFailedCount] = useState(0);
  const [hasLocalAssets, setHasLocalAssets] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [exportingPkg, setExportingPkg] = useState(false);
  const [importingPkg, setImportingPkg] = useState(false);
  const [copied, setCopied] = useState(false);
  const pkgInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!project || tab !== 'link') return;
    let active = true;
    setGenerating(true);
    setCopied(false);

    void buildDesignShareUrl(project, mode, {
      resolveMediaBlob,
      qualityPreset: quality,
    })
      .then((res) => {
        if (!active) return;
        setShareUrl(res.url);
        setEmbeddedCount(res.embeddedAssetCount);
        setFailedCount(res.failedAssetCount);
        setHasLocalAssets(res.hasLocalAssets);
      })
      .catch(() => {
        if (!active) return;
        setShareUrl('');
      })
      .finally(() => {
        if (active) setGenerating(false);
      });

    return () => {
      active = false;
    };
  }, [project, tab, mode, quality, resolveMediaBlob]);

  if (!project) return null;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const isVeryLongUrl = shareUrl.length > 32_000;

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      notify('Link desain lengkap (termasuk gambar & logo) disalin.', 'success');
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      notify('Gagal menyalin otomatis. Pilih dan salin link secara manual.', 'error');
    }
  };

  const handleNativeShare = async () => {
    if (!shareUrl || !canNativeShare) return;
    try {
      await navigator.share({
        title: `${project.name} – EVENT STUDIO`,
        text:
          mode === 'stage'
            ? `Buka link ini untuk menampilkan background acara "${project.name}" secara layar penuh.`
            : `Buka link ini untuk mengedit salinan desain "${project.name}" di EVENT STUDIO.`,
        url: shareUrl,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  const handleDownloadPackage = async () => {
    setExportingPkg(true);
    try {
      const { blob, fileName, assetCount } = await exportDesignPackageBlob(
        project,
        resolveMediaBlob
      );
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      notify(
        `Paket "${fileName}" (${formatSizeKB(blob.size)}) dengan ${assetCount} aset foto/logo asli berhasil diunduh.`,
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Gagal membuat paket desain.', 'error');
    } finally {
      setExportingPkg(false);
    }
  };

  const handleNativeSharePackage = async () => {
    if (!canNativeShare || typeof navigator.canShare !== 'function') return;
    setExportingPkg(true);
    try {
      const { blob, fileName } = await exportDesignPackageBlob(project, resolveMediaBlob);
      const file = new File([blob], fileName, { type: 'application/zip' });
      if (!navigator.canShare({ files: [file] })) {
        await handleDownloadPackage();
        return;
      }
      await navigator.share({
        title: `${project.name} – Paket EVENT STUDIO`,
        text: `Buka file ${fileName} di EVENT STUDIO untuk menampilkan atau mengedit desain lengkap beserta semua foto & logo.`,
        files: [file],
      });
    } catch {
      // Dismissed
    } finally {
      setExportingPkg(false);
    }
  };

  const handleImportPackage = async (
    e: React.ChangeEvent<HTMLInputElement>,
    openLiveAfter = false
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportingPkg(true);
    try {
      const imported = await importProjectPackage(file);
      if (imported) {
        onClose();
        if (openLiveAfter) {
          setPresentationStageMode('design');
          setPresentationOpen(true);
        } else {
          setActiveMenu('designer');
        }
      }
    } finally {
      setImportingPkg(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm dark:bg-black/75"
      onClick={onClose}
    >
      <div
        className="studio-view-enter w-full max-w-xl rounded-2xl border border-stone-200/90 bg-[#fdfcf9] p-6 shadow-2xl dark:border-slate-800 dark:bg-[#121822]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-stone-200/80 pb-4 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Share2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Bagikan Desain ke Perangkat Lain
              </h3>
            </div>
            <p className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">
              {project.name} · {project.subCategory} · {project.aspectRatio}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal bagikan"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-stone-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Share Method Switcher */}
        <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl border border-stone-200 bg-stone-100/80 p-1 dark:border-slate-800 dark:bg-[#0d1117]">
          <button
            type="button"
            onClick={() => setTab('link')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
              tab === 'link'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1b2434] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Link2 className="h-3.5 w-3.5" />
            Link Langsung
          </button>
          <button
            type="button"
            onClick={() => setTab('package')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold ${
              tab === 'package'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-[#1b2434] dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Package className="h-3.5 w-3.5" />
            Paket Full HD (.estd)
          </button>
        </div>

        {/* TAB 1: Direct Compressed Link (includes embedded images/logos!) */}
        {tab === 'link' && (
          <div className="mt-4 space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <p className="mb-1.5 text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Mode saat link dibuka
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-stone-200 bg-stone-100/70 p-0.5 dark:border-slate-800 dark:bg-[#0d1117]">
                  <button
                    type="button"
                    onClick={() => setMode('stage')}
                    className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-medium ${
                      mode === 'stage'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <MonitorPlay className="h-3 w-3" />
                    Panggung
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('edit')}
                    className={`inline-flex items-center justify-center gap-1 rounded-md py-1.5 text-[11px] font-medium ${
                      mode === 'edit'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    <Edit3 className="h-3 w-3" />
                    Edit
                  </button>
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-[11.5px] font-medium text-slate-700 dark:text-slate-300">
                  Kualitas foto & logo di link
                </p>
                <div className="grid grid-cols-2 gap-1 rounded-lg border border-stone-200 bg-stone-100/70 p-0.5 dark:border-slate-800 dark:bg-[#0d1117]">
                  <button
                    type="button"
                    onClick={() => setQuality('compact')}
                    className={`rounded-md py-1.5 text-[11px] font-medium ${
                      quality === 'compact'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Ringkas
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuality('sharp')}
                    className={`rounded-md py-1.5 text-[11px] font-medium ${
                      quality === 'sharp'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Tajam (HD)
                  </button>
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-slate-700 dark:text-slate-300">
                  Link Siap Bagikan
                </label>
                {!generating && shareUrl && (
                  <span className="font-mono-tabular text-[10.5px] text-slate-400 dark:text-slate-500">
                    {shareUrl.length.toLocaleString('id-ID')} karakter
                    {embeddedCount > 0 ? ` · ${embeddedCount} foto/logo disertakan` : ''}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-stretch gap-2">
                <input
                  type="text"
                  readOnly
                  value={generating ? 'Mengompresi gambar, logo & membuat link...' : shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono-tabular text-[11px] text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
                />
                <button
                  type="button"
                  disabled={generating || !shareUrl}
                  onClick={() => void handleCopy()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {generating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : copied ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied ? 'Tersalin' : 'Salin'}
                </button>
              </div>
            </div>

            {/* Embedded status feedback */}
            {!generating && embeddedCount > 0 && failedCount === 0 && !isVeryLongUrl && (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300/80 bg-emerald-50/90 p-3 text-[11px] leading-relaxed text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/25 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p>
                  <strong>{embeddedCount} gambar/foto/logo unggahan</strong> sudah dikompresi & disematkan langsung ke dalam link. Perangkat lain akan langsung melihat seluruh elemen desain Anda.
                </p>
              </div>
            )}

            {!generating && isVeryLongUrl && (
              <div className="flex items-start justify-between gap-3 rounded-xl border border-amber-300/80 bg-amber-50/90 p-3 text-[11px] leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-amber-200">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <p>
                    Link cukup panjang karena memuat <strong>{embeddedCount} foto/logo beresolusi besar</strong>. Beberapa aplikasi chat (seperti WhatsApp) bisa memotong URL sangat panjang—gunakan <strong>Paket Full HD (.estd)</strong> agar kualitas asli 100% aman terkirim.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('package')}
                  className="shrink-0 rounded-lg bg-amber-600 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-500"
                >
                  Pakai Paket
                </button>
              </div>
            )}

            {!generating && failedCount > 0 && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-300/80 bg-red-50/90 p-3 text-[11px] leading-relaxed text-red-900 dark:border-red-500/30 dark:bg-red-950/25 dark:text-red-200">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
                <p>
                  {failedCount} aset tidak ditemukan di penyimpanan lokal perangkat ini (mungkin sudah dihapus atau hanya ada di Google Drive saat offline).
                </p>
              </div>
            )}

            {!generating && !hasLocalAssets && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Desain ini menggunakan latar bawaan, teks, ornamen, dan animasi sehingga link sangat ringkas dan cepat dibuka di perangkat apa pun.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200/80 pt-4 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-2">
                {shareUrl && !generating && (
                  <a
                    href={shareUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Buka di Tab Baru
                  </a>
                )}
                {canNativeShare && shareUrl && !generating && !isVeryLongUrl && (
                  <button
                    type="button"
                    onClick={() => void handleNativeShare()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Kirim...
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Selesai
              </button>
            </div>
          </div>
        )}

        {/* TAB 2: Full HD Portable Package (.estd ZIP) */}
        {tab === 'package' && (
          <div className="mt-4 space-y-4">
            <div className="rounded-xl border border-stone-200 bg-stone-50/80 p-4 dark:border-slate-800 dark:bg-[#0d1117]">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Kirim 1 File Lengkap Tanpa Kompresi (.estd)
              </p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-slate-600 dark:text-slate-400">
                Membungkus seluruh desain bersama <strong>semua gambar latar, foto, logo PNG transparan, dan unggahan lokal</strong> pada resolusi asli 100%. Kirim file lewat WhatsApp, Telegram, AirDrop, Email, atau flashdisk—tanpa batas panjang URL dan tetap jalan offline.
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={exportingPkg}
                  onClick={() => void handleDownloadPackage()}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                >
                  {exportingPkg ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  {exportingPkg ? 'Membungkus Aset...' : 'Unduh Paket Lengkap (.estd)'}
                </button>
                {canNativeShare && typeof navigator.canShare === 'function' && (
                  <button
                    type="button"
                    disabled={exportingPkg}
                    onClick={() => void handleNativeSharePackage()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    Bagikan File...
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-xl border border-dashed border-stone-300 p-4 dark:border-slate-700 sm:flex-row sm:items-center">
              <div>
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Menerima file paket dari perangkat lain?
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Buka file <span className="font-mono-tabular">.estd</span> atau{' '}
                  <span className="font-mono-tabular">.json</span> untuk memuat semua gambar & logo otomatis.
                </p>
              </div>
              <input
                ref={pkgInputRef}
                type="file"
                accept=".estd,.zip,.json,application/zip,application/json"
                onChange={(e) => void handleImportPackage(e, false)}
                className="hidden"
              />
              <button
                type="button"
                disabled={importingPkg}
                onClick={() => pkgInputRef.current?.click()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-stone-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                {importingPkg ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {importingPkg ? 'Memuat...' : 'Buka Paket'}
              </button>
            </div>

            <div className="flex justify-end border-t border-stone-200/80 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                Selesai
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
