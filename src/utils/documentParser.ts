import JSZip from 'jszip';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import type { MaterialKind } from '../types/studio';

export function detectMaterialKind(fileName: string, mimeType = ''): MaterialKind {
  const lower = fileName.toLowerCase();
  const mime = mimeType.toLowerCase();

  if (lower.endsWith('.pdf') || mime === 'application/pdf') return 'pdf';
  if (
    lower.endsWith('.docx') ||
    lower.endsWith('.doc') ||
    lower.endsWith('.rtf') ||
    lower.endsWith('.odt') ||
    mime.includes('wordprocessingml') ||
    mime === 'application/msword'
  ) {
    return 'word';
  }
  if (
    lower.endsWith('.xlsx') ||
    lower.endsWith('.xls') ||
    lower.endsWith('.csv') ||
    lower.endsWith('.ods') ||
    mime.includes('spreadsheetml') ||
    mime === 'application/vnd.ms-excel' ||
    mime === 'text/csv'
  ) {
    return 'excel';
  }
  if (
    lower.endsWith('.pptx') ||
    lower.endsWith('.ppt') ||
    lower.endsWith('.odp') ||
    mime.includes('presentationml') ||
    mime === 'application/vnd.ms-powerpoint'
  ) {
    return 'powerpoint';
  }
  if (
    mime.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(lower)
  ) {
    return 'image';
  }
  if (
    mime.startsWith('text/') ||
    /\.(txt|md|markdown|json|xml|yaml|yml|log)$/i.test(lower)
  ) {
    return 'text';
  }
  return 'other';
}

export function getMaterialKindLabel(kind: MaterialKind): string {
  switch (kind) {
    case 'pdf':
      return 'PDF';
    case 'word':
      return 'Word';
    case 'excel':
      return 'Excel / Tabel';
    case 'powerpoint':
      return 'PowerPoint';
    case 'text':
      return 'Teks / Markdown';
    case 'image':
      return 'Gambar';
    case 'link':
      return 'Tautan Online';
    default:
      return 'Dokumen Lain';
  }
}

export function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function buildMaterialEmbedUrl(rawUrl: string): { embedUrl: string; providerLabel: string } | null {
  if (!isSafeHttpUrl(rawUrl)) return null;
  const trimmed = rawUrl.trim();
  const parsed = new URL(trimmed);
  const host = parsed.hostname.toLowerCase();

  // Google Slides
  const slidesMatch = trimmed.match(/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9_-]+)/);
  if (slidesMatch) {
    return {
      embedUrl: `https://docs.google.com/presentation/d/${slidesMatch[1]}/embed?start=false&loop=false&delayms=5000`,
      providerLabel: 'Google Slides',
    };
  }

  // Google Docs
  const docsMatch = trimmed.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
  if (docsMatch) {
    return {
      embedUrl: `https://docs.google.com/document/d/${docsMatch[1]}/preview`,
      providerLabel: 'Google Docs',
    };
  }

  // Google Sheets
  const sheetsMatch = trimmed.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (sheetsMatch) {
    return {
      embedUrl: `https://docs.google.com/spreadsheets/d/${sheetsMatch[1]}/preview`,
      providerLabel: 'Google Sheets',
    };
  }

  // Google Drive file link
  const driveMatch =
    trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/drive\.google\.com\/open\?id=([a-zA-Z0-9_-]+)/);
  if (driveMatch) {
    return {
      embedUrl: `https://drive.google.com/file/d/${driveMatch[1]}/preview`,
      providerLabel: 'Google Drive',
    };
  }

  // Direct PDF link
  if (/\.pdf(\?.*)?$/i.test(parsed.pathname + parsed.search)) {
    return {
      embedUrl: trimmed,
      providerLabel: 'PDF Online',
    };
  }

  // Direct Office document URL -> Microsoft Office Online viewer
  if (/\.(docx?|xlsx?|pptx?)(\?.*)?$/i.test(parsed.pathname)) {
    return {
      embedUrl: `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(trimmed)}`,
      providerLabel: 'Office Online Viewer',
    };
  }

  // Canva
  if (host.includes('canva.com')) {
    const canvaEmbed = trimmed.includes('?embed') ? trimmed : `${trimmed}${trimmed.includes('?') ? '&' : '?'}embed`;
    return {
      embedUrl: canvaEmbed,
      providerLabel: 'Canva',
    };
  }

  return {
    embedUrl: trimmed,
    providerLabel: host.replace(/^www\./, ''),
  };
}

