// NEST · FHIR read-only mapping.
// Turns a FHIR R4 Patient plus a list of Observations into the values NEST pre-fills on the admit screen:
// time of birth, birth weight, gestational age, Apgars, cord gases, baby blood gases and glucose.
// Nothing here writes to the EHR. Values that are missing, in an unknown unit or out of range are left for
// manual entry and listed with the reason, so the team always sees what came from the record and what didn't.
(function (root) {
  'use strict';
  var L = 'http://loinc.org';

  // ---- LOINC codes NEST asks for (checked against loinc.org panels, Dec 2026) ----
  var CODES = {
    birthWeight: ['8339-4'],                    // Birth weight Measured
    bodyWeight: ['29463-7', '3141-9'],          // Body weight (fallback when no birth weight is charted)
    ga: ['76516-4', '18185-9', '11884-4', '49051-6'], // GA at birth; GA; GA estimated; GA in weeks
    birthTime: ['21112-8'],                     // Birth date (some systems chart it as an observation)
    apgar: { '9272-6': 0, '9274-2': 1, '9271-8': 2 }, // 1, 5 and 10 minute Apgar score
    glucose: { '2339-0': 'blood', '41653-7': 'capillary (meter)', '32016-8': 'capillary', '2345-7': 'serum/plasma', '2341-6': 'blood' },
    // gas analytes by specimen: [pH, pCO2, base excess, base deficit]
    gas: {
      cordArt: ['28646-8', '28644-3', '28638-5', '30317-2'],
      cordVen: ['28647-6', '28645-0', '28639-3', '28637-7'],
      art:     ['2744-1', '2019-8', '1925-7', '1922-4'],
      ven:     ['2746-6', '2021-4', '1927-3', '1924-0'],
      cap:     ['2745-8', '2020-6', '1926-5', '1923-2'],
      blood:   ['11558-4', '11557-6', '11555-0', '30318-0']
    }
  };
  var GAS_FIELDS = ['ph', 'pco2', 'be', 'bd'];
  var GAS_LOOKUP = {};
  Object.keys(CODES.gas).forEach(function (src) { CODES.gas[src].forEach(function (c, i) { GAS_LOOKUP[c] = { src: src, field: GAS_FIELDS[i] }; }); });

  function allCodes() {
    var out = [].concat(CODES.birthWeight, CODES.bodyWeight, CODES.ga, CODES.birthTime, Object.keys(CODES.apgar), Object.keys(CODES.glucose));
    Object.keys(CODES.gas).forEach(function (k) { out = out.concat(CODES.gas[k]); });
    return out;
  }

  function loincOf(r) {
    var cs = (r && r.code && r.code.coding) || [];
    for (var i = 0; i < cs.length; i++) { if (cs[i].system === L || (cs[i].system || '').indexOf('loinc') >= 0) return cs[i].code; }
    return null;
  }
  function whenOf(r) {
    var t = r.effectiveDateTime || (r.effectivePeriod && r.effectivePeriod.start) || r.effectiveInstant || r.issued;
    var ms = t ? Date.parse(t) : NaN; return isFinite(ms) ? ms : null;
  }
  function usable(r) {
    var st = r && r.status; return r && r.resourceType === 'Observation' && st !== 'entered-in-error' && st !== 'cancelled' && st !== 'registered';
  }
  function qty(r) {
    if (r.valueQuantity && r.valueQuantity.value != null) return { v: Number(r.valueQuantity.value), u: String(r.valueQuantity.code || r.valueQuantity.unit || '').trim() };
    if (r.valueInteger != null) return { v: Number(r.valueInteger), u: '' };
    if (r.valueString != null && isFinite(parseFloat(r.valueString))) return { v: parseFloat(r.valueString), u: '' };
    if (r.valueCodeableConcept) { var n = parseFloat((r.valueCodeableConcept.coding && r.valueCodeableConcept.coding[0] && r.valueCodeableConcept.coding[0].code) || r.valueCodeableConcept.text); if (isFinite(n)) return { v: n, u: '' }; }
    return null;
  }

  // ---- unit conversions; an unknown unit is rejected rather than guessed ----
  function toKg(q) {
    var u = q.u.toLowerCase();
    if (u === 'kg') return q.v; if (u === 'g') return q.v / 1000;
    if (u === '[lb_av]' || u === 'lb' || u === 'lbs') return q.v * 0.45359237;
    if (u === '[oz_av]' || u === 'oz') return q.v * 0.028349523;
    if (u === '') return q.v >= 200 ? q.v / 1000 : q.v;
    return null;
  }
  function toMgDl(q) {
    var u = q.u.toLowerCase();
    if (u === 'mg/dl' || u === '') return q.v; if (u === 'mmol/l') return q.v * 18.016;
    return null;
  }
  function toMmHg(q) {
    var u = q.u.toLowerCase();
    if (u === 'mm[hg]' || u === 'mmhg' || u === '') return q.v; if (u === 'kpa') return q.v * 7.50062;
    return null;
  }
  function toMmolL(q) {
    var u = q.u.toLowerCase(); if (u === 'mmol/l' || u === 'meq/l' || u === '') return q.v; return null;
  }
  function gaOf(q, str) {
    if (str) { var m = String(str).trim().match(/^(\d{2})\s*(?:\+|w|wk|wks|weeks?|\s)\s*(\d)?/i); if (m) return { w: Number(m[1]), d: m[2] != null ? Number(m[2]) : 0 }; }
    if (!q) return null; var u = q.u.toLowerCase(), days;
    if (u === 'wk' || u === 'weeks' || u === 'week' || u === '') days = Math.round(q.v * 7);
    else if (u === 'd' || u === 'days' || u === 'day') days = Math.round(q.v);
    else return null;
    return { w: Math.floor(days / 7), d: days % 7 };
  }

  var APGAR_PARTS = [['appearance', /appear|colou?r/i], ['pulse', /pulse|heart/i], ['grimace', /grimace|reflex|irrit/i], ['activity', /activity|tone|muscle/i], ['resp', /resp|breath/i]];

  // birth time: Patient.birthDate + the standard patient-birthTime extension
  function birthOf(patient) {
    if (!patient) return null;
    var ext = (patient._birthDate && patient._birthDate.extension) || [];
    for (var i = 0; i < ext.length; i++) {
      if (/patient-birthTime$/.test(ext[i].url || '') && ext[i].valueDateTime) { var ms = Date.parse(ext[i].valueDateTime); if (isFinite(ms)) return { ms: ms, exact: true, from: 'Patient.birthDate + birthTime extension' }; }
    }
    if (patient.birthDate) { var d = Date.parse(patient.birthDate + (patient.birthDate.length > 10 ? '' : 'T00:00:00')); if (isFinite(d)) return { ms: d, exact: patient.birthDate.length > 10, from: 'Patient.birthDate' }; }
    return null;
  }

  function hm(ms) { var d = new Date(ms); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

  // ---- main entry point ----
  function map(patient, observations, opts) {
    opts = opts || {};
    var now = opts.now || Date.now();
    var obs = (observations || []).filter(usable);
    var out = { v: 1, fetchedAt: now, fields: {}, notes: [], gases: { cordArt: null, cordVen: null, baby: [] }, glucose: [], apgar: { comps: {}, tot: {} } };

    // Time of birth
    var b = birthOf(patient);
    if (!b) { var bt = obs.filter(function (r) { return CODES.birthTime.indexOf(loincOf(r)) >= 0 && r.valueDateTime; })[0]; if (bt) { var ms = Date.parse(bt.valueDateTime); if (isFinite(ms)) b = { ms: ms, exact: true, from: 'Observation LOINC 21112-8' }; } }
    var ageDays = b ? (now - b.ms) / 86400000 : null;
    var newborn = ageDays != null && ageDays >= -0.05 && ageDays <= 28;
    out.newborn = newborn;
    if (b && newborn && b.exact) { out.birth = { ms: b.ms, hm: hm(b.ms) }; out.fields.birth = { ok: true, text: new Date(b.ms).toLocaleString(), from: b.from }; }
    else if (b && newborn) out.fields.birth = { ok: false, text: 'Only the date of birth is in the record — enter the time by hand', from: b.from };
    else if (b) out.fields.birth = { ok: false, text: 'Test patient is not a newborn (born ' + String(patient.birthDate) + ') — enter the time by hand', from: b.from };
    else out.fields.birth = { ok: false, text: 'No birth date or time in the record' };

    // Results window: the first 72 h of life for a newborn. Sandbox test patients are adults or children, so for them
    // the latest results are used instead, clearly labelled, so the demo still shows the mapping working.
    var lo = -Infinity, hi = Infinity;
    if (out.birth) { lo = out.birth.ms - 30 * 60000; hi = out.birth.ms + 72 * 3600000; }
    else if (!newborn && b) out.notes.push('This test patient is not a newborn, so NEST used their most recent results to show the mapping. A real admission only uses results from the first 72 hours of life.');
    function inWin(r) { var t = whenOf(r); return t == null ? !out.birth : (t >= lo && t <= hi); }

    // Birth weight (body weight only within the first day, or for a non-newborn test patient)
    var bwObs = obs.filter(function (r) { return CODES.birthWeight.indexOf(loincOf(r)) >= 0; });
    var bwFrom = 'Birth weight (LOINC 8339-4)';
    if (!bwObs.length) { bwObs = obs.filter(function (r) { var t = whenOf(r); return CODES.bodyWeight.indexOf(loincOf(r)) >= 0 && (!out.birth || (t != null && t <= out.birth.ms + 24 * 3600000)); }); bwFrom = 'Body weight (LOINC ' + (bwObs[0] ? loincOf(bwObs[0]) : '29463-7') + ')'; }
    bwObs.sort(function (a, b2) { return (whenOf(a) || 0) - (whenOf(b2) || 0); });
    var bwPick = out.birth ? bwObs[0] : bwObs[bwObs.length - 1];
    if (bwPick) {
      var q = qty(bwPick), kg = q ? toKg(q) : null;
      if (kg != null && kg >= 0.3 && kg <= 7) { out.bwKg = Math.round(kg * 1000) / 1000; out.fields.bw = { ok: true, text: Math.round(kg * 1000) + ' g', from: bwFrom }; }
      else out.fields.bw = { ok: false, text: q ? ('Weight ' + q.v + ' ' + q.u + ' is not a newborn weight or unit — enter by hand') : 'Weight has no number — enter by hand', from: bwFrom };
    } else out.fields.bw = { ok: false, text: 'No birth weight in the record' };

    // Gestational age
    var gaObs = obs.filter(function (r) { return CODES.ga.indexOf(loincOf(r)) >= 0; });
    gaObs.sort(function (a, b2) { return CODES.ga.indexOf(loincOf(a)) - CODES.ga.indexOf(loincOf(b2)) || (whenOf(b2) || 0) - (whenOf(a) || 0); });
    var gaHit = null;
    for (var gi = 0; gi < gaObs.length && !gaHit; gi++) { var g = gaOf(qty(gaObs[gi]), gaObs[gi].valueString); if (g && g.w >= 20 && g.w <= 44) gaHit = { ga: g, code: loincOf(gaObs[gi]) }; }
    if (gaHit) { out.ga = { w: String(gaHit.ga.w), d: String(gaHit.ga.d) }; out.fields.ga = { ok: true, text: gaHit.ga.w + '+' + gaHit.ga.d + ' wk', from: 'LOINC ' + gaHit.code }; }
    else out.fields.ga = { ok: false, text: gaObs.length ? 'Gestational age is in a form NEST can’t read — enter by hand' : 'No gestational age in the record' };

    // Apgars: totals (1, 5, 10 min) and, if the record has them, the five components
    var apN = 0;
    obs.filter(function (r) { return CODES.apgar[loincOf(r)] != null; }).forEach(function (r) {
      var col = CODES.apgar[loincOf(r)], q2 = qty(r);
      if (q2 && q2.v >= 0 && q2.v <= 10 && out.apgar.tot[col] == null) { out.apgar.tot[col] = Math.round(q2.v); apN++; }
      (r.component || []).forEach(function (c) {
        var label = (c.code && (c.code.text || (c.code.coding && c.code.coding[0] && c.code.coding[0].display))) || '';
        var part = APGAR_PARTS.filter(function (p) { return p[1].test(label); })[0]; var cq = qty(c);
        if (part && cq && cq.v >= 0 && cq.v <= 2) out.apgar.comps[part[0] + '.' + col] = Math.round(cq.v);
      });
    });
    var apText = ['1′', '5′', '10′'].map(function (l, i) { return l + ' ' + (out.apgar.tot[i] != null ? out.apgar.tot[i] : '—'); }).join(' · ');
    out.fields.apgar = apN ? { ok: true, text: apText + (Object.keys(out.apgar.comps).length ? ' (with components)' : ' (totals only)'), from: 'LOINC 9272-6 · 9274-2 · 9271-8' } : { ok: false, text: 'No Apgar scores in the record' };

    // Gases: group analytes by specimen and time (same minute = same sample)
    var groups = {};
    obs.forEach(function (r) {
      var code = loincOf(r), hit = GAS_LOOKUP[code]; if (!hit || !inWin(r)) return;
      var t = whenOf(r), key = hit.src + '|' + (t != null ? Math.round(t / 60000) : 'x');
      var gp = groups[key] || (groups[key] = { src: hit.src, t: t });
      var q3 = qty(r); if (!q3) return;
      var val = hit.field === 'pco2' ? toMmHg(q3) : (hit.field === 'ph' ? q3.v : toMmolL(q3));
      if (val == null) { out.notes.push('Skipped a ' + hit.field + ' result in an unknown unit (' + q3.u + ').'); return; }
      gp[hit.field] = val;
    });
    var glist = Object.keys(groups).map(function (k) { return groups[k]; }).map(function (gp) {
      var be = gp.be != null ? gp.be : (gp.bd != null ? -Math.abs(gp.bd) : null);
      var ok = (gp.ph == null || (gp.ph >= 6.5 && gp.ph <= 7.8)) && (gp.pco2 == null || (gp.pco2 >= 10 && gp.pco2 <= 160)) && (be == null || Math.abs(be) <= 35);
      if (!ok) { out.notes.push('Skipped a gas with a value outside NEST’s safe entry range.'); return null; }
      if (gp.ph == null && be == null) return null;
      var o = { ph: gp.ph != null ? Number(gp.ph).toFixed(2) : '', pco2: gp.pco2 != null ? String(Math.round(gp.pco2)) : '', bd: be != null ? String(Math.round(be * 10) / 10) : '', bdPos: be != null && be > 0, at: gp.t, src: gp.src };
      return o;
    }).filter(Boolean).sort(function (a, b2) { return (a.at || 0) - (b2.at || 0); });
    if (!out.birth) glist = glist.slice(-6);
    glist.forEach(function (gs) {
      if (gs.src === 'cordArt' || gs.src === 'cordVen') { if (!out.gases[gs.src]) out.gases[gs.src] = gs; return; }
      var type = gs.src === 'ven' ? 'ven' : (gs.src === 'cap' ? 'cap' : 'art');
      out.gases.baby.push({ ph: gs.ph, pco2: gs.pco2, bd: gs.bd, bdPos: gs.bdPos, type: type, time: gs.at != null ? hm(gs.at) : '', at: gs.at, unstated: gs.src === 'blood' });
    });
    if (out.gases.baby.some(function (x) { return x.unstated; })) out.notes.push('A blood gas had no specimen type (arterial, venous or capillary) in the record. NEST shows it as arterial — check and change it if needed.');
    var cordN = (out.gases.cordArt ? 1 : 0) + (out.gases.cordVen ? 1 : 0);
    out.fields.cord = cordN ? { ok: true, text: [out.gases.cordArt ? 'Arterial pH ' + (out.gases.cordArt.ph || '—') + ', BE ' + (out.gases.cordArt.bd || '—') : '', out.gases.cordVen ? 'Venous pH ' + (out.gases.cordVen.ph || '—') + ', BE ' + (out.gases.cordVen.bd || '—') : ''].filter(Boolean).join(' · '), from: 'Cord gas panels (LOINC 51974-4, 51972-8)' } : { ok: false, text: 'No cord gases in the record' };
    out.fields.gas = out.gases.baby.length ? { ok: true, text: out.gases.baby.length + ' blood gas' + (out.gases.baby.length > 1 ? 'es' : '') + ' · first pH ' + (out.gases.baby[0].ph || '—'), from: 'Arterial, venous and capillary gas codes' } : { ok: false, text: 'No blood gases in the record' };

    // Glucose
    var glu = obs.filter(function (r) { return CODES.glucose[loincOf(r)] && inWin(r); }).map(function (r) {
      var q4 = qty(r), mg = q4 ? toMgDl(q4) : null; if (mg == null || mg < 5 || mg > 800) return null;
      return { v: Math.round(mg), at: whenOf(r), kind: CODES.glucose[loincOf(r)], code: loincOf(r) };
    }).filter(Boolean).sort(function (a, b2) { return (a.at || 0) - (b2.at || 0); });
    if (!out.birth) glu = glu.slice(-6);
    out.glucose = glu;
    out.fields.glucose = glu.length ? { ok: true, text: glu.map(function (x) { return x.v; }).join(', ') + ' mg/dL', from: 'Glucose codes (blood, capillary, plasma)' } : { ok: false, text: 'No glucose results in the record' };

    out.filledCount = Object.keys(out.fields).filter(function (k) { return out.fields[k].ok; }).length;
    return out;
  }

  var api = { CODES: CODES, allCodes: allCodes, map: map, loincOf: loincOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NESTFHIR = api;
})(typeof window !== 'undefined' ? window : this);
