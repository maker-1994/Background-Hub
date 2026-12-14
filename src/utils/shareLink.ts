import JSZip from 'jszip';
import { saveBlobToIndexedDb } from '../services/localMediaDb';
import type { CanvasElement, DesignProject } from '../types/studio';

export type ShareLinkMode = 'stage' | 'edit';
export type ShareQualityPreset = 'compact' | 'sharp';

export type MediaBlobResolver = (opts: {
  localId?: string;
}) => Promise<Blob | null>;

const MAX_DECODED_BYTES = 12_000_000; // 12 MB safety cap for shared links
const MAX_PACKAGE_BYTES = 120_000_000; // 120 MB safety cap for .estd ZIP packages
const MAX_PACKAGE_ASSETS = 80;

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function compressUtf8(text: string): Promise<{ prefix: 'z' | 'u'; data: string }> {
  const rawBytes = new TextEncoder().encode(text);
  if (typeof CompressionStream !== 'undefined') {
    try {
      const stream = new Blob([rawBytes])
        .stream()
        .pipeThrough(new CompressionStream('deflate-raw'));
      const buf = await new Response(stream).arrayBuffer();
      const compressed = new Uint8Array(buf);
      if (compressed.length < rawBytes.length) {
        return { prefix: 'z', data: bytesToBase64Url(compressed) };
      }
    } catch {
      // Fall back to uncompressed base64url
    }
  }
  return { prefix: 'u', data: bytesToBase64Url(rawBytes) };
}

async function decompressUtf8(payload: string): Promise<string | null> {
  if (!payload || payload.length < 3) return null;
  const prefix = payload[0];
  const body = payload.slice(1);

  if (prefix === 'z') {
    if (typeof DecompressionStream === 'undefined') return null;
    const compressed = base64UrlToBytes(body);
    const stream = new Blob([new Uint8Array(compressed)])
      .stream()
      .pipeThrough(new DecompressionStream('deflate-raw'));
    const buf = await new Response(stream).arrayBuffer();
    if (buf.byteLength > MAX_DECODED_BYTES) return null;
    return new TextDecoder().decode(buf);
  }

  if (prefix === 'u') {
    const raw = base64UrlToBytes(body);
    if (raw.byteLength > MAX_DECODED_BYTES) return null;
    return new TextDecoder().decode(raw);
  }

  return null;
}

function isSafeAssetUrl(url?: string): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/src/assets/')) return true;
  if (trimmed.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Gagal membaca blob'));
    };
    reader.onerror = () => reject(reader.error || new Error('Gagal membaca blob'));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob | null> {
  try {
    if (!dataUrl.startsWith('data:image/')) return null;
    const res = await fetch(dataUrl);
    return await res.blob();
  } catch {
    return null;
  }
}

function loadImageFromBlob(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Gagal memuat gambar'));
    };
    img.src = url;
  });
}

function extFromMime(mime: string): string {
  const m = mime.toLowerCase();
  if (m.includes('png')) return 'png';
  if (m.includes('webp')) return 'webp';
  if (m.includes('svg')) return 'svg';
  if (m.includes('gif')) return 'gif';
  return 'jpg';
}

function mimeFromExt(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.gif')) return 'image/gif';
  return 'image/jpeg';
}

/**
 * Compresses an image Blob to a compact data:image/* URL via offscreen canvas.
 * Preserves alpha transparency for SVG, PNG, WebP, and logos.
 */
