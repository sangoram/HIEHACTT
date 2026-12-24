import { patientResource, observations, capability, demoIds, demoLabel } from '../lib/fhir-demo.mjs';

// A tiny read-only FHIR R4 endpoint that serves synthetic newborn test patients, so the SMART demo can show every
// field NEST fills. Public sandboxes (SMART Health IT, Epic) have no newborns with cord gases or Apgars.
//   GET /fhir/r4/metadata
//   GET /fhir/r4/Patient            → list of the synthetic test patients
//   GET /fhir/r4/Patient/:id
//   GET /fhir/r4/Observation?patient=:id[&code=system|code,...][&category=...]
// Anything else, including any write, is refused.
const JSON_FHIR = { 'Content-Type': 'application/fhir+json; charset=utf-8', 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' };
const out = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: JSON_FHIR });
const oo = (status, text) => out({ resourceType: 'OperationOutcome', issue: [{ severity: 'error', code: status === 404 ? 'not-found' : 'not-supported', diagnostics: text }] }, status);
const bundle = (entries, base) => ({ resourceType: 'Bundle', type: 'searchset', total: entries.length, entry: entries.map((r) => ({ fullUrl: base + '/' + r.resourceType + '/' + r.id, resource: r, search: { mode: 'match' } })) });

export default async (req) => {
  if (req.method === 'OPTIONS') return new Response('', { status: 204, headers: { ...JSON_FHIR, 'Access-Control-Allow-Headers': 'Authorization, Content-Type, Accept', 'Access-Control-Allow-Methods': 'GET' } });
  if (req.method !== 'GET') return oo(405, 'This test server is read-only.');
  const url = new URL(req.url);
  const base = url.origin + '/fhir/r4';
  const parts = url.pathname.replace(/^\/fhir\/r4\/?/, '').split('/').filter(Boolean);
  const now = Date.now();
  if (parts[0] === 'metadata') return out(capability());
  if (parts[0] === 'Patient' && parts.length === 1) return out(bundle(demoIds().map((id) => ({ ...patientResource(id, now), text: { status: 'generated', div: '<div xmlns="http://www.w3.org/1999/xhtml">' + demoLabel(id) + '</div>' } })), base));
  if (parts[0] === 'Patient' && parts[1]) { const p = patientResource(parts[1], now); return p ? out(p) : oo(404, 'No such test patient'); }
  if (parts[0] === 'Observation' && parts.length === 1) {
    const ref = String(url.searchParams.get('patient') || url.searchParams.get('subject') || '').replace(/^Patient\//, '');
    if (!ref) return oo(400, 'patient is required');
    let list = observations(ref, now);
    const codes = (url.searchParams.get('code') || '').split(',').map((c) => c.split('|').pop()).filter(Boolean);
    if (codes.length) list = list.filter((o) => codes.includes(o.code.coding[0].code));
    const cats = (url.searchParams.get('category') || '').split(',').map((c) => c.split('|').pop()).filter(Boolean);
    if (cats.length) list = list.filter((o) => cats.includes(o.category[0].coding[0].code));
    return out(bundle(list, base));
  }
  return oo(404, 'Not supported by this test server');
};

export const config = { path: '/fhir/r4/*' };
