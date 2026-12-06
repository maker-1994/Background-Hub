import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  MonitorPlay,
  Share2,
  X,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { DesignProject } from '../types/studio';
import { buildDesignShareUrl, type ShareLinkMode } from '../utils/shareLink';

interface ShareDesignModalProps {
  project: DesignProject | null;
  onClose: () => void;
}

export const ShareDesignModal: React.FC<ShareDesignModalProps> = ({ project, onClose }) => {
  const { notify } = useStudio();
  const [mode, setMode] = useState<ShareLinkMode>('stage');
  const [shareUrl, setShareUrl] = useState('');
  const [strippedCount, setStrippedCount] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!project) return;
    let active = true;
    setGenerating(true);
    setCopied(false);
    void buildDesignShareUrl(project, mode)
      .then((res) => {
        if (!active) return;
        setShareUrl(res.url);
        setStrippedCount(res.strippedLocalAssets);
      })
      .finally(() => {
        if (active) setGenerating(false);
      });
    return () => {
      active = false;
    };
  }, [project, mode]);

  if (!project) return null;

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopy = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      notify('Link desain berhasil disalin ke clipboard.', 'success');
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

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm dark:bg-black/75"
      onClick={onClose}
    >
      <div
        className="studio-view-enter w-full max-w-lg rounded-2xl border border-stone-200/90 bg-[#fdfcfa] p-6 shadow-2xl dark:border-slate-800 dark:bg-[#121822]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-200/80 pb-4 dark:border-slate-800">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Share2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Bagikan Link Desain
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

        <div className="mt-4 space-y-4">
          {/* Mode Selector */}
          <div>
            <p className="mb-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
              Mode saat link dibuka di perangkat lain
            </p>
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-stone-200 bg-stone-100/80 p-1 dark:border-slate-800 dark:bg-[#0d1117]">
              <button
                type="button"
                onClick={() => setMode('stage')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${
                  mode === 'stage'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <MonitorPlay className="h-3.5 w-3.5" />
                Layar Panggung
              </button>
              <button
                type="button"
                onClick={() => setMode('edit')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium ${
                  mode === 'edit'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                Impor & Edit
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
              {mode === 'stage'
                ? 'Langsung menampilkan background acara layar penuh lengkap dengan animasi—cocok untuk laptop proyektor, LED screen, TV, atau tablet.'
                : 'Otomatis menyalin desain ini ke studio perangkat penerima agar bisa langsung diubah dan disimpan.'}
            </p>
          </div>

          {/* Generated URL Field */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <label className="font-medium text-slate-700 dark:text-slate-300">
                Link Siap Bagikan
              </label>
              {!generating && shareUrl && (
                <span className="font-mono-tabular text-[10.5px] text-slate-400 dark:text-slate-500">
                  {shareUrl.length.toLocaleString('id-ID')} karakter · Tanpa server
                </span>
              )}
            </div>
            <div className="mt-1.5 flex items-stretch gap-2">
              <input
                type="text"
                readOnly
                value={generating ? 'Membuat link terkompresi...' : shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 font-mono-tabular text-[11px] text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-[#0d1117] dark:text-slate-200"
              />
              <button
                type="button"
                disabled={generating || !shareUrl}
                onClick={() => void handleCopy()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Tersalin' : 'Salin'}
              </button>
            </div>
          </div>

          {/* Local asset warning if applicable */}
          {strippedCount > 0 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/80 bg-amber-50/90 p-3 text-[11px] leading-relaxed text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/25 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <p>
                <strong>{strippedCount} gambar/foto unggahan lokal</strong> tidak dapat dimasukkan ke link karena hanya tersimpan di perangkat ini. Warna, gradien, latar bawaan, teks, bentuk, ornamen, dan animasi tetap terkirim lengkap.
              </p>
            </div>
          )}

          {/* Bottom Actions */}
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
              {canNativeShare && shareUrl && !generating && (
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
      </div>
    </div>
  );
};
