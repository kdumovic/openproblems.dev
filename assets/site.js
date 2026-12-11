/* Open Problems — renders problems and grants from /data/*.json */
(function () {
  const root = document.documentElement.dataset.root || '';
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const usd = (n) => '$' + (n >= 1000 ? (n / 1000).toLocaleString('en-US', { maximumFractionDigits: 1 }) + 'K' : n.toLocaleString('en-US'));
  const usdFull = (n) => '$' + n.toLocaleString('en-US');
  const pct = (g) => { const m = g.milestones || []; return m.length ? Math.round(100 * m.filter((x) => x.done).length / m.length) : 0; };
  const doneCount = (g) => (g.milestones || []).filter((x) => x.done).length;
  const problemUrl = (id) => root + 'problem.html?id=' + encodeURIComponent(id);
  const exTag = (g) => (g.example ? '<span class="ex">Example</span>' : '');

  async function load() {
    const [pdoc, grantsDoc] = await Promise.all([
      fetch(root + 'data/problems.json').then((r) => r.json()),
      fetch(root + 'data/grants.json').then((r) => r.json()),
    ]);
    const categories = pdoc.categories || [];
    const catById = Object.fromEntries(categories.map((c) => [c.id, c]));
    const problems = (pdoc.problems || []).map((p) => ({ ...p, cat: catById[p.category] || { title: '', color: '#8FA89A' }, color: (catById[p.category] || {}).color || '#8FA89A' }));
    const byId = Object.fromEntries(problems.map((p) => [p.id, p]));
    const grants = (grantsDoc.grants || []).filter((g) => byId[g.problem]);
    return { problems, categories, catById, byId, grants, asOf: grantsDoc.as_of };
  }

  function statsFor(problem, grants) {
    const gs = grants.filter((g) => g.problem === problem.id);
    const total = gs.reduce((a, g) => a + g.received_usd, 0);
    return { count: gs.length, total };
  }

  function exampleBanner(grants) {
    return grants.some((g) => g.example)
      ? '<div class="example-banner">// Example data — no grants have been announced yet. The projects below are illustrative and show how funding and progress will be reported.</div>'
      : '';
  }

  /* ---------- tooltip ---------- */
  let tip;
  function tipShow(e, html) {
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; document.body.appendChild(tip); }
    tip.innerHTML = html; tip.style.display = 'block';
    const x = Math.min(e.clientX + 14, window.innerWidth - tip.offsetWidth - 8);
    tip.style.left = x + 'px'; tip.style.top = e.clientY + 14 + 'px';
  }
  function tipHide() { if (tip) tip.style.display = 'none'; }

  /* ---------- problem cards ---------- */
  function renderProblemCards(el, d) {
    el.innerHTML = d.problems.filter((p) => p.priority).map((p, i) => {
      const s = statsFor(p, d.grants);
      return `<a class="card" href="${problemUrl(p.id)}">
        <div class="top"><span style="display:inline-flex;gap:10px;align-items:center"><span class="dot" style="background:${esc(p.color)}"></span>/${String(i + 1).padStart(2, '0')}</span><span class="tag">${esc(p.cat.title)}</span></div>
        <h3>${esc(p.title)}</h3>
        <p class="body" style="font-size:15px">${esc(p.short)}</p>
        <div class="foot"><span>${s.count} grant${s.count === 1 ? '' : 's'}</span><span>${usd(s.total)} allocated</span><span class="go">Profile →</span></div>
      </a>`;
    }).join('');
  }

  function renderProblemList(el, d) {
    el.innerHTML = d.categories.filter((c) => !c.priority).map((c) => {
      const ps = d.problems.filter((p) => p.category === c.id && !p.priority);
      if (!ps.length) return '';
      return `<div class="plist-group"><div class="plist-cat"><i class="dot" style="background:${esc(c.color)}"></i>${esc(c.title)}</div>
        ${ps.map((p) => `<a class="plist-row" href="${problemUrl(p.id)}"><span class="plist-t">${esc(p.title)}</span><span class="plist-d">${esc(p.short)}</span><span class="plist-test">${esc(p.test)}</span><span class="go">→</span></a>`).join('')}</div>`;
    }).join('');
  }

  /* ---------- share of inference: treemap ---------- */
  function squarify(items, x, y, w, h) {
    const out = [];
    const total = items.reduce((a, i) => a + i.v, 0);
    if (!total || w <= 0 || h <= 0) return out;
    const scale = (w * h) / total;
    let rest = items.map((i) => ({ i, a: i.v * scale }));
    while (rest.length) {
      const short = Math.min(w, h);
      const worst = (r) => {
        const s = r.reduce((a, b) => a + b.a, 0);
        const mx = Math.max(...r.map((b) => b.a)), mn = Math.min(...r.map((b) => b.a));
        return Math.max((short * short * mx) / (s * s), (s * s) / (short * short * mn));
      };
      const row = [rest[0]]; let k = 1;
      while (k < rest.length && worst(row.concat(rest[k])) <= worst(row)) { row.push(rest[k]); k++; }
      const s = row.reduce((a, b) => a + b.a, 0);
      if (w >= h) {
        const cw = s / h; let yy = y;
        row.forEach((b) => { const bh = b.a / cw; out.push({ item: b.i, x, y: yy, w: cw, h: bh }); yy += bh; });
        x += cw; w -= cw;
      } else {
        const rh = s / w; let xx = x;
        row.forEach((b) => { const bw = b.a / rh; out.push({ item: b.i, x: xx, y, w: bw, h: rh }); xx += bw; });
        y += rh; h -= rh;
      }
      rest = rest.slice(k);
    }
    return out;
  }

  function renderShare(el, d, grants) {
    const total = grants.reduce((a, g) => a + g.received_usd, 0) || 1;
    const share = (v) => Math.round((100 * v) / total);
    const fields = d.categories.map((c) => {
      const gs = grants.filter((g) => d.byId[g.problem].category === c.id).sort((a, b) => b.received_usd - a.received_usd);
      return { c, gs, v: gs.reduce((a, g) => a + g.received_usd, 0) };
    }).filter((f) => f.v > 0).sort((a, b) => b.v - a.v);

    el.innerHTML = `<div class="tm-head"><div class="mono" style="font-size:13px;color:var(--soft)">Share of inference granted</div><div class="mono muted" style="font-size:12px">Each grant, sized by the inference it received</div></div>
      <div class="treemap" role="img" aria-label="Share of inference granted by field: ${fields.map((f) => esc(f.c.title) + ' ' + share(f.v) + '%').join(', ')}"></div>
      <div class="legend">${fields.map((f) => `<span><i class="dot" style="background:${esc(f.c.color)}"></i>${esc(f.c.title)} <b class="tm-pct">${share(f.v)}%</b></span>`).join('')}</div>`;

    const box = el.querySelector('.treemap');
    function layout() {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H) return;
      const html = [];
      squarify(fields, 0, 0, W, H).forEach((fr) => {
        const f = fr.item;
        squarify(f.gs.map((g) => ({ v: g.received_usd, g })), fr.x, fr.y, fr.w, fr.h).forEach((r) => {
          const g = r.item.g, p = d.byId[g.problem];
          const big = r.w >= 110 && r.h >= 64, mid = r.w >= 70 && r.h >= 34;
          const tip = `<b>${esc(g.project)}</b><br>${esc(p.title)} · ${esc(f.c.title)}<br>${usdFull(g.received_usd)} · ${share(g.received_usd)}% of total`;
          html.push(`<a class="tm-tile" href="${problemUrl(p.id)}#${esc(g.id)}" aria-label="${esc(g.project)}, ${usdFull(g.received_usd)}, ${share(g.received_usd)}% of inference granted" data-tip="${esc(tip)}"
            style="left:${(r.x + 1).toFixed(1)}px;top:${(r.y + 1).toFixed(1)}px;width:${Math.max(0, r.w - 2).toFixed(1)}px;height:${Math.max(0, r.h - 2).toFixed(1)}px;background:${esc(f.c.color)}">
            ${big ? `<span class="tm-t">${esc(g.project)}</span>` : ''}${mid ? `<span class="tm-v">${share(g.received_usd)}%</span>` : ''}</a>`);
        });
      });
      box.innerHTML = html.join('');
      box.querySelectorAll('.tm-tile').forEach((s) => {
        s.addEventListener('mousemove', (e) => tipShow(e, s.dataset.tip));
        s.addEventListener('mouseleave', tipHide);
      });
    }
    layout();
    if (window.ResizeObserver) {
      let lastW = box.clientWidth;
      new ResizeObserver(() => { if (box.clientWidth !== lastW) { lastW = box.clientWidth; layout(); } }).observe(box);
    }
  }

  /* ---------- leaderboard table ---------- */
  function tableHTML(rows, d) {
    if (!rows.length) return '<div class="empty">// No grants in this view yet.</div>';
    const max = Math.max(...rows.map((g) => g.received_usd));
    return `<div class="lb-scroll"><table class="lb">
      <thead><tr><th>#</th><th>Project</th><th>Problem</th><th class="cell-w">Received</th><th class="cell-w">Progress</th><th>Stage</th></tr></thead>
      <tbody>${rows.map((g, i) => {
        const p = d.byId[g.problem]; const m = g.milestones || [];
        return `<tr>
          <td class="rk">${i + 1}</td>
          <td class="proj"><a href="${problemUrl(p.id)}#${esc(g.id)}">${esc(g.project)}</a>${exTag(g)}<div class="by">by ${esc(g.team)} · since ${esc(g.started)}</div></td>
          <td class="prob"><span><i class="dot" style="background:${esc(p.color)}"></i>${esc(p.title)}</span><div class="muted" style="margin:4px 0 0 18px;font-size:11px">${esc(p.cat.title)}</div></td>
          <td class="cell-w"><div class="num">${usdFull(g.received_usd)}</div><div class="bar money"><i style="width:${(100 * g.received_usd / max).toFixed(1)}%"></i></div></td>
          <td class="cell-w"><div class="num">${pct(g)}% <span class="muted">· ${doneCount(g)}/${m.length} milestones</span></div><div class="bar prog"><i style="width:${pct(g)}%"></i></div></td>
          <td class="num" style="text-transform:capitalize">${esc(g.stage)}</td>
        </tr>`;
      }).join('')}</tbody></table></div>`;
  }

  const SORTS = {
    funding: (a, b) => b.received_usd - a.received_usd || pct(b) - pct(a),
    progress: (a, b) => pct(b) - pct(a) || b.received_usd - a.received_usd,
    newest: (a, b) => String(b.started).localeCompare(String(a.started)),
  };

  function renderLeaderboard(el, d, opts) {
    opts = opts || {};
    const state = { sort: 'funding', problem: 'all' };
    el.innerHTML = `${opts.compact ? '' : exampleBanner(d.grants)}
      ${opts.compact ? '' : '<div class="stats" data-stats></div><div data-share></div>'}
      <div class="controls">
        <div class="seg-ctl" role="group" aria-label="Sort by">
          <button type="button" data-sort="funding" aria-pressed="true">Most funded</button>
          <button type="button" data-sort="progress" aria-pressed="false">Most progress</button>
          <button type="button" data-sort="newest" aria-pressed="false">Newest</button>
        </div>
        ${opts.compact ? '' : `<div class="chips" role="group" aria-label="Filter by problem">
          <button type="button" data-problem="all" aria-pressed="true">All areas</button>
          ${d.categories.filter((c) => d.grants.some((g) => d.byId[g.problem].category === c.id)).map((p) => `<button type="button" data-problem="${esc(p.id)}" aria-pressed="false"><i class="dot" style="background:${esc(p.color)}"></i>${esc(p.title)}</button>`).join('')}
        </div>`}
      </div>
      <div data-table></div>`;

    function draw() {
      let rows = d.grants.filter((g) => state.problem === 'all' || d.byId[g.problem].category === state.problem).slice().sort(SORTS[state.sort]);
      if (opts.limit) rows = rows.slice(0, opts.limit);
      el.querySelector('[data-table]').innerHTML = tableHTML(rows, d);
      const statsEl = el.querySelector('[data-stats]');
      if (statsEl) {
        const all = d.grants.filter((g) => state.problem === 'all' || d.byId[g.problem].category === state.problem);
        const total = all.reduce((a, g) => a + g.received_usd, 0);
        const ms = all.reduce((a, g) => a + (g.milestones || []).length, 0);
        const md = all.reduce((a, g) => a + doneCount(g), 0);
        statsEl.innerHTML = `
          <div class="stat"><div class="k">Inference granted</div><div class="v">${usdFull(total)}</div></div>
          <div class="stat"><div class="k">Grants</div><div class="v">${all.length}</div></div>
          <div class="stat"><div class="k">Milestones hit</div><div class="v">${md}<span class="muted" style="font-size:20px"> / ${ms}</span></div></div>
          <div class="stat"><div class="k">Data as of</div><div class="v" style="font-size:24px;line-height:40px">${esc(d.asOf)}</div></div>`;
        renderShare(el.querySelector('[data-share]'), d, d.grants);
      }
    }
    el.querySelectorAll('[data-sort]').forEach((b) => b.addEventListener('click', () => {
      state.sort = b.dataset.sort;
      el.querySelectorAll('[data-sort]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      draw();
    }));
    el.querySelectorAll('[data-problem]').forEach((b) => b.addEventListener('click', () => {
      state.problem = b.dataset.problem;
      el.querySelectorAll('[data-problem]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      draw();
    }));
    draw();
  }

  /* ---------- problem profile page ---------- */
  function renderProblemPage(el, d) {
    const id = new URLSearchParams(location.search).get('id');
    const p = d.byId[id];
    if (!p) { el.innerHTML = '<section class="section"><div class="empty">// Problem not found. <a class="accent" href="' + root + 'index.html#problems">See all problems →</a></div></section>'; return; }
    document.title = p.title + ' — Open Problems';
    const idx = d.problems.indexOf(p);
    const gs = d.grants.filter((g) => g.problem === p.id).sort(SORTS.funding);
    const s = statsFor(p, d.grants);
    const ms = gs.reduce((a, g) => a + (g.milestones || []).length, 0);
    const md = gs.reduce((a, g) => a + doneCount(g), 0);
    el.innerHTML = `
      <section class="hero">
        <div class="eyebrow"><a href="${root}index.html#problems" class="muted">← All problems</a><span style="display:inline-flex;gap:10px;align-items:center"><i class="dot" style="background:${esc(p.color)}"></i>${esc(p.cat.title)}</span></div>
        <h1 class="h1" style="font-size:clamp(40px,6vw,80px)">${esc(p.title)}</h1>
        <p class="lede">${esc(p.summary)}</p>
      </section>
      <div class="stats" style="margin-top:0">
        <div class="stat"><div class="k">Grants</div><div class="v">${s.count}</div></div>
        <div class="stat"><div class="k">Inference granted</div><div class="v">${usdFull(s.total)}</div></div>
        <div class="stat"><div class="k">Milestones hit</div><div class="v">${md}<span class="muted" style="font-size:20px"> / ${ms}</span></div></div>
      </div>
      <div class="callout" style="margin-top:40px"><div class="k">// the test</div><div class="v" style="color:var(--text);font-size:22px">${esc(p.test)}</div></div>
      <section class="section split" style="padding-top:56px">
        <div class="side"><div class="label">[~] Why it's compute-bound</div></div>
        <div class="main"><p class="lede" style="font-size:20px">${esc(p.why_compute)}</p></div>
      </section>
      <section class="section split">
        <div class="side"><div class="label">[+] What we'd fund</div></div>
        <div class="main"><ul class="list-plain">${p.directions.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      </section>
      <section class="section split">
        <div class="side"><div class="label">[^] How we measure progress</div></div>
        <div class="main"><ul class="list-plain">${p.measures.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
      </section>
      <section class="section" id="funded">
        <div class="label">[*] Funded work</div>
        <h2 class="h2" style="margin-bottom:32px">The people working on it.</h2>
        ${exampleBanner(gs)}
        ${gs.length ? `<div class="cards">${gs.map((g) => `
          <article class="card grant" id="${esc(g.id)}">
            <div class="meta"><span>${esc(g.team)}</span><span>since ${esc(g.started)}</span><span>${esc(g.stage)} allocation</span>${exTag(g)}</div>
            <h3>${esc(g.project)}</h3>
            <p class="body" style="font-size:15px">${esc(g.summary)}</p>
            <div style="display:flex;flex-wrap:wrap;gap:16px 32px">
              <div style="flex:1 1 180px"><div class="num mono" style="font-size:13px">${usdFull(g.received_usd)} received</div></div>
              <div style="flex:1 1 180px"><div class="mono" style="font-size:13px">${pct(g)}% · ${doneCount(g)}/${(g.milestones || []).length} milestones</div><div class="bar prog"><i style="width:${pct(g)}%"></i></div></div>
            </div>
            <ul class="ms">${(g.milestones || []).map((m) => `<li class="${m.done ? 'done' : ''}">${esc(m.t)}</li>`).join('')}</ul>
          </article>`).join('')}</div>`
        : `<div class="empty">// No grants here yet. Working on this problem? <a class="accent" href="${root}index.html#apply">Send a concept note →</a> Know someone who should be? <a class="accent" href="${root}index.html#refer">Refer them →</a></div>`}
      </section>`;
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(() => t.scrollIntoView(), 50); }
  }

  /* ---------- boot ---------- */
  document.addEventListener('DOMContentLoaded', async () => {
    const targets = {
      cards: document.querySelector('[data-render="problem-cards"]'),
      lb: document.querySelector('[data-render="leaderboard"]'),
      lbMini: document.querySelector('[data-render="leaderboard-mini"]'),
      problem: document.querySelector('[data-render="problem"]'),
    };
    if (!Object.values(targets).some(Boolean)) return;
    let d;
    try { d = await load(); } catch (e) {
      Object.values(targets).filter(Boolean).forEach((el) => { el.innerHTML = '<div class="empty">// Couldn\'t load data. If you opened this file directly, run a local server (python3 -m http.server).</div>'; });
      return;
    }
    if (targets.cards) renderProblemCards(targets.cards, d);
    const pl = document.querySelector('[data-render="problem-list"]'); if (pl) renderProblemList(pl, d);
    if (targets.lb) renderLeaderboard(targets.lb, d);
    if (targets.lbMini) { targets.lbMini.insertAdjacentHTML('beforebegin', exampleBanner(d.grants)); renderLeaderboard(targets.lbMini, d, { compact: true, limit: 5 }); }
    if (targets.problem) renderProblemPage(targets.problem, d);
    // Content above the target just rendered and pushed it down: jump to it again.
    if (location.hash && !targets.problem) {
      const t = document.getElementById(location.hash.slice(1));
      const go = () => t && t.scrollIntoView({ behavior: 'instant' });
      go();
      if (document.fonts) document.fonts.ready.then(go);
    }
  });
})();

/* Home page: highlight the menu item for the section in view. */
(function () {
  const SECTION = { mission: 'mission', projects: 'problems', leaderboard: 'leaderboard', funding: 'support', criteria: 'criteria' };
  const isHome = /(^|\/)(index\.html)?$/.test(location.pathname);
  if (!isHome) return;
  const pairs = [...document.querySelectorAll('.nav a[data-nav]')]
    .map((a) => [a, document.getElementById(SECTION[a.dataset.nav])])
    .filter((p) => p[1])
    .sort((p, q) => (p[1].compareDocumentPosition(q[1]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  const apply = document.getElementById('apply');
  function update() {
    const y = 120;
    let active = null;
    for (const [a, s] of pairs) if (s.getBoundingClientRect().top <= y) active = a;
    if (apply && apply.getBoundingClientRect().top <= y) active = null;
    for (const [a] of pairs) a === active ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current');
  }
  addEventListener('scroll', update, { passive: true });
  addEventListener('load', update);
  update();
})();

/* v5: light/dark toggle. Dark is the default; the choice is remembered. */
(function () {
  const rootEl = document.documentElement;
  const bar = document.querySelector('.topbar .nav') || document.querySelector('.topbar .wrap');
  if (!bar) return;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'theme-toggle';
  const meta = document.querySelector('meta[name="theme-color"]');
  function paint() {
    const light = rootEl.dataset.theme === 'light';
    btn.textContent = '◐';
    btn.title = light ? 'Dark mode' : 'Light mode';
    btn.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    if (meta) meta.setAttribute('content', light ? '#F4F8F5' : '#06120D');
  }
  btn.addEventListener('click', () => {
    const next = rootEl.dataset.theme === 'light' ? 'dark' : 'light';
    if (next === 'light') rootEl.dataset.theme = 'light'; else delete rootEl.dataset.theme;
    try { localStorage.setItem('op-theme', next); } catch (e) {}
    paint();
  });
  paint();
  bar.appendChild(btn);
})();
