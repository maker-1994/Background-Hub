import { buildOrnamentSvgDataUrl } from '../data/ornaments';
import { createParticlePool, drawAnimationFrame } from '../components/AnimationCanvas';
import type { CanvasElement, DesignProject } from '../types/studio';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRegularPolygon(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  sides: number,
  startAngle = -Math.PI / 2
) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const angle = startAngle + (i * Math.PI * 2) / sides;
    const x = cx + rx * Math.cos(angle);
    const y = cy + ry * Math.sin(angle);
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, outerR: number, innerR: number, points = 5) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

async function prepareProjectImages(
  project: DesignProject,
  resolveSrc: (opts: { url?: string; localId?: string }) => Promise<string | null>
): Promise<Map<string, HTMLImageElement>> {
  const imageMap = new Map<string, HTMLImageElement>();

  if (project.background.type === 'image') {
    const bgSrc = await resolveSrc({
      url: project.background.imageUrl,
      localId: project.background.imageLocalId,
    });
    if (bgSrc) {
      const img = await loadImage(bgSrc);
      if (img) imageMap.set('__bg__', img);
    }
  }

  for (const el of project.elements) {
    if (el.type === 'image') {
      const src = await resolveSrc({ url: el.src, localId: el.localId });
      if (src) {
        const img = await loadImage(src);
        if (img) imageMap.set(el.id, img);
      }
    } else if (el.type === 'ornament' && el.ornamentId) {
      const dataUrl = buildOrnamentSvgDataUrl(el.ornamentId, el.accentColor || '#818cf8');
      const img = await loadImage(dataUrl);
      if (img) imageMap.set(el.id, img);
    }
  }

  return imageMap;
}

