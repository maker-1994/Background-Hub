import type { CanvasElement, DesignProject } from '../types/studio';

export type ShareLinkMode = 'stage' | 'edit';

const MAX_INLINE_DATA_URL_LENGTH = 48_000;
const MAX_DECODED_BYTES = 300_000;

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

export async function encodeDesignSharePayload(project: DesignProject): Promise<{
  encoded: string;
  strippedLocalAssets: number;
}> {
  let strippedLocalAssets = 0;

  const clone: DesignProject = JSON.parse(JSON.stringify(project));
  delete clone.driveFileId;

  // Strip local-only background references and oversized inline data URLs
  if (clone.background.imageLocalId) {
    delete clone.background.imageLocalId;
    if (!clone.background.imageUrl || clone.background.imageUrl.startsWith('blob:')) {
      strippedLocalAssets += 1;
      delete clone.background.imageUrl;
      if (clone.background.type === 'image') {
        clone.background.type = 'gradient';
      }
    }
  }
  if (clone.background.imageDriveId) {
    delete clone.background.imageDriveId;
    if (!clone.background.imageUrl) {
      strippedLocalAssets += 1;
      if (clone.background.type === 'image') {
        clone.background.type = 'gradient';
      }
    }
  }
  if (
    clone.background.imageUrl &&
    (clone.background.imageUrl.startsWith('blob:') ||
      (clone.background.imageUrl.startsWith('data:') &&
        clone.background.imageUrl.length > MAX_INLINE_DATA_URL_LENGTH))
  ) {
    strippedLocalAssets += 1;
    delete clone.background.imageUrl;
    if (clone.background.type === 'image') {
      clone.background.type = 'gradient';
    }
  }

  // Strip local-only element image blobs / oversized data URLs
  clone.elements = clone.elements
    .map((el) => {
      const next: CanvasElement = { ...el };
      delete next.localId;
      delete next.driveId;
      if (next.type === 'image') {
        const src = next.src || '';
        const isBlob = src.startsWith('blob:');
        const isHugeData = src.startsWith('data:') && src.length > MAX_INLINE_DATA_URL_LENGTH;
        if (!src || isBlob || isHugeData || !isSafeAssetUrl(src)) {
          strippedLocalAssets += 1;
          return null;
        }
      }
      return next;
    })
    .filter((el): el is CanvasElement => el !== null);

  const json = JSON.stringify(clone);
  const { prefix, data } = await compressUtf8(json);
  return {
    encoded: `${prefix}${data}`,
    strippedLocalAssets,
  };
}

export async function decodeDesignSharePayload(encoded: string): Promise<DesignProject | null> {
  try {
    const json = await decompressUtf8(encoded.trim());
    if (!json) return null;
    const raw = JSON.parse(json) as Partial<DesignProject>;
    if (!raw || typeof raw !== 'object' || !raw.background || !Array.isArray(raw.elements)) {
      return null;
    }

    const bg = raw.background;
    const safeBgImageUrl = isSafeAssetUrl(bg.imageUrl) ? bg.imageUrl : undefined;
    const safeElements: CanvasElement[] = raw.elements
      .slice(0, 120)
      .filter((el): el is CanvasElement => Boolean(el && typeof el === 'object' && el.type))
      .map((el, idx) => ({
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
        localId: undefined,
        driveId: undefined,
      }))
      .filter((el) => el.type !== 'image' || Boolean(el.src));

    const safeProject: DesignProject = {
      id: `shared_${Date.now()}`,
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
          bg.type === 'image' && !safeBgImageUrl
            ? 'gradient'
            : bg.type === 'solid' || bg.type === 'gradient' || bg.type === 'image'
            ? bg.type
            : 'gradient',
        solidColor: typeof bg.solidColor === 'string' ? bg.solidColor : '#0f172a',
        gradientType: bg.gradientType === 'radial' ? 'radial' : 'linear',
        gradientAngle: clampNum(bg.gradientAngle, 0, 360, 135),
        gradientStops: Array.isArray(bg.gradientStops) && bg.gradientStops.length >= 2
          ? [
              String(bg.gradientStops[0]),
              String(bg.gradientStops[1]),
              bg.gradientStops[2] ? String(bg.gradientStops[2]) : undefined,
            ]
          : ['#0f172a', '#1e293b'],
        imageUrl: safeBgImageUrl,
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
      createdAt:
        typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    return safeProject;
  } catch {
    return null;
  }
}

export async function buildDesignShareUrl(
  project: DesignProject,
  mode: ShareLinkMode = 'stage'
): Promise<{
  url: string;
  strippedLocalAssets: number;
  charLength: number;
}> {
  const { encoded, strippedLocalAssets } = await encodeDesignSharePayload(project);
  const base = `${window.location.origin}${window.location.pathname}`;
  const url = `${base}#share=${mode}:${encoded}`;
  return {
    url,
    strippedLocalAssets,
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
