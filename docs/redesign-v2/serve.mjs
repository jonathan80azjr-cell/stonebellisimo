// Local preview: static files from public/, read-only GET proxy for the Google reviews API.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
const root = process.argv[2];
const port = Number(process.argv[3] || 5055);
const types = { '.html':'text/html; charset=utf-8', '.css':'text/css', '.js':'text/javascript', '.mjs':'text/javascript', '.json':'application/json', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.avif':'image/avif', '.svg':'image/svg+xml', '.mp4':'video/mp4', '.ico':'image/x-icon', '.woff2':'font/woff2' };
http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/api/google-reviews' && req.method === 'GET') {
    try {
      const r = await fetch('https://stonebellisimollc.com/api/google-reviews', { headers: { accept: 'application/json' } });
      res.writeHead(r.status, { 'content-type': 'application/json' });
      return res.end(await r.text());
    } catch { res.writeHead(502); return res.end('{}'); }
  }
  if (url.pathname.startsWith('/api/')) { res.writeHead(404, { 'content-type': 'application/json' }); return res.end('{}'); }
  let p = path.join(root, decodeURIComponent(url.pathname));
  try {
    if ((await stat(p)).isDirectory()) p = path.join(p, 'index.html');
    const body = await readFile(p);
    res.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' });
    res.end(body);
  } catch { res.writeHead(404); res.end('not found'); }
}).listen(port, () => console.log('serving', root, 'on', port));
