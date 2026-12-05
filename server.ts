import express from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 },
});

const EVENT_STUDIO_SUBFOLDERS = [
  'BACKGROUNDS',
  'TEMPLATES',
  'IMAGES',
  'ORNAMENTS',
  'ANIMATIONS',
  'MUSIC',
  'VIDEOS',
  'LOGOS',
  'PROJECTS',
] as const;

const ALLOWED_SHEET_NAMES = new Set(['Files', 'Projects', 'Playlists', 'YouTubeLinks']);
const SAFE_DRIVE_ID = /^[a-zA-Z0-9_-]{4,128}$/;

function extractBearerToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  return token.length > 10 ? token : null;
}

function escapeDriveQueryValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

async function driveFetch(url: string, token: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  return fetch(url, { ...init, headers });
}

async function findOrCreateFolder(
  token: string,
  name: string,
  parentId?: string
): Promise<string> {
  const escapedName = escapeDriveQueryValue(name);
  const parentClause = parentId ? ` and '${escapeDriveQueryValue(parentId)}' in parents` : '';
  const query = `mimeType='application/vnd.google-apps.folder' and name='${escapedName}'${parentClause} and trashed=false`;
  const searchRes = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)&pageSize=5`,
    token
  );
  if (!searchRes.ok) {
    const errText = await searchRes.text();
    throw new Error(`Drive search failed (${searchRes.status}): ${errText}`);
  }
  const searchData = (await searchRes.json()) as { files?: Array<{ id: string; name: string }> };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await driveFetch('https://www.googleapis.com/drive/v3/files?fields=id,name', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name,
      mimeType: 'application/vnd.google-apps.folder',
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });
  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Drive folder creation failed (${createRes.status}): ${errText}`);
  }
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

async function findOrCreateMetadataSpreadsheet(token: string, rootFolderId: string): Promise<string> {
  const query = `mimeType='application/vnd.google-apps.spreadsheet' and name='EVENT_STUDIO_METADATA' and '${escapeDriveQueryValue(rootFolderId)}' in parents and trashed=false`;
  const searchRes = await driveFetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(query)}&fields=files(id,name)&pageSize=5`,
    token
  );
  if (searchRes.ok) {
    const searchData = (await searchRes.json()) as { files?: Array<{ id: string }> };
    if (searchData.files && searchData.files.length > 0) {
      return searchData.files[0].id;
    }
  }

  const createRes = await driveFetch('https://sheets.googleapis.com/v4/spreadsheets', token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      properties: { title: 'EVENT_STUDIO_METADATA' },
      sheets: [
        { properties: { title: 'Files' } },
        { properties: { title: 'Projects' } },
        { properties: { title: 'Playlists' } },
        { properties: { title: 'YouTubeLinks' } },
      ],
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Spreadsheet creation failed (${createRes.status}): ${errText}`);
  }

  const created = (await createRes.json()) as { spreadsheetId: string };
  const spreadsheetId = created.spreadsheetId;

  // Move spreadsheet inside EVENT_STUDIO root folder
  const fileMetaRes = await driveFetch(
    `https://www.googleapis.com/drive/v3/files/${spreadsheetId}?fields=parents`,
    token
  );
  if (fileMetaRes.ok) {
    const meta = (await fileMetaRes.json()) as { parents?: string[] };
    const previousParents = (meta.parents || []).join(',');
    await driveFetch(
      `https://www.googleapis.com/drive/v3/files/${spreadsheetId}?addParents=${encodeURIComponent(rootFolderId)}&removeParents=${encodeURIComponent(previousParents)}`,
      token,
      { method: 'PATCH' }
    );
  }

  // Initialize header rows
  await driveFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    token,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        valueInputOption: 'RAW',
        data: [
          {
            range: 'Files!A1:H1',
            values: [['driveId', 'name', 'mimeType', 'size', 'uploadedAt', 'folder', 'category', 'url']],
          },
          {
            range: 'Projects!A1:F1',
            values: [['id', 'name', 'category', 'subCategory', 'updatedAt', 'configJson']],
          },
          {
            range: 'Playlists!A1:F1',
            values: [['id', 'name', 'category', 'type', 'updatedAt', 'itemsJson']],
          },
          {
            range: 'YouTubeLinks!A1:G1',
            values: [['id', 'videoId', 'url', 'title', 'thumbnail', 'category', 'order']],
          },
        ],
      }),
    }
  );

  return spreadsheetId;
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'event-studio-backend' });
});

