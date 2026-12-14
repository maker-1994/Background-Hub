import React, { useMemo, useState } from 'react';
import { MonitorPlay, Pause, Play, RotateCcw, Sparkles, Type } from 'lucide-react';
import { DesignStage } from '../components/DesignStage';
import { useStudio } from '../context/StudioContext';
import type { AnimationDirection, AnimationType } from '../types/studio';

type EffectCategory = 'all' | 'cahaya' | 'perayaan' | 'tekno' | 'alam';

const ANIMATION_PRESETS: Array<{
  id: AnimationType;
  label: string;
  desc: string;
  cat: Exclude<EffectCategory, 'all'>;
}> = [
  { id: 'none', label: 'Tanpa Animasi', desc: 'Latar belakang statis bersih', cat: 'cahaya' },
  { id: 'floating-particles', label: 'Partikel Melayang', desc: 'Partikel cahaya mengapung lembut', cat: 'cahaya' },
  { id: 'bokeh-lights', label: 'Bokeh Lensa Panggung', desc: 'Lingkaran cahaya blur elegan', cat: 'cahaya' },
  { id: 'golden-dust', label: 'Debu Emas Mewah', desc: 'Kilauan serbuk emas naik perlahan', cat: 'cahaya' },
  { id: 'sparkling-lights', label: 'Kilauan Bintang', desc: 'Kilap cahaya berkelip di layar', cat: 'cahaya' },
  { id: 'light-rays', label: 'Sorotan Lampu Panggung', desc: 'Sinar spotlight menyapu dari atas', cat: 'cahaya' },
  { id: 'aurora-curtains', label: 'Tirai Aurora Borealis', desc: 'Gelombang aurora berwarna lembut', cat: 'alam' },
  { id: 'nebula-clouds', label: 'Awan Nebula Kosmik', desc: 'Kabut warna galaksi bergerak halus', cat: 'alam' },
  { id: 'moving-gradient', label: 'Gradien Bergerak', desc: 'Cahaya gradien berotasi dinamis', cat: 'cahaya' },
  { id: 'animated-waves', label: 'Gelombang Berlapis', desc: 'Ombak garis halus berirama', cat: 'alam' },
  { id: 'ribbon-trails', label: 'Pita Sutra Mengalun', desc: 'Jalur pita cahaya sinematik', cat: 'cahaya' },
  { id: 'flying-confetti', label: 'Konfeti Perayaan', desc: 'Kertas warna-warni berterbangan', cat: 'perayaan' },
  { id: 'confetti-cannon', label: 'Meriam Konfeti Panggung', desc: 'Semburan konfeti dari dua sisi', cat: 'perayaan' },
  { id: 'fireworks', label: 'Kembang Api Gala', desc: 'Ledakan kembang api perayaan', cat: 'perayaan' },
  { id: 'floating-lanterns', label: 'Lentera Terbang', desc: 'Lampion hangat melayang ke atas', cat: 'perayaan' },
  { id: 'shockwave-pulse', label: 'Gelombang Kejut Radial', desc: 'Cincin energi menyebar dari tengah', cat: 'perayaan' },
  { id: 'laser-beams', label: 'Sinar Laser Konser', desc: 'Sorot laser panggung menyilang', cat: 'tekno' },
  { id: 'neon-glow', label: 'Cincin Neon Berdenyut', desc: 'Lingkaran neon futuristik', cat: 'tekno' },
  { id: 'cyber-grid', label: 'Grid Perspektif 3D', desc: 'Lantai grid synthwave bergerak', cat: 'tekno' },
  { id: 'matrix-rain', label: 'Hujan Kode Digital', desc: 'Aliran karakter matriks modern', cat: 'tekno' },
  { id: 'starfield-warp', label: 'Warp Bintang Kecepatan', desc: 'Bintang melesat dari pusat layar', cat: 'tekno' },
  { id: 'moving-lines', label: 'Garis Energi Cepat', desc: 'Alur garis cahaya paralel', cat: 'tekno' },
  { id: 'rotating-shapes', label: 'Geometri Berputar', desc: 'Poligon melayang dan berotasi', cat: 'tekno' },
  { id: 'prism-shards', label: 'Pecahan Prisma Kaca', desc: 'Kristal geometris berkilau', cat: 'tekno' },
  { id: 'equalizer', label: 'Equalizer Audio Panggung', desc: 'Bar spektrum musik responsif', cat: 'perayaan' },
  { id: 'animated-pattern', label: 'Pola Grid Vektor', desc: 'Jaring titik geometris bergerak', cat: 'tekno' },
  { id: 'falling-stars', label: 'Hujan Bintang Jatuh', desc: 'Meteor cahaya melintas miring', cat: 'alam' },
  { id: 'fireflies', label: 'Kunang-Kunang Malam', desc: 'Titik cahaya hangat berkedip alami', cat: 'alam' },
  { id: 'falling-petals', label: 'Kelopak Bunga Gugur', desc: 'Kelopak romantis melayang turun', cat: 'alam' },
  { id: 'snowfall', label: 'Salju Lembut', desc: 'Butiran salju turun tenang', cat: 'alam' },
  { id: 'rain-streaks', label: 'Rintik Hujan Atmosfer', desc: 'Garis hujan sinematik miring', cat: 'alam' },
  { id: 'floating-bubbles', label: 'Gelembung Transparan', desc: 'Gelembung cahaya naik melayang', cat: 'alam' },
  { id: 'smoke', label: 'Kabut Asap Panggung', desc: 'Efek asap atmosferik lembut', cat: 'alam' },
];

