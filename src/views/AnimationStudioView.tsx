import React, { useState } from 'react';
import { MonitorPlay, Pause, Play, RotateCcw, Sparkles } from 'lucide-react';
import { DesignStage } from '../components/DesignStage';
import { useStudio } from '../context/StudioContext';
import type { AnimationDirection, AnimationType } from '../types/studio';

const ANIMATION_PRESETS: Array<{ id: AnimationType; label: string; desc: string }> = [
  { id: 'none', label: 'Tanpa Animasi', desc: 'Latar belakang statis bersih' },
  { id: 'floating-particles', label: 'Floating particles', desc: 'Partikel cahaya mengapung lembut' },
  { id: 'falling-stars', label: 'Falling stars', desc: 'Bintang jatuh melintasi kanvas' },
  { id: 'sparkling-lights', label: 'Sparkling lights', desc: 'Kilauan cahaya berkelip' },
  { id: 'moving-gradient', label: 'Moving gradient', desc: 'Gradien cahaya bergerak dinamis' },
  { id: 'animated-waves', label: 'Animated waves', desc: 'Gelombang halus berlapis' },
  { id: 'rotating-shapes', label: 'Rotating geometric shapes', desc: 'Bentuk geometris berputar' },
  { id: 'flying-confetti', label: 'Flying confetti', desc: 'Konfeti perayaan warna-warni' },
  { id: 'fireworks', label: 'Fireworks', desc: 'Ledakan kembang api perayaan' },
  { id: 'light-rays', label: 'Light rays', desc: 'Sorotan sinar panggung dari atas' },
  { id: 'neon-glow', label: 'Neon glow', desc: 'Cincin cahaya neon berdenyut' },
  { id: 'moving-lines', label: 'Moving lines', desc: 'Garis energi bergerak cepat' },
  { id: 'snowfall', label: 'Snowfall', desc: 'Butiran salju turun tenang' },
  { id: 'falling-petals', label: 'Falling petals', desc: 'Kelopak bunga berguguran' },
  { id: 'floating-bubbles', label: 'Floating bubbles', desc: 'Gelembung transparan melayang' },
  { id: 'smoke', label: 'Smoke animation', desc: 'Efek kabut asap atmosferik' },
  { id: 'equalizer', label: 'Equalizer animation', desc: 'Bar equalizer musik panggung' },
  { id: 'animated-pattern', label: 'Animated background pattern', desc: 'Pola grid vektor bergerak' },
];

export const AnimationStudioView: React.FC = () => {
  const {
    activeProject,
    updateActiveProject,
    setPresentationOpen,
    setPresentationStageMode,
    saveActiveProject,
  } = useStudio();

  const [previewKey, setPreviewKey] = useState(0);
  const anim = activeProject.animation;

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
            Kombinasikan animasi real-time dengan desain background aktif:{' '}
            <span className="font-medium text-indigo-600 dark:text-indigo-300">
              {activeProject.name}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => updateAnim({ playing: !anim.playing })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            {anim.playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {anim.playing ? 'Jeda Animasi' : 'Putar Animasi'}
          </button>
          <button
            type="button"
            onClick={() => setPreviewKey((k) => k + 1)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Preview Ulang
          </button>
          <button
            type="button"
            onClick={() => void saveActiveProject(true)}
            className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
          >
            Terapkan & Simpan
          </button>
          <button
            type="button"
            onClick={() => {
              setPresentationStageMode('design');
              setPresentationOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-600/10 dark:bg-blue-600/20 px-3.5 py-2 text-xs font-medium text-blue-700 dark:text-blue-200 hover:bg-blue-600/20 dark:hover:bg-blue-600/30"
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
            <div className="mb-3 flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-500 dark:text-indigo-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Pilih Efek Animasi (17 Mode)
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3">
              {ANIMATION_PRESETS.map((preset) => {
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
