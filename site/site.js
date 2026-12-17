/*
 * Bedwise shared UI: navigation, Motion helpers and the components
 * (meters, segmented controls, ranked bars, interaction cards) used on several pages.
 * Motion (window.Motion) is optional: without it, or with reduced motion, values update instantly.
 */
(function () {
  'use strict';

  const root = document.documentElement;
  const M = window.Motion || null;
  const MODEL = window.MODEL || null;
  const reduceQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => reduceQuery.matches;
  const animated = () => Boolean(M) && !reduced();
  const EASE = [0.22, 1, 0.36, 1];

  if (M) root.classList.add('has-motion');

  /* ---------- Helpers ---------- */

  const esc = (value) => String(value).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const MINUS = '−';
  const signed = (v) => (v > 0 ? `+${v}` : v < 0 ? `${MINUS}${Math.abs(v)}` : '0');
  const tone = (v) => {
    if (!v) return 'z';
    const size = Math.abs(v) <= 5 ? 1 : Math.abs(v) <= 15 ? 2 : 3;
    return (v > 0 ? 'p' : 'n') + size;
  };
  const listJoin = (items) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);
  // Wrap "[Placeholder: …]" text so the group can spot what is still missing.
  const ph = (text) => esc(text).replace(/\[Placeholder:[^\]]*\]/g, (m) => `<span class="ph">${m}</span>`);

  const indById = MODEL ? Object.fromEntries(MODEL.indicators.map((i) => [i.id, i])) : {};

  // Signed effect on an indicator, with the indicator named in full: "Healthcare equity +20".
  function fxChip(id, value) {
    const name = indById[id] ? indById[id].name : id;
    return `<span class="fx" data-tone="${tone(value)}">${esc(name)} ${signed(value)}</span>`;
  }

  // One indicator: its name, its score and a bar from 0 to 100, with a notch at the starting value (50).
  function meterHTML(ind, value, opts = {}) {
    return `<div class="meter" data-ind="${ind.id}" data-v="${value}">
        <div class="meter-top">
          <span class="meter-name" title="${esc(ind.measures)}">${esc(ind.name)}</span>
          ${opts.delta ? '<span class="meter-delta" aria-hidden="true"></span>' : ''}
          <span class="meter-value" data-value>${value}</span>
        </div>
        <div class="meter-track" aria-hidden="true">${opts.base === false ? '' : '<span class="meter-base"></span>'}<span class="meter-fill" style="width:${value}%"></span></div>
      </div>`;
  }

  // Spring a width (in %) to a new value. `soft` avoids overshoot for bars with a label at the tip.
  function setWidth(el, pct, opts = {}) {
    const width = `${pct}%`;
    if (!animated()) { el.style.width = width; return; }
    const spring = opts.soft ? { stiffness: 120, damping: 22 } : { stiffness: 190, damping: 22 };
    M.animate(el, { width }, { type: 'spring', ...spring, delay: opts.delay || 0 });
  }

  function setHeight(el, pct, opts = {}) {
    const height = `${pct}%`;
    if (!animated()) { el.style.height = height; return; }
    M.animate(el, { height }, { type: 'spring', stiffness: 190, damping: 22, delay: opts.delay || 0 });
  }

  // Count the number shown in `el` up or down to `to`.
  function countTo(el, to, opts = {}) {
    const from = Number(el.textContent) || 0;
    if (el._count) el._count.stop();
    el._count = null;
    if (!animated() || from === to) { el.textContent = to; return; }
    el._count = M.animate(from, to, {
      duration: 0.7,
      delay: opts.delay || 0,
      ease: EASE,
      onUpdate: (v) => { el.textContent = Math.round(v); },
    });
  }

  // ▲ +N / ▼ −N badge that shows for a few seconds after a change.
  function flashDelta(el, d) {
    if (!el || !d) return;
    clearTimeout(el._timer);
    el.textContent = `${d > 0 ? '▲' : '▼'} ${signed(d)}`;
    el.className = `meter-delta ${d > 0 ? 'up' : 'down'}`;
    if (animated()) {
      M.animate(el, { opacity: [0, 1], y: [6, 0], scale: [0.85, 1] }, { duration: 0.35, ease: EASE });
      el._timer = setTimeout(() => M.animate(el, { opacity: 0 }, { duration: 0.5 }), 2600);
    } else {
      el.style.opacity = '1';
      el._timer = setTimeout(() => { el.style.opacity = '0'; }, 2600);
    }
  }

  function setMeter(meter, value, opts = {}) {
    if (!meter) return;
    const prev = Number(meter.dataset.v);
    meter.dataset.v = value;
    setWidth(meter.querySelector('.meter-fill'), value, opts);
    countTo(meter.querySelector('[data-value]'), value, opts);
    if (opts.delta !== false && !Number.isNaN(prev) && prev !== value) {
      flashDelta(meter.querySelector('.meter-delta'), value - prev);
    }
  }

  // Segmented control built from native radio buttons, with a pill that springs to the checked option.
  function segmented(seg, onChange) {
    const pill = seg.querySelector('.seg-pill');
    const opts = [...seg.querySelectorAll('.seg-opt')];

    function place(animate) {
      const checked = opts.find((o) => o.querySelector('input').checked);
      opts.forEach((o) => o.classList.toggle('is-checked', o === checked));
      if (!checked || !pill) return;
      const to = {
        left: `${checked.offsetLeft}px`,
        top: `${checked.offsetTop}px`,
        width: `${checked.offsetWidth}px`,
        height: `${checked.offsetHeight}px`,
      };
      if (M) {
        M.animate(pill, to, animate && !reduced()
          ? { type: 'spring', stiffness: 420, damping: 32 }
          : { duration: 0 });
      } else {
        if (!animate || reduced()) seg.classList.add('no-anim');
        Object.assign(pill.style, to);
        void pill.offsetWidth;
        seg.classList.remove('no-anim');
      }
    }

    seg.addEventListener('change', (event) => {
      place(true);
      if (onChange) onChange(event.target.value, event);
    });
    if ('ResizeObserver' in window) new ResizeObserver(() => place(false)).observe(seg);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => place(false));
    place(false);
    return { place };
  }

  function onView(el, callback) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { callback(); return; }
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { io.disconnect(); callback(); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    io.observe(el);
  }

  // Ranked horizontal bars (one hue) with the value printed at the bar tip.
  function rankedBars(list, rows, opts = {}) {
    if (!list) return;
    const max = opts.max || Math.max(...rows.map((r) => r.value));
    list.innerHTML = rows.map((r) => `
      <li class="bar-row">
        <div class="bar-label"><span class="bar-name">${esc(r.name)}</span>${r.sub ? `<span class="bar-sub">${esc(r.sub)}</span>` : ''}</div>
        <div class="bar-track"><span class="bar-fill" aria-hidden="true" data-p="${(r.value / max) * 100}"></span><span class="bar-value">${esc(r.display != null ? r.display : r.value)}</span></div>
      </li>`).join('');
    const fills = [...list.querySelectorAll('.bar-fill')];
    onView(list, () => fills.forEach((f, i) => setWidth(f, Number(f.dataset.p), { soft: true, delay: 0.1 + i * 0.06 })));
  }

  /* ---------- Interaction cards (Simulator and How the Model Works) ---------- */

  function caseText(c) {
    return Object.entries(c.when).map(([varId, allowed]) => {
      const v = MODEL.varById[varId];
      const labels = allowed.map((id) => `“${esc(v.options.find((o) => o.id === id).label)}”`);
      return `<strong>${esc(v.name)}</strong> is ${labels.join(' or ')}`;
    }).join(' <span class="kw">and</span> ');
  }

  function ixCardHTML(ix, opts = {}) {
    const [a, b] = ix.pair.map((id) => MODEL.varById[id]);
    const tryControl = (k) => {
      const key = `${ix.id}-${k + 1}`;
      if (opts.mode === 'button') return `<button class="btn btn-ghost btn-sm" type="button" data-try="${key}">Try this case</button>`;
      if (opts.mode === 'link') return `<a class="btn btn-ghost btn-sm" href="simulator.html?try=${key}">Try it in the simulator</a>`;
      return '';
    };
    return `<article class="card ix-card" data-ix="${ix.id}">
        <div class="ix-top">
          <span class="ix-pair">${ix.id} · ${esc(a.name)} × ${esc(b.name)}</span>
          <span class="chip chip-draft">Draft: group to verify</span>
        </div>
        <h3>${esc(ix.title)}</h3>
        <div class="ix-cases">
          ${ix.cases.map((c, k) => `
            <div class="ix-case" data-case="${k + 1}">
              <div><span class="kw">If</span>${caseText(c)}</div>
              <div class="then"><span class="kw">Then</span>${Object.entries(c.fx).map(([id, v]) => fxChip(id, v)).join('')}</div>
              <p class="small muted">${esc(c.note)}</p>
              ${tryControl(k) ? `<div>${tryControl(k)}</div>` : ''}
            </div>`).join('')}
        </div>
        <p class="ix-because"><span class="kw">Because</span>${esc(ix.because)}</p>
        <ul class="ix-sources" aria-label="Sources">${ix.sources.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        ${opts.mode === 'button' ? '<div class="ix-foot"><span class="chip" data-status>Not active</span></div>' : ''}
      </article>`;
  }

  /* ---------- Page chrome ---------- */

  const header = document.querySelector('[data-header]');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  const toggle = document.querySelector('.nav-toggle');
  const panel = document.getElementById('mobile-nav');
  if (toggle && panel) {
    const setOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      panel.hidden = !open;
    };
    toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setOpen(false); toggle.focus(); }
    });
  }

  // Video: put the YouTube ID in data-youtube-id and the player replaces the placeholder.
  document.querySelectorAll('[data-youtube-id]').forEach((box) => {
    const id = box.dataset.youtubeId.trim();
    if (!id) return;
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}" title="Bedwise presentation and demo video" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
  });

  // "On this page": mark the section being read.
  const toc = document.querySelector('.toc');
  if (toc) {
    const links = [...toc.querySelectorAll('a[href^="#"]')];
    const targets = links.map((a) => document.getElementById(a.hash.slice(1)));
    let ticking = false;
    const update = () => {
      ticking = false;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      let index = 0;
      targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= window.innerHeight * 0.3) index = i; });
      if (atEnd) index = links.length - 1;
      links.forEach((a, i) => (i === index ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')));
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }

  /* ---------- Home page ---------- */

  function renderHome() {
    if (!MODEL) return;

    const vars = document.querySelector('[data-render="variables"]');
    if (vars) {
      vars.innerHTML = MODEL.variables.map((v) => `
        <li><span class="v">${esc(v.name)}<span class="d">${v.options.map((o) => esc(o.label)).join(' · ')}</span></span></li>`).join('');
    }

    const inds = document.querySelector('[data-render="indicators"]');
    if (inds) {
      inds.innerHTML = MODEL.indicators.map((i) => `
        <li><span class="v">${esc(i.name)}<span class="d">${esc(i.measures)}</span></span></li>`).join('');
    }

    const beds = MODEL.hospital.beds;
    const total = beds.reduce((sum, b) => sum + b.beds, 0);
    rankedBars(document.querySelector('[data-render="beds"]'), beds.map((b) => ({ name: b.name, sub: b.use, value: b.beds })));
    const bedsTable = document.querySelector('[data-render="beds-table"]');
    if (bedsTable) {
      bedsTable.innerHTML = `
        <thead><tr><th scope="col">Bed category</th><th scope="col" class="num">Beds</th><th scope="col" class="num">Share</th><th scope="col">Primary use</th></tr></thead>
        <tbody>${beds.map((b) => `<tr><th scope="row">${esc(b.name)}</th><td class="num">${b.beds}</td><td class="num">${Math.round((b.beds / total) * 100)}%</td><td>${esc(b.use)}</td></tr>`).join('')}</tbody>
        <tfoot><tr><th scope="row">Total</th><td class="num">${total}</td><td class="num">100%</td><td></td></tr></tfoot>`;
    }
    const counts = {
      beds: total,
      'bed-categories': beds.length,
      variables: MODEL.variables.length,
      indicators: MODEL.indicators.length,
      interactions: MODEL.interactions.length,
    };
    document.querySelectorAll('[data-count]').forEach((el) => {
      if (counts[el.dataset.count] != null) el.textContent = counts[el.dataset.count];
    });
  }
  renderHome();

  window.Bedwise = {
    M, EASE, reduced, animated, esc, ph, signed, tone, listJoin,
    fxChip, meterHTML, setWidth, setHeight, countTo, flashDelta, setMeter,
    segmented, onView, rankedBars, caseText, ixCardHTML,
  };
})();
