import React, { useEffect, useRef } from 'react';
import type { AnimationConfig } from '../types/studio';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  phase: number;
  hueOffset: number;
  rot: number;
  rotSpeed: number;
  color: string;
}

const CONFETTI_PALETTE = ['#6366f1', '#38bdf8', '#fbbf24', '#f472b6', '#34d399', '#a78bfa'];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0');
  const num = parseInt(full, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha))})`;
}

export function createParticlePool(count: number, width: number, height: number): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < count; i++) {
    pool.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 40,
      vy: (Math.random() - 0.5) * 40,
      size: 2 + Math.random() * 6,
      alpha: 0.3 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      hueOffset: Math.random() * 360,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 3,
      color: CONFETTI_PALETTE[i % CONFETTI_PALETTE.length],
    });
  }
  return pool;
}

export function drawAnimationFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  timeSec: number,
  config: AnimationConfig,
  pool: Particle[]
) {
  if (!config.enabled || config.type === 'none') return;

  const t = timeSec * config.speed;
  const baseColor = config.accentColor || '#818cf8';
  const count = Math.min(pool.length, Math.max(8, config.particleCount));
  const dirX = config.direction === 'left' ? -1 : config.direction === 'right' ? 1 : 0;
  const dirY = config.direction === 'up' ? -1 : config.direction === 'down' ? 1 : 0;
  const scaleFactor = Math.max(width, height) / 1280;

  ctx.save();
  ctx.globalAlpha = Math.max(0.05, Math.min(1, config.opacity));

  switch (config.type) {
    case 'moving-gradient': {
      const shiftX = Math.sin(t * 0.5) * width * 0.25;
      const shiftY = Math.cos(t * 0.4) * height * 0.25;
      const grad = ctx.createRadialGradient(
        width * 0.5 + shiftX,
        height * 0.5 + shiftY,
        width * 0.05,
        width * 0.5 - shiftX * 0.5,
        height * 0.5 - shiftY * 0.5,
        width * 0.75
      );
      grad.addColorStop(0, hexToRgba(baseColor, 0.38 * config.intensity));
      grad.addColorStop(0.5, hexToRgba('#4f46e5', 0.18 * config.intensity));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      break;
    }

    case 'animated-waves': {
      const waveCount = 4;
      for (let w = 0; w < waveCount; w++) {
        ctx.beginPath();
        const amp = (24 + w * 14) * config.intensity * config.objectSize * scaleFactor;
        const baseY = height * (0.55 + w * 0.1);
        ctx.moveTo(0, height);
        for (let x = 0; x <= width; x += Math.max(12, width / 60)) {
          const y =
            baseY +
            Math.sin((x / width) * Math.PI * 3 + t * (1 + w * 0.25) + w) * amp +
            Math.cos((x / width) * Math.PI * 1.5 - t * 0.6) * (amp * 0.4);
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fillStyle = hexToRgba(baseColor, (0.14 - w * 0.025) * config.intensity);
        ctx.fill();
        ctx.strokeStyle = hexToRgba(baseColor, 0.32 - w * 0.05);
        ctx.lineWidth = 1.5 * scaleFactor;
        ctx.stroke();
      }
      break;
    }

    case 'light-rays': {
      const originX = width * 0.5;
      const originY = -height * 0.15;
      const rayTotal = 7;
      for (let r = 0; r < rayTotal; r++) {
        const angleBase = (r / (rayTotal - 1) - 0.5) * 1.15;
        const sway = Math.sin(t * 0.7 + r * 1.1) * 0.12 * config.intensity;
        const angle = angleBase + sway;
        const spread = (0.06 + (r % 2) * 0.04) * config.objectSize;
        const len = Math.hypot(width, height) * 1.3;
        ctx.beginPath();
        ctx.moveTo(originX, originY);
        ctx.lineTo(originX + Math.sin(angle - spread) * len, originY + Math.cos(angle - spread) * len);
        ctx.lineTo(originX + Math.sin(angle + spread) * len, originY + Math.cos(angle + spread) * len);
        ctx.closePath();
        const grad = ctx.createLinearGradient(originX, 0, originX, height);
        grad.addColorStop(0, hexToRgba(baseColor, 0.25 * config.intensity));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fill();
      }
      break;
    }

    case 'neon-glow': {
      const rings = 3;
      for (let i = 0; i < rings; i++) {
        const pulse = 0.7 + 0.3 * Math.sin(t * 1.8 + i * 1.3);
        const radius = (Math.min(width, height) * (0.22 + i * 0.12)) * config.objectSize;
        ctx.beginPath();
        ctx.arc(width / 2, height / 2, radius, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(baseColor, 0.55 * pulse * config.intensity);
        ctx.lineWidth = (3 + i) * scaleFactor;
        ctx.shadowColor = baseColor;
        ctx.shadowBlur = 24 * config.intensity;
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      break;
    }

    case 'moving-lines': {
      const lineCount = Math.min(28, Math.max(8, Math.floor(count / 2)));
      ctx.lineWidth = 1.6 * config.objectSize * scaleFactor;
      for (let i = 0; i < lineCount; i++) {
        const p = pool[i];
        const progress = ((t * (0.22 + (i % 5) * 0.06) + p.phase) % 1 + 1) % 1;
        ctx.strokeStyle = hexToRgba(baseColor, (0.2 + (i % 3) * 0.15) * config.intensity);
        ctx.beginPath();
        if (config.direction === 'left' || config.direction === 'right') {
          const xPos = config.direction === 'left' ? (1 - progress) * width : progress * width;
          const yPos = (i / lineCount) * height;
          ctx.moveTo(xPos, yPos);
          ctx.lineTo(xPos + 140 * config.objectSize * scaleFactor, yPos);
        } else {
          const yPos = config.direction === 'up' ? (1 - progress) * height : progress * height;
          const xPos = (i / lineCount) * width;
          ctx.moveTo(xPos, yPos);
          ctx.lineTo(xPos, yPos + 120 * config.objectSize * scaleFactor);
        }
        ctx.stroke();
      }
      break;
    }

    case 'rotating-shapes': {
      const shapeTotal = Math.min(18, Math.max(6, Math.floor(count / 3)));
      for (let i = 0; i < shapeTotal; i++) {
        const p = pool[i];
        const cx = ((p.x / 1280) * width + Math.sin(t * 0.4 + p.phase) * 30) % width;
        const cy = ((p.y / 720) * height + Math.cos(t * 0.3 + p.phase) * 25) % height;
        const size = (18 + (i % 4) * 12) * config.objectSize * scaleFactor;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * (0.5 + (i % 3) * 0.25) * (i % 2 === 0 ? 1 : -1));
        ctx.strokeStyle = hexToRgba(baseColor, 0.45 * config.intensity);
        ctx.lineWidth = 2 * scaleFactor;
        const sides = 3 + (i % 4);
        ctx.beginPath();
        for (let s = 0; s < sides; s++) {
          const a = (s / sides) * Math.PI * 2;
          const px = Math.cos(a) * size;
          const py = Math.sin(a) * size;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'equalizer': {
      const bars = Math.min(64, Math.max(16, count));
      const barWidth = (width * 0.84) / bars;
      const startX = width * 0.08;
      const baseY = height * 0.92;
      for (let b = 0; b < bars; b++) {
        const wave =
          0.35 +
          0.35 * Math.sin(t * 4.5 + b * 0.45) +
          0.3 * Math.cos(t * 2.8 - b * 0.25);
        const h = Math.max(8, wave * height * 0.34 * config.intensity * config.objectSize);
        const x = startX + b * barWidth;
        const grad = ctx.createLinearGradient(x, baseY - h, x, baseY);
        grad.addColorStop(0, hexToRgba('#38bdf8', 0.85));
        grad.addColorStop(1, hexToRgba(baseColor, 0.35));
        ctx.fillStyle = grad;
        ctx.fillRect(x + barWidth * 0.18, baseY - h, barWidth * 0.64, h);
      }
      break;
    }

    case 'animated-pattern': {
      const step = Math.max(48, 90 / config.objectSize) * scaleFactor;
      const offsetX = (t * 22 * (dirX || 1)) % step;
      const offsetY = (t * 22 * (dirY || 1)) % step;
      ctx.strokeStyle = hexToRgba(baseColor, 0.22 * config.intensity);
      ctx.lineWidth = 1 * scaleFactor;
      for (let x = -step + offsetX; x < width + step; x += step) {
        for (let y = -step + offsetY; y < height + step; y += step) {
          ctx.beginPath();
          ctx.arc(x, y, 2.5 * config.objectSize * scaleFactor, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + step * 0.4, y + step * 0.4);
          ctx.stroke();
        }
      }
      break;
    }

    case 'smoke': {
      const puffs = Math.min(18, Math.max(6, Math.floor(count / 3)));
      for (let i = 0; i < puffs; i++) {
        const p = pool[i];
        const progress = ((t * 0.08 + p.phase / (Math.PI * 2)) % 1 + 1) % 1;
        const cx = ((p.x / 1280) * width + Math.sin(t * 0.4 + i) * 60 * config.intensity) % width;
        const cy = (1 - progress) * height * 1.1;
        const r = (90 + (i % 4) * 45) * config.objectSize * scaleFactor;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        grad.addColorStop(0, hexToRgba(baseColor, 0.14 * config.intensity * (1 - progress * 0.5)));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'fireworks': {
      const bursts = 4;
      for (let b = 0; b < bursts; b++) {
        const cycle = (t * 0.65 + b * 0.25) % 1;
        const bx = width * (0.2 + ((b * 0.23 + Math.floor(t * 0.65 + b * 0.25) * 0.17) % 0.6));
        const by = height * (0.22 + ((b * 0.19) % 0.35));
        const rays = 14;
        const maxR = Math.min(width, height) * 0.22 * config.objectSize * config.intensity;
        const alpha = (1 - cycle) * 0.9;
        const burstColor = CONFETTI_PALETTE[b % CONFETTI_PALETTE.length];
        for (let r = 0; r < rays; r++) {
          const a = (r / rays) * Math.PI * 2;
          const dist = cycle * maxR;
          const rx = bx + Math.cos(a) * dist;
          const ry = by + Math.sin(a) * dist + cycle * cycle * 28 * scaleFactor;
          ctx.fillStyle = hexToRgba(burstColor, alpha);
          ctx.beginPath();
          ctx.arc(rx, ry, 3.2 * config.objectSize * scaleFactor * (1 - cycle * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'falling-stars':
    case 'sparkling-lights':
    case 'snowfall':
    case 'falling-petals':
    case 'floating-bubbles':
    case 'flying-confetti':
    case 'floating-particles':
    default: {
      for (let i = 0; i < count; i++) {
        const p = pool[i];
        const speedMult = (0.35 + (i % 5) * 0.15) * config.intensity;
        let px = (p.x / 1280) * width;
        let py = (p.y / 720) * height;

        if (config.direction === 'radial') {
          const angle = p.phase;
          const rad = ((t * 90 * speedMult + i * 25) % (Math.max(width, height) * 0.65));
          px = width * 0.5 + Math.cos(angle) * rad;
          py = height * 0.5 + Math.sin(angle) * rad;
        } else {
          const defaultVy =
            config.type === 'floating-particles' || config.type === 'floating-bubbles' ? -1 : 1;
          const vyDir = dirY !== 0 ? dirY : defaultVy;
          const vxDir = dirX !== 0 ? dirX : 0;

          px = ((px + t * 48 * vxDir * speedMult + Math.sin(t * 1.4 + p.phase) * 24 * config.intensity) % width + width) % width;
          py = ((py + t * 68 * vyDir * speedMult) % height + height) % height;
        }

        const sz = p.size * config.objectSize * scaleFactor;

        if (config.type === 'falling-stars') {
          ctx.strokeStyle = hexToRgba(baseColor, p.alpha);
          ctx.lineWidth = 2 * scaleFactor;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px - 18 * config.objectSize * scaleFactor, py - 24 * config.objectSize * scaleFactor);
          ctx.stroke();
          ctx.fillStyle = hexToRgba('#ffffff', p.alpha);
          ctx.beginPath();
          ctx.arc(px, py, sz * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else if (config.type === 'sparkling-lights') {
          const twinkle = 0.25 + 0.75 * Math.abs(Math.sin(t * 3 + p.phase));
          ctx.fillStyle = hexToRgba(baseColor, twinkle);
          ctx.beginPath();
          ctx.arc(px, py, sz * 0.55, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = hexToRgba('#ffffff', twinkle * 0.8);
          ctx.lineWidth = 1 * scaleFactor;
          ctx.beginPath();
          ctx.moveTo(px - sz * 1.4, py);
          ctx.lineTo(px + sz * 1.4, py);
          ctx.moveTo(px, py - sz * 1.4);
          ctx.lineTo(px, py + sz * 1.4);
          ctx.stroke();
        } else if (config.type === 'snowfall') {
          ctx.fillStyle = hexToRgba('#f8fafc', p.alpha * 0.85);
          ctx.beginPath();
          ctx.arc(px, py, sz * 0.7, 0, Math.PI * 2);
          ctx.fill();
        } else if (config.type === 'falling-petals') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(t * 1.4 + p.rot);
          ctx.fillStyle = hexToRgba(baseColor, p.alpha * 0.85);
          ctx.beginPath();
          ctx.ellipse(0, 0, sz * 1.3, sz * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (config.type === 'floating-bubbles') {
          ctx.strokeStyle = hexToRgba(baseColor, p.alpha * 0.75);
          ctx.fillStyle = hexToRgba(baseColor, p.alpha * 0.14);
          ctx.lineWidth = 1.5 * scaleFactor;
          ctx.beginPath();
          ctx.arc(px, py, sz * 1.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (config.type === 'flying-confetti') {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(t * 3 + p.rot);
          ctx.fillStyle = hexToRgba(p.color, 0.9);
          ctx.fillRect(-sz, -sz * 0.45, sz * 2, sz * 0.9);
          ctx.restore();
        } else {
          // floating-particles
          const glow = ctx.createRadialGradient(px, py, 0, px, py, sz * 2);
          glow.addColorStop(0, hexToRgba(baseColor, p.alpha));
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(px, py, sz * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }
  }

  ctx.restore();
}

interface AnimationCanvasProps {
  config: AnimationConfig;
  className?: string;
}

export const AnimationCanvas: React.FC<AnimationCanvasProps> = ({ config, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const poolRef = useRef<Particle[]>(createParticlePool(200, 1280, 720));
  const pausedTimeRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startTs = performance.now() - pausedTimeRef.current * 1000;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(320, Math.floor(rect.width * Math.min(window.devicePixelRatio || 1, 2)));
      const h = Math.max(180, Math.floor(rect.height * Math.min(window.devicePixelRatio || 1, 2)));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const render = (now: number) => {
      resize();
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (config.enabled && config.type !== 'none') {
        const elapsed = config.playing ? (now - startTs) / 1000 : pausedTimeRef.current;
        if (config.playing) {
          const loopSec = config.loop ? elapsed : Math.min(elapsed, config.duration);
          pausedTimeRef.current = loopSec;
          drawAnimationFrame(ctx, w, h, loopSec, config, poolRef.current);
        } else {
          drawAnimationFrame(ctx, w, h, pausedTimeRef.current, config, poolRef.current);
        }
      }

      if (config.playing && config.enabled && config.type !== 'none') {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [config]);

  return (
    <canvas
      ref={canvasRef}
      className={`pointer-events-none block h-full w-full ${className}`}
    />
  );
};
