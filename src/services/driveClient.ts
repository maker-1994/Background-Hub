import type { DriveFolderKey, DriveQuota } from '../types/studio';

export interface InitFoldersResponse {
  rootId: string;
  folders: Record<DriveFolderKey, string>;
  spreadsheetId: string;
}

export interface DriveFileRecord {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime?: string;
  modifiedTime?: string;
  parents?: string[];
  thumbnailLink?: string;
  webContentLink?: string;
}

const API_BASE = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || '').replace(/\/+$/, '');

const STATIC_HOST_ERROR =
  'Server backend Google Drive tidak aktif pada mode hosting statis (GitHub Pages). Semua fitur desain, musik, video, materi presentasi, dan rundown tetap berjalan penuh secara lokal/offline, atau atur VITE_API_BASE_URL ke server backend Anda.';

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

function authHeaders(token: string, extra?: Record<string, string>): HeadersInit {
  return {
    Authorization: `Bearer ${token}`,
    ...(extra || {}),
  };
}

async function parseJsonResponse<T = Record<string, unknown>>(
  res: Response,
  fallbackError: string
): Promise<T> {
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!contentType.includes('application/json')) {
    if (res.status === 404 || res.status === 405 || contentType.includes('text/html')) {
      throw new Error(STATIC_HOST_ERROR);
    }
    throw new Error(fallbackError);
  }
  const data = (await res.json()) as Record<string, unknown>;
  if (!res.ok) {
    const nestedErr =
      typeof data.error === 'object' && data.error !== null
        ? (data.error as { message?: string }).message
        : undefined;
    const flatErr = typeof data.error === 'string' ? data.error : undefined;
    throw new Error(nestedErr || flatErr || fallbackError);
  }
  return data as T;
}

export async function initDriveStructure(token: string): Promise<InitFoldersResponse> {
  const res = await fetch(apiUrl('/api/drive/init-folders'), {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
  });
  return parseJsonResponse<InitFoldersResponse>(
    res,
    'Gagal menginisialisasi struktur folder Google Drive'
  );
}

export async function fetchDriveQuota(token: string): Promise<DriveQuota> {
  const res = await fetch(apiUrl('/api/drive/quota'), {
    headers: authHeaders(token),
  });
  const data = await parseJsonResponse<{
    storageQuota?: { limit?: string | number; usage?: string | number; usageInDrive?: string | number };
  }>(res, 'Gagal memuat kapasitas Google Drive');
  const sq = data.storageQuota || {};
  return {
    limit: Number(sq.limit || 15 * 1024 * 1024 * 1024),
    usage: Number(sq.usage || 0),
    usageInDrive: Number(sq.usageInDrive || 0),
  };
}

export async function listDriveFiles(
  token: string,
  options?: { folderId?: string; q?: string; orderBy?: string }
): Promise<DriveFileRecord[]> {
  const params = new URLSearchParams();
  if (options?.folderId) params.set('folderId', options.folderId);
  if (options?.q) params.set('q', options.q);
  if (options?.orderBy) params.set('orderBy', options.orderBy);

  const res = await fetch(apiUrl(`/api/drive/files?${params.toString()}`), {
    headers: authHeaders(token),
  });
  const data = await parseJsonResponse<{ files?: DriveFileRecord[] }>(
    res,
    'Gagal membaca file Google Drive'
  );
  return data.files || [];
}

export async function createDriveSubfolder(
  token: string,
  name: string,
  parentId?: string
): Promise<DriveFileRecord> {
  const res = await fetch(apiUrl('/api/drive/folders'), {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ name, parentId }),
  });
  return parseJsonResponse<DriveFileRecord>(res, 'Gagal membuat folder Google Drive');
}

export async function uploadFileToDrive(
  token: string,
  file: Blob,
  fileName: string,
  folderId?: string
): Promise<DriveFileRecord> {
  const form = new FormData();
  form.append('file', file, fileName);
  form.append('name', fileName);
  if (folderId) {
    form.append('folderId', folderId);
  }

  const res = await fetch(apiUrl('/api/drive/upload'), {
    method: 'POST',
    headers: authHeaders(token),
    body: form,
  });
  return parseJsonResponse<DriveFileRecord>(res, 'Gagal mengunggah file ke Google Drive');
}

