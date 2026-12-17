/*
 * Bed prioritization simulator.
 * Renders the seven decisions from MODEL (model.js) beside the seven consequence bars, scores the current
 * policy and animates every change: the option highlight, the bars and numbers, ▲/▼ change badges, and the
 * explanations below the board.
 */
(function () {
  'use strict';

  const MODEL = window.MODEL;
  const B = window.Bedwise;
  if (!MODEL || !B) return;

  const { esc, ph, signed, tone, listJoin, fxChip, meterHTML, setMeter, setHeight, countTo, segmented } = B;
  const $ = (id) => document.getElementById(id);

  const els = {
    board: $('board'),
    decisions: $('decisions'),
    meters: $('meters'),
    tradeoff: $('tradeoff'),
    activeCount: $('active-count'),
    why: $('why-body'),
    ix: $('ix-list'),
    gains: $('gains-list'),
    values: $('values-traded'),
    lenses: $('lens-list'),
    breakdown: $('breakdown-table'),
    status: $('sr-status'),
    mini: $('mini-dash'),
    reset: $('reset'),
    dashboard: $('dashboard'),
  };

  const state = MODEL.defaults();
  let result = MODEL.score(state);
  let metersReady = false;
  const controls = {};

  const LENSES = [
    { name: 'Utilitarianism', text: 'Asks whether total health benefit and speed improve.', ids: ['OE', 'PS'] },
    { name: 'Justice / Rawlsian fairness', text: 'Asks whether the least advantaged are protected.', ids: ['HE'] },
    { name: 'Rights and duties', text: 'Stresses privacy, explanation, appeal, and professional accountability.', ids: ['AC', 'DP', 'PT'] },
  ];

  const indById = Object.fromEntries(MODEL.indicators.map((i) => [i.id, i]));
  const caseKey = (a) => `${a.interaction.id}-${a.interaction.cases.indexOf(a.case) + 1}`;
  const ixSum = (res, id) => res.active.reduce((sum, a) => sum + (a.case.fx[id] || 0), 0);
  const optLabel = (st, varId) => MODEL.optionOf(st, varId).label;
  const meterEl = (id) => els.meters.querySelector(`[data-ind="${id}"]`);
  const stagger = (s) => (B.M ? B.M.stagger(s) : 0);
  const animate = (targets, keyframes, options) => { if (B.animated()) B.M.animate(targets, keyframes, options); };

  function flash(el) {
    if (!el || B.reduced()) return;
    el.classList.remove('flash');
    void el.offsetWidth;
    el.classList.add('flash');
    el.addEventListener('animationend', () => el.classList.remove('flash'), { once: true });
  }

  /* ---------- Decisions ---------- */

  // One row per decision: its name, the options, and a one-line description of the chosen option.
  function renderDecisions() {
    els.decisions.innerHTML = MODEL.variables.map((v) => `
      <div class="dec" data-var="${v.id}">
        <h3 class="dec-title" id="t-${v.id}">${esc(v.name)}</h3>
        <div class="seg" role="radiogroup" aria-labelledby="t-${v.id}" aria-describedby="d-${v.id}">
          <span class="seg-pill" aria-hidden="true"></span>
          ${v.options.map((o) => `<label class="seg-opt"><input type="radio" name="${v.id}" value="${o.id}"${state[v.id] === o.id ? ' checked' : ''}><span>${esc(o.label)}</span></label>`).join('')}
        </div>
        <p class="opt-desc" id="d-${v.id}">${descHTML(MODEL.optionOf(state, v.id))}</p>
      </div>`).join('');

    MODEL.variables.forEach((v) => {
      const row = els.decisions.querySelector(`[data-var="${v.id}"]`);
      controls[v.id] = segmented(row.querySelector('.seg'), (value) => choose({ [v.id]: value }, { kind: 'user', varId: v.id }));
    });
  }

  function descHTML(opt) {
    const link = opt.link ? ` <a href="${opt.link.href}">${esc(opt.link.text)}</a>` : '';
    return `${esc(opt.desc || '')}${link}`;
  }

  function updateDesc(varId) {
    const el = $(`d-${varId}`);
    el.innerHTML = descHTML(MODEL.optionOf(state, varId));
    animate(el, { opacity: [0, 1] }, { duration: 0.3, ease: B.EASE });
  }

  /* ---------- Consequences ---------- */

  function renderMeters() {
    els.meters.innerHTML = MODEL.indicators.map((ind) => meterHTML(ind, 0, { delta: true })).join('');
    B.onView(els.meters, () => {
      MODEL.indicators.forEach((ind, i) => setMeter(meterEl(ind.id), result.scores[ind.id], { delay: 0.15 + i * 0.06, delta: false }));
      metersReady = true;
    });
  }

  function updateMeters() {
    MODEL.indicators.forEach((ind) => setMeter(meterEl(ind.id), result.scores[ind.id], { delta: metersReady }));
  }

  function tradeoffOf(scores) {
    const vals = MODEL.indicators.map((ind) => ({ name: ind.name, v: scores[ind.id] }));
    const max = Math.max(...vals.map((x) => x.v));
    const min = Math.min(...vals.map((x) => x.v));
    return {
      max,
      min,
      gap: max - min,
      top: vals.filter((x) => x.v === max).map((x) => x.name),
      low: vals.filter((x) => x.v === min).map((x) => x.name),
    };
  }

  function tradeoffSentence(t) {
    if (!t.gap) return `All seven indicators are level at ${t.max}.`;
    return `This policy does best on ${listJoin(t.top).toLowerCase()} (${t.max}) and worst on ${listJoin(t.low).toLowerCase()} (${t.min}), a gap of ${t.gap} points.`;
  }

  // Which current choices hold the weakest indicator down, and what those choices support instead.
  function tradeoffDetail(t) {
    const weak = MODEL.indicators.find((ind) => result.scores[ind.id] === t.min);
    const i = MODEL.ids.indexOf(weak.id);
    const drags = MODEL.variables
      .map((v) => {
        const opt = MODEL.optionOf(state, v.id);
        return { v, opt, val: opt.fx[i] };
      })
      .filter((x) => x.val < 0)
      .sort((a, b) => a.val - b.val)
      .slice(0, 2);
    if (!drags.length) return `${weak.name} is the weakest score (${t.min}): none of the current choices lowers it, but few of them raise it.`;
    const supports = new Set();
    drags.forEach(({ opt }) => {
      const best = Math.max(...opt.fx);
      if (best > 0) opt.fx.forEach((val, k) => { if (val === best) supports.add(MODEL.indicators[k].name.toLowerCase()); });
    });
    const choices = listJoin(drags.map(({ v, opt, val }) => `“${opt.label}” (${signed(val)})`));
    return `${weak.name} is the weakest score (${t.min}). The choices holding it down most are ${choices}`
      + (supports.size ? `, which support ${listJoin([...supports])}. Raising ${weak.name.toLowerCase()} means giving up some of that.` : '.');
  }

  function updateTradeoff() {
    const t = tradeoffOf(result.scores);
    els.tradeoff.innerHTML = t.gap ? `
      <div><dt>Strongest</dt><dd>${esc(listJoin(t.top))} · ${t.max}</dd></div>
      <div><dt>Weakest</dt><dd>${esc(listJoin(t.low))} · ${t.min}</dd></div>
      <div><dt>Gap</dt><dd>${t.gap} point${t.gap === 1 ? '' : 's'}</dd></div>`
      : `<div><dt>Balance</dt><dd>${esc(tradeoffSentence(t))}</dd></div>`;
    els.values.textContent = t.gap ? tradeoffDetail(t) : '';
    els.values.hidden = !t.gap;
  }

  // Message at the top of "Why the scores changed", used when a click changes nothing.
  function setWhyTitle(text) {
    let title = els.why.querySelector('.why-title');
    if (!title) {
      title = document.createElement('p');
      title.className = 'why-title';
      els.why.prepend(title);
    }
    title.textContent = text;
    animate(title, { opacity: [0, 1] }, { duration: 0.3, ease: B.EASE });
  }

  /* ---------- Mini dashboard (small screens) ---------- */

  function renderMini() {
    els.mini.innerHTML = `<a href="#dashboard" tabindex="-1" aria-hidden="true">${MODEL.indicators.map((ind) => {
      const v = result.scores[ind.id];
      return `<span class="mini" data-ind="${ind.id}"><b>${v}</b><i><i style="height:${v}%"></i></i><span>${esc(ind.short)}</span></span>`;
    }).join('')}</a>`;

    // Hide it while the full dashboard or the footer is on screen.
    if (!('IntersectionObserver' in window)) return;
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => (e.isIntersecting ? seen.add(e.target) : seen.delete(e.target)));
      els.mini.classList.toggle('is-hidden', seen.size > 0);
    }, { threshold: 0.15 });
    io.observe(els.dashboard);
    const footer = document.querySelector('.site-footer');
    if (footer) io.observe(footer);
  }

  function updateMini(prev) {
    MODEL.indicators.forEach((ind) => {
      const el = els.mini.querySelector(`[data-ind="${ind.id}"]`);
      const v = result.scores[ind.id];
      const d = v - prev.scores[ind.id];
      setHeight(el.querySelector('i > i'), v);
      countTo(el.querySelector('b'), v);
      if (!d) return;
      el.classList.remove('flash-up', 'flash-down');
      el.classList.add(d > 0 ? 'flash-up' : 'flash-down');
      clearTimeout(el._timer);
      el._timer = setTimeout(() => el.classList.remove('flash-up', 'flash-down'), 2600);
    });
  }

  /* ---------- Interactions ---------- */

  function renderInteractions() {
    els.ix.innerHTML = MODEL.interactions.map((ix) => B.ixCardHTML(ix, { mode: 'button' })).join('');
    els.ix.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-try]');
      if (btn) tryCase(btn.dataset.try);
    });
  }

  function updateInteractions() {
    const on = new Set(result.active.map(caseKey));
    MODEL.interactions.forEach((ix) => {
      const card = els.ix.querySelector(`[data-ix="${ix.id}"]`);
      let any = false;
      ix.cases.forEach((c, k) => {
        const isOn = on.has(`${ix.id}-${k + 1}`);
        any = any || isOn;
        card.querySelector(`[data-case="${k + 1}"]`).classList.toggle('is-on', isOn);
      });
      card.classList.toggle('is-active', any);
      const status = card.querySelector('[data-status]');
      status.textContent = any ? 'Active now' : 'Not active';
      status.classList.toggle('chip-on', any);
    });
    const n = result.active.length;
    els.activeCount.innerHTML = n ? `<a href="#interactions">${n} draft interaction${n === 1 ? '' : 's'} active</a>` : 'No draft interactions active';
  }

  // Set up one case of an interaction ("I2-1" = interaction I2, case 1), then show the board.
  function tryCase(key) {
    const [ixId, n] = String(key).split('-');
    const ix = MODEL.interactions.find((x) => x.id === ixId);
    const c = ix && ix.cases[(Number(n) || 1) - 1];
    if (!c) return;
    const patch = Object.fromEntries(Object.entries(c.when).map(([varId, allowed]) =>
      [varId, allowed.includes(state[varId]) ? state[varId] : allowed[0]]));
    const apply = () => choose(patch, { kind: 'try', ix });

    const r = els.board.getBoundingClientRect();
    if (r.top >= 0 && r.top < window.innerHeight * 0.5) { apply(); return; }
    els.board.scrollIntoView({ behavior: B.reduced() ? 'auto' : 'smooth', block: 'start' });
    setTimeout(apply, B.reduced() ? 0 : 650);
  }

  /* ---------- Why the scores changed ---------- */

  function renderWhyIntro() {
    els.why.innerHTML = `
      <p class="why-title">Change any decision above to see which scores move and why.</p>
      <p class="why-empty">The simulator starts from the first option of every decision. Each indicator starts at ${MODEL.baseline}; every chosen option then adds or subtracts points, and any active draft interaction adds its own effect. Scores are capped between 0 and 100.</p>`;
  }

  function updateWhy(prevState, prev, meta, changed) {
    const before = new Set(prev.active.map(caseKey));
    const after = new Set(result.active.map(caseKey));
    const turnedOn = result.active.filter((a) => !before.has(caseKey(a)));
    const turnedOff = prev.active.filter((a) => !after.has(caseKey(a)));

    const rows = MODEL.indicators.map((ind, i) => {
      const rawTo = result.raw[ind.id];
      if (prev.raw[ind.id] === rawTo) return null;
      const reasons = changed.map((v) => {
        const a = MODEL.optionOf(prevState, v.id).fx[i];
        const b = MODEL.optionOf(state, v.id).fx[i];
        return a === b ? null : `${v.name}: ${signed(b)} (was ${signed(a)})`;
      }).filter(Boolean);
      const ixFrom = ixSum(prev, ind.id);
      const ixTo = ixSum(result, ind.id);
      if (ixFrom !== ixTo) reasons.push(`Draft interactions: ${signed(ixTo)} (was ${signed(ixFrom)})`);
      if (rawTo > 100) reasons.push(`Raw total ${rawTo}, capped at 100`);
      if (rawTo < 0) reasons.push(`Raw total ${signed(rawTo)}, capped at 0`);
      const from = prev.scores[ind.id];
      const to = result.scores[ind.id];
      return { ind, from, to, d: to - from, reasons };
    }).filter(Boolean).sort((x, y) => Math.abs(y.d) - Math.abs(x.d));

    let title;
    if (meta.kind === 'reset') {
      title = 'You reset every decision to its first option.';
    } else if (meta.kind === 'try') {
      title = `You set up draft interaction <strong>${esc(meta.ix.id)}</strong>: ${esc(meta.ix.title)}.`;
    } else {
      const v = MODEL.varById[meta.varId];
      title = `You changed <strong>${esc(v.name)}</strong> from “${esc(optLabel(prevState, v.id))}” to “${esc(optLabel(state, v.id))}”.`;
    }

    const rowHTML = (r) => `
      <li class="why-item">
        <span class="arrow ${r.d > 0 ? 'up' : r.d < 0 ? 'down' : ''}" aria-hidden="true">${r.d > 0 ? '▲' : r.d < 0 ? '▼' : '•'}</span>
        <span class="name">${esc(r.ind.name)}</span>
        <span class="move">${r.from} → ${r.to}${r.d ? ` (${signed(r.d)})` : ''}</span>
        <span class="reasons">${esc(r.reasons.join(' · '))}</span>
      </li>`;
    const notes = [
      ...turnedOn.map((a) => `<div class="ix-note"><strong>${esc(a.interaction.id)} now applies.</strong> ${esc(a.case.note)} <span class="then">${Object.entries(a.case.fx).map(([id, v]) => fxChip(id, v)).join(' ')}</span></div>`),
      ...turnedOff.map((a) => `<div class="ix-note off"><strong>${esc(a.interaction.id)} no longer applies.</strong> ${esc(a.interaction.title)}.</div>`),
    ];
    const activeNow = result.active.length;

    els.why.innerHTML = `
      <p class="why-title">${title}</p>
      <div class="why-grid">
        <div>${rows.length ? `<ul class="why-list">${rows.map(rowHTML).join('')}</ul>` : '<p class="why-empty">No indicator changed: the options you swapped have the same effects here.</p>'}</div>
        <div class="why-ix">
          ${notes.join('') || '<p class="ix-note off">No draft interaction switched on or off with this change.</p>'}
          <p class="small muted">${activeNow ? `${activeNow} draft interaction${activeNow === 1 ? ' is' : 's are'} active in total.` : 'No draft interaction is active right now.'} <a href="#interactions">See all interactions</a></p>
        </div>
      </div>`;
    animate([...els.why.querySelectorAll('.why-item, .ix-note')], { opacity: [0, 1], y: [8, 0] }, { delay: stagger(0.05), duration: 0.4, ease: B.EASE });
    return { rows, turnedOn, turnedOff };
  }

  /* ---------- Who gains, who loses ---------- */

  function renderGains() {
    els.gains.innerHTML = MODEL.variables.map((v) => `
      <article class="card gl-card" data-gl="${v.id}">
        <span class="vname">${esc(v.name)}</span>
        <div class="gl-body" data-gl-body></div>
      </article>`).join('');
    MODEL.variables.forEach((v) => updateGain(v.id, false));
  }

  function updateGain(varId, animateIn = true) {
    const v = MODEL.varById[varId];
    const opt = MODEL.optionOf(state, varId);
    const who = MODEL.who(v, opt);
    const body = els.gains.querySelector(`[data-gl="${varId}"] [data-gl-body]`);
    body.innerHTML = `
      <p class="opt">${esc(opt.label)}</p>
      <p class="small"><strong>Gains:</strong> ${ph(who.gains)}</p>
      <p class="small"><strong>Loses:</strong> ${ph(who.loses)}</p>`;
    if (animateIn) animate(body, { opacity: [0, 1], y: [6, 0] }, { duration: 0.4, ease: B.EASE });
  }

  /* ---------- Ethical lenses ---------- */

  function renderLenses() {
    els.lenses.innerHTML = LENSES.map((lens) => `
      <article class="card lens">
        <h3>${esc(lens.name)}</h3>
        <p>${esc(lens.text)}</p>
        <div class="meters compact">${lens.ids.map((id) => meterHTML(indById[id], result.scores[id])).join('')}</div>
      </article>`).join('');
  }

  function updateLenses() {
    els.lenses.querySelectorAll('.meter').forEach((m) => setMeter(m, result.scores[m.dataset.ind], { delta: false }));
  }

  /* ---------- Full calculation table ---------- */

  // One column per indicator, read from top to bottom: the starting value, the effect of each chosen
  // option, any active draft interaction, then the raw total and the score.
  function updateBreakdown() {
    const inds = MODEL.indicators;
    const fxCell = (val) => `<td class="num"><span class="fx" data-tone="${tone(val)}">${signed(val)}</span></td>`;
    const rows = MODEL.variables.map((v) => {
      const opt = MODEL.optionOf(state, v.id);
      return `<tr><th scope="row">${esc(v.name)}<span class="sub">${esc(opt.label)}</span></th>${opt.fx.map(fxCell).join('')}</tr>`;
    }).join('');
    els.breakdown.innerHTML = `<caption class="sr-only">Score breakdown for your current choices</caption>
      <thead><tr><th scope="col">Step</th>${inds.map((ind) => `<th scope="col" class="num ind-col">${esc(ind.name)}</th>`).join('')}</tr></thead>
      <tbody>
        <tr><th scope="row">Starting value</th>${inds.map(() => `<td class="num">${MODEL.baseline}</td>`).join('')}</tr>
        ${rows}
        <tr><th scope="row">Draft interactions</th>${inds.map((ind) => fxCell(ixSum(result, ind.id))).join('')}</tr>
      </tbody>
      <tfoot>
        <tr class="raw-row"><th scope="row">Raw total</th>${inds.map((ind) => `<td class="num">${result.raw[ind.id]}</td>`).join('')}</tr>
        <tr class="score-row"><th scope="row">Score</th>${inds.map((ind) => `<td class="num total">${result.scores[ind.id]}</td>`).join('')}</tr>
      </tfoot>`;
  }

  function announce(prev) {
    const moved = MODEL.indicators
      .filter((ind) => prev.scores[ind.id] !== result.scores[ind.id])
      .map((ind) => `${ind.name} ${result.scores[ind.id] > prev.scores[ind.id] ? 'up' : 'down'} to ${result.scores[ind.id]}`);
    els.status.textContent = `${moved.length ? moved.join('. ') : 'No indicator changed'}. ${tradeoffSentence(tradeoffOf(result.scores))}`;
  }

  /* ---------- Apply a change ---------- */

  function choose(patch, meta) {
    const prevState = { ...state };
    const prev = result;
    Object.assign(state, patch);
    const changed = MODEL.variables.filter((v) => prevState[v.id] !== state[v.id]);

    if (!changed.length) {
      if (meta.kind === 'try') {
        flash(els.ix.querySelector(`[data-ix="${meta.ix.id}"]`));
        setWhyTitle(`Draft interaction ${meta.ix.id} is already set up.`);
      } else if (meta.kind === 'reset') {
        setWhyTitle('Already at the default policy: the first option of every decision.');
      }
      return;
    }

    result = MODEL.score(state);
    changed.forEach((v) => {
      if (meta.kind !== 'user') {
        const input = els.decisions.querySelector(`input[name="${v.id}"][value="${state[v.id]}"]`);
        if (input) input.checked = true;
        controls[v.id].place(true);
        flash(els.decisions.querySelector(`[data-var="${v.id}"]`));
      }
      updateDesc(v.id);
      updateGain(v.id);
    });

    updateMeters();
    updateMini(prev);
    updateTradeoff();
    updateInteractions();
    updateWhy(prevState, prev, meta, changed);
    updateLenses();
    updateBreakdown();
    announce(prev);
    if (meta.kind === 'try') flash(els.ix.querySelector(`[data-ix="${meta.ix.id}"]`));
  }

  /* ---------- Start ---------- */

  renderDecisions();
  renderMeters();
  renderMini();
  renderInteractions();
  renderGains();
  renderLenses();
  renderWhyIntro();
  updateTradeoff();
  updateInteractions();
  updateBreakdown();

  els.reset.addEventListener('click', () => choose(MODEL.defaults(), { kind: 'reset' }));

  // simulator.html?try=I2-1 sets up an interaction case (used by links on How the Model Works).
  const tryParam = new URLSearchParams(window.location.search).get('try');
  if (tryParam) setTimeout(() => tryCase(tryParam), B.reduced() ? 0 : 900);
})();
