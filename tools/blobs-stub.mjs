// Local stand-in for Netlify Blobs: one JSON file per store under DEV_DATA (default: memory only).
import fs from 'node:fs';
import path from 'node:path';

const DIR = process.env.DEV_DATA || '';
const stores = new Map();

function load(name) {
  if (stores.has(name)) return stores.get(name);
  let m = new Map();
  if (DIR) { try { m = new Map(Object.entries(JSON.parse(fs.readFileSync(path.join(DIR, name + '.json'), 'utf8')))); } catch { /* new store */ } }
  stores.set(name, m);
  return m;
}
function persist(name, m) {
  if (!DIR) return;
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, name + '.json'), JSON.stringify(Object.fromEntries(m)));
}

export function getStore(arg) {
  const name = typeof arg === 'string' ? arg : arg.name;
  const m = load(name);
  return {
    async get(key, opts) { if (!m.has(key)) return null; const v = m.get(key); return opts && opts.type === 'json' ? JSON.parse(v) : v; },
    async setJSON(key, val) { m.set(key, JSON.stringify(val)); persist(name, m); },
    async set(key, val) { m.set(key, String(val)); persist(name, m); },
    async delete(key) { m.delete(key); persist(name, m); },
    async list(opts) { const p = (opts && opts.prefix) || ''; return { blobs: [...m.keys()].filter((k) => k.startsWith(p)).sort().map((key) => ({ key })) }; },
  };
}
