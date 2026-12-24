// Synthetic newborn test patients for the NEST SMART demo. Made-up data only: no real patient is behind any of it.
// Times are relative to the moment of the request, so every launch looks like a fresh admission.
const L = 'http://loinc.org';
const TAG = { system: 'https://nest.example/tags', code: 'synthetic', display: 'Synthetic NEST demo data, not a real patient' };

const PATIENTS = {
  'nest-hie-1': {
    label: 'Term baby, depressed at birth (HIE pathway)', gender: 'male', birthMinAgo: 48,
    obs: [
      ['8339-4', 'Birth weight Measured', 3420, 'g', 2],
      ['76516-4', 'Gestational age at birth', 39.286, 'wk', 0], // 39+2
      ['9272-6', '1 minute Apgar Score', 1, '{score}', 1, [['Appearance', 0], ['Pulse', 1], ['Grimace', 0], ['Activity', 0], ['Respiration', 0]]],
      ['9274-2', '5 minute Apgar Score', 3, '{score}', 5, [['Appearance', 1], ['Pulse', 1], ['Grimace', 0], ['Activity', 0], ['Respiration', 1]]],
      ['9271-8', '10 minute Apgar Score', 4, '{score}', 10, [['Appearance', 1], ['Pulse', 2], ['Grimace', 0], ['Activity', 0], ['Respiration', 1]]],
      ['28646-8', 'pH of Arterial cord blood', 6.92, '[pH]', 6], ['28644-3', 'pCO2 in Arterial cord blood', 88, 'mm[Hg]', 6], ['28638-5', 'Base excess in Arterial cord blood', -18.4, 'mmol/L', 6],
      ['28647-6', 'pH of Venous cord blood', 7.01, '[pH]', 6], ['28645-0', 'pCO2 in Venous cord blood', 71, 'mm[Hg]', 6], ['28639-3', 'Base excess in Venous cord blood', -15.2, 'mmol/L', 6],
      ['2744-1', 'pH of Arterial blood', 7.08, '[pH]', 38], ['2019-8', 'pCO2 in Arterial blood', 49, 'mm[Hg]', 38], ['1925-7', 'Base excess in Arterial blood', -13.1, 'mmol/L', 38],
      ['41653-7', 'Glucose in Capillary blood by Glucometer', 38, 'mg/dL', 24],
      ['2339-0', 'Glucose [Mass/volume] in Blood', 61, 'mg/dL', 44]
    ]
  },
  'nest-gh-1': {
    label: 'Extremely preterm baby (Golden Hour, small baby)', gender: 'female', birthMinAgo: 26,
    obs: [
      ['8339-4', 'Birth weight Measured', 815, 'g', 3],
      ['76516-4', 'Gestational age at birth', 186, 'd', 0], // 26+4
      ['9272-6', '1 minute Apgar Score', 3, '{score}', 1], ['9274-2', '5 minute Apgar Score', 6, '{score}', 5], ['9271-8', '10 minute Apgar Score', 8, '{score}', 10],
      ['28646-8', 'pH of Arterial cord blood', 7.24, '[pH]', 8], ['28644-3', 'pCO2 in Arterial cord blood', 56, 'mm[Hg]', 8], ['30317-2', 'Base deficit in Arterial cord blood', 4.6, 'mmol/L', 8],
      ['2745-8', 'pH of Capillary blood', 7.27, '[pH]', 22], ['2020-6', 'pCO2 in Capillary blood', 52, 'mm[Hg]', 22], ['1926-5', 'Base excess in Capillary blood', -4.0, 'mmol/L', 22],
      ['41653-7', 'Glucose in Capillary blood by Glucometer', 2.1, 'mmol/L', 18] // 38 mg/dL, sent in mmol/L to test the conversion
    ]
  },
  'nest-partial-1': {
    label: 'Late preterm baby with only some results charted (manual fallback)', gender: 'female', birthMinAgo: 15, noBirthTime: true,
    obs: [
      ['29463-7', 'Body weight', 2.31, 'kg', 4],
      ['41653-7', 'Glucose in Capillary blood by Glucometer', 52, 'mg/dL', 12]
    ]
  }
};

const iso = (ms) => new Date(ms).toISOString();

export function demoIds() { return Object.keys(PATIENTS); }
export function demoLabel(id) { return PATIENTS[id] ? PATIENTS[id].label : ''; }

export function patientResource(id, now = Date.now()) {
  const p = PATIENTS[id]; if (!p) return null;
  const b = now - p.birthMinAgo * 60000, d = new Date(b);
  const date = d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
  const r = { resourceType: 'Patient', id, meta: { tag: [TAG] }, active: true, gender: p.gender, birthDate: date,
    name: [{ use: 'anonymous', text: 'Synthetic test baby ' + id.replace('nest-', '') }] };
  if (!p.noBirthTime) r._birthDate = { extension: [{ url: 'http://hl7.org/fhir/StructureDefinition/patient-birthTime', valueDateTime: iso(b) }] };
  return r;
}

export function observations(id, now = Date.now()) {
  const p = PATIENTS[id]; if (!p) return [];
  const b = now - p.birthMinAgo * 60000;
  return p.obs.map((o, i) => {
    const [code, display, value, unit, minOfLife, comps] = o;
    const t = b + minOfLife * 60000; if (t > now) return null;
    const isApgar = /Apgar/.test(display), isLab = /pH|pCO2|Base|Glucose/.test(display);
    const r = { resourceType: 'Observation', id: id + '-o' + i, meta: { tag: [TAG] }, status: 'final',
      category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: isLab ? 'laboratory' : (isApgar ? 'survey' : 'vital-signs') }] }],
      code: { coding: [{ system: L, code, display }], text: display }, subject: { reference: 'Patient/' + id },
      effectiveDateTime: iso(t), issued: iso(Math.min(now, t + 3 * 60000)),
      valueQuantity: { value, unit, system: 'http://unitsofmeasure.org', code: unit } };
    if (comps) r.component = comps.map(([label, v]) => ({ code: { text: label }, valueInteger: v }));
    return r;
  }).filter(Boolean);
}

export function capability() {
  return { resourceType: 'CapabilityStatement', status: 'active', date: '2026-12-24', kind: 'instance', fhirVersion: '4.0.1', format: ['json'],
    software: { name: 'NEST synthetic newborn test server (read-only)' },
    rest: [{ mode: 'server', resource: [
      { type: 'Patient', interaction: [{ code: 'read' }] },
      { type: 'Observation', interaction: [{ code: 'search-type' }], searchParam: [{ name: 'patient', type: 'reference' }, { name: 'code', type: 'token' }, { name: 'category', type: 'token' }] }
    ] }] };
}
