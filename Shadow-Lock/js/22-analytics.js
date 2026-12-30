/* Analytics v2 — one place for focus time, study, habits, XP and consistency. Reads the live Shadow document. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = () => A.data;
  const pad = (n) => String(n).padStart(2, '0');
  const keyOf = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  function keys(n, back = 0) { const o = [], t = new Date(); for (let i = n - 1 + back; i >= back; i--) o.push(keyOf(new Date(t.getFullYear(), t.getMonth(), t.getDate() - i))); return o; }
  const hm = (h) => { const m = Math.round(Math.max(0, h) * 60); return m < 60 ? m + 'm' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : ''); };
  const subColor = (n) => { try { return SubjectHub.color(n); } catch (e) { return '#4f8ef7'; } };
  let range = 30, charts = [], root = null;

  function ensure() {
    const pg = $('page-analytics'); if (!pg) return null;
    if (!pg.querySelector('.old-an')) {
      const old = document.createElement('div'); old.className = 'old-an';
      while (pg.firstChild) old.appendChild(pg.firstChild);
      pg.appendChild(old);
    }
    if (!root || !root.isConnected) { root = document.createElement('div'); root.id = 'an2'; pg.appendChild(root); }
    return root;
  }

  /* ---------- data ---------- */
  function collect(ks) {
    const d = D(), set = new Set(ks), by = {}, subs = {}, hours = Array(24).fill(0);
    ks.forEach((k) => by[k] = { h: 0, sub: {}, hab: 0, xp: 0 });
    (Array.isArray(d.study) ? d.study : []).forEach((e) => {
      if (!e || !set.has(e.date)) return; const h = +e.hours || 0, s = e.subject || 'Other';
      by[e.date].h += h; by[e.date].sub[s] = (by[e.date].sub[s] || 0) + h; subs[s] = (subs[s] || 0) + h;
      if (e.from && e.to && e.to > e.from) { // spread the session over the clock hours it covered
        let t = +e.from; const end = +e.to, tot = end - t;
        while (t < end) { const x = new Date(t), nx = new Date(x.getFullYear(), x.getMonth(), x.getDate(), x.getHours() + 1).getTime(), seg = Math.min(end, nx) - t; hours[x.getHours()] += h * (seg / tot); t += seg; }
      }
    });
    const act = (Array.isArray(d.habits) ? d.habits : []).filter((h) => h && !h.arch), tot = act.length || 1;
    ks.forEach((k) => { const l = (d.log && d.log[k]) || {}; by[k].hab = act.length ? Math.round(act.filter((h) => l[h.id]).length / tot * 100) : 0; });
    (Array.isArray(d.xph) ? d.xph : []).forEach((e) => { if (e && set.has(e.date)) by[e.date].xp += +e.xp || 0; });
    return { by, subs, hours, nHabits: act.length };
  }
  const sum = (ks, by, f) => ks.reduce((a, k) => a + f(by[k]), 0);
  function spark(vals, color) {
    const n = Math.min(vals.length, 18), step = vals.length / n, v = [];
    for (let i = 0; i < n; i++) { const sl = vals.slice(Math.floor(i * step), Math.floor((i + 1) * step) || undefined); v.push(sl.reduce((a, b) => a + b, 0)); }
    const mx = Math.max(...v, 1e-9), W = 200, H = 30, pts = v.map((y, i) => [i / Math.max(1, v.length - 1) * W, H - 3 - (y / mx) * (H - 8)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><defs><linearGradient id="sg${color.slice(1)}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".35"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs><path d="${line} L${W} ${H} L0 ${H}Z" fill="url(#sg${color.slice(1)})"/><path d="${line}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
  }
  function delta(cur, prev) {
    if (!prev && !cur) return '<span class="an-chip eq">\u2014</span>';
    if (!prev) return '<span class="an-chip up">new</span>';
    const p = Math.round((cur - prev) / prev * 100);
    return `<span class="an-chip ${p > 0 ? 'up' : p < 0 ? 'dn' : 'eq'}">${p > 0 ? '\u25B2' : p < 0 ? '\u25BC' : '='} ${Math.abs(p)}%</span>`;
  }

  /* ---------- render ---------- */
  let lazyIO = null;
  function killCharts() { if (lazyIO) { try { lazyIO.disconnect(); } catch (e) {} lazyIO = null; } charts.forEach((c) => { try { c.destroy(); } catch (e) {} }); charts = []; }
  function opts(extra) {
    return Object.assign({ responsive: true, maintainAspectRatio: false, animation: (window.ShadowPerf && ShadowPerf.isLite()) ? false : { duration: 220, easing: 'easeOutCubic' }, interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: false }, tooltip: { backgroundColor: 'rgba(10,12,20,.96)', borderColor: 'rgba(255,255,255,.1)', borderWidth: 1, padding: 10, titleFont: { family: 'Inter', weight: '600' }, bodyFont: { family: 'JetBrains Mono', size: 11 }, cornerRadius: 10 } },
      scales: { x: { grid: { display: false }, ticks: { color: '#6b7592', font: { size: 10 }, maxRotation: 0, autoSkip: true, maxTicksLimit: 10 }, border: { display: false } }, y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,.05)' }, ticks: { color: '#6b7592', font: { size: 10 } }, border: { display: false } } } }, extra || {});
  }
  const grad = (ctx, c, a = .35) => { const g = ctx.createLinearGradient(0, 0, 0, ctx.canvas.height); g.addColorStop(0, c + Math.round(a * 255).toString(16).padStart(2, '0')); g.addColorStop(1, c + '00'); return g; };
  const lab = (k) => { const d = new Date(k + 'T12:00:00'); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); };

  function render() {
    const r = ensure(); if (!r || typeof A === 'undefined' || !A.data || !A.data.player) return;
    killCharts();
    const ks = keys(range), pk = keys(range, range);
    const cur = collect(ks), prev = collect(pk), goal = Math.max(.25, Number(D().settings && D().settings.target) || 4);
    const hrs = (k, by) => by[k].h;
    const totH = sum(ks, cur.by, (x) => x.h), totP = sum(pk, prev.by, (x) => x.h);
    const xpC = sum(ks, cur.by, (x) => x.xp), xpP = sum(pk, prev.by, (x) => x.xp);
    const habC = cur.nHabits ? Math.round(sum(ks, cur.by, (x) => x.hab) / ks.length) : 0, habP = prev.nHabits ? Math.round(sum(pk, prev.by, (x) => x.hab) / pk.length) : 0;
    const activeC = ks.filter((k) => cur.by[k].h > 0).length, activeP = pk.filter((k) => prev.by[k].h > 0).length;
    const perfect = ks.filter((k) => cur.nHabits && cur.by[k].hab >= 100).length;
    const goalDays = ks.filter((k) => cur.by[k].h >= goal).length;
    const sessions = (D().study || []).filter((e) => e && e.src === 'focus' && ks.includes(e.date)).length;
    const streak = (D().player && D().player.streak) || 0, best = (D().player && (D().player.best || D().player.bestStreak)) || streak;
    // weekday + best hour
    const wd = Array(7).fill(0), wdn = Array(7).fill(0);
    ks.forEach((k) => { const w = (new Date(k + 'T12:00:00').getDay() + 6) % 7; wd[w] += cur.by[k].h; wdn[w]++; });
    const wavg = wd.map((v, i) => wdn[i] ? v / wdn[i] : 0), bw = wavg.indexOf(Math.max(...wavg));
    const bh = cur.hours.indexOf(Math.max(...cur.hours));
    const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const subRank = Object.entries(cur.subs).sort((a, b) => b[1] - a[1]);
    const wk = sum(keys(7), collect(keys(7)).by, (x) => x.h), wkp = sum(keys(7, 7), collect(keys(7, 7)).by, (x) => x.h);
    const ins = [];
    if (totH > 0 && wavg[bw] > 0) ins.push(['\u{1F4C5}', 'Strongest day: ' + WD[bw], 'Averages ' + hm(wavg[bw]) + ' of study', '79,142,247']);
    if (cur.hours[bh] > 0) ins.push(['\u23F0', 'Peak focus hour: ' + pad(bh) + ':00', 'Most of your deep work lands here', '124,92,219']);
    ins.push([wk >= wkp ? '\u{1F4C8}' : '\u{1F4C9}', wkp ? (wk >= wkp ? 'Up ' : 'Down ') + Math.abs(Math.round((wk - wkp) / wkp * 100)) + '% vs last week' : 'This week: ' + hm(wk), wk >= wkp ? 'Momentum is on your side' : 'One strong session turns it around', wk >= wkp ? '34,197,94' : '245,158,11']);
    ins.push(['\u{1F525}', activeC + ' of ' + range + ' days active', Math.round(activeC / range * 100) + '% consistency \u00b7 ' + goalDays + ' goal day' + (goalDays === 1 ? '' : 's'), '245,158,11']);
    const kp = [
      ['Focus & study', hm(totH), delta(totH, totP), ks.map((k) => cur.by[k].h), '#4f8ef7', '79,142,247'],
      ['Avg per active day', hm(activeC ? totH / activeC : 0), delta(activeC ? totH / activeC : 0, activeP ? totP / activeP : 0), ks.map((k) => cur.by[k].h), '#a78bfa', '167,139,250'],
      ['Habit completion', habC + '%', delta(habC, habP), ks.map((k) => cur.by[k].hab), '#22c55e', '34,197,94'],
      ['XP earned', '+' + Math.round(xpC), delta(xpC, xpP), ks.map((k) => Math.max(0, cur.by[k].xp)), '#dba94a', '219,169,74'],
      ['Streak', streak + 'd', '<span class="an-chip eq">best ' + best + 'd</span>', ks.map((k) => cur.by[k].h > 0 ? 1 : 0), '#f59e0b', '245,158,11'],
      ['Sessions \u00b7 perfect days', sessions + ' \u00b7 ' + perfect, '<span class="an-chip eq">' + goalDays + ' goal days</span>', ks.map((k) => cur.by[k].hab), '#2dd4bf', '45,212,191']
    ];
    r.innerHTML = `
      <div class="an-head"><div><div class="an-title">Performance</div><div class="an-sub">Everything you did in the last ${range} days \u2014 focus sessions, study, habits and XP in one view.</div></div>
        <div class="an-tabs">${[7, 30, 90, 365].map((n) => `<button data-r="${n}" class="${n === range ? 'on' : ''}">${n === 365 ? '1Y' : n + 'D'}</button>`).join('')}</div></div>
      <div class="an-ins">${ins.map((i) => `<div class="an-in" style="--c:${i[3]}"><i>${i[0]}</i><div><b>${esc(i[1])}</b><span>${esc(i[2])}</span></div></div>`).join('')}</div>
      <div class="an-kpis">${kp.map((k) => `<div class="an-k" style="--c:${k[5]}"><div class="an-kl">${k[0]}</div><div class="an-kv">${esc(k[1])}</div><div class="an-kd">${k[2]}<span>vs previous ${range}d</span></div>${spark(k[3], k[4])}</div>`).join('')}</div>
      <div class="an-grid">
        <div class="an-c w8"><div class="an-ch"><span class="an-ct">Study & focus time</span><span class="an-cs">hours per day \u00b7 dashed = daily target</span></div><div class="an-cv"><canvas id="an-study"></canvas></div></div>
        <div class="an-c w4"><div class="an-ch"><span class="an-ct">Subjects</span><span class="an-cs">share of time</span></div><div class="an-donut" style="grid-template-columns:1fr"><div class="an-dwrap"><canvas id="an-sub"></canvas><div class="an-dc"><b>${hm(totH)}</b><span>TOTAL</span></div></div><div class="an-leg" id="an-leg"></div></div></div>
        <div class="an-c"><div class="an-ch"><span class="an-ct">Habit completion</span><span class="an-cs">% of habits done per day</span></div><div class="an-cv s"><canvas id="an-hab"></canvas></div></div>
        <div class="an-c"><div class="an-ch"><span class="an-ct">XP growth</span><span class="an-cs">daily gain + running total</span></div><div class="an-cv s"><canvas id="an-xp"></canvas></div></div>
        <div class="an-c"><div class="an-ch"><span class="an-ct">Weekday pattern</span><span class="an-cs">average hours per weekday</span></div><div class="an-cv s"><canvas id="an-wd"></canvas></div></div>
        <div class="an-c"><div class="an-ch"><span class="an-ct">Time of day</span><span class="an-cs">when you focus (timed sessions)</span></div><div class="an-cv s"><canvas id="an-hr"></canvas></div></div>
        <div class="an-c w12"><div class="an-ch"><span class="an-ct">Consistency \u00b7 365 days</span><span class="an-cs">${goalDays ? '' : 'Hit your daily target to light up green'}</span></div><div class="an-hm"><div class="an-hmm" id="an-hm"></div></div>
          <div class="an-hml">Less <i class="an-hmc"></i><i class="an-hmc l1"></i><i class="an-hmc l2"></i><i class="an-hmc l3"></i><i class="an-hmc l4"></i> Target hit</div></div>
      </div>`;
    r.querySelector('.an-tabs').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { range = +b.dataset.r; render(); } });
    if (typeof Chart === 'undefined') { r.querySelectorAll('.an-cv,.an-dwrap').forEach((x) => x.innerHTML = '<div class="an-empty">Chart library unavailable.</div>'); heat(goal); return; }
    const pend = new Map();
    if ('IntersectionObserver' in window) lazyIO = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; const go = pend.get(e.target); if (go) { pend.delete(e.target); lazyIO && lazyIO.unobserve(e.target); go(); } }), { rootMargin: '300px' });
    // charts are only drawn when they scroll into view — the page opens instantly instead of building 8 charts at once
    const mk = (id, cfg) => { const c = $(id); if (!c) return; const go = () => { if (c.isConnected) charts.push(new Chart(c, cfg)); }; if (lazyIO) { pend.set(c, go); lazyIO.observe(c); } else go(); };
    const labels = ks.map(lab), names = Object.keys(cur.subs).sort((a, b) => cur.subs[b] - cur.subs[a]);
    // study stacked by subject + target line
    mk('an-study', { data: { labels, datasets: [...names.map((n) => ({ type: 'bar', label: n, data: ks.map((k) => +(cur.by[k].sub[n] || 0).toFixed(2)), backgroundColor: subColor(n), borderRadius: 3, stack: 's', maxBarThickness: 22 })), { type: 'line', label: 'Target', data: ks.map(() => goal), borderColor: 'rgba(219,169,74,.7)', borderDash: [5, 5], borderWidth: 1.5, pointRadius: 0, fill: false }] },
      options: opts({ plugins: { legend: { display: names.length > 1, position: 'bottom', labels: { color: '#8892a8', boxWidth: 10, boxHeight: 10, usePointStyle: true, font: { size: 11 } } }, tooltip: { ...opts().plugins.tooltip, callbacks: { label: (c) => ' ' + c.dataset.label + ': ' + hm(c.raw) } } }, scales: { x: { ...opts().scales.x, stacked: true }, y: { ...opts().scales.y, stacked: true, ticks: { ...opts().scales.y.ticks, callback: (v) => v + 'h' } } } }) });
    // subject donut
    mk('an-sub', { type: 'doughnut', data: { labels: subRank.map((s) => s[0]), datasets: [{ data: subRank.map((s) => +s[1].toFixed(2)), backgroundColor: subRank.map((s) => subColor(s[0])), borderColor: 'rgba(10,12,20,.9)', borderWidth: 3, hoverOffset: 6 }] }, options: { responsive: true, maintainAspectRatio: false, cutout: '72%', animation: { duration: 750, easing: 'easeOutCubic' }, plugins: { legend: { display: false }, tooltip: { ...opts().plugins.tooltip, callbacks: { label: (c) => ' ' + c.label + ': ' + hm(c.raw) } } } } });
    const lg = $('an-leg'), mx = subRank.length ? subRank[0][1] : 1;
    lg.innerHTML = subRank.length ? subRank.slice(0, 7).map(([n, h]) => `<div class="an-lr"><i style="background:${esc(subColor(n))}"></i><span>${esc(n)}</span><b>${hm(h)}</b><div class="an-lb"><u style="width:${(h / mx * 100).toFixed(0)}%;background:${esc(subColor(n))}"></u></div></div>`).join('') : '<div class="an-empty" style="padding:10px">No study logged in this range.</div>';
    mk('an-hab', { type: 'line', data: { labels, datasets: [{ data: ks.map((k) => cur.by[k].hab), borderColor: '#22c55e', borderWidth: 2, tension: .38, pointRadius: range <= 30 ? 2 : 0, pointBackgroundColor: '#22c55e', fill: true, backgroundColor: (c) => grad(c.chart.ctx, '#22c55e') }] }, options: opts({ plugins: { ...opts().plugins, tooltip: { ...opts().plugins.tooltip, callbacks: { label: (c) => ' ' + c.raw + '% of habits' } } }, scales: { x: opts().scales.x, y: { ...opts().scales.y, max: 100, ticks: { ...opts().scales.y.ticks, callback: (v) => v + '%' } } } }) });
    let run = 0; const cum = ks.map((k) => (run += cur.by[k].xp));
    // XP growth: penalties make daily XP negative, so both axes share one zero line and the same number of
    // gridlines — bars and the running-total line always stay inside the plot (no -100 dip, no overflow).
    const dv = ks.map((k) => Math.round(cur.by[k].xp)), cv = cum.map(Math.round);
    const nice = (v) => { if (v <= 0) return 1; const e = Math.pow(10, Math.floor(Math.log10(v))), f = v / e; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * e; };
    const dpos = Math.max(1, ...dv), dneg = Math.max(0, -Math.min(0, ...dv)), cpos = Math.max(1, ...cv), cneg = Math.max(0, -Math.min(0, ...cv));
    const UP = 4, hasNeg = dneg > 0 || cneg > 0, DN = hasNeg ? Math.min(UP, Math.max(1, Math.ceil(Math.max(dneg / dpos, cneg / cpos) * UP))) : 0;
    const dStep = nice(Math.max(dpos / UP, DN ? dneg / DN : 0)), cStep = nice(Math.max(cpos / UP, DN ? cneg / DN : 0));
    const xpAxis = (step, color, right) => ({ position: right ? 'right' : 'left', min: -DN * step, max: UP * step, grid: right ? { display: false } : { color: (c) => c.tick && c.tick.value === 0 ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.05)' }, border: { display: false }, ticks: { stepSize: step, color: color, font: { size: 10 }, callback: (v) => Math.abs(v) >= 1000 ? (v / 1000).toFixed(v % 1000 ? 1 : 0) + 'k' : v } });
    mk('an-xp', { data: { labels, datasets: [{ type: 'bar', label: 'Daily', data: dv, backgroundColor: (c) => (c.raw < 0 ? 'rgba(244,92,121,.6)' : 'rgba(219,169,74,.55)'), borderRadius: 3, maxBarThickness: 16, yAxisID: 'y', order: 2 }, { type: 'line', label: 'Total', data: cv, borderColor: '#a78bfa', borderWidth: 2, tension: .35, pointRadius: 0, fill: 'origin', backgroundColor: (c) => grad(c.chart.ctx, '#a78bfa', .25), yAxisID: 'y1', order: 1 }] }, options: opts({ layout: { padding: { top: 6, right: 2 } }, scales: { x: opts().scales.x, y: xpAxis(dStep, '#6b7592', false), y1: xpAxis(cStep, '#a78bfa', true) } }) });
    mk('an-wd', { type: 'bar', data: { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], datasets: [{ data: wavg.map((v) => +v.toFixed(2)), backgroundColor: wavg.map((v, i) => i === bw && v > 0 ? '#4ade80' : 'rgba(79,142,247,.6)'), borderRadius: 8, maxBarThickness: 38 }] }, options: opts({ plugins: { ...opts().plugins, tooltip: { ...opts().plugins.tooltip, callbacks: { label: (c) => ' avg ' + hm(c.raw) } } }, scales: { x: opts().scales.x, y: { ...opts().scales.y, ticks: { ...opts().scales.y.ticks, callback: (v) => v + 'h' } } } }) });
    mk('an-hr', { type: 'bar', data: { labels: Array.from({ length: 24 }, (_, i) => pad(i)), datasets: [{ data: cur.hours.map((v) => +v.toFixed(2)), backgroundColor: cur.hours.map((v, i) => i === bh && v > 0 ? '#a78bfa' : 'rgba(124,92,219,.5)'), borderRadius: 4 }] }, options: opts({ plugins: { ...opts().plugins, tooltip: { ...opts().plugins.tooltip, callbacks: { title: (c) => c[0].label + ':00', label: (c) => ' ' + hm(c.raw) } } }, scales: { x: { ...opts().scales.x, ticks: { ...opts().scales.x.ticks, maxTicksLimit: 12 } }, y: { ...opts().scales.y, ticks: { ...opts().scales.y.ticks, callback: (v) => v + 'h' } } } }) });
    heat(goal);
  }
  function heat(goal) {
    const g = $('an-hm'); if (!g) return;
    const ks = keys(371), c = collect(ks), first = new Date(ks[0] + 'T12:00:00'), off = (first.getDay() + 6) % 7;
    let html = '<i style="grid-row:span ' + off + ';visibility:hidden"></i>'.repeat(off ? 1 : 0);
    html = off ? '<i style="grid-row:span ' + off + '"></i>' : '';
    ks.forEach((k) => { const h = c.by[k].h, p = h / goal, l = h <= 0 ? '' : p >= 1 ? ' l4' : p >= .66 ? ' l3' : p >= .33 ? ' l2' : ' l1'; html += `<i class="an-hmc${l}" title="${k} \u00b7 ${hm(h)}${c.by[k].hab ? ' \u00b7 ' + c.by[k].hab + '% habits' : ''}"></i>`; });
    g.innerHTML = html;
    const sc = g.parentElement; sc.scrollLeft = sc.scrollWidth;
    if ('IntersectionObserver' in window) { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { sc.scrollLeft = sc.scrollWidth; io.disconnect(); } }); io.observe(sc); }
  }

  window.renderAnalytics = function () { try { render(); } catch (e) { console.warn('[analytics]', e); } };
  window.addEventListener('load', () => setTimeout(() => {
    ensure();
    const on = () => $('page-analytics') && $('page-analytics').classList.contains('on');
    if (on()) { render(); return; }
    /* build the (hidden) page while the app is idle — opening Analytics then only has to draw the charts */
    const idleRun = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 5000 }) : (f) => setTimeout(f, 2500);
    idleRun(() => { if (!on() && typeof window.renderAnalytics === 'function') window.renderAnalytics(); });
  }, 600));
})();
