export type SoundEffectId =
  | 'fanfare'
  | 'gong'
  | 'applause'
  | 'drumroll'
  | 'bell'
  | 'timer-alert'
  | 'swoosh'
  | 'stinger';

export interface SoundEffectPreset {
  id: SoundEffectId;
  label: string;
  desc: string;
  category: 'Seremonial' | 'Reaksi' | 'Transisi';
  shortcut: string;
  durationMs: number;
}

export const SOUNDBOARD_PRESETS: SoundEffectPreset[] = [
  {
    id: 'fanfare',
    label: 'Fanfare Pembukaan',
    desc: 'Brass & chord megah untuk sambutan VIP',
    category: 'Seremonial',
    shortcut: '1',
    durationMs: 2100,
  },
  {
    id: 'gong',
    label: 'Gong Peresmian',
    desc: 'Dentuman gong resonansi seremoni resmi',
    category: 'Seremonial',
    shortcut: '2',
    durationMs: 3200,
  },
  {
    id: 'applause',
    label: 'Tepuk Tangan',
    desc: 'Suara tepuk tangan audiens hangat',
    category: 'Reaksi',
    shortcut: '3',
    durationMs: 2400,
  },
  {
    id: 'drumroll',
    label: 'Drum Roll',
    desc: 'Ketukan cepat jelang pengumuman pemenang',
    category: 'Seremonial',
    shortcut: '4',
    durationMs: 1900,
  },
  {
    id: 'bell',
    label: 'Bell Transisi',
    desc: 'Chime lembut pergantian sesi / narasumber',
    category: 'Transisi',
    shortcut: '5',
    durationMs: 1200,
  },
  {
    id: 'timer-alert',
    label: 'Alarm Timer',
    desc: 'Tanda waktu bicara atau istirahat habis',
    category: 'Transisi',
    shortcut: '6',
    durationMs: 1100,
  },
  {
    id: 'swoosh',
    label: 'Swoosh Slide',
    desc: 'Sapuan halus pergantian materi / bumper',
    category: 'Transisi',
    shortcut: '7',
    durationMs: 650,
  },
  {
    id: 'stinger',
    label: 'Stinger Sukses',
    desc: 'Aksen arpeggio cerah untuk apresiasi',
    category: 'Reaksi',
    shortcut: '8',
    durationMs: 1300,
  },
];

let sharedSfxCtx: AudioContext | null = null;

function getSfxContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedSfxCtx || sharedSfxCtx.state === 'closed') {
    sharedSfxCtx = new AudioCtx();
  }
  if (sharedSfxCtx.state === 'suspended') {
    void sharedSfxCtx.resume().catch(() => {});
  }
  return sharedSfxCtx;
}

function createNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playSoundEffect(id: SoundEffectId, volume = 0.85): void {
  const ctx = getSfxContext();
  if (!ctx) return;

  const master = ctx.createGain();
  const safeVol = Math.max(0.02, Math.min(1, volume));
  master.gain.setValueAtTime(safeVol, ctx.currentTime);
  master.connect(ctx.destination);

  const now = ctx.currentTime;

  switch (id) {
    case 'fanfare': {
      // Ceremonial brass triad arpeggio -> sustained major chord
      const notes = [
        { freq: 392.0, start: 0.0, dur: 0.22 }, // G4
        { freq: 523.25, start: 0.18, dur: 0.22 }, // C5
        { freq: 659.25, start: 0.36, dur: 0.25 }, // E5
        { freq: 783.99, start: 0.58, dur: 1.45 }, // G5
        { freq: 523.25, start: 0.58, dur: 1.45 }, // C5 harmony
        { freq: 659.25, start: 0.58, dur: 1.45 }, // E5 harmony
      ];
      notes.forEach((n) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(n.freq, now + n.start);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2200, now + n.start);
        filter.frequency.exponentialRampToValueAtTime(950, now + n.start + n.dur);

        g.gain.setValueAtTime(0.0001, now + n.start);
        g.gain.linearRampToValueAtTime(0.18, now + n.start + 0.035);
        g.gain.exponentialRampToValueAtTime(0.0008, now + n.start + n.dur);

        osc.connect(filter);
        filter.connect(g);
        g.connect(master);
        osc.start(now + n.start);
        osc.stop(now + n.start + n.dur + 0.04);
      });
      break;
    }

    case 'gong': {
      // Deep resonant ceremonial gong with inharmonic metallic partials
      const partials = [
        { freq: 92, gain: 0.45, decay: 3.1 },
        { freq: 138, gain: 0.28, decay: 2.5 },
        { freq: 184, gain: 0.18, decay: 2.2 },
        { freq: 277, gain: 0.12, decay: 1.7 },
        { freq: 389, gain: 0.07, decay: 1.2 },
      ];
      partials.forEach((p, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(p.freq * 1.03, now);
        osc.frequency.exponentialRampToValueAtTime(p.freq, now + 0.35);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(p.gain, now + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0008, now + p.decay);

        osc.connect(g);
        g.connect(master);
        osc.start(now);
        osc.stop(now + p.decay + 0.05);
      });

      // Soft mallet transient
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 0.25);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(620, now);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.22, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(master);
      noise.start(now);
      break;
    }

    case 'applause': {
      // Layered clapping bursts + warm crowd murmur noise
      const crowd = ctx.createBufferSource();
      crowd.buffer = createNoiseBuffer(ctx, 2.5);
      const crowdFilter = ctx.createBiquadFilter();
      crowdFilter.type = 'bandpass';
      crowdFilter.frequency.setValueAtTime(1150, now);
      crowdFilter.Q.setValueAtTime(0.65, now);
      const crowdGain = ctx.createGain();
      crowdGain.gain.setValueAtTime(0.001, now);
      crowdGain.gain.linearRampToValueAtTime(0.22, now + 0.25);
      crowdGain.gain.setValueAtTime(0.2, now + 1.35);
      crowdGain.gain.exponentialRampToValueAtTime(0.001, now + 2.45);
      crowd.connect(crowdFilter);
      crowdFilter.connect(crowdGain);
      crowdGain.connect(master);
      crowd.start(now);

      const clapCount = 28;
      for (let i = 0; i < clapCount; i++) {
        const offset = (i / clapCount) * 1.9 + Math.random() * 0.12;
        const burst = ctx.createBufferSource();
        burst.buffer = createNoiseBuffer(ctx, 0.08);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1400 + Math.random() * 1400, now + offset);
        bp.Q.setValueAtTime(1.8, now + offset);
        const bg = ctx.createGain();
        const envPeak = offset < 0.25 ? 0.08 : offset > 1.65 ? 0.08 : 0.18;
        bg.gain.setValueAtTime(0.001, now + offset);
        bg.gain.linearRampToValueAtTime(envPeak, now + offset + 0.006);
        bg.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.065);
        burst.connect(bp);
        bp.connect(bg);
        bg.connect(master);
        burst.start(now + offset);
      }
      break;
    }

    case 'drumroll': {
      // Snare drum roll building up to a crisp cymbal hit
      const hits = 22;
      for (let i = 0; i < hits; i++) {
        const t = now + i * 0.072;
        const progress = i / hits;
        const snare = ctx.createBufferSource();
        snare.buffer = createNoiseBuffer(ctx, 0.06);
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.setValueAtTime(900, t);
        const sg = ctx.createGain();
        const peak = 0.07 + progress * 0.2;
        sg.gain.setValueAtTime(0.001, t);
        sg.gain.linearRampToValueAtTime(peak, t + 0.004);
        sg.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
        snare.connect(hp);
        hp.connect(sg);
        sg.connect(master);
        snare.start(t);
      }

      // Final crash accent
      const crashTime = now + hits * 0.072;
      const crash = ctx.createBufferSource();
      crash.buffer = createNoiseBuffer(ctx, 0.8);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2800, crashTime);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.32, crashTime);
      cg.gain.exponentialRampToValueAtTime(0.001, crashTime + 0.72);
      crash.connect(hp);
      hp.connect(cg);
      cg.connect(master);
      crash.start(crashTime);
      break;
    }

    case 'bell': {
      // Gentle two-tone stage chime (Ding-Dong)
      const tones = [
        { freq: 880, start: 0, dur: 0.75 },
        { freq: 1174.66, start: 0.18, dur: 1.05 },
      ];
      tones.forEach((t) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(t.freq, now + t.start);
        g.gain.setValueAtTime(0.001, now + t.start);
        g.gain.linearRampToValueAtTime(0.28, now + t.start + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, now + t.start + t.dur);
        osc.connect(g);
        g.connect(master);
        osc.start(now + t.start);
        osc.stop(now + t.start + t.dur + 0.03);
      });
      break;
    }

    case 'timer-alert': {
      // Clean 3-pulse studio timer chime
      [0, 0.28, 0.56].forEach((offset) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(987.77, now + offset);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(0.26, now + offset + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.2);
        osc.connect(g);
        g.connect(master);
        osc.start(now + offset);
        osc.stop(now + offset + 0.22);
      });
      break;
    }

    case 'swoosh': {
      // Smooth filtered noise sweep for visual transitions
      const noise = ctx.createBufferSource();
      noise.buffer = createNoiseBuffer(ctx, 0.65);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.setValueAtTime(2.4, now);
      bp.frequency.setValueAtTime(320, now);
      bp.frequency.exponentialRampToValueAtTime(2600, now + 0.26);
      bp.frequency.exponentialRampToValueAtTime(420, now + 0.62);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.32, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

      noise.connect(bp);
      bp.connect(g);
      g.connect(master);
      noise.start(now);
      break;
    }

    case 'stinger': {
      // Bright uplifting 4-note ascending marimba/synth stinger
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.095;
        const dur = idx === notes.length - 1 ? 0.9 : 0.35;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        g.gain.setValueAtTime(0.001, start);
        g.gain.linearRampToValueAtTime(0.26, start + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0008, start + dur);
        osc.connect(g);
        g.connect(master);
        osc.start(start);
        osc.stop(start + dur + 0.03);
      });
      break;
    }
  }
}