async function compressImageBlobToDataUrl(
  blob: Blob,
  opts: { maxDim: number; quality: number; preserveAlpha: boolean }
): Promise<string> {
  const mime = (blob.type || '').toLowerCase();

  // Keep tiny SVG / already-tiny images intact
  if (mime === 'image/svg+xml' && blob.size <= 35_000) {
    return blobToDataUrl(blob);
  }
  if (blob.size <= 16_000 && mime.startsWith('image/')) {
    return blobToDataUrl(blob);
  }

  try {
    const img = await loadImageFromBlob(blob);
    const natW = img.naturalWidth || img.width || 1;
    const natH = img.naturalHeight || img.height || 1;
    const scale = Math.min(1, opts.maxDim / Math.max(natW, natH));
    const targetW = Math.max(1, Math.round(natW * scale));
    const targetH = Math.max(1, Math.round(natH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return blobToDataUrl(blob);

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    if (!opts.preserveAlpha) {
      ctx.fillStyle = '#0d1117';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    // WebP supports alpha AND much smaller files than PNG/JPEG
    const webpUrl = canvas.toDataURL('image/webp', opts.quality);
    if (webpUrl.startsWith('data:image/webp')) {
      return webpUrl;
    }

    if (opts.preserveAlpha) {
      return canvas.toDataURL('image/png');
    }
    return canvas.toDataURL('image/jpeg', opts.quality);
  } catch {
    return blobToDataUrl(blob);
  }
}

async function resolveAssetToBlob(
  opts: { url?: string; localId?: string },
  resolveMediaBlob?: MediaBlobResolver
): Promise<Blob | null> {
  if (opts.localId && resolveMediaBlob) {
    try {
      const blob = await resolveMediaBlob({
        localId: opts.localId,
      });
      if (blob) return blob;
    } catch {
      // continue to URL fallback
    }
  }

  if (opts.url) {
    if (opts.url.startsWith('data:image/')) {
      return dataUrlToBlob(opts.url);
    }
    if (opts.url.startsWith('blob:')) {
      try {
        const res = await fetch(opts.url);
        if (res.ok) return await res.blob();
      } catch {
        return null;
      }
    }
  }

  return null;
}

export async function encodeDesignSharePayload(
  project: DesignProject,
  options?: {
    resolveMediaBlob?: MediaBlobResolver;
    qualityPreset?: ShareQualityPreset;
  }
): Promise<{
  encoded: string;
  embeddedAssetCount: number;
  failedAssetCount: number;
  hasLocalAssets: boolean;
}> {
  const preset = options?.qualityPreset || 'compact';
  const resolver = options?.resolveMediaBlob;

  const bgMaxDim = preset === 'sharp' ? 1280 : 720;
  const bgQuality = preset === 'sharp' ? 0.78 : 0.56;
  const elMaxDim = preset === 'sharp' ? 640 : 340;
  const elQuality = preset === 'sharp' ? 0.82 : 0.64;

  let embeddedAssetCount = 0;
  let failedAssetCount = 0;
  let hasLocalAssets = false;

  const clone: DesignProject = JSON.parse(JSON.stringify(project));

  // 1. Background custom image (local IndexedDB, blob:, or data:image/)
  const bgNeedsInline = Boolean(
    clone.background.imageLocalId ||
      clone.background.imageUrl?.startsWith('blob:') ||
      clone.background.imageUrl?.startsWith('data:image/')
  );

  if (bgNeedsInline) {
    hasLocalAssets = true;
    const blob = await resolveAssetToBlob(
      {
        localId: clone.background.imageLocalId,
        url: clone.background.imageUrl,
      },
      resolver
    );
    delete clone.background.imageLocalId;

    if (blob) {
      const mime = (blob.type || '').toLowerCase();
      const preserveAlpha = mime.includes('png') || mime.includes('svg') || mime.includes('webp');
      clone.background.imageUrl = await compressImageBlobToDataUrl(blob, {
        maxDim: bgMaxDim,
        quality: bgQuality,
        preserveAlpha,
      });
      embeddedAssetCount += 1;
    } else if (!isSafeAssetUrl(clone.background.imageUrl)) {
      failedAssetCount += 1;
      delete clone.background.imageUrl;
      if (clone.background.type === 'image') {
        clone.background.type = 'gradient';
      }
    }
  } else {
    delete clone.background.imageLocalId;
  }

  // 2. All uploaded image / logo / photo elements
  const nextElements: CanvasElement[] = [];
  for (const el of clone.elements) {
    const next: CanvasElement = { ...el };
    if (next.type === 'image') {
      const needsInline = Boolean(
        next.localId ||
          next.src?.startsWith('blob:') ||
          next.src?.startsWith('data:image/')
      );

      if (needsInline) {
        hasLocalAssets = true;
        const blob = await resolveAssetToBlob(
          {
            localId: next.localId,
            url: next.src,
          },
          resolver
        );
        delete next.localId;

        if (blob) {
          const mime = (blob.type || '').toLowerCase();
          // Preserve alpha for logos, PNG, WebP, SVG
          const preserveAlpha =
            mime.includes('png') ||
            mime.includes('svg') ||
            mime.includes('webp') ||
            next.name.toLowerCase().includes('logo');
          next.src = await compressImageBlobToDataUrl(blob, {
            maxDim: elMaxDim,
            quality: elQuality,
            preserveAlpha,
          });
          embeddedAssetCount += 1;
          nextElements.push(next);
        } else if (isSafeAssetUrl(next.src)) {
          nextElements.push(next);
        } else {
          failedAssetCount += 1;
        }
      } else {
        delete next.localId;
        if (isSafeAssetUrl(next.src)) {
          nextElements.push(next);
        } else {
          failedAssetCount += 1;
        }
      }
    } else {
      delete next.localId;
      nextElements.push(next);
    }
  }
  clone.elements = nextElements;

  const json = JSON.stringify(clone);
  const { prefix, data } = await compressUtf8(json);
  return {
    encoded: `${prefix}${data}`,
    embeddedAssetCount,
    failedAssetCount,
    hasLocalAssets,
  };
}

export function sanitizeSharedProject(raw: Partial<DesignProject>): DesignProject | null {
  if (!raw || typeof raw !== 'object' || !raw.background || !Array.isArray(raw.elements)) {
    return null;
  }

  const bg = raw.background;
  const safeBgImageUrl = isSafeAssetUrl(bg.imageUrl) ? bg.imageUrl : undefined;
  const safeBgLocalId =
    typeof bg.imageLocalId === 'string' && bg.imageLocalId.trim() ? bg.imageLocalId : undefined;

  const safeElements: CanvasElement[] = raw.elements
    .slice(0, 120)
    .filter((el): el is CanvasElement => Boolean(el && typeof el === 'object' && el.type))
    .map((el, idx) => {
      const safeLocalId =
        typeof el.localId === 'string' && el.localId.trim() ? el.localId : undefined;
      return {
        ...el,
        id: typeof el.id === 'string' ? el.id : `el_shared_${idx}`,
        name: typeof el.name === 'string' ? el.name.slice(0, 120) : `Elemen ${idx + 1}`,
        x: clampNum(el.x, -50, 150, 10),
        y: clampNum(el.y, -50, 150, 10),
        width: clampNum(el.width, 1, 200, 30),
        height: clampNum(el.height, 1, 200, 15),
        rotation: clampNum(el.rotation, -360, 360, 0),
        opacity: clampNum(el.opacity, 0, 1, 1),
        zIndex: clampNum(el.zIndex, 0, 500, idx + 1),
        src: el.type === 'image' && isSafeAssetUrl(el.src) ? el.src : undefined,
        localId: el.type === 'image' ? safeLocalId : undefined,
        textEffect: el.type === 'text' ? el.textEffect : undefined,
        textEffectColor:
          el.type === 'text' && typeof el.textEffectColor === 'string'
            ? el.textEffectColor
            : undefined,
        textEffectIntensity:
          el.type === 'text' && el.textEffectIntensity !== undefined
            ? clampNum(el.textEffectIntensity, 0.3, 2, 1)
            : undefined,
        textAnimation: el.type === 'text' ? el.textAnimation : undefined,
        textAnimationSpeed:
          el.type === 'text' && el.textAnimationSpeed !== undefined
            ? clampNum(el.textAnimationSpeed, 0.4, 2.5, 1)
            : undefined,
        textAnimationDelay:
          el.type === 'text' && el.textAnimationDelay !== undefined
            ? clampNum(el.textAnimationDelay, 0, 5, 0)
            : undefined,
        textAnimationLoop:
          el.type === 'text' && el.textAnimationLoop !== undefined
            ? Boolean(el.textAnimationLoop)
            : undefined,
        lineHeight:
          el.type === 'text' && el.lineHeight !== undefined
            ? clampNum(el.lineHeight, 0.9, 2.2, 1.2)
            : undefined,
        textTransform:
          el.type === 'text' &&
          (el.textTransform === 'none' ||
            el.textTransform === 'uppercase' ||
            el.textTransform === 'capitalize')
            ? el.textTransform
            : undefined,
      };
    })
    .filter((el) => el.type !== 'image' || Boolean(el.src) || Boolean(el.localId));

  return {
    id: `shared_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    name:
      typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim().slice(0, 120)
        : 'Desain Bersama',
    category: raw.category || 'Acara Formal',
    subCategory:
      typeof raw.subCategory === 'string' ? raw.subCategory.slice(0, 80) : 'Seminar nasional',
    aspectRatio: raw.aspectRatio || '16:9',
    width: clampNum(raw.width, 320, 3840, 1920),
    height: clampNum(raw.height, 320, 3840, 1080),
    background: {
      type:
        bg.type === 'image' && !safeBgImageUrl && !safeBgLocalId
          ? 'gradient'
          : bg.type === 'solid' || bg.type === 'gradient' || bg.type === 'image'
          ? bg.type
          : 'gradient',
      solidColor: typeof bg.solidColor === 'string' ? bg.solidColor : '#0f172a',
      gradientType: bg.gradientType === 'radial' ? 'radial' : 'linear',
      gradientAngle: clampNum(bg.gradientAngle, 0, 360, 135),
      gradientStops:
        Array.isArray(bg.gradientStops) && bg.gradientStops.length >= 2
          ? [
              String(bg.gradientStops[0]),
              String(bg.gradientStops[1]),
              bg.gradientStops[2] ? String(bg.gradientStops[2]) : undefined,
            ]
          : ['#0f172a', '#1e293b'],
      imageUrl: safeBgImageUrl,
      imageLocalId: safeBgLocalId,
      imageOpacity: clampNum(bg.imageOpacity, 0, 1, 1),
      overlayColor: typeof bg.overlayColor === 'string' ? bg.overlayColor : '#000000',
      overlayOpacity: clampNum(bg.overlayOpacity, 0, 1, 0.2),
    },
    elements: safeElements,
    animation: raw.animation
      ? {
          ...raw.animation,
          enabled: Boolean(raw.animation.enabled),
          type: raw.animation.type || 'floating-particles',
          speed: clampNum(raw.animation.speed, 0.2, 3, 1),
          intensity: clampNum(raw.animation.intensity, 0.1, 1, 0.7),
          direction: raw.animation.direction || 'up',
          objectSize: clampNum(raw.animation.objectSize, 0.5, 2.5, 1),
          particleCount: clampNum(raw.animation.particleCount, 10, 200, 40),
          opacity: clampNum(raw.animation.opacity, 0.1, 1, 0.7),
          duration: clampNum(raw.animation.duration, 1, 120, 12),
          playing: raw.animation.playing !== false,
          loop: raw.animation.loop !== false,
          accentColor:
            typeof raw.animation.accentColor === 'string'
              ? raw.animation.accentColor
              : '#818cf8',
        }
      : {
          enabled: false,
          type: 'floating-particles',
          speed: 1,
          intensity: 0.7,
          direction: 'up',
          objectSize: 1,
          particleCount: 40,
          opacity: 0.7,
          duration: 12,
          loop: true,
          playing: true,
          accentColor: '#818cf8',
        },
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

export async function decodeDesignSharePayload(encoded: string): Promise<DesignProject | null> {
  try {
    const json = await decompressUtf8(encoded.trim());
    if (!json) return null;
    const raw = JSON.parse(json) as Partial<DesignProject>;
    // Shared URL links never reference receiver's local IndexedDB IDs
    if (raw.background) {
      delete raw.background.imageLocalId;
    }
    if (Array.isArray(raw.elements)) {
      raw.elements.forEach((el) => {
        if (el && typeof el === 'object') delete el.localId;
      });
    }
    return sanitizeSharedProject(raw);
  } catch {
    return null;
  }
}

/**
 * Moves inline data:image/* strings into IndexedDB so localStorage stays small & never overflows
 * when importing a shared link with many embedded photos/logos.
 */
export async function persistInlineImagesToIndexedDb(
  project: DesignProject
): Promise<DesignProject> {
  const clone: DesignProject = JSON.parse(JSON.stringify(project));

  if (clone.background.imageUrl?.startsWith('data:image/')) {
    const blob = await dataUrlToBlob(clone.background.imageUrl);
    if (blob) {
      const localId = `shared_bg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await saveBlobToIndexedDb(localId, blob);
      clone.background.imageLocalId = localId;
      delete clone.background.imageUrl;
    }
  }

  for (let i = 0; i < clone.elements.length; i++) {
    const el = clone.elements[i];
    if (el.type === 'image' && el.src?.startsWith('data:image/')) {
      const blob = await dataUrlToBlob(el.src);
      if (blob) {
        const localId = `shared_el_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`;
        await saveBlobToIndexedDb(localId, blob);
        el.localId = localId;
        delete el.src;
      }
    }
  }

  return clone;
}

export async function buildDesignShareUrl(
  project: DesignProject,
  mode: ShareLinkMode = 'stage',
  options?: {
    resolveMediaBlob?: MediaBlobResolver;
    qualityPreset?: ShareQualityPreset;
  }
): Promise<{
  url: string;
  embeddedAssetCount: number;
  failedAssetCount: number;
  hasLocalAssets: boolean;
  charLength: number;
}> {
  const { encoded, embeddedAssetCount, failedAssetCount, hasLocalAssets } =
    await encodeDesignSharePayload(project, options);
  const base = `${window.location.origin}${window.location.pathname}`;
  const url = `${base}#share=${mode}:${encoded}`;
  return {
    url,
    embeddedAssetCount,
    failedAssetCount,
    hasLocalAssets,
    charLength: url.length,
  };
}

export function parseShareHash(hash: string): { mode: ShareLinkMode; payload: string } | null {
  if (!hash || !hash.startsWith('#share=')) return null;
  const raw = hash.slice('#share='.length);
  const colonIdx = raw.indexOf(':');
  if (colonIdx === -1) return null;
  const mode = raw.slice(0, colonIdx);
  const payload = raw.slice(colonIdx + 1);
  if ((mode !== 'stage' && mode !== 'edit') || !payload) return null;
  return { mode, payload };
}

/**
 * Exports a complete Full HD portable package (.estd ZIP) containing design.json
 * plus ALL original uncompressed uploaded photos, background images, and logos.
 */
export async function exportDesignPackageBlob(
  project: DesignProject,
  resolveMediaBlob?: MediaBlobResolver
): Promise<{ blob: Blob; fileName: string; assetCount: number }> {
  const zip = new JSZip();
  const assetsFolder = zip.folder('assets')!;
  const clone: DesignProject = JSON.parse(JSON.stringify(project));

  const assetMap: Record<string, string> = {};
  let assetCount = 0;

  // Bundle background custom image at original resolution
  const bgBlob = await resolveAssetToBlob(
    {
      localId: clone.background.imageLocalId,
      url: clone.background.imageUrl,
    },
    resolveMediaBlob
  );
  delete clone.background.imageLocalId;

  if (bgBlob) {
    const ext = extFromMime(bgBlob.type || 'image/jpeg');
    const relPath = `assets/background.${ext}`;
    assetsFolder.file(`background.${ext}`, bgBlob);
    assetMap['__background__'] = relPath;
    delete clone.background.imageUrl;
    assetCount += 1;
  }

  // Bundle all element images / logos at original resolution
  for (let i = 0; i < clone.elements.length; i++) {
    const el = clone.elements[i];
    if (el.type === 'image') {
      const elBlob = await resolveAssetToBlob(
        {
          localId: el.localId,
          url: el.src,
        },
        resolveMediaBlob
      );
      delete el.localId;

      if (elBlob) {
        const ext = extFromMime(elBlob.type || 'image/png');
        const fname = `el_${i}_${el.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 18)}.${ext}`;
        assetsFolder.file(fname, elBlob);
        assetMap[el.id] = `assets/${fname}`;
        delete el.src;
        assetCount += 1;
      }
    } else {
      delete el.localId;
    }
  }

  zip.file(
    'manifest.json',
    JSON.stringify(
      {
        app: 'EVENT STUDIO',
        format: 'estd-v1',
        createdAt: new Date().toISOString(),
        projectName: clone.name,
        assetCount,
        assetMap,
      },
      null,
      2
    )
  );
  zip.file('design.json', JSON.stringify(clone, null, 2));

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const slug =
    clone.name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'desain-acara';

  return {
    blob,
    fileName: `${slug}.estd`,
    assetCount,
  };
}

/**
 * Imports a portable .estd / .zip design package, restoring all original images & logos
 * into the receiving device's local IndexedDB.
 */
export async function importDesignPackageFile(
  file: File
): Promise<{ project: DesignProject; restoredAssetCount: number } | null> {
  if (file.size > MAX_PACKAGE_BYTES) {
    throw new Error('Ukuran paket melebihi batas 120 MB.');
  }

  const zip = await JSZip.loadAsync(file);
  const designEntry = zip.file('design.json');
  if (!designEntry) {
    throw new Error('File paket tidak valid (design.json tidak ditemukan).');
  }

  const designText = await designEntry.async('string');
  const rawDesign = JSON.parse(designText) as Partial<DesignProject>;

  let assetMap: Record<string, string> = {};
  const manifestEntry = zip.file('manifest.json');
  if (manifestEntry) {
    try {
      const manifest = JSON.parse(await manifestEntry.async('string')) as {
        assetMap?: Record<string, string>;
      };
      if (manifest.assetMap && typeof manifest.assetMap === 'object') {
        assetMap = manifest.assetMap;
      }
    } catch {
      assetMap = {};
    }
  }

  let restoredAssetCount = 0;

  // Restore background blob into IndexedDB
  const bgPath = assetMap['__background__'];
  if (bgPath && bgPath.startsWith('assets/') && !bgPath.includes('..')) {
    const bgZip = zip.file(bgPath);
    if (bgZip && rawDesign.background) {
      const rawBuf = await bgZip.async('arraybuffer');
      const blob = new Blob([rawBuf], { type: mimeFromExt(bgPath) });
      const localId = `pkg_bg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      await saveBlobToIndexedDb(localId, blob);
      rawDesign.background.imageLocalId = localId;
      delete rawDesign.background.imageUrl;
      restoredAssetCount += 1;
    }
  }

  // Restore element blobs into IndexedDB
  if (Array.isArray(rawDesign.elements)) {
    for (let i = 0; i < rawDesign.elements.length; i++) {
      if (restoredAssetCount >= MAX_PACKAGE_ASSETS) break;
      const el = rawDesign.elements[i];
      if (!el || el.type !== 'image') continue;
      const relPath = assetMap[el.id];
      if (!relPath || !relPath.startsWith('assets/') || relPath.includes('..')) continue;
      const assetZip = zip.file(relPath);
      if (!assetZip) continue;
      const rawBuf = await assetZip.async('arraybuffer');
      const blob = new Blob([rawBuf], { type: mimeFromExt(relPath) });
      const localId = `pkg_el_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`;
      await saveBlobToIndexedDb(localId, blob);
      el.localId = localId;
      delete el.src;
      restoredAssetCount += 1;
    }
  }

  const sanitized = sanitizeSharedProject(rawDesign);
  if (!sanitized) return null;

  // Also persist any remaining inline data:image/ URLs into IndexedDB
  const persisted = await persistInlineImagesToIndexedDb(sanitized);
  return { project: persisted, restoredAssetCount };
}
