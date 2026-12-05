import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckSquare,
  Clock,
  Download,
  Edit3,
  FileText,
  Film,
  Layers,
  ListChecks,
  MessageSquare,
  MonitorPlay,
  Music,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Square,
  Timer,
  Trash2,
  X,
  Youtube,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import type { RundownCue } from '../types/studio';

function formatCountdown(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatTotalDuration(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m} menit`;
  if (m === 0) return `${h} jam`;
  return `${h} jam ${m} menit`;
}

function escapeCsv(val: string): string {
  const safe = val.replace(/"/g, '""');
  return `"${safe}"`;
}

const EMPTY_FORM: Omit<RundownCue, 'id'> = {
  title: '',
  startTime: '09:00',
  durationMin: 15,
  speaker: '',
  notes: '',
  stageMode: 'design',
  projectId: '',
  videoId: '',
  youtubeId: '',
  materialId: '',
  trackId: '',
  tickerText: '',
  completed: false,
};

export const RundownView: React.FC = () => {
  const {
    rundownCues,
    activeCueId,
    addRundownCue,
    updateRundownCue,
    deleteRundownCue,
    reorderRundownCue,
    launchRundownCue,
    projects,
    audioTracks,
    videoItems,
    youtubeItems,
    materialItems,
    stageOverlay,
    updateStageOverlay,
    setStageTimer,
    resetStageTimer,
    setPresentationOpen,
    notify,
  } = useStudio();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<RundownCue, 'id'>>(EMPTY_FORM);
  const [autoStartTimerOnCue, setAutoStartTimerOnCue] = useState(true);
  const [customMinutes, setCustomMinutes] = useState(10);

  const totalMinutes = useMemo(
    () => rundownCues.reduce((sum, c) => sum + (Number(c.durationMin) || 0), 0),
    [rundownCues]
  );

  const completedCount = useMemo(
    () => rundownCues.filter((c) => c.completed).length,
    [rundownCues]
  );

  const openCreateModal = () => {
    setEditingId(null);
    const last = rundownCues[rundownCues.length - 1];
    let suggestedStart = '08:00';
    if (last?.startTime && /^\d{2}:\d{2}$/.test(last.startTime)) {
      const [hh, mm] = last.startTime.split(':').map(Number);
      const total = hh * 60 + mm + (last.durationMin || 15);
      suggestedStart = `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
    }
    setForm({
      ...EMPTY_FORM,
      startTime: suggestedStart,
      projectId: projects[0]?.id || '',
    });
    setModalOpen(true);
  };

  const openEditModal = (cue: RundownCue) => {
    setEditingId(cue.id);
    setForm({
      title: cue.title,
      startTime: cue.startTime,
      durationMin: cue.durationMin,
      speaker: cue.speaker || '',
      notes: cue.notes || '',
      stageMode: cue.stageMode,
      projectId: cue.projectId || '',
      videoId: cue.videoId || '',
      youtubeId: cue.youtubeId || '',
      materialId: cue.materialId || '',
      trackId: cue.trackId || '',
      tickerText: cue.tickerText || '',
      completed: Boolean(cue.completed),
    });
    setModalOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = form.title.trim();
    if (!cleanTitle) {
      notify('Judul sesi acara wajib diisi.', 'error');
      return;
    }
    const payload: Omit<RundownCue, 'id'> = {
      ...form,
      title: cleanTitle,
      durationMin: Math.max(1, Math.min(600, Number(form.durationMin) || 15)),
      speaker: form.speaker?.trim() || undefined,
      notes: form.notes?.trim() || undefined,
      projectId: form.projectId || undefined,
      videoId: form.videoId || undefined,
      youtubeId: form.youtubeId || undefined,
      materialId: form.materialId || undefined,
      trackId: form.trackId || undefined,
      tickerText: form.tickerText?.trim() || undefined,
    };
    if (editingId) {
      updateRundownCue(editingId, payload);
      notify('Sesi rundown berhasil diperbarui.', 'success');
    } else {
      addRundownCue(payload);
      notify('Sesi rundown baru ditambahkan.', 'success');
    }
    setModalOpen(false);
  };

  const handleExportCsv = () => {
    const header = ['No', 'Waktu', 'Durasi (Menit)', 'Judul Sesi', 'PIC / Pembicara', 'Mode Layar', 'Catatan Operator', 'Status'];
    const rows = rundownCues.map((c, idx) => [
      String(idx + 1),
      c.startTime,
      String(c.durationMin),
      c.title,
      c.speaker || '-',
      c.stageMode === 'design'
        ? 'Desain Background'
        : c.stageMode === 'video'
        ? 'Video Lokal'
        : c.stageMode === 'material'
        ? 'Materi Presentasi'
        : 'YouTube',
      c.notes || '',
      c.completed ? 'Selesai' : 'Menunggu',
    ]);
    const csv = [header, ...rows].map((r) => r.map(escapeCsv).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'rundown-acara-event-studio.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
    notify('Rundown berhasil diexport ke file CSV.', 'success');
  };

  const getAssetLabel = (cue: RundownCue) => {
    if (cue.stageMode === 'design') {
      const p = projects.find((x) => x.id === cue.projectId);
      return p ? `Desain: ${p.name}` : 'Desain aktif';
    }
    if (cue.stageMode === 'video') {
      const v = videoItems.find((x) => x.id === cue.videoId);
      return v ? `Video: ${v.title}` : 'Video lokal';
    }
    if (cue.stageMode === 'material') {
      const m = materialItems.find((x) => x.id === cue.materialId);
      return m ? `Materi: ${m.title}` : 'Materi presentasi';
    }
    const y = youtubeItems.find((x) => x.id === cue.youtubeId);
    return y ? `YouTube: ${y.title}` : 'YouTube';
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#0b1120] lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-50">
            Rundown & Cue Sheet Acara
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {rundownCues.length} sesi · Total {formatTotalDuration(totalMinutes)} · {completedCount} selesai
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Tambah Sesi
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={rundownCues.length === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setPresentationOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/40 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-700 hover:bg-blue-100 dark:bg-blue-600/20 dark:text-blue-200 dark:hover:bg-blue-600/30"
          >
            <MonitorPlay className="h-3.5 w-3.5" />
            Buka Layar Panggung
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Cue Sheet List */}
        <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#0b1120] xl:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Susunan Sesi & Aksi Otomatis
              </h2>
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <input
                type="checkbox"
                checked={autoStartTimerOnCue}
                onChange={(e) => setAutoStartTimerOnCue(e.target.checked)}
                className="h-3.5 w-3.5 accent-indigo-600"
              />
              Mulai timer otomatis saat Go Live
            </label>
          </div>

          {rundownCues.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-300 py-12 text-center dark:border-slate-800">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Belum ada sesi dalam rundown.
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Tambahkan urutan acara agar perpindahan latar, musik, video, dan timer berjalan dalam satu klik.
              </p>
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              >
                <Plus className="h-3.5 w-3.5" />
                Buat Sesi Pertama
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {rundownCues.map((cue, idx) => {
                const isActive = activeCueId === cue.id;
                const linkedTrack = audioTracks.find((t) => t.id === cue.trackId);
                return (
                  <div
                    key={cue.id}
                    className={`rounded-xl border p-4 transition-colors ${
                      isActive
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/30'
                        : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/60'
                    }`}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 flex-1 items-start gap-3">
                        <button
                          type="button"
                          onClick={() => updateRundownCue(cue.id, { completed: !cue.completed })}
                          title={cue.completed ? 'Tandai belum selesai' : 'Tandai selesai'}
                          className="mt-0.5 shrink-0 text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
                        >
                          {cue.completed ? (
                            <CheckSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          ) : (
                            <Square className="h-4 w-4" />
                          )}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
                            <span className="font-mono-tabular font-semibold text-indigo-600 dark:text-indigo-400">
                              {cue.startTime}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{cue.durationMin} menit</span>
                            {cue.speaker && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{cue.speaker}</span>
                              </>
                            )}
                            {isActive && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                                  Sedang Berlangsung
                                </span>
                              </>
                            )}
                          </div>
                          <h3
                            className={`mt-1 text-sm font-semibold ${
                              cue.completed
                                ? 'text-slate-400 line-through dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {idx + 1}. {cue.title}
                          </h3>
                          {cue.notes && (
                            <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                              {cue.notes}
                            </p>
                          )}
                          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="inline-flex items-center gap-1">
                              {cue.stageMode === 'design' ? (
                                <Layers className="h-3 w-3 text-indigo-500" />
                              ) : cue.stageMode === 'video' ? (
                                <Film className="h-3 w-3 text-sky-500" />
                              ) : cue.stageMode === 'material' ? (
                                <FileText className="h-3 w-3 text-amber-500" />
                              ) : (
                                <Youtube className="h-3 w-3 text-red-500" />
                              )}
                              {getAssetLabel(cue)}
                            </span>
                            {linkedTrack && (cue.stageMode === 'design' || cue.stageMode === 'material') && (
                              <span className="inline-flex items-center gap-1">
                                <Music className="h-3 w-3 text-violet-500" />
                                {linkedTrack.title}
                              </span>
                            )}
                            {cue.tickerText && (
                              <span className="inline-flex items-center gap-1 truncate max-w-xs">
                                <MessageSquare className="h-3 w-3 text-emerald-500 shrink-0" />
                                <span className="truncate">{cue.tickerText}</span>
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void launchRundownCue(cue.id, {
                              openPresentation: false,
                              startTimer: autoStartTimerOnCue,
                            })
                          }
                          title="Aktifkan latar, musik, dan timer sesi ini"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Play className="h-3 w-3" />
                          Aktifkan
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void launchRundownCue(cue.id, {
                              openPresentation: true,
                              startTimer: autoStartTimerOnCue,
                            })
                          }
                          title="Jalankan cue dan langsung tampilkan layar penuh"
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                        >
                          <MonitorPlay className="h-3 w-3" />
                          Go Live
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => reorderRundownCue(cue.id, 'up')}
                          title="Geser ke atas"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === rundownCues.length - 1}
                          onClick={() => reorderRundownCue(cue.id, 'down')}
                          title="Geser ke bawah"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(cue)}
                          title="Ubah sesi"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:bg-slate-100 dark:border-slate-800 dark:text-slate-400 dark:hover:bg-slate-800"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteRundownCue(cue.id)}
                          title="Hapus sesi"
                          className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:border-red-500/40 hover:text-red-600 dark:border-slate-800 dark:text-slate-400 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right Panel: Live Stage Overlays */}
        <div className="space-y-4 xl:col-span-4">
          {/* Countdown Timer Control */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#0b1120]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Timer className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Countdown Timer Panggung
                </h2>
              </div>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                <input
                  type="checkbox"
                  checked={stageOverlay.showTimer}
                  onChange={(e) => updateStageOverlay({ showTimer: e.target.checked })}
                  className="h-4 w-4 accent-indigo-600"
                />
                Tampil
              </label>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-900 px-4 py-4 text-center text-white dark:border-slate-800 dark:bg-[#050811]">
              <p className="truncate text-[11px] uppercase tracking-wider text-indigo-300">
                {stageOverlay.timerLabel || 'Timer Sesi'}
              </p>
              <p
                className={`mt-1 font-mono-tabular text-3xl font-bold tracking-tight ${
                  stageOverlay.timerRemainingSec <= 60 && stageOverlay.timerRemainingSec > 0
                    ? 'text-amber-400'
                    : stageOverlay.timerRemainingSec === 0
                    ? 'text-red-400'
                    : 'text-white'
                }`}
              >
                {formatCountdown(stageOverlay.timerRemainingSec)}
              </p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    updateStageOverlay({
                      showTimer: true,
                      timerRunning: !stageOverlay.timerRunning,
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  {stageOverlay.timerRunning ? (
                    <>
                      <Pause className="h-3.5 w-3.5" /> Jeda
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" /> Mulai
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={resetStageTimer}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400">Label Timer</label>
                <input
                  type="text"
                  value={stageOverlay.timerLabel}
                  onChange={(e) => updateStageOverlay({ timerLabel: e.target.value })}
                  placeholder="Contoh: Menuju Acara Dimulai"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {[3, 5, 10, 15, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setStageTimer(m * 60, undefined, false)}
                    className="rounded-md border border-slate-200 bg-slate-50 py-1 text-xs font-medium text-slate-700 hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 dark:hover:text-indigo-400"
                  >
                    {m} mnt
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={1}
                  max={360}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Math.max(1, Number(e.target.value) || 1))}
                  className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono-tabular text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => setStageTimer(customMinutes * 60, undefined, false)}
                  className="flex-1 rounded-lg border border-slate-300 bg-slate-100 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Set {customMinutes} Menit
                </button>
              </div>

              <div>
                <label className="block text-[11px] text-slate-600 dark:text-slate-400">Posisi di Layar</label>
                <div className="mt-1 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateStageOverlay({ timerMode: 'corner' })}
                    className={`rounded-md border py-1.5 text-xs font-medium ${
                      stageOverlay.timerMode === 'corner'
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                    }`}
                  >
                    Sudut Atas
                  </button>
                  <button
                    type="button"
                    onClick={() => updateStageOverlay({ timerMode: 'center' })}
                    className={`rounded-md border py-1.5 text-xs font-medium ${
                      stageOverlay.timerMode === 'center'
                        ? 'border-indigo-500 bg-indigo-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300'
                    }`}
                  >
                    Fokus Tengah
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Clock & Running Text Ticker */}
          <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/80 dark:bg-[#0b1120]">
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <div>
                  <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    Jam Digital Panggung
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Tampil di sudut kanan atas saat presentasi
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={stageOverlay.showClock}
                onChange={(e) => updateStageOverlay({ showClock: e.target.checked })}
                className="h-4 w-4 accent-indigo-600"
              />
            </label>

            <div className="space-y-2.5 border-t border-slate-200 pt-3 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    Running Text Pengumuman
                  </h3>
                </div>
                <label className="flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-400">
                  <input
                    type="checkbox"
                    checked={stageOverlay.showTicker}
                    onChange={(e) => updateStageOverlay({ showTicker: e.target.checked })}
                    className="h-4 w-4 accent-indigo-600"
                  />
                  Tampil
                </label>
              </div>
              <textarea
                rows={3}
                value={stageOverlay.tickerText}
                onChange={(e) => updateStageOverlay({ tickerText: e.target.value })}
                placeholder="Tulis pengumuman berjalan untuk layar panggung..."
                className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              <div>
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                  <span>Durasi Gulir (lebih kecil = lebih cepat)</span>
                  <span className="font-mono-tabular">{stageOverlay.tickerSpeedSec} dtk</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={60}
                  step={2}
                  value={stageOverlay.tickerSpeedSec}
                  onChange={(e) => updateStageOverlay({ tickerSpeedSec: Number(e.target.value) })}
                  className="mt-1 w-full accent-indigo-500"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Create / Edit Cue Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/75">
          <form
            onSubmit={handleSaveForm}
            className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-[#0b1120]"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {editingId ? 'Ubah Sesi Rundown' : 'Tambah Sesi Rundown'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded p-1 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 max-h-[65vh] space-y-3 overflow-y-auto pr-1">
              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Judul Sesi *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="Contoh: Pembukaan & Sambutan Rektor"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Jam Mulai
                  </label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Durasi (Menit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={600}
                    value={form.durationMin}
                    onChange={(e) => setForm((f) => ({ ...f, durationMin: Number(e.target.value) || 15 }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono-tabular text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  PIC / Pembicara
                </label>
                <input
                  type="text"
                  value={form.speaker || ''}
                  onChange={(e) => setForm((f) => ({ ...f, speaker: e.target.value }))}
                  placeholder="Contoh: MC, Ketua Panitia, Narasumber"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Mode Layar Panggung
                  </label>
                  <select
                    value={form.stageMode}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, stageMode: e.target.value as RundownCue['stageMode'] }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="design">Desain Background</option>
                    <option value="material">Materi (PDF/Doc/PPT/Excel)</option>
                    <option value="video">Video Lokal</option>
                    <option value="youtube">Video YouTube</option>
                  </select>
                </div>

                {form.stageMode === 'design' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Pilih Desain
                    </label>
                    <select
                      value={form.projectId || ''}
                      onChange={(e) => setForm((f) => ({ ...f, projectId: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="">Tetap desain aktif</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {form.stageMode === 'video' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Pilih Video Lokal
                    </label>
                    <select
                      value={form.videoId || ''}
                      onChange={(e) => setForm((f) => ({ ...f, videoId: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="">-- Pilih Video --</option>
                      {videoItems.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {form.stageMode === 'youtube' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Pilih YouTube
                    </label>
                    <select
                      value={form.youtubeId || ''}
                      onChange={(e) => setForm((f) => ({ ...f, youtubeId: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="">-- Pilih YouTube --</option>
                      {youtubeItems.map((y) => (
                        <option key={y.id} value={y.id}>
                          {y.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {form.stageMode === 'material' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Pilih Materi Presentasi
                    </label>
                    <select
                      value={form.materialId || ''}
                      onChange={(e) => setForm((f) => ({ ...f, materialId: e.target.value }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                    >
                      <option value="">-- Pilih Materi --</option>
                      {materialItems.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {(form.stageMode === 'design' || form.stageMode === 'material') && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Musik Otomatis (Opsional)
                  </label>
                  <select
                    value={form.trackId || ''}
                    onChange={(e) => setForm((f) => ({ ...f, trackId: e.target.value }))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  >
                    <option value="">Tidak mengubah musik</option>
                    {audioTracks.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Running Text Khusus Sesi (Opsional)
                </label>
                <input
                  type="text"
                  value={form.tickerText || ''}
                  onChange={(e) => setForm((f) => ({ ...f, tickerText: e.target.value }))}
                  placeholder="Kosongkan jika tidak perlu mengubah ticker"
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Catatan MC / Operator
                </label>
                <textarea
                  rows={2}
                  value={form.notes || ''}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Instruksi lampu, mikrofon, atau transisi..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="submit"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-medium text-white hover:bg-indigo-500"
              >
                {editingId ? 'Simpan Perubahan' : 'Tambahkan Sesi'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
