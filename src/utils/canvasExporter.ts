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
  resolveSrc: (opts: { url?: string; driveId?: string; localId?: string }) => Promise<string | null>
): Promise<Map<string, HTMLImageElement>> {
  const imageMap = new Map<string, HTMLImageElement>();

  if (project.background.type === 'image') {
    const bgSrc = await resolveSrc({
      url: project.background.imageUrl,
      driveId: project.background.imageDriveId,
      localId: project.background.imageLocalId,
    });
    if (bgSrc) {
      const img = await loadImage(bgSrc);
      if (img) imageMap.set('__bg__', img);
    }
  }

  for (const el of project.elements) {
    if (el.type === 'image') {
      const src = await resolveSrc({ url: el.src, driveId: el.driveId, localId: el.localId });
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
  images: Map<string, HTMLImageElement>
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
    ctx.font = `${fontWeight} ${fontSize}px "${fontFamily}", sans-serif`;
    if ('letterSpacing' in ctx) {
      (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${(el.letterSpacing || 0) * scale}px`;
    }
    ctx.fillStyle = el.color || '#f8fafc';
    ctx.textBaseline = 'middle';

    if (el.textShadow) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 14 * scale;
      ctx.shadowOffsetY = 3 * scale;
    }

    const align = el.textAlign || 'center';
    ctx.textAlign = align;
    const textX = align === 'left' ? -w / 2 : align === 'right' ? w / 2 : 0;

    const paragraphs = (el.text || '').split('\n');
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

    const lineHeight = fontSize * 1.22;
    const totalH = lines.length * lineHeight;
    const startY = -totalH / 2 + lineHeight / 2;
    for (let i = 0; i < lines.length; i++) {
      if (lines[i]) {
        ctx.fillText(lines[i], textX, startY + i * lineHeight, w);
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
    renderElement(ctx, el, width, height, project.width || 1920, images);
  }
}

export async function exportProjectAsImage(
  project: DesignProject,
  format: 'png' | 'jpeg',
  resolveSrc: (opts: { url?: string; driveId?: string; localId?: string }) => Promise<string | null>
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
  resolveSrc: (opts: { url?: string; driveId?: string; localId?: string }) => Promise<string | null>,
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