export async function updateDriveFile(
  token: string,
  fileId: string,
  updates: { name?: string; addParents?: string; removeParents?: string }
): Promise<DriveFileRecord> {
  const res = await fetch(apiUrl(`/api/drive/files/${encodeURIComponent(fileId)}`), {
    method: 'PATCH',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify(updates),
  });
  return parseJsonResponse<DriveFileRecord>(res, 'Gagal memperbarui file Google Drive');
}

export async function updateDriveFileContent(
  token: string,
  fileId: string,
  file: Blob,
  fileName: string
): Promise<DriveFileRecord> {
  const form = new FormData();
  form.append('file', file, fileName);
  const res = await fetch(apiUrl(`/api/drive/files/${encodeURIComponent(fileId)}/content`), {
    method: 'PUT',
    headers: authHeaders(token),
    body: form,
  });
  return parseJsonResponse<DriveFileRecord>(res, 'Gagal memperbarui isi file Google Drive');
}

export async function deleteDriveFile(token: string, fileId: string): Promise<void> {
  const res = await fetch(apiUrl(`/api/drive/files/${encodeURIComponent(fileId)}`), {
    method: 'DELETE',
    headers: authHeaders(token),
  });
  if (!res.ok) {
    await parseJsonResponse(res, 'Gagal menghapus file dari Google Drive');
  }
}

export async function fetchDriveFileBlob(token: string, fileId: string): Promise<Blob> {
  const res = await fetch(apiUrl(`/api/drive/stream/${encodeURIComponent(fileId)}`), {
    headers: authHeaders(token),
  });
  const contentType = (res.headers.get('content-type') || '').toLowerCase();
  if (!res.ok || contentType.includes('text/html')) {
    if (res.status === 404 || contentType.includes('text/html')) {
      throw new Error(STATIC_HOST_ERROR);
    }
    throw new Error('Gagal mengunduh file media dari Google Drive');
  }
  return res.blob();
}

export async function syncSheetsMetadata(
  token: string,
  spreadsheetId: string
): Promise<{
  filesRows: string[][];
  projectsRows: string[][];
  playlistsRows: string[][];
  youtubeRows: string[][];
}> {
  const res = await fetch(apiUrl(`/api/sheets/${encodeURIComponent(spreadsheetId)}/sync`), {
    headers: authHeaders(token),
  });
  const data = await parseJsonResponse<{ valueRanges?: Array<{ values?: string[][] }> }>(
    res,
    'Gagal menyinkronkan metadata Google Sheets'
  );
  const valueRanges = data.valueRanges || [];
  return {
    filesRows: valueRanges[0]?.values || [],
    projectsRows: valueRanges[1]?.values || [],
    playlistsRows: valueRanges[2]?.values || [],
    youtubeRows: valueRanges[3]?.values || [],
  };
}

export async function saveSheetTab(
  token: string,
  spreadsheetId: string,
  sheetName: 'Files' | 'Projects' | 'Playlists' | 'YouTubeLinks',
  rows: string[][]
): Promise<void> {
  const res = await fetch(apiUrl(`/api/sheets/${encodeURIComponent(spreadsheetId)}/save`), {
    method: 'POST',
    headers: authHeaders(token, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ sheetName, rows }),
  });
  if (!res.ok) {
    await parseJsonResponse(res, `Gagal menyimpan tab ${sheetName} ke Google Sheets`);
  }
}

export async function lookupYoutubeOembed(url: string): Promise<{
  title: string;
  author_name: string;
  thumbnail_url: string;
}> {
  try {
    const res = await fetch(apiUrl(`/api/youtube/oembed?url=${encodeURIComponent(url)}`));
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    if (res.ok && contentType.includes('application/json')) {
      return (await res.json()) as {
        title: string;
        author_name: string;
        thumbnail_url: string;
      };
    }
  } catch {
    // Fallback below when hosted statically on GitHub Pages
  }

  const direct = await fetch(
    `https://www.youtube.com/oembed?url=${encodeURIComponent(url)}&format=json`
  );
  if (!direct.ok) {
    throw new Error('Gagal mengambil info video YouTube');
  }
  return (await direct.json()) as {
    title: string;
    author_name: string;
    thumbnail_url: string;
  };
}