function renderElement(
  ctx: CanvasRenderingContext2D,
  el: CanvasElement,
  canvasW: number,
  canvasH: number,
  refWidth: number,
  images: Map<string, HTMLImageElement>,
  animTimeSec: number
) {
  const x = (el.x / 100) * canvasW;
  const y = (el.y / 100) * canvasH;
  const w = (el.width / 100) * canvasW;
  const h = (el.height / 100) * canvasH;
  const cx = x + w / 2;
  const cy = y + h / 2;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity));
  ctx.translate(cx, cy);
  ctx.rotate((el.rotation * Math.PI) / 180);

  if (el.type === 'text') {
    const scale = canvasW / (refWidth || 1920);
    const fontSize = Math.max(10, (el.fontSize || 48) * scale);
    const fontFamily = el.fontFamily || 'Plus Jakarta Sans';
    const fontWeight = el.fontWeight || '600';
    const eff = el.textEffect || 'none';
    const effColor = el.textEffectColor || '#38bdf8';
    const effInt = el.textEffectIntensity ?? 1;
    const animType = el.textAnimation || 'none';
    const animSpeed = Math.max(0.4, Math.min(2.5, el.textAnimationSpeed ?? 1));
    const animDelay = Math.max(0, Math.min(5, el.textAnimationDelay ?? 0));
    const tLocal = Math.max(0, animTimeSec - animDelay) * animSpeed;

    // Apply time-driven text motion transform
    let extraOpacity = 1;
    let extraOffsetX = 0;
    let extraOffsetY = 0;
    let extraScale = 1;
    let extraRot = 0;
    let revealRatio = 1;
    let extraLetterSpacing = 0;

    if (animType === 'fade-up') {
      const p = Math.min(1, tLocal / 1.1);
      extraOpacity = p;
      extraOffsetY = (1 - p) * h * 0.14;
    } else if (animType === 'fade-down') {
      const p = Math.min(1, tLocal / 1.1);
      extraOpacity = p;
      extraOffsetY = -(1 - p) * h * 0.14;
    } else if (animType === 'zoom-in') {
      const p = Math.min(1, tLocal / 1.1);
      extraOpacity = p;
      extraScale = 0.84 + 0.16 * p;
    } else if (animType === 'float') {
      extraOffsetY = -Math.sin(tLocal * 2.2) * h * 0.04;
    } else if (animType === 'pulse-glow') {
      extraScale = 1 + 0.025 * Math.sin(tLocal * 2.2);
    } else if (animType === 'wave-drift') {
      extraOffsetX = Math.sin(tLocal * 2.0) * w * 0.012;
      extraOffsetY = Math.cos(tLocal * 2.0) * h * 0.03;
      extraRot = Math.sin(tLocal * 2.0) * 0.01;
    } else if (animType === 'typewriter') {
      revealRatio = Math.min(1, tLocal / 1.1);
    } else if (animType === 'bounce-soft') {
      extraOffsetY = -Math.abs(Math.sin(tLocal * 2.6)) * h * 0.06;
    } else if (animType === 'tracking-expand') {
      const p = Math.min(1, tLocal / 1.1);
      extraOpacity = p;
      extraLetterSpacing = (1 - p) * -4 * scale;
    } else if (animType === 'slide-left') {
      const p = Math.min(1, tLocal / 1.1);
      extraOpacity = p;
      extraOffsetX = (1 - p) * w * 0.14;
    } else if (animType === 'slide-right') {
      const p = Math.min(1, tLocal / 1.1);
      extraOpacity = p;
      extraOffsetX = -(1 - p) * w * 0.14;
    } else if (animType === 'swing-tilt') {
      extraRot = Math.sin(tLocal * 2.2) * 0.026;
    }

    ctx.globalAlpha *= extraOpacity;
    ctx.translate(extraOffsetX, extraOffsetY);
    ctx.rotate(extraRot);
    ctx.scale(extraScale, extraScale);

    ctx.font = `${fontWeight} ${fontSize}px "${fontFamily}", sans-serif`;
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${(el.letterSpacing || 0) * scale + extraLetterSpacing}px`;
    }
    ctx.textBaseline = 'middle';

    const align = el.textAlign || 'center';
    ctx.textAlign = align;
    const textX = align === 'left' ? -w / 2 : align === 'right' ? w / 2 : 0;

    let rawText = el.text || '';
    if (el.textTransform === 'uppercase') {
      rawText = rawText.toUpperCase();
    } else if (el.textTransform === 'capitalize') {
      rawText = rawText.replace(/\b\p{L}/gu, (ch) => ch.toUpperCase());
    }
    const displayText =
      revealRatio < 1 ? rawText.slice(0, Math.max(1, Math.round(rawText.length * revealRatio))) : rawText;

    const paragraphs = displayText.split('\n');
    const lines: string[] = [];
    for (const para of paragraphs) {
      if (!para.trim()) {
        lines.push('');
        continue;
      }
      const words = para.split(/\s+/);
      let currentLine = '';
      for (const word of words) {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        if (ctx.measureText(testLine).width > w && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = testLine;
        }
      }
      if (currentLine) lines.push(currentLine);
    }

    const lineHeight = fontSize * (el.lineHeight || 1.22);
    const totalH = lines.length * lineHeight;
    const startY = -totalH / 2 + lineHeight / 2;

    // Optional badge backing for glass-badge or solid-badge
    if (eff === 'glass-badge' || eff === 'solid-badge') {
      const maxLineW = Math.min(
        w,
        Math.max(fontSize * 2, ...lines.map((ln) => ctx.measureText(ln).width)) + fontSize * 0.9
      );
      const badgeH = Math.max(lineHeight, totalH + fontSize * 0.45);
      const bx = align === 'left' ? -w / 2 : align === 'right' ? w / 2 - maxLineW : -maxLineW / 2;
      const by = -badgeH / 2;
      ctx.save();
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(bx, by, maxLineW, badgeH, 14 * scale);
      } else {
        ctx.rect(bx, by, maxLineW, badgeH);
      }
      if (eff === 'solid-badge') {
        ctx.fillStyle = effColor;
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.52)';
        ctx.fill();
        ctx.strokeStyle = effColor;
        ctx.lineWidth = Math.max(1, 1.5 * scale);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Build fill style (gradient or solid)
    let fillStyle: string | CanvasGradient = el.color || '#f8fafc';
    if (eff.startsWith('gradient-') || eff === 'metallic') {
      const grad = ctx.createLinearGradient(-w / 2, -totalH / 2, w / 2, totalH / 2);
      if (eff === 'gradient-gold') {
        grad.addColorStop(0, '#fef08a');
        grad.addColorStop(0.45, '#f59e0b');
        grad.addColorStop(1, '#fde047');
      } else if (eff === 'gradient-sunset') {
        grad.addColorStop(0, '#fde047');
        grad.addColorStop(0.5, '#fb7185');
        grad.addColorStop(1, effColor);
      } else if (eff === 'gradient-cyber') {
        grad.addColorStop(0, '#22d3ee');
        grad.addColorStop(0.5, '#818cf8');
        grad.addColorStop(1, effColor);
      } else if (eff === 'gradient-royal') {
        grad.addColorStop(0, '#e0e7ff');
        grad.addColorStop(0.5, '#a5b4fc');
        grad.addColorStop(1, effColor);
      } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.48, '#cbd5e1');
        grad.addColorStop(0.55, '#64748b');
        grad.addColorStop(1, '#e2e8f0');
      }
      fillStyle = grad;
    }

    if (eff === 'neon-glow') {
      ctx.shadowColor = effColor;
      ctx.shadowBlur = 24 * effInt * scale;
      ctx.shadowOffsetY = 0;
    } else if (eff === 'soft-bloom') {
      ctx.shadowColor = effColor;
      ctx.shadowBlur = 28 * effInt * scale;
      ctx.shadowOffsetY = 3 * scale;
    } else if (el.textShadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 14 * scale;
      ctx.shadowOffsetY = 3 * scale;
    }

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;
      const ly = startY + i * lineHeight;

      if (eff === 'shadow-3d') {
        const step = 1.6 * effInt * scale;
        ctx.save();
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = effColor;
        for (let d = 5; d >= 1; d--) {
          ctx.fillText(line, textX + step * d, ly + step * d, w);
        }
        ctx.restore();
      } else if (eff === 'retro-split') {
        const off = 3.2 * effInt * scale;
        ctx.save();
        ctx.shadowColor = 'transparent';
        ctx.fillStyle = '#22d3ee';
        ctx.fillText(line, textX - off, ly - off * 0.4, w);
        ctx.fillStyle = effColor;
        ctx.fillText(line, textX + off, ly + off * 0.4, w);
        ctx.restore();
      }

      ctx.fillStyle = fillStyle;
      ctx.fillText(line, textX, ly, w);

      if (eff === 'outline') {
        ctx.save();
        ctx.shadowColor = 'transparent';
        ctx.strokeStyle = effColor;
        ctx.lineWidth = Math.max(1, 2.4 * effInt * scale);
        ctx.strokeText(line, textX, ly, w);
        ctx.restore();
      }
    }
  } else if (el.type === 'image' || el.type === 'ornament') {
    const img = images.get(el.id);
    if (img) {
      const radius = el.type === 'image' && el.borderRadius ? el.borderRadius * (canvasW / (refWidth || 1920)) : 0;
      if (radius > 0 && typeof ctx.roundRect === 'function') {
        ctx.beginPath();
        ctx.roundRect(-w / 2, -h / 2, w, h, Math.min(radius, Math.min(w, h) / 2));
        ctx.clip();
      }
      if (el.type === 'image' && el.objectFit === 'cover') {
        const imgRatio = img.width / img.height;
        const boxRatio = w / h;
        let sx = 0, sy = 0, sw = img.width, sh = img.height;
        if (imgRatio > boxRatio) {
          sw = img.height * boxRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / boxRatio;
          sy = (img.height - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
      } else {
        const imgRatio = img.width / img.height || 1;
        const boxRatio = w / h || 1;
        let dw = w;
        let dh = h;
        if (imgRatio > boxRatio) {
          dh = w / imgRatio;
        } else {
          dw = h * imgRatio;
        }
        ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
      }
    }
  } else if (el.type === 'shape') {
    const fill = el.fillColor || 'rgba(99, 102, 241, 0.25)';
    const stroke = el.strokeColor || '#818cf8';
    const sw = (el.strokeWidth ?? 2) * (canvasW / 1920);
    ctx.fillStyle = fill;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = sw;

    switch (el.shapeVariant) {
      case 'circle':
        ctx.beginPath();
        ctx.ellipse(0, 0, w / 2, h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        if (sw > 0) ctx.stroke();
        break;
      case 'triangle':
        drawRegularPolygon(ctx, 0, 0, w / 2, h / 2, 3);
        ctx.fill();
        if (sw > 0) ctx.stroke();
        break;
      case 'diamond':
        drawRegularPolygon(ctx, 0, 0, w / 2, h / 2, 4);
        ctx.fill();
        if (sw > 0) ctx.stroke();
        break;
      case 'hexagon':
        drawRegularPolygon(ctx, 0, 0, w / 2, h / 2, 6, 0);
        ctx.fill();
        if (sw > 0) ctx.stroke();
        break;
      case 'star':
        drawStar(ctx, 0, 0, Math.min(w, h) / 2, Math.min(w, h) / 4.2, 5);
        ctx.fill();
        if (sw > 0) ctx.stroke();
        break;
      case 'frame':
        ctx.strokeRect(-w / 2, -h / 2, w, h);
        break;
      case 'rectangle':
      default:
        ctx.fillRect(-w / 2, -h / 2, w, h);
        if (sw > 0) ctx.strokeRect(-w / 2, -h / 2, w, h);
        break;
    }
  } else if (el.type === 'line') {
    const stroke = el.strokeColor || '#818cf8';
    const sw = Math.max(2, (el.strokeWidth ?? 3) * (canvasW / 1920));
    ctx.strokeStyle = stroke;
    ctx.lineWidth = sw;

    if (el.lineVariant === 'dashed') {
      ctx.setLineDash([sw * 4, sw * 2.5]);
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(w / 2, 0);
      ctx.stroke();
    } else if (el.lineVariant === 'double') {
      ctx.beginPath();
      ctx.moveTo(-w / 2, -sw);
      ctx.lineTo(w / 2, -sw);
      ctx.moveTo(-w / 2, sw);
      ctx.lineTo(w / 2, sw);
      ctx.stroke();
    } else if (el.lineVariant === 'gradient') {
      const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(0.5, stroke);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(w / 2, 0);
      ctx.stroke();
    } else if (el.lineVariant === 'brackets') {
      const cap = Math.max(h / 2, sw * 3);
      ctx.beginPath();
      ctx.moveTo(-w / 2, -cap);
      ctx.lineTo(-w / 2, cap);
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(w / 2, 0);
      ctx.moveTo(w / 2, -cap);
      ctx.lineTo(w / 2, cap);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.lineTo(w / 2, 0);
      ctx.stroke();
    }
  }

  ctx.restore();
}

export function renderProjectToContext(
  ctx: CanvasRenderingContext2D,
  project: DesignProject,
  width: number,
  height: number,
  images: Map<string, HTMLImageElement>,
  animTimeSec: number,
  animPool: ReturnType<typeof createParticlePool>
) {
  ctx.clearRect(0, 0, width, height);

  // 1. Background base
  const bg = project.background;
  ctx.fillStyle = bg.solidColor || '#070b14';
  ctx.fillRect(0, 0, width, height);

  if (bg.type === 'gradient') {
    const stops = bg.gradientStops;
    if (bg.gradientType === 'radial') {
      const grad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        0,
        width / 2,
        height / 2,
        Math.max(width, height) * 0.7
      );
      grad.addColorStop(0, stops[0]);
      grad.addColorStop(0.55, stops[1]);
      if (stops[2]) grad.addColorStop(1, stops[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    } else {
      const rad = (((bg.gradientAngle ?? 135) - 90) * Math.PI) / 180;
      const halfDiag = Math.sqrt(width * width + height * height) / 2;
      const x1 = width / 2 - Math.cos(rad) * halfDiag;
      const y1 = height / 2 - Math.sin(rad) * halfDiag;
      const x2 = width / 2 + Math.cos(rad) * halfDiag;
      const y2 = height / 2 + Math.sin(rad) * halfDiag;
      const grad = ctx.createLinearGradient(x1, y1, x2, y2);
      grad.addColorStop(0, stops[0]);
      grad.addColorStop(stops[2] ? 0.5 : 1, stops[1]);
      if (stops[2]) grad.addColorStop(1, stops[2]);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }
  } else if (bg.type === 'image') {
    const bgImg = images.get('__bg__');
    if (bgImg) {
      ctx.save();
      ctx.globalAlpha = bg.imageOpacity ?? 1;
      const imgRatio = bgImg.width / bgImg.height;
      const boxRatio = width / height;
      let sx = 0, sy = 0, sw = bgImg.width, sh = bgImg.height;
      if (imgRatio > boxRatio) {
        sw = bgImg.height * boxRatio;
        sx = (bgImg.width - sw) / 2;
      } else {
        sh = bgImg.width / boxRatio;
        sy = (bgImg.height - sh) / 2;
      }
      ctx.drawImage(bgImg, sx, sy, sw, sh, 0, 0, width, height);
      ctx.restore();
    }
  }

  if (bg.overlayOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = bg.overlayOpacity;
    ctx.fillStyle = bg.overlayColor || '#000000';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // 2. Animation layer
  if (project.animation.enabled && project.animation.type !== 'none') {
    drawAnimationFrame(ctx, width, height, animTimeSec, project.animation, animPool);
  }

  // 3. Sorted Elements
  const sorted = [...project.elements].sort((a, b) => a.zIndex - b.zIndex);
  for (const el of sorted) {
    renderElement(ctx, el, width, height, project.width || 1920, images, animTimeSec);
  }
}

export async function exportProjectAsImage(
  project: DesignProject,
  format: 'png' | 'jpeg',
  resolveSrc: (opts: { url?: string; localId?: string }) => Promise<string | null>
): Promise<{ blob: Blob; filename: string; mimeType: string }> {
  const canvas = document.createElement('canvas');
  canvas.width = project.width || 1920;
  canvas.height = project.height || 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Gagal menginisialisasi kanvas export.');

  const images = await prepareProjectImages(project, resolveSrc);
  const pool = createParticlePool(200, 1280, 720);
  renderProjectToContext(ctx, project, canvas.width, canvas.height, images, 2.5, pool);

  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Gagal menghasilkan file gambar.'))),
      mimeType,
      format === 'jpeg' ? 0.92 : 1.0
    );
  });

  const safeSlug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event-studio';
  const ext = format === 'png' ? 'png' : 'jpg';
  return { blob, filename: `${safeSlug}.${ext}`, mimeType };
}

export async function exportProjectAsVideo(
  project: DesignProject,
  durationSec: number,
  resolveSrc: (opts: { url?: string; localId?: string }) => Promise<string | null>,
  onProgress?: (pct: number) => void
): Promise<{ blob: Blob; filename: string; mimeType: string }> {
  const maxDim = 1280;
  const ratio = (project.width || 1920) / (project.height || 1080);
  const width = ratio >= 1 ? maxDim : Math.round(maxDim * ratio);
  const height = ratio >= 1 ? Math.round(maxDim / ratio) : maxDim;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Gagal menginisialisasi kanvas perekaman video.');

  const images = await prepareProjectImages(project, resolveSrc);
  const pool = createParticlePool(200, 1280, 720);

  const preferredMimes = [
    'video/mp4;codecs=avc1.42E01E',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const selectedMime = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
  const ext = selectedMime.includes('mp4') ? 'mp4' : 'webm';

  const stream = canvas.captureStream(30);
  const recorder = new MediaRecorder(stream, {
    mimeType: selectedMime,
    videoBitsPerSecond: 4_500_000,
  });

  const chunks: Blob[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const totalMs = Math.max(2000, Math.min(20000, durationSec * 1000));

  return new Promise((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Terjadi kesalahan saat merekam video animasi.'));
    recorder.onstop = () => {
      const blob = new Blob(chunks, { type: selectedMime });
      const safeSlug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event-studio';
      resolve({ blob, filename: `${safeSlug}-animasi.${ext}`, mimeType: selectedMime });
    };

    recorder.start(250);
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsedMs = now - startTime;
      const pct = Math.min(100, Math.round((elapsedMs / totalMs) * 100));
      if (onProgress) onProgress(pct);

      renderProjectToContext(ctx, project, width, height, images, elapsedMs / 1000, pool);

      if (elapsedMs < totalMs) {
        requestAnimationFrame(step);
      } else {
        if (onProgress) onProgress(100);
        recorder.stop();
      }
    };

    requestAnimationFrame(step);
  });
}