// Initialize EVENT_STUDIO folder tree & metadata spreadsheet
app.post('/api/drive/init-folders', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  try {
    const rootId = await findOrCreateFolder(token, 'EVENT_STUDIO');
    const folders: Record<string, string> = {};
    for (const folderName of EVENT_STUDIO_SUBFOLDERS) {
      folders[folderName] = await findOrCreateFolder(token, folderName, rootId);
    }
    const spreadsheetId = await findOrCreateMetadataSpreadsheet(token, rootId);
    res.json({ rootId, folders, spreadsheetId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menginisialisasi folder Google Drive';
    res.status(502).json({ error: message });
  }
});

// Drive Storage Quota
app.get('/api/drive/quota', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  try {
    const r = await driveFetch(
      'https://www.googleapis.com/drive/v3/about?fields=storageQuota,user',
      token
    );
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal mengambil kuota Google Drive';
    res.status(502).json({ error: message });
  }
});

// List files in Drive
app.get('/api/drive/files', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  try {
    const folderId = typeof req.query.folderId === 'string' ? req.query.folderId : '';
    const search = typeof req.query.q === 'string' ? req.query.q : '';
    const orderBy = typeof req.query.orderBy === 'string' ? req.query.orderBy : 'modifiedTime desc';

    const clauses = ['trashed=false'];
    if (folderId && SAFE_DRIVE_ID.test(folderId)) {
      clauses.push(`'${folderId}' in parents`);
    }
    if (search.trim()) {
      clauses.push(`name contains '${escapeDriveQueryValue(search.trim())}'`);
    }

    const params = new URLSearchParams({
      q: clauses.join(' and '),
      fields: 'files(id,name,mimeType,size,createdTime,modifiedTime,parents,thumbnailLink,webContentLink,iconLink)',
      orderBy,
      pageSize: '200',
    });

    const r = await driveFetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, token);
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal membaca daftar file Google Drive';
    res.status(502).json({ error: message });
  }
});

// Create subfolder
app.post('/api/drive/folders', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const parentId = typeof req.body?.parentId === 'string' ? req.body.parentId.trim() : '';
  if (!name || name.length > 120) {
    res.status(400).json({ error: 'Nama folder tidak valid.' });
    return;
  }
  if (parentId && !SAFE_DRIVE_ID.test(parentId)) {
    res.status(400).json({ error: 'Parent folder ID tidak valid.' });
    return;
  }
  try {
    const createRes = await driveFetch(
      'https://www.googleapis.com/drive/v3/files?fields=id,name,mimeType,parents,createdTime,modifiedTime',
      token,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          mimeType: 'application/vnd.google-apps.folder',
          ...(parentId ? { parents: [parentId] } : {}),
        }),
      }
    );
    const data = await createRes.json();
    res.status(createRes.status).json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal membuat folder baru';
    res.status(502).json({ error: message });
  }
});

