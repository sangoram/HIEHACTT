import { centerIds, getAuth, deny } from '../lib/auth.mjs';
import { CATALOG, LIST_IDS, listOf, listSites, loadMaster, saveMaster, loadSite, saveSite, lastSeq, cleanOp, masterView, siteView, statusBoard, logChanges } from '../lib/lists.mjs';

// Every call takes ?list= (or body.list): hie (default), gh or ghsmall.
// GET  /api/lists?list=L&center=C → that site's list, the admin updates it received (with each change's status), its own changes,
//                                  and enabled: whether the site uses this list (the small-baby list is on only where switched on)
// GET  /api/lists?list=L          (admin) → master list, unpublished draft, published updates with every site's status
// GET  /api/lists?catalog=1       → the lists and which sites use each
// POST /api/lists { list, action, ... }
//   siteOps   { center, ops }               site lead or admin — change the site's own list
//   siteUndo  { center, index }             site lead or admin — undo one of the site's own changes
//   decide    { center, updateId, i|'all', decision:'a'|'r' }   site lead or admin — accept or reject (not for required updates)
//   draftOps  { ops } · draftUndo { index } · draftClear       admin — edit the master list before publishing
//   publish   { note, required, targets:'all'|[centers] }       admin — send the draft out as an update
//   setSites  { sites:[centers] }                               admin — which sites use a list that is not for every site
export default async (req, context) => {
  const who = await getAuth(req, context);
  if (!who) return deny();
  const isAdmin = who.role === 'admin';
  const url = new URL(req.url);
  const headers = { 'cache-control': 'no-store' };
  const CENTERS = await centerIds(context);

  if (req.method !== 'POST') {
    if (url.searchParams.get('catalog')) {
      const out = [];
      for (const l of LIST_IDS) out.push({ id: l, name: CATALOG[l].name, everySite: CATALOG[l].everySite, sites: await listSites(context, l) });
      return Response.json({ lists: out }, { headers });
    }
    const l = listOf(url.searchParams.get('list'));
    const m = await loadMaster(context, l);
    const c = isAdmin ? url.searchParams.get('center') : who.center;
    if (!c) return Response.json({ list: l, listName: CATALOG[l].name, sites: await listSites(context, l, m), master: masterView(m, l), updates: await statusBoard(context, m, l), lastSeq: lastSeq(m) }, { headers });
    if (!CENTERS.includes(c)) return deny(400, 'unknown center');
    const enabled = (await listSites(context, l, m)).includes(c);
    return Response.json({ ...siteView(m, await loadSite(context, c, l), c, l), enabled, canEdit: isAdmin || !!who.lead }, { headers });
  }

  let b = {};
  try { b = await req.json(); } catch { /* empty */ }
  const act = String(b.action || '');
  const l = listOf(b.list || url.searchParams.get('list'));
  const m = await loadMaster(context, l);

  if (['siteOps', 'siteUndo', 'decide'].includes(act)) {
    const c = isAdmin ? String(b.center || '') : who.center;
    if (!CENTERS.includes(c)) return deny(400, 'unknown center');
    if (!isAdmin && !who.lead) return deny(403, 'Only the site lead can change the site list.');
    const s = await loadSite(context, c, l);
    const before = siteView(m, s, c, l);
    const log = [];
    const tag = CATALOG[l].name + ' · ';
    if (act === 'siteOps') {
      const ops = (Array.isArray(b.ops) ? b.ops : []).slice(0, 60).map((o) => cleanOp(o, 's')).filter(Boolean);
      if (!ops.length) return deny(400, 'nothing to change');
      ops.forEach((op) => { op.at = Date.now(); op.by = isAdmin ? 'admin' : 'lead'; s.ops.push(op); });
      const after = siteView(m, s, c, l);
      after.own.slice(-ops.length).forEach((o) => log.push({ action: 'site_change', list: l, center: c, card: tag + 'Site list', to: o.text }));
    } else if (act === 'siteUndo') {
      const i = Number(b.index); if (!(i >= 0 && i < s.ops.length)) return deny(400, 'no such change');
      log.push({ action: 'site_undo', list: l, center: c, card: tag + 'Site list', from: (before.own[i] || {}).text || '' });
      s.ops.splice(i, 1);
    } else {
      const u = (m.updates || []).find((x) => x.id === b.updateId);
      if (!u || !(u.targets === 'all' || (u.targets || []).includes(c))) return deny(404, 'no such update');
      if (u.required) return deny(400, 'Required updates cannot be rejected.');
      const d = b.decision === 'r' ? 'r' : 'a';
      s.decisions = s.decisions || {}; const dec = (s.decisions[u.id] = s.decisions[u.id] || {});
      const idx = b.i === 'all' ? u.ops.map((_, i) => i) : [Number(b.i)].filter((i) => i >= 0 && i < u.ops.length);
      const view = before.updates.find((x) => x.id === u.id);
      idx.forEach((i) => { dec[i] = d; log.push({ action: d === 'a' ? 'update_accepted' : 'update_rejected', list: l, center: c, card: tag + 'Update ' + u.seq + (u.note ? ' — ' + u.note : ''), to: view ? view.changes[i].text : '' }); });
    }
    await saveSite(context, c, s, l);
    await logChanges(context, log);
    return Response.json({ ...siteView(m, s, c, l), enabled: (await listSites(context, l, m)).includes(c), canEdit: true }, { headers });
  }

  if (!isAdmin) return deny(403, 'admin only');
  m.draft = m.draft || []; m.updates = m.updates || [];
  if (act === 'draftOps') {
    const ops = (Array.isArray(b.ops) ? b.ops : []).slice(0, 60).map((o) => cleanOp(o, 'm')).filter(Boolean);
    if (!ops.length) return deny(400, 'nothing to change');
    m.draft.push(...ops);
  } else if (act === 'draftUndo') {
    const i = Number(b.index); if (!(i >= 0 && i < m.draft.length)) return deny(400, 'no such change'); m.draft.splice(i, 1);
  } else if (act === 'draftClear') {
    m.draft = [];
  } else if (act === 'publish') {
    if (!m.draft.length) return deny(400, 'Make at least one change to the master list first.');
    const tg = b.targets === 'all' ? 'all' : (Array.isArray(b.targets) ? b.targets.filter((c) => CENTERS.includes(c)) : []);
    if (tg !== 'all' && !tg.length) return deny(400, 'Choose at least one site.');
    const texts = masterView(m, l).draft.map((d) => d.text);
    const u = { id: 'u' + Date.now().toString(36), seq: lastSeq(m) + 1, at: Date.now(), note: String(b.note || '').slice(0, 200), required: !!b.required, targets: tg, ops: m.draft };
    m.updates.push(u); m.draft = [];
    await logChanges(context, texts.map((t) => ({ action: 'master_published', list: l, center: tg === 'all' ? 'ALL' : tg.join(' '), card: CATALOG[l].name + ' · Update ' + u.seq + (u.required ? ' (required)' : '') + (u.note ? ' — ' + u.note : ''), to: t })));
  } else if (act === 'setSites') {
    if (CATALOG[l].everySite) return deny(400, CATALOG[l].name + ' is used by every site.');
    const on = (Array.isArray(b.sites) ? b.sites : []).filter((c) => CENTERS.includes(c));
    const was = await listSites(context, l, m);
    m.sites = on;
    for (const c of on.filter((x) => !was.includes(x))) { // a site switched on starts from the current master list
      const s = await loadSite(context, c, l);
      if (!s.ops.length && !Object.keys(s.decisions || {}).length) { s.joinedSeq = lastSeq(m); await saveSite(context, c, s, l); }
    }
    await logChanges(context, [{ action: 'list_sites', list: l, center: on.join(' ') || 'none', card: CATALOG[l].name, to: 'Used by: ' + (on.join(', ') || 'no sites') }]);
  } else return deny(400, 'unknown action');
  await saveMaster(context, m, l);
  return Response.json({ list: l, listName: CATALOG[l].name, sites: await listSites(context, l, m), master: masterView(m, l), updates: await statusBoard(context, m, l), lastSeq: lastSeq(m) }, { headers });
};

export const config = { path: '/api/lists' };
