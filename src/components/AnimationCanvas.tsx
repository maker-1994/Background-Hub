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

    case 'aurora-curtains': {
      const ribbons = 4;
      for (let r = 0; r < ribbons; r++) {
        const yBase = height * (0.18 + r * 0.14);
        const hBand = height * (0.28 + r * 0.05) * config.objectSize;
        ctx.beginPath();
        ctx.moveTo(0, yBase);
        for (let x = 0; x <= width; x += Math.max(16, width / 48)) {
          const wave =
            Math.sin((x / width) * Math.PI * 2.5 + t * (0.65 + r * 0.15) + r * 1.4) *
            45 *
            config.intensity *
            scaleFactor;
          ctx.lineTo(x, yBase + wave);
        }
        ctx.lineTo(width, yBase + hBand);
        ctx.lineTo(0, yBase + hBand);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, yBase - 30 * scaleFactor, 0, yBase + hBand);
        const tint = r % 2 === 0 ? baseColor : '#34d399';
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(0.35, hexToRgba(tint, 0.24 * config.intensity));
        grad.addColorStop(0.7, hexToRgba('#a78bfa', 0.12 * config.intensity));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.fill();
      }
      break;
    }

    case 'bokeh-lights': {
      const bokehCount = Math.min(36, Math.max(12, Math.floor(count * 0.45)));
      for (let i = 0; i < bokehCount; i++) {
        const p = pool[i];
        const px =
          (((p.x / 1280) * width + t * 18 * (dirX || (i % 2 === 0 ? 0.4 : -0.3))) % width + width) %
          width;
        const py =
          (((p.y / 720) * height + t * 22 * (dirY || -0.35) + Math.sin(t * 0.7 + p.phase) * 18) %
            height +
            height) %
          height;
        const radius = (22 + (i % 5) * 16) * config.objectSize * scaleFactor;
        const pulse = 0.55 + 0.45 * Math.sin(t * 1.2 + p.phase);
        const col = i % 3 === 0 ? baseColor : i % 3 === 1 ? '#fde68a' : '#7dd3fc';
        const grad = ctx.createRadialGradient(px, py, radius * 0.1, px, py, radius);
        grad.addColorStop(0, hexToRgba(col, 0.26 * pulse * config.intensity));
        grad.addColorStop(0.72, hexToRgba(col, 0.14 * pulse * config.intensity));
        grad.addColorStop(0.92, hexToRgba(col, 0.34 * pulse * config.intensity));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, radius, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'starfield-warp': {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxD = Math.hypot(cx, cy);
      for (let i = 0; i < count; i++) {
        const p = pool[i];
        const angle = p.phase + (i * 0.618);
        const prog = ((t * 0.42 * config.intensity + (i / count)) % 1 + 1) % 1;
        const dist = Math.pow(prog, 1.8) * maxD;
        const prevDist = Math.max(0, dist - (18 + prog * 46) * config.objectSize * scaleFactor);
        const x1 = cx + Math.cos(angle) * prevDist;
        const y1 = cy + Math.sin(angle) * prevDist;
        const x2 = cx + Math.cos(angle) * dist;
        const y2 = cy + Math.sin(angle) * dist;
        ctx.strokeStyle = hexToRgba(i % 4 === 0 ? baseColor : '#f8fafc', Math.min(1, prog * 1.3));
        ctx.lineWidth = (0.8 + prog * 2.2) * config.objectSize * scaleFactor;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      break;
    }

    case 'laser-beams': {
      const sources = [
        { x: width * 0.12, y: 0 },
        { x: width * 0.5, y: 0 },
        { x: width * 0.88, y: 0 },
      ];
      const beamsPerSrc = 3;
      const len = Math.hypot(width, height) * 1.2;
      sources.forEach((src, sIdx) => {
        for (let b = 0; b < beamsPerSrc; b++) {
          const baseAng = Math.PI / 2 + (sIdx === 0 ? -0.35 : sIdx === 2 ? 0.35 : 0);
          const sweep =
            Math.sin(t * (1.2 + b * 0.35) + sIdx * 1.7 + b) * 0.55 * config.intensity;
          const ang = baseAng + sweep;
          const col = b % 2 === 0 ? baseColor : '#22d3ee';
          ctx.strokeStyle = hexToRgba(col, 0.55 * config.intensity);
          ctx.lineWidth = (2.2 + b) * config.objectSize * scaleFactor;
          ctx.shadowColor = col;
          ctx.shadowBlur = 16 * config.intensity;
          ctx.beginPath();
          ctx.moveTo(src.x, src.y);
          ctx.lineTo(src.x + Math.cos(ang) * len, src.y + Math.sin(ang) * len);
          ctx.stroke();
        }
      });
      ctx.shadowBlur = 0;
      break;
    }

    case 'matrix-rain': {
      const cols = Math.min(48, Math.max(16, Math.floor(count * 0.55)));
      const colW = width / cols;
      const fontSize = Math.max(11, Math.round(colW * 0.62 * config.objectSize));
      ctx.font = `600 ${fontSize}px monospace`;
      const glyphs = '0123456789ABCDEF★◇◈';
      for (let c = 0; c < cols; c++) {
        const p = pool[c];
        const speedMult = 0.4 + (c % 5) * 0.16;
        const headY =
          ((t * height * 0.45 * speedMult * config.intensity + p.phase * 180) %
            (height + fontSize * 10)) -
          fontSize * 2;
        const trailLen = 8;
        for (let tr = 0; tr < trailLen; tr++) {
          const gy = headY - tr * fontSize * 1.15;
          if (gy < -fontSize || gy > height + fontSize) continue;
          const alpha = (1 - tr / trailLen) * 0.85;
          ctx.fillStyle = tr === 0 ? hexToRgba('#ffffff', alpha) : hexToRgba(baseColor, alpha);
          const ch = glyphs[(c * 7 + tr + Math.floor(t * 6)) % glyphs.length];
          ctx.fillText(ch, c * colW + colW * 0.2, gy);
        }
      }
      break;
    }

    case 'cyber-grid': {
      const horizonY = height * 0.44;
      const gridH = height - horizonY;
      ctx.strokeStyle = hexToRgba(baseColor, 0.45 * config.intensity);
      ctx.lineWidth = 1.4 * scaleFactor;
      const vLines = 18;
      for (let i = -vLines; i <= vLines; i++) {
        const topX = width * 0.5 + i * (width * 0.025);
        const botX = width * 0.5 + i * (width * 0.11);
        ctx.beginPath();
        ctx.moveTo(topX, horizonY);
        ctx.lineTo(botX, height);
        ctx.stroke();
      }
      const hRows = 12;
      for (let r = 0; r < hRows; r++) {
        const prog = ((r / hRows + t * 0.35 * config.intensity) % 1 + 1) % 1;
        const y = horizonY + Math.pow(prog, 2.1) * gridH;
        ctx.strokeStyle = hexToRgba(baseColor, (0.18 + prog * 0.55) * config.intensity);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
      const glowLine = ctx.createLinearGradient(0, horizonY - 12 * scaleFactor, 0, horizonY + 18 * scaleFactor);
      glowLine.addColorStop(0, 'rgba(0,0,0,0)');
      glowLine.addColorStop(0.5, hexToRgba(baseColor, 0.55 * config.intensity));
      glowLine.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowLine;
      ctx.fillRect(0, horizonY - 12 * scaleFactor, width, 30 * scaleFactor);
      break;
    }

    case 'fireflies': {
      const ffCount = Math.min(80, count);
      for (let i = 0; i < ffCount; i++) {
        const p = pool[i];
        const px =
          (((p.x / 1280) * width + Math.sin(t * 0.7 + p.phase) * 70 * config.intensity) % width +
            width) %
          width;
        const py =
          (((p.y / 720) * height + Math.cos(t * 0.55 + p.phase * 1.3) * 55 * config.intensity) %
            height +
            height) %
          height;
        const blink = Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 + p.phase * 2), 2);
        const r = (10 + (i % 3) * 5) * config.objectSize * scaleFactor;
        const grad = ctx.createRadialGradient(px, py, 0, px, py, r);
        grad.addColorStop(0, hexToRgba('#fef08a', blink * 0.95));
        grad.addColorStop(0.35, hexToRgba(baseColor, blink * 0.55));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'golden-dust': {
      for (let i = 0; i < count; i++) {
        const p = pool[i];
        const vyDir = dirY !== 0 ? dirY : -0.65;
        const px =
          (((p.x / 1280) * width + Math.sin(t * 0.9 + p.phase) * 42 * config.intensity + t * 24 * dirX) %
            width +
            width) %
          width;
        const py =
          (((p.y / 720) * height + t * 38 * vyDir * (0.4 + (i % 4) * 0.15)) % height + height) %
          height;
        const shimmer = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.6 + p.phase));
        const sz = (1.6 + (i % 4) * 1.1) * config.objectSize * scaleFactor;
        ctx.fillStyle = hexToRgba(i % 3 === 0 ? '#fde047' : i % 3 === 1 ? '#fbbf24' : baseColor, shimmer);
        ctx.beginPath();
        ctx.arc(px, py, sz, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'prism-shards': {
      const shardCount = Math.min(26, Math.max(8, Math.floor(count / 2)));
      for (let i = 0; i < shardCount; i++) {
        const p = pool[i];
        const cx = ((p.x / 1280) * width + Math.sin(t * 0.35 + p.phase) * 40) % width;
        const cy =
          (((p.y / 720) * height + t * 28 * (dirY || -0.5)) % height + height) % height;
        const r = (16 + (i % 4) * 10) * config.objectSize * scaleFactor;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * 0.45 * (i % 2 === 0 ? 1 : -1) + p.rot);
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.lineTo(r * 0.72, r * 0.35);
        ctx.lineTo(-r * 0.55, r * 0.8);
        ctx.closePath();
        ctx.fillStyle = hexToRgba(i % 2 === 0 ? baseColor : '#a5f3fc', 0.14 * config.intensity);
        ctx.fill();
        ctx.strokeStyle = hexToRgba('#ffffff', 0.42 * config.intensity);
        ctx.lineWidth = 1.2 * scaleFactor;
        ctx.stroke();
        ctx.restore();
      }
      break;
    }

    case 'ribbon-trails': {
      const ribbons = 5;
      for (let r = 0; r < ribbons; r++) {
        ctx.beginPath();
        const yOff = height * (0.2 + r * 0.15);
        for (let x = 0; x <= width; x += Math.max(12, width / 64)) {
          const y =
            yOff +
            Math.sin((x / width) * Math.PI * 3.5 + t * 1.3 + r * 0.9) *
              52 *
              config.intensity *
              config.objectSize *
              scaleFactor +
            Math.cos((x / width) * Math.PI * 1.5 - t * 0.8 + r) * 24 * scaleFactor;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = hexToRgba(r % 2 === 0 ? baseColor : '#38bdf8', (0.48 - r * 0.06) * config.intensity);
        ctx.lineWidth = (2.5 + (ribbons - r) * 0.8) * config.objectSize * scaleFactor;
        ctx.stroke();
      }
      break;
    }

    case 'nebula-clouds': {
      const clouds = 7;
      for (let i = 0; i < clouds; i++) {
        const cx = width * (0.15 + ((i * 0.17) % 0.7)) + Math.sin(t * 0.25 + i) * 75 * config.intensity;
        const cy = height * (0.22 + ((i * 0.21) % 0.55)) + Math.cos(t * 0.22 + i * 1.4) * 55 * config.intensity;
        const rad = (170 + (i % 3) * 65) * config.objectSize * scaleFactor;
        const col = i % 3 === 0 ? baseColor : i % 3 === 1 ? '#ec4899' : '#06b6d4';
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        grad.addColorStop(0, hexToRgba(col, 0.22 * config.intensity));
        grad.addColorStop(0.5, hexToRgba(col, 0.09 * config.intensity));
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'rain-streaks': {
      const drops = Math.min(120, count);
      ctx.strokeStyle = hexToRgba(baseColor, 0.55 * config.intensity);
      ctx.lineWidth = 1.4 * scaleFactor;
      for (let i = 0; i < drops; i++) {
        const p = pool[i];
        const speedM = 0.7 + (i % 4) * 0.25;
        const px =
          (((p.x / 1280) * width - t * 85 * speedM) % width + width) % width;
        const py =
          (((p.y / 720) * height + t * 420 * speedM * config.intensity) % height + height) %
          height;
        const len = (24 + (i % 3) * 14) * config.objectSize * scaleFactor;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + len * 0.22, py - len);
        ctx.stroke();
      }
      break;
    }

    case 'floating-lanterns': {
      const lanterns = Math.min(28, Math.max(8, Math.floor(count / 2)));
      for (let i = 0; i < lanterns; i++) {
        const p = pool[i];
        const px =
          (((p.x / 1280) * width + Math.sin(t * 0.6 + p.phase) * 28 * config.intensity) % width +
            width) %
          width;
        const py =
          height -
          (((t * 36 * (0.5 + (i % 4) * 0.14) + p.phase * 140) % (height + 80)) - 40);
        const sz = (11 + (i % 4) * 4) * config.objectSize * scaleFactor;
        const glow = ctx.createRadialGradient(px, py, 0, px, py, sz * 2.3);
        glow.addColorStop(0, hexToRgba('#fef08a', 0.65 * config.intensity));
        glow.addColorStop(0.5, hexToRgba(baseColor, 0.22 * config.intensity));
        glow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(px, py, sz * 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = hexToRgba('#fb923c', 0.85);
        ctx.beginPath();
        ctx.roundRect?.(px - sz * 0.45, py - sz * 0.6, sz * 0.9, sz * 1.2, sz * 0.25);
        if (!ctx.roundRect) ctx.rect(px - sz * 0.45, py - sz * 0.6, sz * 0.9, sz * 1.2);
        ctx.fill();
      }
      break;
    }

    case 'confetti-cannon': {
      const pieces = Math.min(110, count);
      for (let i = 0; i < pieces; i++) {
        const p = pool[i];
        const fromLeft = i % 2 === 0;
        const cycle = (t * 0.55 + (i % 20) * 0.05) % 1;
        const startX = fromLeft ? 0 : width;
        const startY = height * 0.92;
        const spreadAngle = fromLeft
          ? -Math.PI * 0.18 - (p.phase / (Math.PI * 2)) * 0.58
          : -Math.PI * 0.82 + (p.phase / (Math.PI * 2)) * 0.58;
        const power = (0.45 + (i % 5) * 0.16) * Math.hypot(width, height) * 0.72 * config.intensity;
        const px = startX + Math.cos(spreadAngle) * power * cycle;
        const py =
          startY + Math.sin(spreadAngle) * power * cycle + cycle * cycle * height * 0.52;
        const sz = (5 + (i % 3) * 2.5) * config.objectSize * scaleFactor;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(t * 5 + p.rot);
        ctx.fillStyle = hexToRgba(p.color, Math.max(0, 1 - cycle * 0.65));
        ctx.fillRect(-sz, -sz * 0.45, sz * 2, sz * 0.9);
        ctx.restore();
      }
      break;
    }

    case 'shockwave-pulse': {
      const cx = width * 0.5;
      const cy = height * 0.5;
      const maxR = Math.hypot(width, height) * 0.58 * config.objectSize;
      const waves = 4;
      for (let w = 0; w < waves; w++) {
        const prog = ((t * 0.42 * config.intensity + w / waves) % 1 + 1) % 1;
        const r = prog * maxR;
        const alpha = (1 - prog) * 0.68 * config.intensity;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = hexToRgba(w % 2 === 0 ? baseColor : '#38bdf8', alpha);
        ctx.lineWidth = (4 - prog * 2.5) * config.objectSize * scaleFactor;
        ctx.stroke();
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