// Multipart upload to Google Drive
app.post('/api/drive/upload', upload.single('file'), async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'File tidak ditemukan dalam permintaan upload.' });
    return;
  }

  const folderId = typeof req.body?.folderId === 'string' ? req.body.folderId.trim() : '';
  const customName = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : file.originalname;

  if (folderId && !SAFE_DRIVE_ID.test(folderId)) {
    res.status(400).json({ error: 'Folder ID tidak valid.' });
    return;
  }

  try {
    const metadata = {
      name: customName,
      ...(folderId ? { parents: [folderId] } : {}),
    };

    const boundary = `event_studio_boundary_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const delimiter = `\r\n--${boundary}\r\n`;
    const closeDelimiter = `\r\n--${boundary}--`;

    const metaPart = Buffer.from(
      `${delimiter}Content-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}`,
      'utf8'
    );
    const mediaHeader = Buffer.from(
      `${delimiter}Content-Type: ${file.mimetype || 'application/octet-stream'}\r\n\r\n`,
      'utf8'
    );
    const ending = Buffer.from(closeDelimiter, 'utf8');
    const multipartBody = Buffer.concat([metaPart, mediaHeader, file.buffer, ending]);

    const uploadRes = await driveFetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,mimeType,size,createdTime,modifiedTime,parents,thumbnailLink,webContentLink',
      token,
      {
        method: 'POST',
        headers: {
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body: multipartBody,
      }
    );

    const data = await uploadRes.json();
    res.status(uploadRes.status).json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal mengunggah file ke Google Drive';
    res.status(502).json({ error: message });
  }
});

// Update existing file content in Google Drive
app.put('/api/drive/files/:fileId/content', upload.single('file'), async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  const fileId = String(req.params.fileId || '');
  if (!SAFE_DRIVE_ID.test(fileId)) {
    res.status(400).json({ error: 'File ID tidak valid.' });
    return;
  }
  const file = req.file;
  if (!file) {
    res.status(400).json({ error: 'File tidak ditemukan dalam permintaan pembaruan.' });
    return;
  }

  try {
    const updateRes = await driveFetch(
      `https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media&fields=id,name,mimeType,size,modifiedTime`,
      token,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': file.mimetype || 'application/json',
        },
        body: new Uint8Array(file.buffer),
      }
    );
    const data = await updateRes.json();
    res.status(updateRes.status).json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memperbarui konten file Google Drive';
    res.status(502).json({ error: message });
  }
});

// Rename or Move file
app.patch('/api/drive/files/:fileId', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  const fileId = String(req.params.fileId || '');
  if (!SAFE_DRIVE_ID.test(fileId)) {
    res.status(400).json({ error: 'File ID tidak valid.' });
    return;
  }

  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : undefined;
  const addParents = typeof req.body?.addParents === 'string' ? req.body.addParents.trim() : '';
  const removeParents = typeof req.body?.removeParents === 'string' ? req.body.removeParents.trim() : '';

  if (addParents && !SAFE_DRIVE_ID.test(addParents)) {
    res.status(400).json({ error: 'Target folder ID tidak valid.' });
    return;
  }

  try {
    const query = new URLSearchParams({
      fields: 'id,name,mimeType,size,createdTime,modifiedTime,parents,thumbnailLink,webContentLink',
    });
    if (addParents) query.set('addParents', addParents);
    if (removeParents) query.set('removeParents', removeParents);

    const r = await driveFetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?${query.toString()}`,
      token,
      {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(name ? { name } : {}),
      }
    );
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal memperbarui file Google Drive';
    res.status(502).json({ error: message });
  }
});

// Delete file
app.delete('/api/drive/files/:fileId', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  const fileId = String(req.params.fileId || '');
  if (!SAFE_DRIVE_ID.test(fileId)) {
    res.status(400).json({ error: 'File ID tidak valid.' });
    return;
  }

  try {
    const r = await driveFetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, token, {
      method: 'DELETE',
    });
    if (r.status === 204 || r.ok) {
      res.json({ deleted: true, fileId });
    } else {
      const errData = await r.text();
      res.status(r.status).json({ error: errData });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus file Google Drive';
    res.status(502).json({ error: message });
  }
});

