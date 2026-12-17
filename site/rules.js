/*
 * How the Model Works: renders the indicators, the full rules table, the per-decision justification,
 * the interaction cards, a worked example and the patient priority-score factors, all from model.js.
 */
(function () {
  'use strict';

  const MODEL = window.MODEL;
  const B = window.Bedwise;
  if (!MODEL || !B) return;

  const { esc, ph, signed, tone } = B;
  const $ = (id) => document.getElementById(id);
  const indById = Object.fromEntries(MODEL.indicators.map((i) => [i.id, i]));

  /* ---------- Counts used in headings ---------- */

  const allFx = MODEL.variables.flatMap((v) => v.options.flatMap((o) => o.fx));
  const optionCount = MODEL.variables.reduce((n, v) => n + v.options.length, 0);
  const counts = {
    variables: MODEL.variables.length,
    options: optionCount,
    indicators: MODEL.indicators.length,
    effects: optionCount * MODEL.indicators.length,
    interactions: MODEL.interactions.length,
    revised: MODEL.variables.reduce((n, v) => n + v.options.reduce((m, o) => m + Object.keys(o.revised || {}).length, 0), 0),
    baseline: MODEL.baseline,
    'fx-min': signed(Math.min(...allFx)),
    'fx-max': signed(Math.max(...allFx)),
  };
  document.querySelectorAll('[data-count]').forEach((el) => {
    if (counts[el.dataset.count] != null) el.textContent = counts[el.dataset.count];
  });

  /* ---------- Indicators ---------- */

  $('ind-table').innerHTML = `
    <thead><tr><th scope="col">Indicator</th><th scope="col">What it measures</th><th scope="col">Course area</th></tr></thead>
    <tbody>${MODEL.indicators.map((ind) => `<tr>
        <th scope="row">${esc(ind.name)}</th>
        <td>${esc(ind.measures)}</td>
        <td>${esc(MODEL.areas[ind.area].label)}</td>
      </tr>`).join('')}</tbody>`;

  /* ---------- Rules table ---------- */

  const head = `<thead><tr>
      <th scope="col">Decision and option</th>
      ${MODEL.indicators.map((i) => `<th scope="col" class="cell">${esc(i.name)}</th>`).join('')}
    </tr></thead>`;
  const bodies = MODEL.variables.map((v) => `
    <tbody>
      <tr class="group"><th scope="rowgroup" colspan="${MODEL.indicators.length + 1}">${esc(v.name)}</th></tr>
      ${v.options.map((o) => `<tr>
          <th scope="row">${esc(o.label)}</th>
          ${o.fx.map((val) => `<td class="cell"><span class="fx" data-tone="${tone(val)}">${signed(val)}</span></td>`).join('')}
        </tr>`).join('')}
    </tbody>`).join('');
  $('rules-table').innerHTML = `<caption>Effect of each option on each indicator, in points. Blue raises a score, red lowers it, and 0 means no effect.</caption>${head}${bodies}`;

  // Effects changed from the data document, read from each option's `revised` field.
  const revisions = MODEL.variables.flatMap((v) => v.options.flatMap((o) =>
    Object.entries(o.revised || {}).map(([id, was]) => ({ v, o, ind: indById[id], was, now: o.fx[MODEL.ids.indexOf(id)] }))));
  if (revisions.length) {
    $('revisions').innerHTML = `
      <summary>${revisions.length} effects revised on 17 December 2026</summary>
      <p>Changed from our data document: eight so that every option has an advantage over each alternative on at least one indicator, and two because who makes the decision does not change how much computing the AI does.</p>
      <ul class="bullets">${revisions.map((r) => `<li>${esc(r.o.label)} · ${esc(r.ind.name)}: ${signed(r.was)} → ${signed(r.now)}</li>`).join('')}</ul>`;
  }

  /* ---------- Justification per decision ---------- */

  // The brief's Step 3: why each relationship exists, what supports it, its assumptions and limitations,
  // and how the scores were set. A list field shows as bullet points.
  const noteField = (x) => (Array.isArray(x) ? `<ul class="bullets">${x.map((t) => `<li>${ph(t)}</li>`).join('')}</ul>` : ph(x));
  $('notes-grid').innerHTML = MODEL.variables.map((v) => {
    const n = MODEL.notes(v);
    return `<article class="card note-card">
        <h3>${esc(v.name)}</h3>
        <dl>
          <div><dt>Why it exists</dt><dd>${noteField(n.why)}</dd></div>
          <div><dt>What supports it</dt><dd>${noteField(n.support)}</dd></div>
          <div><dt>Assumptions and limitations</dt><dd>${noteField(n.limits)}</dd></div>
          <div><dt>How the scores were set</dt><dd>${noteField(n.scores)}</dd></div>
          <div><dt>Course areas</dt><dd>${noteField(n.areas)}</dd></div>
        </dl>
      </article>`;
  }).join('');

  /* ---------- Interactions ---------- */

  $('ix-grid').innerHTML = MODEL.interactions.map((ix) => B.ixCardHTML(ix, { mode: 'link' })).join('');

  /* ---------- Worked example (computed, so it always matches the model) ---------- */

  function calc(state, res, id) {
    const i = MODEL.ids.indexOf(id);
    const terms = MODEL.variables
      .map((v) => ({ label: MODEL.optionOf(state, v.id).label, value: MODEL.optionOf(state, v.id).fx[i] }))
      .filter((t) => t.value);
    res.active.forEach((a) => { if (a.case.fx[id]) terms.push({ label: `draft interaction ${a.interaction.id}`, value: a.case.fx[id] }); });
    const expr = `${MODEL.baseline} ${terms.map((t) => `${t.value > 0 ? '+' : '−'} ${Math.abs(t.value)} (${t.label})`).join(' ')} = ${res.raw[id]}`;
    return res.raw[id] === res.scores[id] ? expr : `${expr}, capped at ${res.scores[id]}`;
  }

  const s0 = MODEL.defaults();
  const r0 = MODEL.score(s0);
  const s1 = { ...s0, V1: 'equity' };
  const r1 = MODEL.score(s1);
  const s2 = { ...s1, V3: 'socio' };
  const r2 = MODEL.score(s2);
  const label = (state, varId) => MODEL.optionOf(state, varId).label;
  const ixNote = (res) => res.active.map((a) => `Draft interaction ${a.interaction.id} applies: ${a.case.note}`).join(' ');

  const steps = [
    { title: 'Start from the default policy: the first option of every decision.', lines: [['HE', s0, r0], ['DP', s0, r0]] },
    { title: `Switch ${MODEL.varById.V1.name} to “${label(s1, 'V1')}”.`, lines: [['HE', s1, r1]], note: ixNote(r1) },
    { title: `Then switch ${MODEL.varById.V3.name} to “${label(s2, 'V3')}”.`, lines: [['HE', s2, r2], ['DP', s2, r2]], note: ixNote(r2) },
  ];
  $('example-steps').innerHTML = steps.map((step, k) => `
    <li>
      <span class="step-num">Step ${k + 1}</span>
      <div>
        <p class="step-title">${esc(step.title)}</p>
        ${step.lines.map(([id, st, res]) => `<p class="calc">${esc(indById[id].name)}: ${esc(calc(st, res, id))}</p>`).join('')}
        ${step.note ? `<p class="step-note">${esc(step.note)}</p>` : ''}
      </div>
    </li>`).join('');
  $('example-summary').innerHTML = `${esc(indById.HE.name)} rises from ${r0.scores.HE} to ${r2.scores.HE}, while ${esc(indById.DP.name.toLowerCase())} falls from ${r0.scores.DP} to ${r2.scores.DP}. `
    + '<a href="simulator.html?try=I1-1">Try step 2 in the simulator</a>';

  /* ---------- Patient priority-score factors ---------- */

  const factors = MODEL.hospital.factors;
  const total = factors.reduce((sum, f) => sum + f.weight, 0);
  B.rankedBars($('factor-bars'), factors.map((f) => ({ name: f.name, sub: f.why, value: f.weight, display: `${f.weight}%` })));
  $('factor-table').innerHTML = `
    <thead><tr><th scope="col">Factor</th><th scope="col">Decision indicators</th><th scope="col">Consequence</th><th scope="col">Why it matters</th><th scope="col" class="num">Weight</th></tr></thead>
    <tbody>${factors.map((f) => `<tr><th scope="row">${esc(f.name)}</th><td>${f.signs.map(esc).join('; ')}</td><td>${esc(f.consequence)}</td><td>${esc(f.why)}</td><td class="num">${f.weight}%</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row">Total</th><td></td><td></td><td></td><td class="num">${total}%</td></tr></tfoot>`;
})();