export interface ParsedSheet {
  name: string;
  rows: string[][];
}

export async function parseSpreadsheetBlob(blob: Blob): Promise<ParsedSheet[]> {
  const buffer = await blob.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  return workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    const rawRows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
    const rows = rawRows
      .slice(0, 500)
      .map((row) =>
        (Array.isArray(row) ? row : [row]).slice(0, 40).map((cell) => {
          if (cell === null || cell === undefined) return '';
          return String(cell);
        })
      );
    return { name, rows };
  });
}

export interface SafeDocNode {
  type: 'element' | 'text';
  tag?: string;
  text?: string;
  src?: string;
  alt?: string;
  children?: SafeDocNode[];
}

const ALLOWED_DOC_TAGS = new Set([
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'ul',
  'ol',
  'li',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'br',
  'hr',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'blockquote',
  'code',
  'pre',
  'sup',
  'sub',
  'img',
]);

function walkDomToSafeNodes(node: Node): SafeDocNode | null {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.textContent || '';
    if (!text) return null;
    return { type: 'text', text };
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();

  if (tag === 'img') {
    const src = el.getAttribute('src') || '';
    if (!src.startsWith('data:image/')) return null;
    return {
      type: 'element',
      tag: 'img',
      src,
      alt: el.getAttribute('alt') || 'Gambar dokumen',
    };
  }

  const children: SafeDocNode[] = [];
  el.childNodes.forEach((child) => {
    const converted = walkDomToSafeNodes(child);
    if (converted) children.push(converted);
  });

  if (!ALLOWED_DOC_TAGS.has(tag)) {
    if (children.length === 0) return null;
    return { type: 'element', tag: 'span', children };
  }

  return { type: 'element', tag, children };
}

export async function parseDocxBlob(blob: Blob): Promise<SafeDocNode[]> {
  const arrayBuffer = await blob.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer });
  const parser = new DOMParser();
  const doc = parser.parseFromString(result.value, 'text/html');
  const nodes: SafeDocNode[] = [];
  doc.body.childNodes.forEach((child) => {
    const converted = walkDomToSafeNodes(child);
    if (converted) nodes.push(converted);
  });
  return nodes;
}

export interface ParsedPptSlide {
  index: number;
  title: string;
  paragraphs: string[];
  tables: string[][][];
  images: string[];
  notes?: string;
}

function getElementsByLocalName(root: Document | Element, localName: string): Element[] {
  const result: Element[] = [];
  const all = root.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName === localName) {
      result.push(all[i]);
    }
  }
  return result;
}

function mimeFromImagePath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  return 'image/jpeg';
}