export const AnimationStudioView: React.FC = () => {
  const {
    activeProject,
    updateActiveProject,
    setPresentationOpen,
    setPresentationStageMode,
    setActiveMenu,
    saveActiveProject,
  } = useStudio();

  const [previewKey, setPreviewKey] = useState(0);
  const [catFilter, setCatFilter] = useState<EffectCategory>('all');
  const anim = activeProject.animation;

  const filteredPresets = useMemo(
    () =>
      catFilter === 'all'
        ? ANIMATION_PRESETS
        : ANIMATION_PRESETS.filter((p) => p.id === 'none' || p.cat === catFilter),
    [catFilter]
  );

  const updateAnim = (patch: Partial<typeof anim>) => {
    updateActiveProject(
      (prev) => ({
        ...prev,
        animation: {
          ...prev.animation,
          ...patch,
          enabled: patch.type ? patch.type !== 'none' : patch.enabled ?? prev.animation.enabled,
        },
      }),
      false
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">Animation Studio</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            32 efek animasi panggung real-time untuk desain:{' '}
            <span className="font-medium text-indigo-600 dark:text-indigo-300">
              {activeProject.name}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => updateAnim({ playing: !anim.playing })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            {anim.playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {anim.playing ? 'Jeda Animasi' : 'Putar Animasi'}
          </button>
          <button
            type="button"
            onClick={() => setPreviewKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Preview Ulang
          </button>
          <button
            type="button"
            onClick={() => setActiveMenu('designer')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Type className="h-3.5 w-3.5 text-indigo-500 dark:text-indigo-400" />
            Efek & Animasi Teks
          </button>
          <button
            type="button"
            onClick={() => void saveActiveProject()}
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500 whitespace-nowrap"
          >
            Terapkan & Simpan
          </button>
          <button
            type="button"
            onClick={() => {
              setPresentationStageMode('design');
              setPresentationOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/10 dark:bg-blue-600/20 px-3.5 py-2 text-xs font-medium text-blue-700 dark:text-blue-200 hover:bg-blue-600/20 dark:hover:bg-blue-600/30 whitespace-nowrap"
          >
            <MonitorPlay className="h-3.5 w-3.5" />
            Mode Presentasi
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Live Preview Stage + Preset Effects */}
        <div className="space-y-6 xl:col-span-8">
          <div className="overflow-hidden rounded-xl border border-slate-300 dark:border-slate-800 bg-black p-2">
            <DesignStage key={previewKey} project={activeProject} className="w-full rounded-lg" />
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Pilih Efek Animasi (32 Mode)
                </h2>
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { key: 'all', label: 'Semua' },
                    { key: 'cahaya', label: 'Cahaya' },
                    { key: 'perayaan', label: 'Perayaan' },
                    { key: 'tekno', label: 'Tekno & Laser' },
                    { key: 'alam', label: 'Alam & Romantis' },
                  ] as Array<{ key: EffectCategory; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setCatFilter(tab.key)}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      catFilter === tab.key
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {filteredPresets.map((preset) => {
                const active = anim.type === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      updateAnim({
                        type: preset.id,
                        enabled: preset.id !== 'none',
                        playing: preset.id !== 'none',
                      })
                    }
                    className={`rounded-lg border p-3 text-left transition-colors ${
                      active
                        ? 'border-indigo-500 bg-indigo-600/10 dark:bg-indigo-600/15 text-slate-900 dark:text-slate-50'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-900'
                    }`}
                  >
                    <p className="text-xs font-semibold">{preset.label}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">{preset.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Parameter Controls */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#0b1120] p-5 xl:col-span-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Pengaturan Animasi
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Sesuaikan dinamika visual secara real-time.
          </p>

          <div className="mt-5 space-y-4">
            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300">Kecepatan Animasi</span>
                <span className="font-mono-tabular text-indigo-600 dark:text-indigo-300">
                  {anim.speed.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min="0.2"
                max="3"
                step="0.1"
                value={anim.speed}
                onChange={(e) => updateAnim({ speed: Number(e.target.value) })}
                className="mt-1.5 w-full accent-indigo-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300">Intensitas Gerakan</span>
                <span className="font-mono-tabular text-indigo-600 dark:text-indigo-300">
                  {Math.round(anim.intensity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={anim.intensity}
                onChange={(e) => updateAnim({ intensity: Number(e.target.value) })}
                className="mt-1.5 w-full accent-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-700 dark:text-slate-300">Arah Gerakan</label>
              <div className="mt-1.5 grid grid-cols-5 gap-1">
                {(
                  [
                    { id: 'up', label: 'Atas' },
                    { id: 'down', label: 'Bawah' },
                    { id: 'left', label: 'Kiri' },
                    { id: 'right', label: 'Kanan' },
                    { id: 'radial', label: 'Radial' },
                  ] as Array<{ id: AnimationDirection; label: string }>
                ).map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => updateAnim({ direction: d.id })}
                    className={`rounded-md py-1.5 text-[11px] font-medium transition-colors ${
                      anim.direction === d.id
                        ? 'bg-indigo-600 text-white'
                        : 'border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300">Ukuran Objek</span>
                <span className="font-mono-tabular text-indigo-600 dark:text-indigo-300">
                  {anim.objectSize.toFixed(1)}x
                </span>
              </div>
              <input
                type="range"
                min="0.5"
                max="2.5"
                step="0.1"
                value={anim.objectSize}
                onChange={(e) => updateAnim({ objectSize: Number(e.target.value) })}
                className="mt-1.5 w-full accent-indigo-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300">Jumlah Partikel</span>
                <span className="font-mono-tabular text-indigo-600 dark:text-indigo-300">
                  {anim.particleCount}
                </span>
              </div>
              <input
                type="range"
                min="10"
                max="200"
                step="5"
                value={anim.particleCount}
                onChange={(e) => updateAnim({ particleCount: Number(e.target.value) })}
                className="mt-1.5 w-full accent-indigo-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300">Transparansi</span>
                <span className="font-mono-tabular text-indigo-600 dark:text-indigo-300">
                  {Math.round(anim.opacity * 100)}%
                </span>
              </div>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={anim.opacity}
                onChange={(e) => updateAnim({ opacity: Number(e.target.value) })}
                className="mt-1.5 w-full accent-indigo-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-700 dark:text-slate-300">Durasi Animasi / Export</span>
                <span className="font-mono-tabular text-indigo-600 dark:text-indigo-300">
                  {anim.duration} dtk
                </span>
              </div>
              <input
                type="range"
                min="3"
                max="20"
                step="1"
                value={anim.duration}
                onChange={(e) => updateAnim({ duration: Number(e.target.value) })}
                className="mt-1.5 w-full accent-indigo-500"
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs text-slate-700 dark:text-slate-300">Warna Aksen Animasi</span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={anim.accentColor}
                  onChange={(e) => updateAnim({ accentColor: e.target.value })}
                  className="h-7 w-10 cursor-pointer rounded border border-slate-300 dark:border-slate-700 bg-transparent"
                />
                <span className="font-mono-tabular text-xs text-slate-500 dark:text-slate-400">
                  {anim.accentColor}
                </span>
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 px-3 py-2.5">
              <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                Loop Animation (Berulang)
              </span>
              <input
                type="checkbox"
                checked={anim.loop}
                onChange={(e) => updateAnim({ loop: e.target.checked })}
                className="h-4 w-4 accent-indigo-600"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
};
