/* Shadow Lock — Categories. One shared vocabulary that links habits, Quest Board tasks and study-log
   subjects to missions and achievements. Score goes UP when you act, DOWN when a board task fails.
   Data: A.data.cats (list) and A.data.catStat (task points per category). Habit ticks and study sessions
   are counted live from the log, so un-ticking or deleting something can never leave the score wrong. */
(function () {
  'use strict';
  var DEF = [
    { id: 'study', name: 'Study', icon: '📚', color: '#4f8ef7', subjects: [] },
    { id: 'mind', name: 'Mind', icon: '🧠', color: '#7c5cdb', subjects: [] },
    { id: 'fitness', name: 'Fitness', icon: '💪', color: '#22c55e', subjects: [] },
    { id: 'health', name: 'Health', icon: '🌙', color: '#f5a524', subjects: [] }
  ];
  var BASE = { easy: 1, normal: 2, hard: 3 };
  var editing = null, host = null;

  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function data() { try { return A.data; } catch (e) { return null; } }
  function dkey(d) { return window.dk(d); }
  function toast(a, b, c) { try { window.toast(a, b || '', c || 'blue'); } catch (e) {} }
  function persist() { try { window.save(); } catch (e) { console.warn(e); } }
  function slug(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24) || 'cat'; }

  /* ---------- data ---------- */
  function ensure() {
    var d = data(); if (!d) return [];
    if (!Array.isArray(d.cats)) d.cats = [];
    if (!d.catStat || typeof d.catStat !== 'object') d.catStat = {};
    if (!d.cats.length) d.cats = DEF.map(function (c) { return Object.assign({}, c); });
    (d.habits || []).forEach(function (hb) {
      if (hb && hb.cat && !d.cats.some(function (c) { return c.id === hb.cat; }))
        d.cats.push({ id: hb.cat, name: hb.cat.charAt(0).toUpperCase() + hb.cat.slice(1), icon: '◆', color: '#8892a8', subjects: [] });
    });
    d.cats.forEach(function (c) { if (!Array.isArray(c.subjects)) c.subjects = []; });
    return d.cats;
  }
  function find(id) { return ensure().filter(function (c) { return c.id === id; })[0]; }
  function range(type) {
    var t = dkey();
    if (type === 'daily') return [t, t];
    if (type === 'weekly') { var w = new Date(t + 'T12:00:00'); w.setDate(w.getDate() - ((w.getDay() + 6) % 7)); return [dkey(w), t]; }
    return ['0000-00-00', '9999-99-99'];
  }
  function srcOk(q, k) { var s = q && q.src; if (!s || s === 'all') return true; return Array.isArray(s) ? s.indexOf(k) > -1 : s === k; }

  /* number of qualifying actions in a category inside [from,to] */
  function actions(id, from, to, q) {
    var d = data(), c = find(id), n = 0; if (!d || !c) return 0;
    if (srcOk(q, 'habit')) {
      var hs = (d.habits || []).filter(function (x) { return x && x.cat === id && !x.arch; });
      Object.keys(d.log || {}).forEach(function (date) {
        if (date < from || date > to) return;
        hs.forEach(function (x) { if (d.log[date] && d.log[date][x.id]) n++; });
      });
    }
    if (srcOk(q, 'task')) {
      ((d.questBoard && d.questBoard.tasks) || []).forEach(function (t) {
        if (t && t.status === 'done' && t.cat === id && t.closed) { var dt = dkey(new Date(t.closed)); if (dt >= from && dt <= to) n++; }
      });
    }
    if (srcOk(q, 'study') && c.subjects.length) {
      var subs = c.subjects.map(function (s) { return String(s).toLowerCase(); });
      (d.study || []).forEach(function (s) {
        if (s && s.date >= from && s.date <= to && subs.indexOf(String(s.subject || '').toLowerCase()) > -1) n++;
      });
    }
    return n;
  }
  function count(q) {
    var r = range(q.type), ids = q.cats || [q.cat];
    var per = ids.map(function (id) { return actions(id, r[0], r[1], q); });
    return q.mode === 'distinct' ? per.filter(function (x) { return x > 0; }).length : per.reduce(function (a, b) { return a + b; }, 0);
  }
  function stat(id) {
    var d = data(), s = (d && d.catStat && d.catStat[id]) || {};
    var all = actions(id, '0000-00-00', '9999-99-99', null);
    var tpos = +s.tpos || 0, tneg = +s.tneg || 0, tfail = +s.tfail || 0;
    var pts = Math.max(0, actions(id, '0000-00-00', '9999-99-99', { src: ['habit', 'study'] }) + tpos - tneg); // tasks score by difficulty points
    return { actions: all, tpos: tpos, tneg: tneg, tdone: +s.tdone || 0, tfail: tfail, pts: pts, level: Math.floor(pts / 10) + 1, into: pts % 10 };
  }
  function vars() {
    var out = {}, tot = 0;
    ensure().forEach(function (c) { var s = stat(c.id); out['cat_' + c.id] = s.actions; out['catpts_' + c.id] = s.pts; out['catfail_' + c.id] = s.tfail; tot += s.actions; });
    out.cat_all = tot; return out;
  }

  /* a Quest Board task was cleared (ok) or failed (!ok): move that category's score up or down */
  function task(t, ok) {
    if (!t || !t.cat || t.catDone) return;
    var d = data(); if (!d || !find(t.cat)) return;
    ensure(); var s = d.catStat[t.cat] || (d.catStat[t.cat] = { tpos: 0, tneg: 0, tdone: 0, tfail: 0 });
    var base = BASE[t.diff] || 2, late = !!(t.due && t.due < dkey()), pts = ok && late ? Math.ceil(base / 2) : base;
    if (ok) { s.tpos += pts; s.tdone++; } else { s.tneg += pts; s.tfail++; }
    t.catDone = true;
    var c = find(t.cat);
    toast(c.icon + ' ' + c.name + (ok ? ' +' : ' −') + pts, ok ? 'Category score up' : 'Category score down', ok ? 'green' : 'red');
    try { window.updateQP && window.updateQP(); } catch (e) {}
    try { window.checkAch && window.checkAch(); } catch (e) {}
  }

  /* ---------- small html helpers used by other pages ---------- */
  function chip(id) { var c = find(id); return c ? '<span class="ct-chip" style="--cc:' + esc(c.color) + '">' + esc(c.icon) + ' ' + esc(c.name) + '</span>' : ''; }
  function tag(q) { var ids = q.cats || (q.cat ? [q.cat] : []); return ids.length ? '<div style="margin:2px 0 6px">' + ids.map(chip).join('') + '<span class="ct-chip" style="opacity:.7">auto</span></div>' : ''; }
  function options(sel, withNone) {
    return (withNone ? '<option value="">None</option>' : '') + ensure().map(function (c) { return '<option value="' + esc(c.id) + '"' + (c.id === sel ? ' selected' : '') + '>' + esc(c.icon + ' ' + c.name) + '</option>'; }).join('');
  }

  /* ---------- keep existing forms in sync ---------- */
  function fillSelect(id, withNone, keep) {
    var s = document.getElementById(id); if (!s) return;
    var v = keep ? s.value : ''; s.innerHTML = options(v, withNone); if (v) s.value = v;
  }
  function wrapForms() {
    var om = window.openM;
    if (typeof om === 'function' && !om.__cats) {
      window.openM = function (id) {
        try {
          if (id === 'm-habit') fillSelect('hf-cat', false, true);
          if (id === 'm-quest') {
            if (!document.getElementById('qf-cat')) {
              var tgt = document.getElementById('qf-tgt'), g = tgt && tgt.closest('.fg');
              if (g) { var w = h('div', 'fg'); w.innerHTML = '<label class="fl">Category (fills automatically from habits, tasks and study logs)</label><select class="fs" id="qf-cat"></select>'; g.parentNode.insertBefore(w, g.nextSibling); }
            }
            fillSelect('qf-cat', true, false);
          }
        } catch (e) { console.warn(e); }
        return om.apply(this, arguments);
      };
      window.openM.__cats = true;
    }
    var sq = window.saveQuest;
    if (typeof sq === 'function' && !sq.__cats) {
      window.saveQuest = function () {
        var sel = document.getElementById('qf-cat'), cat = sel ? sel.value : '', d = data(), n0 = d ? d.quests.length : 0;
        var r = sq.apply(this, arguments);
        if (cat && d && d.quests.length > n0) { d.quests[d.quests.length - 1].cat = cat; persist(); try { window.updateQP(); window.renderQuests(); } catch (e) {} }
        return r;
      };
      window.saveQuest.__cats = true;
    }
  }

  /* ---------- Categories page ---------- */
  function linked(id) {
    var d = data();
    return {
      habits: (d.habits || []).filter(function (x) { return x.cat === id && !x.arch; }).length,
      quests: (d.quests || []).filter(function (q) { return q.active !== false && (q.cat === id || (q.cats || []).indexOf(id) > -1); }).length,
      tasks: ((d.questBoard && d.questBoard.tasks) || []).filter(function (t) { return t.cat === id && t.status === 'active'; }).length
    };
  }
  function btn(txt, cls, fn) { var b = h('button', cls || 'btn btn-s btn-sm', txt); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function field(ph, val) { var i = h('input', 'fi'); i.placeholder = ph; i.value = val || ''; return i; }

  function card(c) {
    var s = stat(c.id), l = linked(c.id), e = h('div', 'ct-card' + (editing === c.id ? ' editing' : '')); e.style.setProperty('--cc', c.color);
    var hd = h('div', 'ct-h'); var ic0 = h('span', 'ct-ic', c.icon); hd.appendChild(ic0);
    var nmw = h('div', 'ct-nmw'); nmw.appendChild(h('div', 'ct-nm', c.name)); nmw.appendChild(h('div', 'ct-tag', 'Next level at ' + (s.level * 10) + ' points'));
    hd.appendChild(nmw); hd.appendChild(h('span', 'ct-lv', 'Lv ' + s.level)); e.appendChild(hd);
    var bar = h('div', 'ct-bar'), fill = h('i'); fill.style.width = (s.into * 10) + '%'; bar.appendChild(fill); e.appendChild(bar);
    var st = h('div', 'ct-stats');
    [['ct-n', s.pts, 'Score'], ['ct-up', s.actions, 'Done'], ['ct-dn', s.tneg, 'Lost']].forEach(function (x) {
      var b2 = h('div', 'ct-stat'); b2.appendChild(h('b', x[0], String(x[1]))); b2.appendChild(h('small', '', x[2])); st.appendChild(b2);
    });
    e.appendChild(st);
    var lk = h('div', 'ct-chips');
    [[l.habits, 'habit'], [l.quests, 'mission'], [l.tasks, 'open task']].forEach(function (x) { lk.appendChild(h('span', 'ct-pill', x[0] + ' ' + x[1] + (x[0] === 1 ? '' : 's'))); });
    c.subjects.forEach(function (sj) { lk.appendChild(h('span', 'ct-pill sub', '📖 ' + sj)); });
    e.appendChild(lk);
    var act = h('div', 'ct-act');
    act.appendChild(btn(editing === c.id ? 'Close' : 'Edit', 'btn btn-s btn-sm', function () { editing = editing === c.id ? null : c.id; render(); }));
    e.appendChild(act);
    var ed = h('div', 'ct-edit'), row = h('div', 'ct-row');
    var ic = field('Icon', c.icon), nm = field('Name', c.name), co = field('Colour', c.color); co.type = 'color';
    ic.style.maxWidth = '64px'; co.style.maxWidth = '56px'; row.appendChild(ic); row.appendChild(nm); row.appendChild(co); ed.appendChild(row);
    ed.appendChild(h('label', 'ct-lbl', 'Study subjects that count toward this category'));
    var sb = field('e.g. Physics, Chemistry', c.subjects.join(', ')); ed.appendChild(sb);
    var r2 = h('div', 'ct-row');
    r2.appendChild(btn('Save', 'btn btn-p btn-sm', function () {
      if (!nm.value.trim()) return;
      c.icon = ic.value.trim() || c.icon; c.name = nm.value.trim().slice(0, 24); c.color = co.value || c.color;
      c.subjects = sb.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
      editing = null; persist(); try { window.updateQP(); window.checkAch(); } catch (x) {} render();
    }));
    r2.appendChild(btn('Delete', 'btn btn-s btn-sm ct-del', function () { remove(c); }));
    ed.appendChild(r2); e.appendChild(ed);
    return e;
  }
  function remove(c) {
    var d = data(), list = ensure();
    if (list.length <= 1) return toast('Keep at least one category', '', 'blue');
    if (!window.confirm('Delete "' + c.name + '"? Habits move to another category; missions and tasks stop counting it.')) return;
    var to = list.filter(function (x) { return x.id !== c.id; })[0].id;
    (d.habits || []).forEach(function (x) { if (x.cat === c.id) x.cat = to; });
    (d.quests || []).forEach(function (q) {
      if (q.cat === c.id) delete q.cat;
      if (q.cats) { q.cats = q.cats.filter(function (x) { return x !== c.id; }); if (!q.cats.length) delete q.cats; }
    });
    ((d.questBoard && d.questBoard.tasks) || []).forEach(function (t) { if (t.cat === c.id) t.cat = ''; });
    d.cats = list.filter(function (x) { return x.id !== c.id; }); delete d.catStat[c.id];
    persist(); render();
  }
  var adding = false;
  function render() {
    if (!host || !data()) return;
    var list = ensure(); host.innerHTML = '';
    var tot = vars(), best = list.slice().sort(function (a, b) { return stat(b.id).pts - stat(a.id).pts; })[0];
    var head = h('div', 'ct-head'), ht = h('div');
    ht.appendChild(h('h2', '', 'Categories')); ht.appendChild(h('p', '', 'Habits, board tasks and study sessions all feed these. Each category has a score and level, and drives your missions and achievements.'));
    head.appendChild(ht); head.appendChild(btn(adding ? 'Cancel' : '+ New category', adding ? 'btn btn-s' : 'btn btn-p', function () { adding = !adding; render(); }));
    host.appendChild(head);
    var sum = h('div', 'ct-sum');
    [[tot.cat_all, 'TOTAL ACTIONS'], [list.length, 'CATEGORIES'], [best && stat(best.id).pts > 0 ? best.icon + ' ' + best.name : '—', 'STRONGEST']].forEach(function (x) {
      var dv = h('div'); dv.appendChild(h('b', '', String(x[0]))); dv.appendChild(h('small', '', x[1])); sum.appendChild(dv);
    });
    host.appendChild(sum);
    if (adding) {
      var add = h('div', 'ct-add'), row = h('div', 'ct-row'), ic = field('Icon', '⭐'), nm = field('Name (e.g. Mock tests)'), sb = field('Study subjects that count here (optional, comma separated)');
      ic.style.maxWidth = '64px'; row.appendChild(ic); row.appendChild(nm); add.appendChild(row); sb.style.marginTop = '8px'; add.appendChild(sb);
      var go = btn('Add category', 'btn btn-p btn-sm', function () {
        var name = nm.value.trim(); if (!name) { nm.focus(); return; }
        var id = slug(name), base = id, i = 2; while (find(id)) id = base + '_' + i++;
        var colors = ['#38bdf8', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#fb7185', '#2dd4bf'];
        list.push({ id: id, name: name.slice(0, 24), icon: ic.value.trim() || '⭐', color: colors[list.length % colors.length], subjects: sb.value.split(',').map(function (x) { return x.trim(); }).filter(Boolean) });
        adding = false; persist(); render(); toast('Category added', name, 'green');
      });
      go.style.marginTop = '10px'; add.appendChild(go); host.appendChild(add);
      setTimeout(function () { nm.focus(); }, 0);
    }
    var grid = h('div', 'ct-grid' + (list.length % 3 === 1 ? ' two' : '')); list.forEach(function (c) { grid.appendChild(card(c)); }); host.appendChild(grid);
    if (!tot.cat_all) host.appendChild(h('p', 'ct-hint', 'Tick a habit, clear a Quest Board task or log a study session, and these cards start to fill.'));
  }

  function build() {
    if (document.getElementById('page-cats')) return;
    var content = document.querySelector('.content'); if (!content) return;
    var pg = h('div', 'page'); pg.id = 'page-cats'; host = h('div', 'cats-wrap'); pg.appendChild(host); content.appendChild(pg);
    var nav = document.querySelector('.ni[data-page="prep"]') || document.querySelector('.ni[data-page="calendar"]');
    if (nav && nav.parentNode) {
      var b = h('button', 'ni'); b.setAttribute('data-page', 'cats');
      b.appendChild(h('span', 'ni-ic', '◈')); b.appendChild(document.createTextNode('Categories'));
      b.addEventListener('click', function () { window.nav('cats'); }); nav.parentNode.insertBefore(b, nav);
    }
    try { if (typeof PMETA === 'object') PMETA.cats = { t: 'Categories', s: 'What your habits, tasks and study sessions build' }; } catch (e) {}
    var _n = window.nav; window.nav = function (p) { var r = _n.apply(this, arguments); if (p === 'cats') render(); return r; };
  }

  window.Cats = { count: count, task: task, vars: vars, options: options, chip: chip, tag: tag, stat: stat, list: ensure, render: render };
  function init() { try { build(); wrapForms(); } catch (e) { console.error('Categories init failed', e); } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