export async function parsePptxBlob(blob: Blob): Promise<ParsedPptSlide[]> {
  const zip = await JSZip.loadAsync(blob);
  const slideFiles = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const na = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
      const nb = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
      return na - nb;
    });

  const parser = new DOMParser();
  const slides: ParsedPptSlide[] = [];

  for (let i = 0; i < slideFiles.length; i++) {
    const slidePath = slideFiles[i];
    const slideNum = Number(slidePath.match(/slide(\d+)\.xml/i)?.[1] || i + 1);
    const xmlStr = await zip.file(slidePath)!.async('string');
    const doc = parser.parseFromString(xmlStr, 'application/xml');

    // Parse slide relationships for embedded images
    const relsPath = `ppt/slides/_rels/slide${slideNum}.xml.rels`;
    const imageMap = new Map<string, string>();
    const relsFile = zip.file(relsPath);
    if (relsFile) {
      const relsXml = await relsFile.async('string');
      const relsDoc = parser.parseFromString(relsXml, 'application/xml');
      const relEls = getElementsByLocalName(relsDoc, 'Relationship');
      for (const rel of relEls) {
        const rId = rel.getAttribute('Id') || '';
        const type = rel.getAttribute('Type') || '';
        const target = rel.getAttribute('Target') || '';
        if (type.includes('/image') && target) {
          const normalized = target.replace(/^(\.\.\/)+/, 'ppt/').replace(/^\/+/, '');
          const mediaZipEntry = zip.file(normalized);
          if (mediaZipEntry) {
            const b64 = await mediaZipEntry.async('base64');
            imageMap.set(rId, `data:${mimeFromImagePath(normalized)};base64,${b64}`);
          }
        }
      }
    }

    // Collect images referenced in blips
    const images: string[] = [];
    const blips = getElementsByLocalName(doc, 'blip');
    for (const blip of blips) {
      const embedId = blip.getAttribute('r:embed') || blip.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'embed') || '';
      const dataUrl = imageMap.get(embedId);
      if (dataUrl && !images.includes(dataUrl)) {
        images.push(dataUrl);
      }
    }

    // Extract tables separately
    const tables: string[][][] = [];
    const tblEls = getElementsByLocalName(doc, 'tbl');
    const tableNodeSet = new Set<Element>(tblEls);
    for (const tbl of tblEls) {
      const trEls = getElementsByLocalName(tbl, 'tr');
      const tableRows: string[][] = [];
      for (const tr of trEls) {
        const tcEls = getElementsByLocalName(tr, 'tc');
        const cells = tcEls.map((tc) =>
          getElementsByLocalName(tc, 't')
            .map((t) => t.textContent || '')
            .join('')
            .trim()
        );
        if (cells.some(Boolean)) tableRows.push(cells);
      }
      if (tableRows.length > 0) tables.push(tableRows);
    }

    // Extract title & body paragraphs outside tables
    let title = '';
    const paragraphs: string[] = [];
    const spEls = getElementsByLocalName(doc, 'sp');
    for (const sp of spEls) {
      // Skip if inside table
      let parent: Element | null = sp.parentElement;
      let insideTable = false;
      while (parent) {
        if (tableNodeSet.has(parent)) {
          insideTable = true;
          break;
        }
        parent = parent.parentElement;
      }
      if (insideTable) continue;

      const ph = getElementsByLocalName(sp, 'ph')[0];
      const phType = (ph?.getAttribute('type') || '').toLowerCase();
      const isTitleShape = phType === 'title' || phType === 'ctrtitle';

      const pEls = getElementsByLocalName(sp, 'p');
      for (const p of pEls) {
        const line = getElementsByLocalName(p, 't')
          .map((t) => t.textContent || '')
          .join('')
          .trim();
        if (!line) continue;
        if (isTitleShape && !title) {
          title = line;
        } else {
          paragraphs.push(line);
        }
      }
    }

    if (!title && paragraphs.length > 0) {
      title = paragraphs.shift()!;
    }
    if (!title) {
      title = `Slide ${slideNum}`;
    }

    // Optional speaker notes
    let notes: string | undefined;
    const notesFile = zip.file(`ppt/notesSlides/notesSlide${slideNum}.xml`);
    if (notesFile) {
      const notesXml = await notesFile.async('string');
      const notesDoc = parser.parseFromString(notesXml, 'application/xml');
      const text = getElementsByLocalName(notesDoc, 't')
        .map((t) => t.textContent || '')
        .join(' ')
        .trim();
      if (text) notes = text;
    }

    slides.push({ index: slideNum, title, paragraphs, tables, images, notes });
  }

  return slides;
}
