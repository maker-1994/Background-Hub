// Generates clean, warm, ambient WAV audio buffers in-memory so the Music Player
// works out-of-the-box without relying on fragile external audio URLs.

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export function generateStudioAmbientWavBlob(preset: 'opening' | 'formal' | 'ambient'): Blob {
  const sampleRate = 22050;
  const durationSec = 18;
  const numSamples = sampleRate * durationSec;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  writeString(view, 0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(view, 8, 'WAVE');
  writeString(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // Mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(view, 36, 'data');
  view.setUint32(40, numSamples * 2, true);

  const chords: Record<typeof preset, number[]> = {
    opening: [261.63, 329.63, 392.0, 493.88], // Cmaj7 warm pad
    formal: [220.0, 261.63, 329.63, 440.0], // Am resonant pad
    ambient: [196.0, 246.94, 293.66, 392.0], // Gmaj gentle bed
  };

  const freqs = chords[preset];

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const envFadeIn = Math.min(1, t / 1.5);
    const envFadeOut = Math.min(1, (durationSec - t) / 1.5);
    const lfo = 0.82 + 0.18 * Math.sin(2 * Math.PI * 0.25 * t);

    let sample = 0;
    for (let f = 0; f < freqs.length; f++) {
      const freq = freqs[f];
      const harmonic = Math.sin(2 * Math.PI * freq * t) + 0.25 * Math.sin(2 * Math.PI * (freq * 2) * t);
      sample += harmonic * (0.22 / freqs.length);
    }

    if (preset === 'opening') {
      // Gentle ceremonial bell shimmer every 3 seconds
      const cycle = t % 3;
      const bell = Math.exp(-cycle * 2.2) * Math.sin(2 * Math.PI * 783.99 * t) * 0.14;
      sample += bell;
    }

    const finalSample = Math.max(-0.95, Math.min(0.95, sample * envFadeIn * envFadeOut * lfo));
    view.setInt16(44 + i * 2, Math.floor(finalSample * 32767), true);
  }

  return new Blob([buffer], { type: 'audio/wav' });
}