// Stream file binary from Google Drive
app.get('/api/drive/stream/:fileId', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  const fileId = String(req.params.fileId || '');
  if (!SAFE_DRIVE_ID.test(fileId)) {
    res.status(400).json({ error: 'File ID tidak valid.' });
    return;
  }

  try {
    const headers: Record<string, string> = {};
    if (typeof req.headers.range === 'string') {
      headers['Range'] = req.headers.range;
    }

    const r = await driveFetch(
      `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`,
      token,
      { headers }
    );

    if (!r.ok && r.status !== 206) {
      const text = await r.text();
      res.status(r.status).send(text);
      return;
    }

    const contentType = r.headers.get('content-type');
    const contentLength = r.headers.get('content-length');
    const contentRange = r.headers.get('content-range');
    if (contentType) res.setHeader('Content-Type', contentType);
    if (contentLength) res.setHeader('Content-Length', contentLength);
    if (contentRange) res.setHeader('Content-Range', contentRange);

    const arrayBuf = await r.arrayBuffer();
    res.status(r.status).send(Buffer.from(arrayBuf));
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal mengunduh stream media';
    res.status(502).json({ error: message });
  }
});

// Sync metadata from Google Sheets
app.get('/api/sheets/:spreadsheetId/sync', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  const spreadsheetId = String(req.params.spreadsheetId || '');
  if (!SAFE_DRIVE_ID.test(spreadsheetId)) {
    res.status(400).json({ error: 'Spreadsheet ID tidak valid.' });
    return;
  }

  try {
    const ranges = ['Files!A2:H1000', 'Projects!A2:F500', 'Playlists!A2:F500', 'YouTubeLinks!A2:G500'];
    const query = ranges.map((r) => `ranges=${encodeURIComponent(r)}`).join('&');
    const r = await driveFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${query}`,
      token
    );
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal sinkronisasi metadata Google Sheets';
    res.status(502).json({ error: message });
  }
});

// Save metadata rows to Google Sheets tab
app.post('/api/sheets/:spreadsheetId/save', async (req: Request, res: Response) => {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'Token otorisasi Google diperlukan.' });
    return;
  }
  const spreadsheetId = String(req.params.spreadsheetId || '');
  if (!SAFE_DRIVE_ID.test(spreadsheetId)) {
    res.status(400).json({ error: 'Spreadsheet ID tidak valid.' });
    return;
  }

  const sheetName = typeof req.body?.sheetName === 'string' ? req.body.sheetName : '';
  const rows = Array.isArray(req.body?.rows) ? req.body.rows : [];
  if (!ALLOWED_SHEET_NAMES.has(sheetName)) {
    res.status(400).json({ error: 'Nama sheet metadata tidak valid.' });
    return;
  }

  try {
    await driveFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(`${sheetName}!A2:Z2000`)}:clear`,
      token,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }
    );

    if (rows.length > 0) {
      const updateRes = await driveFetch(
        `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodeURIComponent(`${sheetName}!A2`)}?valueInputOption=RAW`,
        token,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ values: rows }),
        }
      );
      const data = await updateRes.json();
      res.status(updateRes.status).json(data);
      return;
    }

    res.json({ cleared: true, sheetName });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan metadata ke Google Sheets';
    res.status(502).json({ error: message });
  }
});

// Safe YouTube oEmbed lookup (strictly allowlisted YouTube hosts)
app.get('/api/youtube/oembed', async (req: Request, res: Response) => {
  const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  if (!rawUrl) {
    res.status(400).json({ error: 'URL YouTube wajib diisi.' });
    return;
  }
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      res.status(400).json({ error: 'Protokol URL tidak valid.' });
      return;
    }
    const allowedHosts = new Set(['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be']);
    if (!allowedHosts.has(parsed.hostname.toLowerCase())) {
      res.status(400).json({ error: 'Hanya tautan resmi YouTube yang diperbolehkan.' });
      return;
    }
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(parsed.toString())}&format=json`;
    const r = await fetch(oembedUrl);
    if (!r.ok) {
      res.status(r.status).json({ error: 'Metadata video YouTube tidak ditemukan.' });
      return;
    }
    const data = await r.json();
    res.json(data);
  } catch {
    res.status(400).json({ error: 'Format URL YouTube tidak valid.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EVENT STUDIO server running at http://localhost:${PORT}`);
  });
}

startServer();
