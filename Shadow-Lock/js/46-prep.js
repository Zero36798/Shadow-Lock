/* Shadow Lock — Exam Prep: syllabus tracker, mock-test log, mistake notebook.
   Data lives in A.data.prep so it rides along with save / backup / sync. */
(function () {
  'use strict';
  var STAT = ['Not started', 'Learning', 'Revising', 'Done'], WEIGHT = [0, 0.33, 0.66, 1];
  var TYPES = ['Concept', 'Formula', 'Silly', 'Time'];
  var tab = 'syllabus', fType = 'all', fOpen = false, host;

  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function uid() { return typeof window.uid === 'function' ? window.uid() : Math.random().toString(36).slice(2, 10); }
  function today() { try { return window.dk(); } catch (e) { return new Date().toISOString().slice(0, 10); } }
  function D() {
    var d = A.data; if (!d.prep || typeof d.prep !== 'object') d.prep = {};
    var p = d.prep; if (!p.subjects) p.subjects = {}; if (!Array.isArray(p.tests)) p.tests = []; if (!Array.isArray(p.mistakes)) p.mistakes = []; return p;
  }
  function persist() { try { window.save(); } catch (e) { console.warn(e); } }
  function subjects() {
    var s = []; document.querySelectorAll('#sl-sub option').forEach(function (o) { if (o.value) s.push(o.value); });
    Object.keys(D().subjects).forEach(function (k) { if (s.indexOf(k) < 0) s.push(k); });
    return s.length ? s : ['General'];
  }
  function say(t, b, c) { try { window.toast(t, b || '', c || 'blue'); } catch (e) {} }
  function btn(txt, cls, fn) { var b = h('button', cls || 'btn', txt); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function input(ph, type, val) { var i = h('input', 'fi'); i.placeholder = ph || ''; if (type) i.type = type; if (val != null) i.value = val; return i; }

  /* ---------- shell ---------- */
  function build() {
    if (document.getElementById('page-prep')) return;
    var content = document.querySelector('.content'); if (!content) return;
    var pg = h('div', 'page'); pg.id = 'page-prep'; host = h('div', 'pp'); pg.appendChild(host); content.appendChild(pg);
    var nav = document.querySelector('.ni[data-page="calendar"]');
    if (nav && nav.parentNode) {
      var b = h('button', 'ni'); b.setAttribute('data-page', 'prep');
      var ic = h('span', 'ni-ic', '◬'); b.appendChild(ic); b.appendChild(document.createTextNode('Exam Prep'));
      b.addEventListener('click', function () { window.nav('prep'); }); nav.parentNode.insertBefore(b, nav);
    }
    try { if (typeof PMETA === 'object') PMETA.prep = { t: 'Exam Prep', s: 'Syllabus, mock tests and mistakes in one place' }; } catch (e) {}
    var _n = window.nav; window.nav = function (p) { var r = _n.apply(this, arguments); if (p === 'prep') render(); return r; };
  }

  function render() {
    if (!host || typeof A === 'undefined' || !A.data) return; host.textContent = '';
    var head = h('div', 'pp-head'); var tabs = h('div', 'pp-tabs');
    [['syllabus', 'Syllabus'], ['tests', 'Mock tests'], ['mistakes', 'Mistake notebook'], ['weekly', 'Weekly review']].forEach(function (t) {
      var n = t[0] === 'mistakes' ? D().mistakes.filter(function (m) { return !m.rev; }).length : 0;
      var b = h('button', 'pp-tab' + (tab === t[0] ? ' on' : ''), t[1] + (n ? '  ' + n : '')); b.type = 'button';
      b.addEventListener('click', function () { tab = t[0]; render(); }); tabs.appendChild(b);
    });
    head.appendChild(tabs); host.appendChild(head);
    (tab === 'syllabus' ? syllabus : tab === 'tests' ? tests : tab === 'mistakes' ? mistakes : weekly)();
  }

  /* ---------- csv export ---------- */
  function csv(name, rows) {
    var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var blob = new Blob([rows.map(function (r) { return r.map(q).join(','); }).join('\n')], { type: 'text/csv' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function daysBetween(a, b) { return Math.round((new Date(b + 'T00:00:00') - new Date(a + 'T00:00:00')) / 864e5); }

  /* ---------- exam-date daily plan ---------- */
  function nextExam() {
    var t = today(), L = (Array.isArray(A.data.exams) ? A.data.exams : []).filter(function (e) { return e && e.date && e.date >= t; }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    return L[0] || null;
  }
  function planCard() {
    var ex = nextExam(), c = h('div', 'card pp-plan');
    if (!ex) { c.appendChild(h('div', 'pp-lbl', "Today's plan")); c.appendChild(h('div', 'pp-sub', 'Add your next exam (Dashboard → exam countdown) and this will tell you how many chapters to cover each day.')); return c; }
    var d = daysBetween(today(), ex.date), chs = [];
    var subs = ex.subject ? [ex.subject] : subjects();
    subs.forEach(function (sb) { (D().subjects[sb] || []).forEach(function (ch) { if ((ch.st || 0) < 3) chs.push({ sb: sb, ch: ch }); }); });
    c.appendChild(h('div', 'pp-lbl', "Today's plan  ·  " + ex.name + ' in ' + d + (d === 1 ? ' day' : ' days')));
    if (!chs.length) { c.appendChild(h('div', 'pp-sub', D().subjects && subs.some(function (sb) { return (D().subjects[sb] || []).length; }) ? 'Every chapter is marked Done. Spend the remaining days on mock tests and your mistake notebook.' : 'Add chapters in the syllabus tab and a daily target will appear here.')); return c; }
    var buffer = Math.min(7, Math.floor(d * 0.25)), study = Math.max(1, d - buffer), per = Math.max(1, Math.ceil(chs.length / study));
    chs.sort(function (a, b) { return (b.ch.st || 0) - (a.ch.st || 0); });
    c.appendChild(h('div', 'pp-sub', chs.length + ' chapters left. About ' + per + ' a day finishes the syllabus ' + buffer + (buffer === 1 ? ' day' : ' days') + ' before the exam, leaving that time for revision and mock tests.'));
    var l = h('div', 'pp-today'); chs.slice(0, per).forEach(function (x) { l.appendChild(h('span', 'pp-chip', x.sb + ': ' + x.ch.name)); }); c.appendChild(l);
    return c;
  }

  /* ---------- weekly review ---------- */
  function weekly() {
    var now = Date.now(), dayKey = function (i) { return window.dk(new Date(now - i * 864e5)); };
    var thisW = {}, prevW = {}; for (var i = 0; i < 7; i++) { thisW[dayKey(i)] = 1; prevW[dayKey(i + 7)] = 1; }
    var hrs = 0, prev = 0, bySub = {};
    (A.data.study || []).forEach(function (e) { if (!e || !e.date) return; var v = +e.hours || 0; if (thisW[e.date]) { hrs += v; bySub[e.subject || 'General'] = (bySub[e.subject || 'General'] || 0) + v; } else if (prevW[e.date]) prev += v; });
    var top = Object.keys(bySub).sort(function (a, b) { return bySub[b] - bySub[a]; })[0];
    var act = typeof window.activeH === 'function' ? window.activeH() : [], poss = act.length * 7, did = 0;
    Object.keys(thisW).forEach(function (dd) { var lg = (A.data.log || {})[dd] || {}; act.forEach(function (x) { if (lg[x.id]) did++; }); });
    var hab = poss ? Math.round(did / poss * 100) : 0;
    var tsts = D().tests.filter(function (t) { return thisW[t.date]; }), tAvg = tsts.length ? tsts.reduce(function (a, t) { return a + t.score / t.max * 100; }, 0) / tsts.length : null;
    var mis = D().mistakes.filter(function (m) { return thisW[m.date]; }), open = D().mistakes.filter(function (m) { return !m.rev; }).length;
    var done = 0; Object.keys(D().subjects).forEach(function (sb) { D().subjects[sb].forEach(function (ch) { if (ch.st === 3 && ch.t && now - ch.t < 7 * 864e5) done++; }); });
    var cards = h('div', 'pp-stats'), card = function (v, l, sub) { var c = h('div', 'card pp-stat'); c.appendChild(h('div', 'pp-big sm', v)); c.appendChild(h('div', 'pp-lbl', l)); if (sub) c.appendChild(h('div', 'pp-dim', sub)); cards.appendChild(c); };
    var diff = hrs - prev;
    card(hrs.toFixed(1) + 'h', 'Studied (7 days)', (diff >= 0 ? '+' : '') + diff.toFixed(1) + 'h vs previous week');
    card(hab + '%', 'Habit completion', did + ' of ' + poss + ' check-ins');
    card(String(done), 'Chapters finished', top ? 'Most time on ' + top : 'No study logged yet');
    card(tAvg == null ? '-' : tAvg.toFixed(1) + '%', 'Mock average', tsts.length + ' test' + (tsts.length === 1 ? '' : 's') + ' this week');
    card(String(mis.length), 'Mistakes logged', open + ' still to review');
    host.appendChild(cards);
    var tips = [];
    if (hrs < prev * 0.8 && prev > 0) tips.push('Study time dropped versus last week. Protect one fixed block each day before anything else.');
    if (hab < 60 && poss) tips.push('Habits are under 60%. Cut your list to the 3 that matter most and make those automatic.');
    if (open > 5) tips.push('You have ' + open + ' unreviewed mistakes. Spend 20 minutes redoing them this week.');
    var worst = null, wp = 101; subjects().forEach(function (sb) { var l = D().subjects[sb] || []; if (l.length && pct(l) < wp) { wp = pct(l); worst = sb; } });
    if (worst && wp < 50) tips.push(worst + ' is your least covered subject (' + wp + '%). Give it the first block tomorrow.');
    if (!tsts.length) tips.push('No mock test this week. One timed paper shows gaps faster than any amount of reading.');
    if (!tips.length) tips.push('Solid week. Keep the same rhythm and add one extra mock test.');
    var c = h('div', 'card pp-tips'); c.appendChild(h('div', 'pp-lbl', 'Focus for next week'));
    tips.slice(0, 4).forEach(function (t) { c.appendChild(h('div', 'pp-tip', t)); }); host.appendChild(c);
  }

  /* ---------- syllabus ---------- */
  function pct(list) { return list.length ? Math.round(list.reduce(function (a, c) { return a + WEIGHT[c.st || 0]; }, 0) / list.length * 100) : 0; }
  function syllabus() {
    var subs = subjects(), all = [];
    subs.forEach(function (s) { all = all.concat(D().subjects[s] || []); });
    host.appendChild(planCard());
    var sum = h('div', 'pp-sum card'); sum.appendChild(h('div', 'pp-big', pct(all) + '%'));
    var t = h('div'); t.appendChild(h('div', 'pp-lbl', 'Syllabus covered')); t.appendChild(h('div', 'pp-sub', all.length ? all.filter(function (c) { return c.st === 3; }).length + ' of ' + all.length + ' chapters done' : 'Add your chapters below to start tracking.')); sum.appendChild(t); host.appendChild(sum);
    var grid = h('div', 'pp-grid');
    subs.forEach(function (s) {
      var list = (D().subjects[s] = D().subjects[s] || []), c = h('div', 'card pp-card');
      var hd = h('div', 'pp-ch'); hd.appendChild(h('b', null, s)); hd.appendChild(h('span', 'pp-pc', pct(list) + '%')); c.appendChild(hd);
      var bar = h('div', 'pp-bar'), fill = h('i'); fill.style.width = pct(list) + '%'; bar.appendChild(fill); c.appendChild(bar);
      list.forEach(function (ch) {
        var r = h('div', 'pp-row'); var nm = h('span', 'pp-nm' + (ch.st === 3 ? ' done' : ''), ch.name); r.appendChild(nm);
        var st = h('button', 'pp-st s' + (ch.st || 0), STAT[ch.st || 0]); st.type = 'button'; st.title = 'Click to change status';
        st.addEventListener('click', function () { ch.st = ((ch.st || 0) + 1) % 4; ch.t = Date.now(); persist(); render(); }); r.appendChild(st);
        var x = h('button', 'pp-x', '×'); x.type = 'button'; x.title = 'Remove'; x.addEventListener('click', function () { D().subjects[s] = list.filter(function (q) { return q !== ch; }); persist(); render(); }); r.appendChild(x); c.appendChild(r);
      });
      var add = h('div', 'pp-add'), inp = input('Add chapters (comma or new line)'); add.appendChild(inp);
      var go = function () {
        var names = inp.value.split(/[\n,;]+/).map(function (x) { return x.trim(); }).filter(Boolean); if (!names.length) return;
        names.forEach(function (n) { list.push({ id: uid(), name: n.slice(0, 80), st: 0 }); }); persist(); render();
      };
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') go(); }); add.appendChild(btn('Add', 'btn btn-sm', go)); c.appendChild(add); grid.appendChild(c);
    });
    host.appendChild(grid);
  }

  /* ---------- mock tests ---------- */
  function tests() {
    var list = D().tests.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    var pc = list.map(function (t) { return t.max > 0 ? t.score / t.max * 100 : 0; });
    var avg = pc.length ? pc.reduce(function (a, b) { return a + b; }, 0) / pc.length : 0, best = pc.length ? Math.max.apply(null, pc) : 0;
    var last = pc.length ? pc[pc.length - 1] : 0, prevAvg = pc.length > 1 ? pc.slice(0, -1).reduce(function (a, b) { return a + b; }, 0) / (pc.length - 1) : last;
    var st = h('div', 'pp-stats');
    [['Tests', String(list.length)], ['Average', pc.length ? avg.toFixed(1) + '%' : '-'], ['Best', pc.length ? best.toFixed(1) + '%' : '-'], ['Latest vs avg', pc.length > 1 ? (last - prevAvg >= 0 ? '+' : '') + (last - prevAvg).toFixed(1) + '%' : '-']].forEach(function (x) {
      var c = h('div', 'card pp-stat'); c.appendChild(h('div', 'pp-big sm', x[1])); c.appendChild(h('div', 'pp-lbl', x[0])); st.appendChild(c);
    }); host.appendChild(st);
    var f = h('div', 'card pp-form'), nm = input('Test name (e.g. Full mock 3)'), sc = input('Score', 'number'), mx = input('Out of', 'number', 300), dt = input('', 'date', today());
    [nm, sc, mx, dt].forEach(function (i) { f.appendChild(i); });
    f.appendChild(btn('Log test', 'btn btn-p', function () {
      var s = parseFloat(sc.value), m = parseFloat(mx.value); if (!nm.value.trim() || !isFinite(s) || !(m > 0)) { say('Check the form', 'Add a name, a score and a maximum.', 'red'); return; }
      D().tests.push({ id: uid(), date: dt.value || today(), name: nm.value.trim().slice(0, 60), score: s, max: m }); persist(); render(); say('Test logged', (s / m * 100).toFixed(1) + '%', 'green');
    })); host.appendChild(f);
    if (pc.length > 1) host.appendChild(chart(pc, list));
    var tbl = h('div', 'card pp-list');
    if (!list.length) tbl.appendChild(h('div', 'pp-empty', 'No tests yet. Log every mock and practice paper to see your trend.'));
    list.slice().reverse().forEach(function (t) {
      var r = h('div', 'pp-row'); r.appendChild(h('span', 'pp-nm', t.name)); r.appendChild(h('span', 'pp-dim', t.date));
      r.appendChild(h('b', 'pp-sc', t.score + ' / ' + t.max + '  (' + (t.score / t.max * 100).toFixed(1) + '%)'));
      var x = h('button', 'pp-x', '×'); x.type = 'button'; x.addEventListener('click', function () { D().tests = D().tests.filter(function (q) { return q !== t; }); persist(); render(); }); r.appendChild(x); tbl.appendChild(r);
    }); host.appendChild(tbl);
  }
  function chart(pc, list) {
    var W = 640, H = 150, P = 22, lo = Math.max(0, Math.floor(Math.min.apply(null, pc) / 10) * 10 - 5), hi = Math.min(100, Math.ceil(Math.max.apply(null, pc) / 10) * 10 + 5), ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg'); s.setAttribute('viewBox', '0 0 ' + W + ' ' + H); s.setAttribute('class', 'pp-chart');
    var x = function (i) { return P + i * (W - 2 * P) / (pc.length - 1); }, y = function (v) { return H - P - (v - lo) / (hi - lo) * (H - 2 * P); };
    var d = pc.map(function (v, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1); }).join(' ');
    var path = document.createElementNS(ns, 'path'); path.setAttribute('d', d); path.setAttribute('fill', 'none'); path.setAttribute('stroke', 'var(--blue)'); path.setAttribute('stroke-width', '2.5'); path.setAttribute('stroke-linejoin', 'round'); s.appendChild(path);
    pc.forEach(function (v, i) { var c = document.createElementNS(ns, 'circle'); c.setAttribute('cx', x(i)); c.setAttribute('cy', y(v)); c.setAttribute('r', 4); c.setAttribute('fill', 'var(--blue)'); var t = document.createElementNS(ns, 'title'); t.textContent = list[i].name + ': ' + v.toFixed(1) + '%'; c.appendChild(t); s.appendChild(c); });
    var w = h('div', 'card pp-chartw'); w.appendChild(s); return w;
  }

  /* ---------- mistake notebook ---------- */
  function mistakes() {
    var all = D().mistakes, open = all.filter(function (m) { return !m.rev; }).length;
    var f = h('div', 'card pp-form pp-mform'), sub = h('select', 'fi'); subjects().forEach(function (s) { var o = h('option', null, s); o.value = s; sub.appendChild(o); });
    var tp = input('Chapter / topic'), what = h('textarea', 'fi'); what.placeholder = 'What went wrong?'; what.rows = 2;
    var fix = h('textarea', 'fi'); fix.placeholder = 'Correct approach / rule to remember'; fix.rows = 2;
    var ty = h('select', 'fi'); TYPES.forEach(function (t) { var o = h('option', null, t); o.value = t; ty.appendChild(o); });
    [sub, tp, ty, what, fix].forEach(function (e) { f.appendChild(e); });
    f.appendChild(btn('Save mistake', 'btn btn-p', function () {
      if (!what.value.trim() && !fix.value.trim()) { say('Add some detail', 'Write what went wrong or the fix.', 'red'); return; }
      D().mistakes.unshift({ id: uid(), date: today(), subject: sub.value, topic: tp.value.trim().slice(0, 80), type: ty.value, what: what.value.trim().slice(0, 400), fix: fix.value.trim().slice(0, 400), rev: false }); persist(); render();
    })); host.appendChild(f);
    var bar = h('div', 'pp-filters'); bar.appendChild(h('span', 'pp-dim', open + ' to review'));
    ['all'].concat(TYPES).forEach(function (t) { var b = h('button', 'fl-chip' + (fType === t ? ' on' : ''), t === 'all' ? 'All' : t); b.type = 'button'; b.addEventListener('click', function () { fType = t; render(); }); bar.appendChild(b); });
    var ob = h('button', 'fl-chip' + (fOpen ? ' on' : ''), 'Only to review'); ob.type = 'button'; ob.addEventListener('click', function () { fOpen = !fOpen; render(); }); bar.appendChild(ob); host.appendChild(bar);
    var shown = all.filter(function (m) { return (fType === 'all' || m.type === fType) && (!fOpen || !m.rev); });
    var list = h('div', 'pp-mlist'); if (!shown.length) list.appendChild(h('div', 'pp-empty card', all.length ? 'Nothing matches this filter.' : 'Log every question you got wrong with the fix. Reviewing this list before a test is the highest-value revision you can do.'));
    shown.forEach(function (m) {
      var c = h('div', 'card pp-m' + (m.rev ? ' ok' : '')), hd = h('div', 'pp-mh');
      hd.appendChild(h('b', null, m.subject + (m.topic ? '  ·  ' + m.topic : ''))); hd.appendChild(h('span', 'pp-tag t-' + (m.type || 'Concept').toLowerCase(), m.type || 'Concept')); hd.appendChild(h('span', 'pp-dim', m.date)); c.appendChild(hd);
      if (m.what) { var w = h('div', 'pp-mt'); w.appendChild(h('small', null, 'Went wrong')); w.appendChild(h('div', null, m.what)); c.appendChild(w); }
      if (m.fix) { var q = h('div', 'pp-mt fx'); q.appendChild(h('small', null, 'Fix')); q.appendChild(h('div', null, m.fix)); c.appendChild(q); }
      var ac = h('div', 'pp-ma'); ac.appendChild(btn(m.rev ? 'Mark to review again' : 'Got it, mastered', 'btn btn-sm', function () { m.rev = !m.rev; persist(); render(); }));
      ac.appendChild(btn('Delete', 'btn btn-sm', function () { D().mistakes = D().mistakes.filter(function (z) { return z !== m; }); persist(); render(); })); c.appendChild(ac); list.appendChild(c);
    }); host.appendChild(list);
    var ex = h('div', 'pp-ex'); ex.appendChild(btn('Export mistakes (CSV)', 'btn btn-sm', function () { csv('mistakes.csv', [['Date', 'Subject', 'Topic', 'Type', 'What went wrong', 'Fix', 'Mastered']].concat(D().mistakes.map(function (m) { return [m.date, m.subject, m.topic, m.type, m.what, m.fix, m.rev ? 'yes' : 'no']; }))); })); host.appendChild(ex);
  }

  function boot() { if (typeof A === 'undefined' || !document.querySelector('.content') || typeof window.nav !== 'function') return setTimeout(boot, 300); build(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
