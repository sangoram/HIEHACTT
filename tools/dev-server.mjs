// Local test server: serves public/ and runs the real Netlify functions against a stand-in blob store.
//   HACTT_ADMIN_KEY=some-long-key node tools/dev-server.mjs [port]
// Optional: DEV_DATA=/tmp/hactt-data keeps records between restarts; DEV_CONTEXT=production drops the "dev-" key prefix.
import { register } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

register('./dev-loader.mjs', import.meta.url);

const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const PUB = path.join(ROOT, 'public');
const FN = path.join(ROOT, 'netlify', 'functions');
const PORT = Number(process.argv[2]) || 8888;
const CTX = process.env.DEV_CONTEXT || 'dev';
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };

const routes = [];
for (const f of fs.readdirSync(FN).filter((x) => x.endsWith('.mjs'))) {
  const mod = await import(pathToFileURL(path.join(FN, f)).href);
  const p = mod.config && mod.config.path;
  if (!p) continue;
  const names = [];
  const re = new RegExp('^' + p.replace(/:[A-Za-z]+/g, (m) => { names.push(m.slice(1)); return '([^/]+)'; }).replace(/\/\*$/, '(?:/.*)?') + '/?$');
  routes.push({ re, names, handler: mod.default });
}

http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://' + req.headers.host);
    for (const r of routes) {
      const m = url.pathname.match(r.re);
      if (!m) continue;
      const chunks = []; for await (const c of req) chunks.push(c);
      const body = Buffer.concat(chunks);
      const request = new Request(url.href, { method: req.method, headers: req.headers, body: ['GET', 'HEAD'].includes(req.method) ? undefined : body });
      const params = {}; r.names.forEach((n, i) => { params[n] = decodeURIComponent(m[i + 1]); });
      const out = await r.handler(request, { params, deploy: { context: CTX }, ip: req.socket.remoteAddress });
      res.writeHead(out.status, Object.fromEntries(out.headers));
      res.end(Buffer.from(await out.arrayBuffer()));
      return;
    }
    if (req.method === 'POST') { res.writeHead(200); res.end('ok'); return; } // Netlify Forms (feedback)
    let file = path.normalize(path.join(PUB, url.pathname === '/' ? 'index.html' : url.pathname));
    if (!file.startsWith(PUB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    const st = fs.statSync(file);
    res.writeHead(200, { 'content-type': MIME[path.extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache', etag: '"' + st.mtimeMs + '-' + st.size + '"' });
    res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(file));
  } catch (e) { console.error(e); res.writeHead(500); res.end(String(e && e.stack || e)); }
}).listen(PORT, () => console.log('dev server on http://localhost:' + PORT + ' (context ' + CTX + ')'));
