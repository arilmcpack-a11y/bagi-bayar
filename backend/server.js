import http from 'node:http';
import { readFile, rename, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATABASE_SCHEMA, validateDatabase } from '../core.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataFile = path.resolve(process.env.BAGIBAYAR_DB || path.join(root, 'data', 'database.json'));
const host = process.env.HOST || '127.0.0.1';
const port = Number(process.env.PORT || 8000);
const maxBytes = 2 * 1024 * 1024;
const initial = () => ({ schema: DATABASE_SCHEMA, members: [], expenses: [] });
async function loadDb() {
  try { return validateDatabase(JSON.parse(await readFile(dataFile, 'utf8'))); }
  catch (error) { if (error.code === 'ENOENT') return initial(); throw error; }
}
async function saveDb(db) {
  await mkdir(path.dirname(dataFile), { recursive: true });
  const temp = `${dataFile}.${process.pid}.tmp`;
  await writeFile(temp, `${JSON.stringify(db, null, 2)}\n`, { mode: 0o600 });
  await rename(temp, dataFile);
}
function send(res, status, value, headers = {}) {
  const body = JSON.stringify(value);
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': Buffer.byteLength(body), 'cache-control': 'no-store', ...headers });
  res.end(body);
}
async function bodyJson(req) {
  let size = 0; const chunks = [];
  for await (const chunk of req) { size += chunk.length; if (size > maxBytes) throw Object.assign(new Error('Berkas terlalu besar (maksimum 2 MB).'), { status: 413 }); chunks.push(chunk); }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('Isi permintaan bukan JSON yang valid.'), { status: 400 }); }
}
const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml' };
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname === '/api/health' && req.method === 'GET') return send(res, 200, { ok: true, database: path.basename(dataFile) });
    if (url.pathname === '/api/database' && req.method === 'GET') return send(res, 200, await loadDb());
    if ((url.pathname === '/api/database' && req.method === 'PUT') || (url.pathname === '/api/database/import' && req.method === 'POST')) {
      let db;
      try { db = validateDatabase(await bodyJson(req)); }
      catch (error) { if (error.status) throw error; throw Object.assign(error, { status: 400 }); }
      await saveDb(db); return send(res, 200, { ok: true, database: db });
    }
    if (url.pathname === '/api/database/export' && req.method === 'GET') {
      const db = await loadDb(); const body = JSON.stringify(db, null, 2);
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'content-disposition': 'attachment; filename="bagibayar-database.json"', 'content-length': Buffer.byteLength(body), 'cache-control': 'no-store' }); return res.end(body);
    }
    if (url.pathname.startsWith('/api/')) return send(res, 404, { error: 'Rute API tidak ditemukan.' });
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error: 'Metode tidak didukung.' });
    let file = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
    file = path.resolve(root, `.${file}`);
    if (!file.startsWith(`${root}${path.sep}`)) return send(res, 403, { error: 'Akses ditolak.' });
    const contents = await readFile(file);
    res.writeHead(200, { 'content-type': mime[path.extname(file)] || 'application/octet-stream', 'content-length': contents.length, 'cache-control': 'no-cache' });
    return req.method === 'HEAD' ? res.end() : res.end(contents);
  } catch (error) {
    if (error.code === 'ENOENT') return send(res, 404, { error: 'Berkas tidak ditemukan.' });
    return send(res, error.status || 500, { error: error.status ? error.message : 'Gagal memproses permintaan.' });
  }
});
server.listen(port, host, () => console.log(`BagiBayar berjalan di http://${host}:${port}`));
