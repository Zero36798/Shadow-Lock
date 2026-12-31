/* Shadow Lock — Notion layer (v1.1)
   1. Calendar + Analytics get Notion-style database views (Table / Board / Gallery, sort, filter, group, peek panel, CSV).
   2. Easy to use: app-wide Ctrl/⌘+K search, "Today" peek, keyboard hints.
   3. Supportive: streak tracking, Daily Spark (3 mini goals), celebrations, and dismissible comeback nudges.
   Reads/writes the live document (A.data). Own listeners only — no inline handlers (extension CSP). */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(id) { return document.getElementById(id); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function key(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function todayKey() { return key(new Date()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ready() { try { return typeof A !== 'undefined' && A && A.data && Array.isArray(A.data.habits); } catch (e) { return false; } }
  function persist() { try { if (typeof save === 'function') save(); document.dispatchEvent(new Event('shadow:journey-refresh')); } catch (e) {} }
  function fmtH(h) { h = +h || 0; if (h <= 0) return '—'; if (h < 1) return Math.round(h * 60) + 'm'; return (Math.round(h * 10) / 10) + 'h'; }
  function subColor(n) { try { var c = SubjectHub.color(n); if (c) return c; } catch (e) {} var h = 0; for (var i = 0; i < String(n).length; i++) h = (h * 31 + String(n).charCodeAt(i)) % 360; return 'hsl(' + h + ',65%,60%)'; }
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function nice(k) { var d = parse(k); return DOW[d.getDay()] + ', ' + MON[d.getMonth()] + ' ' + d.getDate(); }
  function nx() { var d = A.data; d.nx = d.nx || {}; d.nx.notes = d.nx.notes || {}; d.nx.cele = d.nx.cele || []; d.nx.spark = d.nx.spark || {}; return d.nx; }

  /* ================================================================ data */
  function habits() { return A.data.habits.filter(function (h) { return h && !h.arch; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); }
  function dayIndex() {
    var d = A.data, hs = habits(), study = {}, xp = {};
    (d.study || []).forEach(function (s) { if (s && s.date) (study[s.date] = study[s.date] || []).push(s); });
    (d.xph || []).forEach(function (x) { if (x && x.date) xp[x.date] = (xp[x.date] || 0) + (+x.xp || 0); });
    return { hs: hs, log: d.log || {}, study: study, xp: xp };
  }
  function info(I, k) {
    var log = I.log[k] || {}, done = 0, i;
    for (i = 0; i < I.hs.length; i++) if (log[I.hs[i].id]) done++;
    var items = I.study[k] || [], hrs = 0, subs = {};
    items.forEach(function (s) { hrs += +s.hours || 0; subs[s.subject || 'Other'] = (subs[s.subject || 'Other'] || 0) + (+s.hours || 0); });
    var tot = I.hs.length, p = tot ? done / tot : 0, t = todayKey(), st;
    if (tot && p === 1) st = 'Perfect'; else if (p >= .6) st = 'Good'; else if (done > 0 || hrs > 0) st = 'Partial'; else st = k < t ? 'Missed' : 'Open';
    return { k: k, done: done, tot: tot, p: p, hrs: hrs, subs: subs, items: items, xp: I.xp[k] || 0, status: st, active: done > 0 || hrs > 0 };
  }
  function streakInfo(I) {
    var t = new Date(), cur = 0, best = 0, run = 0, k, i, first = null;
    var keys = Object.keys(I.log).concat(Object.keys(I.study)).sort(); first = keys.length ? parse(keys[0]) : t;
    var n = Math.max(1, Math.round((t - first) / 864e5) + 1);
    for (i = n - 1; i >= 0; i--) { k = key(addDays(t, -i)); if (info(I, k).active) { run++; if (run > best) best = run; } else run = 0; }
    var d = 0; if (!info(I, key(t)).active) d = 1; // today not yet done: streak still alive
    for (i = d; i < n; i++) { if (info(I, key(addDays(t, -i))).active) cur++; else break; }
    return { cur: cur, best: best, aliveToday: info(I, key(t)).active };
  }
  function habitStreak(I, h) {
    var t = new Date(), c = 0, i = I.log[todayKey()] && I.log[todayKey()][h.id] ? 0 : 1, best = 0, run = 0, n = 365;
    for (; i < n; i++) { var l = I.log[key(addDays(t, -i))]; if (l && l[h.id]) c++; else break; }
    for (i = n - 1; i >= 0; i--) { var l2 = I.log[key(addDays(t, -i))]; if (l2 && l2[h.id]) { run++; if (run > best) best = run; } else run = 0; }
    return { cur: c, best: best };
  }

  /* ================================================================ generic table */
  function sortRows(rows, cols, sk, dir) {
    var c = cols.filter(function (x) { return x.k === sk; })[0]; if (!c) return rows;
    var g = c.val || function (r) { return r[c.k]; };
    return rows.slice().sort(function (a, b) { var x = g(a), y = g(b); if (x === y) return 0; if (x == null) return 1; if (y == null) return -1; return (x > y ? 1 : -1) * dir; });
  }
  function csv(cols, rows) {
    var out = [cols.map(function (c) { return c.label; }).join(',')];
    rows.forEach(function (r) { out.push(cols.map(function (c) { var v = (c.csv || c.val || function (x) { return x[c.k]; })(r); return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(',')); });
    return out.join('\n');
  }
  function download(name, text) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
  function tableHTML(cfg, st) {
    var rows = sortRows(cfg.rows, cfg.cols, st.sk, st.dir), h = '<div class="nx-tbl-wrap"><table class="nx-tbl"><thead><tr>';
    cfg.cols.forEach(function (c) { h += '<th data-nx-sort="' + c.k + '" class="' + (st.sk === c.k ? 'on' : '') + '"><span class="nx-pi">' + (c.icon || '≡') + '</span>' + c.label + (st.sk === c.k ? '<i>' + (st.dir > 0 ? '↑' : '↓') + '</i>' : '') + '</th>'; });
    h += '</tr></thead><tbody>';
    if (!rows.length) h += '<tr><td colspan="' + cfg.cols.length + '" class="nx-empty">Nothing here yet — your first entry will appear here.</td></tr>';
    rows.forEach(function (r, i) {
      h += '<tr class="nx-row" style="--i:' + Math.min(i, 24) + '"' + (cfg.rowKey ? ' data-nx-open="' + esc(cfg.rowKey(r)) + '"' : '') + '>';
      cfg.cols.forEach(function (c) { h += '<td>' + (c.render ? c.render(r) : esc(r[c.k])) + '</td>'; });
      h += '</tr>';
    });
    return h + '</tbody></table></div><div class="nx-foot">' + rows.length + ' row' + (rows.length === 1 ? '' : 's') + (cfg.foot ? ' · ' + cfg.foot(rows) : '') + '</div>';
  }
  function bar(p, color) { p = Math.max(0, Math.min(1, p || 0)); return '<div class="nx-bar"><span class="nx-trk"><i style="width:' + Math.round(p * 100) + '%;background:' + (color || 'var(--lk-accent,var(--accent,#7c9cff))') + '"></i></span><b>' + Math.round(p * 100) + '%</b></div>'; }
  function tag(t, c) { return '<span class="nx-tag" style="--tc:' + c + '"><i></i>' + esc(t) + '</span>'; }
  var STC = { Perfect: '#34d399', Good: '#60a5fa', Partial: '#fbbf24', Missed: '#f87171', Open: '#94a3b8' };

  /* ================================================================ shell (tabs + toolbar) injected into a page */
  var shells = {};
  function mountShell(pageId, tabs, defaultTab) {
    var pg = $(pageId); if (!pg) return null;
    var s = shells[pageId];
    if (s && s.el.isConnected) return s;
    var el = document.createElement('div'); el.className = 'nx-wrap';
    var h = '<div class="nx-tabs" role="tablist">';
    tabs.forEach(function (t) { h += '<button type="button" class="nx-tab" role="tab" data-nx-tab="' + t.id + '"><span>' + t.icon + '</span>' + t.label + '</button>'; });
    h += '<i class="nx-ink"></i><span class="nx-grow"></span><span class="nx-hint">Press <kbd>Ctrl</kbd>+<kbd>K</kbd> for quick actions</span></div><div class="nx-bar-tools"></div><div class="nx-body"></div>';
    el.innerHTML = h; pg.insertBefore(el, pg.firstChild);
    s = shells[pageId] = { el: el, tab: defaultTab, st: { range: 'month', q: '', status: 'all', group: 'none', sk: 'date', dir: -1, subj: 'all' }, pageId: pageId };
    el.addEventListener('click', function (e) {
      var t = e.target.closest('[data-nx-tab]');
      if (t) {
        var nextTab = t.getAttribute('data-nx-tab'), prevTab = s.tab;
        s.tab = nextTab; s.st.sk = defaultSort(nextTab); s.st.dir = nextTab === 'plan' ? 1 : -1;
        // The Past days range selector has no "This month" option. Move its
        // state to the first visible range so the label and rows always agree.
        if (pageId === 'page-calendar' && nextTab === 'days' && s.st.range === 'month') s.st.range = '30';
        // Restore calendar month semantics when leaving Past days for plan views.
        if (pageId === 'page-calendar' && prevTab === 'days' && (nextTab === 'plan' || nextTab === 'board')) s.st.range = 'month';
        render(pageId); return;
      }
      var so = e.target.closest('[data-nx-sort]');
      if (so) { var k = so.getAttribute('data-nx-sort'); if (s.st.sk === k) s.st.dir *= -1; else { s.st.sk = k; s.st.dir = -1; } render(pageId); return; }
      // Past-days rows and their date buttons both open the day-detail panel.
      // Resolve the date target here in the owning shell; a document-level
      // capture handler must not switch the native calendar underneath this view.
      var op = e.target && e.target.closest ? e.target.closest('[data-nx-open]') : null;
      if (op && s.pageId === 'page-calendar' && s.tab === 'days') {
        e.preventDefault();
        e.stopPropagation();
        peek(op.getAttribute('data-nx-open'));
        return;
      }
      if (op) { peek(op.getAttribute('data-nx-open')); return; }
      var edit = e.target.closest('[data-task-edit]'); if (edit) { openTask(edit.getAttribute('data-task-edit')); return; }
      var focus = e.target.closest('[data-task-focus]'); if (focus) { focusTask(focus.getAttribute('data-task-focus')); return; }
      if (e.target.closest('[data-nx-new]')) { openTask(null); return; }
      var ex = e.target.closest('[data-nx-export]'); if (ex) { exportCSV(pageId); return; }
    });
    // Handle Past days date activation in the shell's capture phase. This keeps
    // nested date buttons and their containing rows clickable even when another
    // delegated listener stops the bubble-phase event.
    el.addEventListener('click', function (e) {
      if (s.pageId !== 'page-calendar' || s.tab !== 'days') return;
      var day = e.target && e.target.closest ? e.target.closest('[data-nx-open]') : null;
      if (!day || !el.contains(day)) return;
      e.preventDefault();
      e.stopPropagation();
      peek(day.getAttribute('data-nx-open'));
    }, true);
    el.addEventListener('input', function (e) { var q = e.target.closest('[data-nx-q]'); if (q) { s.st.q = q.value; renderBody(pageId, true); } });
    el.addEventListener('change', function (e) { var f = e.target.closest('[data-nx-f]'); if (f) { s.st[f.getAttribute('data-nx-f')] = f.value; render(pageId); } });
    return s;
  }
  function defaultSort(tab) { return { plan: 'date', days: 'date', table: 'date', board: 'date', gallery: 'date', subjects: 'hrs', habits: 'cur', sessions: 'date', tasks: 'date' }[tab] || 'date'; }
  function setMode(pageId, on) { var pg = $(pageId); if (pg) pg.classList.toggle('nx-db', !!on); }

  function render(pageId) {
    var s = shells[pageId]; if (!s || !ready()) return;
    var tabs = s.el.querySelectorAll('.nx-tab'), ink = s.el.querySelector('.nx-ink');
    tabs.forEach(function (b) { var on = b.getAttribute('data-nx-tab') === s.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); if (on && ink) { ink.style.width = b.offsetWidth + 'px'; ink.style.transform = 'translateX(' + b.offsetLeft + 'px)'; } });
    setMode(pageId, s.tab !== 'native');
    var tools = s.el.querySelector('.nx-bar-tools');
    if (s.tab === 'native') { tools.innerHTML = ''; tools.__nxHtml = null; var nb = s.el.querySelector('.nx-body'); nb.innerHTML = ''; nb.__nxHtml = null; nb.removeAttribute('data-nx-tab'); return; }
    var tb = toolbar(s); if (tools.__nxHtml !== tb) { tools.innerHTML = tb; tools.__nxHtml = tb; }
    renderBody(pageId);
  }
  function toolbar(s) {
    var st = s.st, h = '<div class="nx-search"><span>⌕</span><input data-nx-q placeholder="Search…" value="' + esc(st.q) + '"></div>';
    if (s.pageId === 'page-calendar') {
      h += sel('range', st.range, s.tab === 'days' ? [['month', 'This month'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']] : [['month', 'This month'], ['30', 'Next 30 days'], ['90', 'Next 90 days'], ['all', 'All plans']], s.tab === 'days' ? 'When' : 'Due');
      h += sel('status', st.status, s.tab === 'days' ? [['all', 'All statuses'], ['Perfect', 'Perfect'], ['Good', 'Good'], ['Partial', 'Partial'], ['Missed', 'Missed']] : [['all', 'All statuses'], ['Planned', 'Planned'], ['In progress', 'In progress'], ['Done', 'Done'], ['Skipped', 'Skipped']], 'Status');
      if (s.tab === 'days') h += sel('group', st.group, [['none', 'No grouping'], ['week', 'Group: Week'], ['status', 'Group: Status']], 'Group');
    } else {
      h += sel('range', st.range === 'month' ? '30' : st.range, [['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days'], ['all', 'All time']], 'Range');
      if (s.tab === 'tasks') h += sel('status', st.status, [['all', 'All statuses'], ['Planned', 'Planned'], ['In progress', 'In progress'], ['Done', 'Done'], ['Skipped', 'Skipped']], 'Status');
    }
    if ((s.pageId === 'page-calendar' && s.tab === 'plan') || (s.pageId === 'page-analytics' && s.tab === 'tasks')) h += '<button type="button" class="nx-btn pri" data-nx-new>+ Add study plan</button>';
    if (s.pageId === 'page-analytics' && s.tab === 'sessions') h += '<button type="button" class="nx-btn pri" data-sess-new>+ Add session</button>';
    return h + '<button type="button" class="nx-btn" data-nx-export>⇩ CSV</button>';
  }
  function sel(k, v, opts, label) { return '<label class="nx-sel"><span>' + label + '</span><select data-nx-f="' + k + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'; }

  function rangeKeys(range) {
    var t = new Date(), a, b = t, I = null;
    if (range === 'all') {
      var d = A.data || {}, today = todayKey();
      var keys = Object.keys(d.log || {})
        .concat((d.study || []).map(function (x) { return x && x.date; }))
        .concat((d.xph || []).map(function (x) { return x && x.date; }))
        .concat(Object.keys(d.nx && d.nx.notes || {}));
      return Array.from(new Set(keys.filter(function (k) {
        return /^\d{4}-\d{2}-\d{2}$/.test(k || '') && key(parse(k)) === k && k <= today;
      }))).sort();
    }
    if (range === 'month') { var c = (A.calDate instanceof Date) ? A.calDate : t; a = new Date(c.getFullYear(), c.getMonth(), 1, 12); b = new Date(c.getFullYear(), c.getMonth() + 1, 0, 12); if (b > t) b = t; }
    else a = addDays(t, -(+range - 1));
    var out = [], d = new Date(a.getTime()); var guard = 0;
    while (d <= b && guard++ < 800) { out.push(key(d)); d = addDays(d, 1); }
    return out;
  }
  function daySpan(first, last) {
    var a = first.split('-').map(Number), b = last.split('-').map(Number);
    return Math.max(0, Math.floor((Date.UTC(b[0], b[1] - 1, b[2]) - Date.UTC(a[0], a[1] - 1, a[2])) / 86400000) + 1);
  }
  function weekLabel(k) { var d = parse(k), s = addDays(d, -d.getDay()); return 'Week of ' + MON[s.getMonth()] + ' ' + s.getDate(); }

  /* ---------- calendar database ---------- */
  var cache = {};
  var TASK_STATUS = ['Planned', 'In progress', 'Done', 'Skipped'];
  function tasks() { var n = nx(); n.tasks = Array.isArray(n.tasks) ? n.tasks : []; return n.tasks; }
  function taskKeys(s) {
    var t = new Date(), a, b;
    if (s.pageId === 'page-analytics' && s.st.range !== 'all') { var nr = s.st.range === 'month' ? 30 : +s.st.range; a = addDays(t, -(nr - 1)); b = addDays(t, nr); }
    else if (s.st.range === 'month') { var c = A.calDate instanceof Date ? A.calDate : t; a = new Date(c.getFullYear(), c.getMonth(), 1, 12); b = new Date(c.getFullYear(), c.getMonth() + 1, 0, 12); }
    else if (s.st.range === 'all') {
      var dates = tasks().map(function (x) { return x && x.date; }).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d || ''); }).sort();
      a = dates.length ? parse(dates[0]) : new Date(t.getFullYear(), t.getMonth(), t.getDate(), 12);
      b = dates.length ? parse(dates[dates.length - 1]) : a;
    }
    else { a = new Date(t.getFullYear(), t.getMonth(), t.getDate(), 12); b = addDays(a, Math.max(0, +s.st.range - 1)); }
    return { a: key(a), b: key(b) };
  }
  /* study time per plan, from the same session records the Sessions table and Dashboard use (no second copy) */
  function linkedTotals() {
    var m = {}; (A.data.study || []).forEach(function (e) { if (e && e.taskId) { var o = m[e.taskId] || (m[e.taskId] = { h: 0, n: 0 }); o.h += +e.hours || 0; o.n += 1; } });
    return m;
  }
  function taskRows(s) {
    var linked = linkedTotals();
    var q = s.st.q.trim().toLowerCase(), r = taskKeys(s);
    var rows = tasks().filter(function (x) {
      if (!x || !x.id || !x.title || x.date < r.a || x.date > r.b) return false;
      if (s.st.status !== 'all' && x.status !== s.st.status) return false;
      return !q || (x.title + ' ' + (x.subject || '') + ' ' + (x.notes || '')).toLowerCase().indexOf(q) >= 0;
    }).map(function (x) { return { id: x.id, title: x.title, date: x.date, subject: x.subject || 'General', minutes: Math.max(0, +x.minutes || 0), priority: x.priority || 'Normal', status: TASK_STATUS.indexOf(x.status) >= 0 ? x.status : 'Planned', notes: x.notes || '', studied: linked[x.id] ? linked[x.id].h : 0, runs: linked[x.id] ? linked[x.id].n : 0 }; });
    cache.tasks = rows; return rows;
  }
  var taskCols = [
    { k: 'title', label: 'Study plan', icon: 'Aa', val: function (r) { return r.title.toLowerCase(); }, render: function (r) { return '<b class="nx-title">' + esc(r.title) + '</b>' + (r.notes ? '<small class="nx-task-note">' + esc(r.notes) + '</small>' : ''); } },
    { k: 'date', label: 'Date', icon: '▦', val: function (r) { return r.date; }, render: function (r) { return '<span class="nx-num">' + esc(nice(r.date)) + '</span>' + (r.date === todayKey() ? '<span class="nx-today">Today</span>' : ''); } },
    { k: 'subject', label: 'Subject', icon: '#', val: function (r) { return r.subject.toLowerCase(); }, render: function (r) { return tag(r.subject, subColor(r.subject)); } },
    { k: 'minutes', label: 'Planned', icon: '◷', val: function (r) { return r.minutes; }, csv: function (r) { return r.minutes; }, render: function (r) { return '<span class="nx-num">' + (r.minutes || '—') + (r.minutes ? 'm' : '') + '</span>'; } },
    { k: 'studied', label: 'Studied', icon: '◍', val: function (r) { return r.studied; }, csv: function (r) { return r.studied.toFixed(2); }, render: function (r) { return r.runs ? '<span class="nx-num">' + fmtH(r.studied) + '</span> <span class="nx-mute">· ' + r.runs + (r.runs === 1 ? ' session' : ' sessions') + '</span>' : '<span class="nx-mute">—</span>'; } },
    { k: 'priority', label: 'Priority', icon: '!', val: function (r) { return ['Low', 'Normal', 'High'].indexOf(r.priority); }, render: function (r) { return tag(r.priority, r.priority === 'High' ? '#f59e0b' : r.priority === 'Low' ? '#94a3b8' : '#60a5fa'); } },
    { k: 'status', label: 'Status', icon: '◉', val: function (r) { return TASK_STATUS.indexOf(r.status); }, render: function (r) { return tag(r.status, ({ 'Planned': '#60a5fa', 'In progress': '#f59e0b', 'Done': '#34d399', 'Skipped': '#94a3b8' })[r.status]); } },
    { k: 'notes', label: 'Notes', icon: '✎', val: function (r) { return r.notes.toLowerCase(); }, render: function (r) { return r.notes ? '<span class="nx-task-note">' + esc(r.notes) + '</span>' : '<span class="nx-mute">—</span>'; } },
    { k: 'actions', label: '', icon: '', val: function () { return ''; }, render: function (r) { return '<button type="button" class="nx-row-edit" data-task-focus="' + esc(r.id) + '">Focus</button> <button type="button" class="nx-row-edit" data-task-edit="' + esc(r.id) + '">Edit</button>'; } }
  ];
  var taskExportCols = taskCols.slice(0, -1);
  function renderTasks(s) {
    var rows = taskRows(s), mins = rows.reduce(function (a, r) { return a + r.minutes; }, 0), bounds = taskKeys(s);
    var all = tasks().filter(function (x) { return x && x.date >= bounds.a && x.date <= bounds.b; }), done = all.filter(function (x) { return x.status === 'Done'; }).length, active = all.filter(function (x) { return x.status === 'In progress'; }).length;
    return '<div class="nx-story"><b>Plan → Focus → Reflect</b><span>Choose a small next step, work on it in Focus Timer, then use Analytics to see what helped.</span></div><div class="nx-task-stats"><div><b>' + all.length + '</b><span>plans in range</span></div><div><b>' + active + '</b><span>in progress</span></div><div><b>' + done + '</b><span>completed</span></div><div><b>' + Math.round(mins / 60 * 10) / 10 + 'h</b><span>shown in this view</span></div></div>' + tableHTML({ rows: rows, cols: taskCols, foot: function () { return Math.round(mins / 60 * 10) / 10 + ' planned hours'; } }, s.st);
  }
  function renderTaskBoard(s) {
    var rows = taskRows(s), html = '<div class="nx-story"><b>A clear next step beats a perfect plan.</b><span>Move each study plan forward as you work. Skipped plans stay in your history for an honest review.</span></div><div class="nx-board nx-task-board">';
    TASK_STATUS.forEach(function (status) {
      var rs = rows.filter(function (r) { return r.status === status; });
      html += '<div class="nx-col"><div class="nx-col-h">' + tag(status, ({ 'Planned': '#60a5fa', 'In progress': '#f59e0b', 'Done': '#34d399', 'Skipped': '#94a3b8' })[status]) + '<em>' + rs.length + '</em></div>';
      rs.forEach(function (r, i) { html += '<button type="button" class="nx-task-card" style="--i:' + Math.min(i, 6) + '" data-task-edit="' + esc(r.id) + '"><b>' + esc(r.title) + '</b><span>' + esc(r.subject) + ' · ' + esc(nice(r.date)) + '</span><small>' + (r.minutes || 'Unestimated') + (r.minutes ? ' min' : '') + ' · ' + esc(r.priority) + '</small></button>'; });
      if (!rs.length) html += '<div class="nx-task-empty">No plans in this stage.</div>';
      html += '</div>';
    });
    return html + '</div>';
  }
  function calRows(s) {
    var I = dayIndex(), q = s.st.q.trim().toLowerCase();
    var rows = rangeKeys(s.st.range).map(function (k) { return info(I, k); });
    rows = rows.filter(function (r) {
      if (s.st.status !== 'all' && r.status !== s.st.status) return false;
      if (q) { var hay = (nice(r.k) + ' ' + r.status + ' ' + Object.keys(r.subs).join(' ') + ' ' + r.items.map(function (i) { return i.topic || ''; }).join(' ') + ' ' + ((nx().notes[r.k]) || '')).toLowerCase(); if (hay.indexOf(q) < 0) return false; }
      return true;
    });
    cache.cal = rows; return rows;
  }
  var calCols = [
    { k: 'date', label: 'Date', icon: '▦', val: function (r) { return r.k; }, render: function (r) { return '<button type="button" class="nx-title nx-day-open" data-nx-open="' + esc(r.k) + '" aria-label="Open ' + esc(nice(r.k)) + '">' + nice(r.k) + '</button>' + (r.k === todayKey() ? '<span class="nx-today">Today</span>' : ''); } },
    { k: 'status', label: 'Status', icon: '◉', val: function (r) { return ['Missed', 'Open', 'Partial', 'Good', 'Perfect'].indexOf(r.status); }, csv: function (r) { return r.status; }, render: function (r) { return tag(r.status, STC[r.status]); } },
    { k: 'habits', label: 'Habits', icon: '✓', val: function (r) { return r.p; }, csv: function (r) { return r.done + '/' + r.tot; }, render: function (r) { return bar(r.p) + '<small>' + r.done + '/' + r.tot + '</small>'; } },
    { k: 'hrs', label: 'Study', icon: '◍', val: function (r) { return r.hrs; }, csv: function (r) { return r.hrs.toFixed(2); }, render: function (r) { return '<span class="nx-num">' + fmtH(r.hrs) + '</span>'; } },
    { k: 'subs', label: 'Subjects', icon: '#', val: function (r) { return Object.keys(r.subs).length; }, csv: function (r) { return Object.keys(r.subs).join('; '); }, render: function (r) { return Object.keys(r.subs).map(function (n) { return tag(n, subColor(n)); }).join('') || '<span class="nx-mute">—</span>'; } },
    { k: 'xp', label: 'XP', icon: '✦', val: function (r) { return r.xp; }, render: function (r) { return '<span class="nx-num ' + (r.xp < 0 ? 'neg' : '') + '">' + (r.xp > 0 ? '+' : '') + (r.xp || '—') + '</span>'; } },
    { k: 'note', label: 'Note', icon: '✎', val: function (r) { return nx().notes[r.k] || ''; }, render: function (r) { var n = nx().notes[r.k]; return n ? '<span class="nx-note">' + esc(n.slice(0, 60)) + '</span>' : '<span class="nx-mute">Add note…</span>'; } }
  ];
  function renderCalTable(s) {
    var rows = calRows(s), out = '', cfg = { cols: calCols, rowKey: function (r) { return r.k; }, foot: function (rs) { var h = 0, x = 0; rs.forEach(function (r) { h += r.hrs; x += r.xp; }); return fmtH(h) + ' studied · ' + x + ' XP'; } };
    if (s.st.group === 'none') return tableHTML(Object.assign({ rows: rows }, cfg), s.st);
    var groups = {}, order = [];
    sortRows(rows, calCols, s.st.sk, s.st.dir).forEach(function (r) { var g = s.st.group === 'week' ? weekLabel(r.k) : r.status; if (!groups[g]) { groups[g] = []; order.push(g); } groups[g].push(r); });
    order.forEach(function (g) {
      var rs = groups[g], h = 0; rs.forEach(function (r) { h += r.hrs; });
      out += '<div class="nx-group"><span>▾</span>' + (s.st.group === 'status' ? tag(g, STC[g]) : '<b>' + g + '</b>') + '<em>' + rs.length + ' days · ' + fmtH(h) + '</em></div>' + tableHTML(Object.assign({ rows: rs }, cfg), s.st).replace(/<div class="nx-foot">.*?<\/div>/, '');
    });
    return out;
  }
  function renderBoard(s) {
    var rows = calRows(s).filter(function (r) { return r.status !== 'Open'; }), cols = ['Perfect', 'Good', 'Partial', 'Missed'], h = '<div class="nx-board">';
    cols.forEach(function (c) {
      var rs = rows.filter(function (r) { return r.status === c; }).sort(function (a, b) { return a.k < b.k ? 1 : -1; });
      h += '<div class="nx-col"><div class="nx-col-h">' + tag(c, STC[c]) + '<em>' + rs.length + '</em></div>';
      rs.forEach(function (r, i) { h += '<div class="nx-card" style="--i:' + Math.min(i, 12) + '" data-nx-open="' + r.k + '"><b>' + nice(r.k) + '</b>' + bar(r.p, STC[c]) + '<div class="nx-card-m"><span>◍ ' + fmtH(r.hrs) + '</span><span>✦ ' + r.xp + '</span></div>' + Object.keys(r.subs).slice(0, 3).map(function (n) { return tag(n, subColor(n)); }).join('') + '</div>'; });
      h += '</div>';
    });
    return h + '</div>';
  }
  function ring(p, c, size) { var r = 20, C = 2 * Math.PI * r; return '<svg class="nx-ring" width="' + size + '" height="' + size + '" viewBox="0 0 50 50"><circle cx="25" cy="25" r="' + r + '" fill="none" stroke="rgba(255,255,255,.08)" stroke-width="5"/><circle cx="25" cy="25" r="' + r + '" fill="none" stroke="' + c + '" stroke-width="5" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + (C * (1 - p)).toFixed(1) + '" transform="rotate(-90 25 25)"/></svg>'; }
  function renderGallery(s) {
    var rows = calRows(s).filter(function (r) { return r.status !== 'Open'; }).sort(function (a, b) { return a.k < b.k ? 1 : -1; }), h = '<div class="nx-gallery">';
    if (!rows.length) h += '<div class="nx-empty">No days match.</div>';
    rows.forEach(function (r, i) { var d = parse(r.k); h += '<div class="nx-gcard" style="--i:' + Math.min(i, 20) + ';--sc:' + STC[r.status] + '" data-nx-open="' + r.k + '"><div class="nx-gdate"><small>' + DOW[d.getDay()] + '</small><b>' + d.getDate() + '</b><small>' + MON[d.getMonth()] + '</small></div><div class="nx-gmid">' + ring(r.p, STC[r.status], 54) + '<span>' + r.done + '/' + r.tot + '</span></div><div class="nx-gmeta">' + tag(r.status, STC[r.status]) + '<div>◍ ' + fmtH(r.hrs) + ' · ✦ ' + r.xp + '</div></div></div>'; });
    return h + '</div>';
  }

  /* ---------- analytics database ---------- */
  function anKeys(s) { var r = s.st.range; return rangeKeys(r === 'month' ? '30' : r); }
  function renderSubjects(s) {
    var ks = new Set(anKeys(s)), q = s.st.q.toLowerCase(), by = {}, tot = 0, all = (A.data.study || []).filter(function (e) { return e && ks.has(e.date); });
    all.forEach(function (e) { var n = e.subject || 'Other', o = by[n] = by[n] || { name: n, n: 0, hrs: 0, last: '', byDay: {} }; o.n++; o.hrs += +e.hours || 0; tot += +e.hours || 0; if (e.date > o.last) o.last = e.date; o.byDay[e.date] = (o.byDay[e.date] || 0) + (+e.hours || 0); });
    var rows = Object.keys(by).map(function (n) { var o = by[n]; o.avg = o.n ? o.hrs / o.n : 0; o.share = tot ? o.hrs / tot : 0; return o; }).filter(function (o) { return !q || o.name.toLowerCase().indexOf(q) >= 0; });
    cache.subjects = rows;
    var last14 = []; for (var i = 13; i >= 0; i--) last14.push(key(addDays(new Date(), -i)));
    var cols = [
      { k: 'name', label: 'Subject', icon: 'Aa', val: function (r) { return r.name.toLowerCase(); }, render: function (r) { return tag(r.name, subColor(r.name)); } },
      { k: 'hrs', label: 'Total time', icon: '◍', val: function (r) { return r.hrs; }, csv: function (r) { return r.hrs.toFixed(2); }, render: function (r) { return '<span class="nx-num">' + fmtH(r.hrs) + '</span>'; } },
      { k: 'share', label: 'Share', icon: '◔', val: function (r) { return r.share; }, render: function (r) { return bar(r.share, subColor(r.name)); } },
      { k: 'n', label: 'Sessions', icon: '#', val: function (r) { return r.n; }, render: function (r) { return '<span class="nx-num">' + r.n + '</span>'; } },
      { k: 'avg', label: 'Avg session', icon: '≈', val: function (r) { return r.avg; }, csv: function (r) { return r.avg.toFixed(2); }, render: function (r) { return '<span class="nx-num">' + fmtH(r.avg) + '</span>'; } },
      { k: 'last', label: 'Last studied', icon: '▦', val: function (r) { return r.last; }, render: function (r) { return r.last ? nice(r.last) : '—'; } },
      { k: 'trend', label: '14-day', icon: '∿', val: function (r) { return last14.reduce(function (a, k) { return a + (r.byDay[k] || 0); }, 0); }, csv: function (r) { return last14.map(function (k) { return (r.byDay[k] || 0).toFixed(2); }).join(' '); }, render: function (r) { var mx = Math.max.apply(null, last14.map(function (k) { return r.byDay[k] || 0; }).concat([.01])); return '<span class="nx-spark">' + last14.map(function (k) { return '<i style="height:' + Math.max(8, Math.round((r.byDay[k] || 0) / mx * 100)) + '%;background:' + subColor(r.name) + ';opacity:' + ((r.byDay[k] || 0) ? 1 : .18) + '"></i>'; }).join('') + '</span>'; } }
    ];
    cache.cols = cols;
    return tableHTML({ rows: rows, cols: cols, foot: function () { return fmtH(tot) + ' total'; } }, s.st);
  }
  function renderHabits(s) {
    var I = dayIndex(), q = s.st.q.toLowerCase(), ks = anKeys(s), allTime = s.st.range === 'all';
    var habitKeys = allTime ? Object.keys(I.log).filter(function (k) { return /^\d{4}-\d{2}-\d{2}$/.test(k) && key(parse(k)) === k && k <= todayKey(); }).sort() : ks;
    var n = allTime ? (habitKeys.length ? daySpan(habitKeys[0], todayKey()) : 0) : ks.length;
    var dotsKeys = allTime ? rangeKeys('28') : ks.slice(-28);
    var rows = I.hs.filter(function (h) { return !q || String(h.name || '').toLowerCase().indexOf(q) >= 0; }).map(function (h) {
      var done = habitKeys.filter(function (k) { return I.log[k] && I.log[k][h.id]; }).length, st = habitStreak(I, h);
      return { h: h, name: h.name || 'Habit', icon: h.icon || '◉', cat: h.cat || '—', xp: h.xp || 0, pct: n ? done / n : 0, done: done, cur: st.cur, best: st.best, dots: dotsKeys.map(function (k) { return !!(I.log[k] && I.log[k][h.id]); }) };
    });
    cache.habits = rows;
    var cols = [
      { k: 'name', label: 'Habit', icon: 'Aa', val: function (r) { return r.name.toLowerCase(); }, render: function (r) { return '<b class="nx-title"><span class="nx-emo">' + esc(r.icon) + '</span>' + esc(r.name) + '</b>'; } },
      { k: 'cat', label: 'Category', icon: '◉', val: function (r) { return r.cat; }, render: function (r) { return r.cat === '—' ? '<span class="nx-mute">—</span>' : tag(r.cat, subColor(r.cat)); } },
      { k: 'pct', label: 'Completion', icon: '◔', val: function (r) { return r.pct; }, csv: function (r) { return Math.round(r.pct * 100) + '%'; }, render: function (r) { return bar(r.pct) + '<small>' + r.done + '/' + n + '</small>'; } },
      { k: 'cur', label: 'Streak', icon: '🔥', val: function (r) { return r.cur; }, render: function (r) { return '<span class="nx-num">' + (r.cur ? '🔥 ' + r.cur : '—') + '</span>'; } },
      { k: 'best', label: 'Best', icon: '★', val: function (r) { return r.best; }, render: function (r) { return '<span class="nx-num">' + (r.best || '—') + '</span>'; } },
      { k: 'xp', label: 'XP', icon: '✦', val: function (r) { return r.xp; }, render: function (r) { return '<span class="nx-num">+' + r.xp + '</span>'; } },
      { k: 'dots', label: 'Last 28 days', icon: '▤', val: function (r) { return r.dots.filter(Boolean).length; }, csv: function (r) { return r.dots.map(function (d) { return d ? 1 : 0; }).join(''); }, render: function (r) { return '<span class="nx-dots">' + r.dots.map(function (d) { return '<i class="' + (d ? 'on' : '') + '"></i>'; }).join('') + '</span>'; } }
    ];
    cache.cols = cols;
    return tableHTML({ rows: rows, cols: cols }, s.st);
  }
  function renderSessions(s) {
    var ks = new Set(anKeys(s)), q = s.st.q.toLowerCase();
    var rows = (A.data.study || []).filter(function (e) { return e && ks.has(e.date) && (!q || ((e.subject || '') + ' ' + (e.topic || '') + ' ' + (e.note || '') + ' ' + (e.date || '') + ' ' + ((e.taskId && tasks().filter(function (x) { return x.id === e.taskId; })[0] || {}).title || '')).toLowerCase().indexOf(q) >= 0); }).map(function (e) { return { id: e.id, date: e.date, subject: e.subject || 'Other', topic: e.topic || '', hours: +e.hours || 0, note: String(e.note || ''), plan: (function () { var t = e.taskId && tasks().filter(function (x) { return x.id === e.taskId; })[0]; return t ? t.title : ''; })() }; });
    cache.sessions = rows;
    var cols = [
      { k: 'date', label: 'Date', icon: '▦', val: function (r) { return r.date; }, render: function (r) { return '<b class="nx-title">' + nice(r.date) + '</b>'; } },
      { k: 'subject', label: 'Subject', icon: '#', val: function (r) { return r.subject.toLowerCase(); }, render: function (r) { return tag(r.subject, subColor(r.subject)); } },
      { k: 'topic', label: 'Topic', icon: 'Aa', val: function (r) { return r.topic.toLowerCase(); }, render: function (r) { return r.topic ? esc(r.topic) : '<span class="nx-mute">—</span>'; } },
      { k: 'hours', label: 'Duration', icon: '◍', val: function (r) { return r.hours; }, csv: function (r) { return r.hours.toFixed(2); }, render: function (r) { return '<span class="nx-num">' + fmtH(r.hours) + '</span>'; } },
      { k: 'plan', label: 'Plan', icon: '▤', val: function (r) { return r.plan.toLowerCase(); }, render: function (r) { return r.plan ? '<span>' + esc(r.plan.length > 40 ? r.plan.slice(0, 37) + '…' : r.plan) + '</span>' : '<span class="nx-mute">—</span>'; } },
      { k: 'note', label: 'Note', icon: '✎', val: function (r) { return r.note.toLowerCase(); }, render: function (r) { return r.note ? '<span class="nx-mute">' + esc(r.note.length > 60 ? r.note.slice(0, 57) + '…' : r.note) + '</span>' : '<span class="nx-mute">—</span>'; } },
      { k: 'actions', label: '', icon: '', val: function () { return ''; }, render: function (r) { return '<button type="button" class="nx-row-edit" data-sess-edit="' + esc(r.id) + '">Edit</button>'; } }
    ];
    cache.cols = cols;
    return tableHTML({ rows: rows, cols: cols, rowKey: function (r) { return r.date; }, foot: function (rs) { var h = 0; rs.forEach(function (r) { h += r.hours; }); return fmtH(h) + ' total'; } }, s.st);
  }

  function renderBody(pageId, keepFocus) {
    var s = shells[pageId]; if (!s || !ready()) return;
    var b = s.el.querySelector('.nx-body'), html = '';
    try {
      if (pageId === 'page-calendar') { html = s.tab === 'plan' ? renderTasks(s) : s.tab === 'board' ? renderTaskBoard(s) : s.tab === 'days' ? renderCalTable(s) : s.tab === 'gallery' ? renderGallery(s) : ''; }
      else { html = s.tab === 'subjects' ? renderSubjects(s) : s.tab === 'habits' ? renderHabits(s) : s.tab === 'sessions' ? renderSessions(s) : s.tab === 'tasks' ? renderTasks(s) : ''; }
    } catch (e) { html = '<div class="nx-empty">Could not build this view: ' + esc(e.message) + '</div>'; }
    // Nothing changed: leave the DOM alone. Re-writing identical HTML (and replaying the fade-in) is what made these tabs flash twice.
    var sameTab = b.getAttribute('data-nx-tab') === s.tab;
    if (sameTab && b.__nxHtml === html) return;
    var animate = !sameTab;
    var keep = sameTab ? b.scrollTop : 0;
    b.innerHTML = html; b.__nxHtml = html; b.setAttribute('data-nx-tab', s.tab);
    if (animate) { b.classList.remove('nx-in'); void b.offsetWidth; b.classList.add('nx-in'); countUp(b); } else if (keep) b.scrollTop = keep;
  }
  function exportCSV(pageId) {
    var s = shells[pageId]; if (!s) return;
    var cols, rows;
    if (pageId === 'page-calendar') { cols = s.tab === 'plan' || s.tab === 'board' ? taskExportCols : calCols; rows = s.tab === 'plan' || s.tab === 'board' ? cache.tasks || [] : cache.cal || []; } else if (s.tab === 'tasks') { cols = taskExportCols; rows = cache.tasks || []; } else { cols = cache.cols; rows = cache[s.tab]; }
    if (!cols || !rows) return;
    download('shadow-lock-' + s.tab + '-' + todayKey() + '.csv', csv(cols, rows)); toastX('Exported', rows.length + ' rows saved as CSV', 'green');
  }
  function toastX(t, b, k) { try { toast(t, b, k || 'blue'); } catch (e) {} }

  /* ================================================================ peek panel (day detail, editable) */
  var peekEl = null;
  var taskModal = null;
  function focusTask(id) {
    var item = tasks().filter(function (x) { return x.id === id; })[0]; if (!item) return;
    taskModal && taskModal.classList.remove('on');
    if (item.status === 'Planned') { item.status = 'In progress'; item.updatedAt = Date.now(); persist(); refreshAll(); }
    go('focus');
    if (window.FZ && window.FZ.setPlan) window.FZ.setPlan(id);
  }
  function openTask(id, date) {
    var old = id ? tasks().filter(function (x) { return x.id === id; })[0] : null;
    if (!taskModal) {
      taskModal = document.createElement('div'); taskModal.className = 'nx-task-modal';
      taskModal.innerHTML = '<form class="nx-task-form"><div class="nx-task-form-head"><div><small>STUDY PLAN</small><h3 data-task-heading>Choose your next step</h3></div><button type="button" class="nx-x" data-task-close aria-label="Close">×</button></div><label>What do you want to work on?<input name="title" required maxlength="100" placeholder="e.g. Review quadratic equations"></label><div class="nx-task-fields"><label>Subject<input name="subject" maxlength="50" placeholder="e.g. Mathematics"></label><label>Study date<input name="date" type="date" required></label><label>Time estimate <span>(minutes)</span><input name="minutes" type="number" min="5" max="600" step="5" placeholder="25"></label><label>Priority<select name="priority"><option>Normal</option><option>High</option><option>Low</option></select></label><label>Status<select name="status"><option>Planned</option><option>In progress</option><option>Done</option><option>Skipped</option></select></label></div><label>Notes<textarea name="notes" rows="3" maxlength="400" placeholder="Optional: chapter, page, or a first action"></textarea></label><div class="nx-task-form-foot"><button type="button" class="nx-btn nx-task-delete" data-task-delete hidden>Delete plan</button><span></span><button type="button" class="nx-btn" data-task-close>Cancel</button><button type="submit" class="nx-btn pri">Save plan</button></div></form>';
      document.body.appendChild(taskModal);
      var focusBtn = document.createElement('button'); focusBtn.type = 'button'; focusBtn.className = 'nx-btn'; focusBtn.setAttribute('data-task-focus-modal', ''); focusBtn.textContent = 'Open Focus Timer';
      var formFoot = taskModal.querySelector('.nx-task-form-foot'); formFoot.insertBefore(focusBtn, formFoot.querySelector('span'));
      taskModal.addEventListener('click', function (e) {
        if (e.target === taskModal || e.target.closest('[data-task-close]')) taskModal.classList.remove('on');
        if (e.target.closest('[data-task-focus-modal]')) focusTask(taskModal.getAttribute('data-id'));
        if (e.target.closest('[data-task-delete]')) { var tid = taskModal.getAttribute('data-id'); if (tid) { nx().tasks = tasks().filter(function (x) { return x.id !== tid; }); persist(); taskModal.classList.remove('on'); refreshAll(); } }
      });
      taskModal.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault(); var f = e.currentTarget, v = new FormData(f), title = String(v.get('title') || '').trim(); if (!title) return;
        var tid = taskModal.getAttribute('data-id'), list = tasks(), row = tid ? list.filter(function (x) { return x.id === tid; })[0] : null;
        var item = { id: tid || ('plan-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7)), title: title, subject: String(v.get('subject') || '').trim() || 'General', date: String(v.get('date') || todayKey()), minutes: Math.max(0, Math.min(600, parseInt(v.get('minutes'), 10) || 0)), priority: String(v.get('priority') || 'Normal'), status: String(v.get('status') || 'Planned'), notes: String(v.get('notes') || '').trim(), createdAt: row && row.createdAt || Date.now(), updatedAt: Date.now() };
        if (row) list[list.indexOf(row)] = item; else list.push(item);
        persist(); taskModal.classList.remove('on'); refreshAll(); toastX(row ? 'Plan updated' : 'Added to your plan', item.title, 'green');
      });
    }
    var form = taskModal.querySelector('form'); form.reset(); taskModal.setAttribute('data-id', old ? old.id : '');
    form.elements.title.value = old ? old.title : ''; form.elements.subject.value = old ? old.subject || '' : '';
    var currentPage = document.querySelector('.page.on');
    form.elements.date.value = old ? old.date : (date || (currentPage && currentPage.id === 'page-calendar' && A.calDate instanceof Date ? key(A.calDate) : todayKey()));
    form.elements.minutes.value = old ? old.minutes || '' : ''; form.elements.priority.value = old ? old.priority || 'Normal' : 'Normal';
    form.elements.status.value = old ? old.status || 'Planned' : 'Planned'; form.elements.notes.value = old ? old.notes || '' : '';
    taskModal.querySelector('[data-task-heading]').textContent = old ? 'Edit study plan' : 'Choose your next step';
    taskModal.querySelector('[data-task-delete]').hidden = !old; taskModal.querySelector('[data-task-focus-modal]').hidden = !old; taskModal.classList.add('on'); setTimeout(function () { form.elements.title.focus(); }, 40);
  }
  function peek(k) {
    if (!ready() || !/^\d{4}-\d{2}-\d{2}$/.test(k)) return;
    var I = dayIndex(), r = info(I, k);
    if (!peekEl) { peekEl = document.createElement('aside'); peekEl.className = 'nx-peek'; document.body.appendChild(peekEl); peekEl.addEventListener('click', onPeekClick); peekEl.addEventListener('input', function (e) { var t = e.target.closest('[data-nx-note]'); if (t) { nx().notes[peekEl.getAttribute('data-k')] = t.value; clearTimeout(peek.t); peek.t = setTimeout(persist, 400); } }); }
    peekEl.setAttribute('data-k', k);
    var h = '<div class="nx-peek-h"><div><small>' + (k === todayKey() ? 'TODAY' : 'DAY') + '</small><h3>' + nice(k) + '</h3></div><button type="button" class="nx-x" data-nx-close aria-label="Close">✕</button></div>';
    h += '<div class="nx-peek-props"><div><span>◉ Status</span>' + tag(r.status, STC[r.status]) + '</div><div><span>✓ Habits</span>' + bar(r.p) + '</div><div><span>◍ Study</span><b>' + fmtH(r.hrs) + '</b></div><div><span>✦ XP</span><b>' + (r.xp || '—') + '</b></div></div>';
    h += '<div class="nx-peek-s">Habits <em>click to toggle</em></div><div class="nx-chk">';
    I.hs.forEach(function (x) { var on = !!(I.log[k] && I.log[k][x.id]); h += '<button type="button" class="nx-ck ' + (on ? 'on' : '') + '" data-nx-tog="' + esc(x.id) + '"><i>' + (on ? '✓' : '') + '</i><span>' + esc(x.icon || '◉') + ' ' + esc(x.name || 'Habit') + '</span></button>'; });
    if (!I.hs.length) h += '<div class="nx-mute">No habits yet — add one on the Habits page.</div>';
    h += '</div><div class="nx-peek-s">Study sessions</div>';
    h += r.items.length ? r.items.map(function (e) { return '<div class="nx-ses">' + tag(e.subject || 'Other', subColor(e.subject || 'Other')) + '<span>' + esc(e.topic || '') + '</span><b>' + fmtH(e.hours) + '</b></div>'; }).join('') : '<div class="nx-mute">Nothing logged.</div>';
    h += '<div class="nx-peek-s">Notes</div><textarea data-nx-note rows="4" placeholder="How did the day go? Write anything…">' + esc(nx().notes[k] || '') + '</textarea>';
    peekEl.innerHTML = h; requestAnimationFrame(function () { peekEl.classList.add('on'); });
  }
  function closePeek() { if (peekEl) peekEl.classList.remove('on'); }
  function onPeekClick(e) {
    if (e.target.closest('[data-nx-close]')) return closePeek();
    var t = e.target.closest('[data-nx-tog]'); if (!t) return;
    var k = peekEl.getAttribute('data-k'), id = t.getAttribute('data-nx-tog'), log = A.data.log = A.data.log || {};
    log[k] = log[k] || {}; log[k][id] = !log[k][id]; if (!log[k][id]) delete log[k][id];
    persist(); peek(k); refreshAll(true);
    if (log[k][id]) { burst(t, 14); }
  }

  /* ================================================================ confetti + count-up + ripple */
  var cv = null, cx = null, parts = [], raf = 0;
  function canvas() { if (cv) return; cv = document.createElement('canvas'); cv.className = 'nx-confetti'; document.body.appendChild(cv); cx = cv.getContext('2d'); function rs() { cv.width = innerWidth; cv.height = innerHeight; } rs(); addEventListener('resize', rs); }
  function burst(from, n) {
    if (reduce) return; canvas();
    var r = from && from.getBoundingClientRect ? from.getBoundingClientRect() : { left: innerWidth / 2, top: innerHeight / 3, width: 0, height: 0 };
    var x = r.left + r.width / 2, y = r.top + r.height / 2, cols = ['#34d399', '#60a5fa', '#fbbf24', '#f472b6', '#a78bfa', '#fb923c'];
    for (var i = 0; i < (n || 90); i++) { var a = Math.random() * Math.PI * 2, v = 3 + Math.random() * 7; parts.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, g: .22, s: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length], l: 70 + Math.random() * 40 }); }
    if (!raf) raf = requestAnimationFrame(tick);
  }
  function rain() { if (reduce) return; for (var i = 0; i < 6; i++) setTimeout(function () { burst({ getBoundingClientRect: function () { return { left: Math.random() * innerWidth, top: innerHeight * .25, width: 0, height: 0 }; } }, 60); }, i * 160); }
  function tick() {
    cx.clearRect(0, 0, cv.width, cv.height);
    parts = parts.filter(function (p) { p.vy += p.g; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; p.l--; return p.l > 0 && p.y < cv.height + 20; });
    parts.forEach(function (p) { cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = Math.min(1, p.l / 30); cx.fillStyle = p.c; cx.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); cx.restore(); });
    raf = parts.length ? requestAnimationFrame(tick) : (cx.clearRect(0, 0, cv.width, cv.height), 0);
  }
  function countUp(root) {
    if (reduce) return;
    root.querySelectorAll('.nx-num,.nx-chip-n').forEach(function (el) {
      var t = el.textContent, m = t.match(/^([^\d-]*)(-?\d+(?:\.\d+)?)(.*)$/); if (!m) return;
      var to = parseFloat(m[2]), dec = (m[2].split('.')[1] || '').length, t0 = performance.now(), D = 600;
      (function f(now) { var p = Math.min(1, (now - t0) / D), e = 1 - Math.pow(1 - p, 3); el.textContent = m[1] + (to * e).toFixed(dec) + m[3]; if (p < 1) requestAnimationFrame(f); })(t0);
    });
  }
  document.addEventListener('pointerdown', function (e) {
    if (reduce) return; var b = e.target.closest && e.target.closest('.btn,.nx-btn,.nx-tab,.ni,.nx-ck,button.cnb');
    if (!b) return; var r = b.getBoundingClientRect(), s = document.createElement('span'); s.className = 'nx-ripple';
    s.style.left = (e.clientX - r.left) + 'px'; s.style.top = (e.clientY - r.top) + 'px'; if (getComputedStyle(b).position === 'static') b.style.position = 'relative'; b.style.overflow = 'hidden'; b.appendChild(s); setTimeout(function () { s.remove(); }, 650);
  }, true);

  /* ================================================================ streak chip + Daily Spark */
  var chip = null, sparkEl = null, lastDone = null, lastStreak = null;
  function sparkGoals(I) {
    var t = todayKey(), r = info(I, t), y = info(I, key(addDays(new Date(), -1))), need = Math.max(1, Math.min(3, I.hs.length || 1));
    var goalH = (nx().goalMin || 30);
    return [
      { id: 'h', icon: '✓', label: 'Check off ' + need + ' habit' + (need > 1 ? 's' : ''), p: Math.min(1, r.done / need), txt: r.done + '/' + need },
      { id: 's', icon: '◍', label: 'Study ' + goalH + ' minutes', p: Math.min(1, r.hrs * 60 / goalH), txt: Math.round(r.hrs * 60) + '/' + goalH + 'm' },
      { id: 'b', icon: '↗', label: y.hrs > 0 ? 'Beat yesterday (' + fmtH(y.hrs) + ')' : 'Log any XP', p: y.hrs > 0 ? Math.min(1, r.hrs / y.hrs) : (r.xp > 0 ? 1 : 0), txt: y.hrs > 0 ? fmtH(r.hrs) + '/' + fmtH(y.hrs) : (r.xp > 0 ? 'done' : '0') }
    ];
  }
  /* ---------- session add / edit / delete (local study log) ---------- */
  var sessModal = null;
  function openSession(id, preset) {
    var old = id ? (A.data.study || []).filter(function (x) { return x.id === id; })[0] : null;
    if (!sessModal) {
      sessModal = document.createElement('div'); sessModal.className = 'nx-task-modal'; sessModal.setAttribute('role', 'dialog'); sessModal.setAttribute('aria-modal', 'true');
      sessModal.innerHTML = '<form class="nx-task-form"><div class="nx-task-form-head"><div><small>STUDY SESSION</small><h3 data-sess-heading>Add a session</h3></div><button type="button" class="nx-x" data-sess-close aria-label="Close">×</button></div>' +
        '<label>Topic<input name="topic" maxlength="100" placeholder="e.g. Quadratic equations"></label>' +
        '<div class="nx-task-fields"><label>Subject<input name="subject" maxlength="50" placeholder="e.g. Mathematics"></label><label>Date<input name="date" type="date" required></label><label>Minutes<input name="minutes" type="number" min="1" max="1440" step="1" required></label></div>' +
        '<label>What did you learn, or what is next?<textarea name="note" rows="3" maxlength="500" placeholder="Optional — one line is plenty"></textarea></label>' +
        '<div class="nx-task-form-foot"><button type="button" class="nx-btn danger" data-sess-delete>Delete</button><span></span><button type="button" class="nx-btn" data-sess-close>Cancel</button><button type="submit" class="nx-btn pri">Save</button></div></form>';
      document.body.appendChild(sessModal);
      sessModal.addEventListener('click', function (e) {
        if (e.target === sessModal || e.target.closest('[data-sess-close]')) sessModal.classList.remove('on');
        if (e.target.closest('[data-sess-delete]')) {
          var sid = sessModal.getAttribute('data-id'), ent = (A.data.study || []).filter(function (x) { return x.id === sid; })[0];
          if (!ent || !window.confirm('Delete this session from your log?')) return;
          A.data.study = A.data.study.filter(function (x) { return x.id !== sid; });
          try { A.data.player.sh = Math.max(0, (+A.data.player.sh || 0) - (+ent.hours || 0)); } catch (er) {}
          persist(); sessModal.classList.remove('on'); refreshAll(); try { renderStudy(); updateDaily(); } catch (er) {} toastX('Session deleted', 'Removed from your study log', 'blue');
        }
      });
      sessModal.addEventListener('keydown', function (e) { if (e.key === 'Escape') sessModal.classList.remove('on'); });
      sessModal.querySelector('form').addEventListener('submit', function (e) {
        e.preventDefault(); var v = new FormData(e.currentTarget), sid = sessModal.getAttribute('data-id');
        var mins = Math.max(1, Math.min(1440, parseInt(v.get('minutes'), 10) || 0)), hrs = Math.round(mins / 60 * 100) / 100;
        var ent = sid ? (A.data.study || []).filter(function (x) { return x.id === sid; })[0] : null;
        var vals = { date: String(v.get('date') || todayKey()), subject: String(v.get('subject') || '').trim() || 'Other', topic: String(v.get('topic') || '').trim() || 'Study session', hours: hrs, note: String(v.get('note') || '').trim() };
        if (ent) {
          try { A.data.player.sh = Math.max(0, (+A.data.player.sh || 0) - (+ent.hours || 0) + hrs); } catch (er) {}
          Object.keys(vals).forEach(function (k) { ent[k] = vals[k]; }); if (!vals.note) delete ent.note;
        } else {
          var n = { id: 'ses-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), src: 'manual' }; Object.keys(vals).forEach(function (k) { n[k] = vals[k]; }); if (!n.note) delete n.note;
          if (preset && preset.taskId) n.taskId = preset.taskId;
          A.data.study.push(n); try { A.data.player.sh = (+A.data.player.sh || 0) + hrs; } catch (er) {}
        }
        persist(); sessModal.classList.remove('on'); refreshAll(); try { renderStudy(); updateDaily(); } catch (er) {} toastX(ent ? 'Session updated' : 'Session added', vals.topic, 'green');
      });
    }
    var f = sessModal.querySelector('form'); f.reset(); sessModal.setAttribute('data-id', old ? old.id : '');
    f.elements.topic.value = old ? old.topic || '' : (preset && preset.topic) || '';
    f.elements.subject.value = old ? old.subject || '' : (preset && preset.subject) || '';
    f.elements.date.value = old ? old.date : todayKey();
    f.elements.minutes.value = old ? Math.max(1, Math.round((+old.hours || 0) * 60)) : '';
    f.elements.note.value = old ? old.note || '' : '';
    sessModal.querySelector('[data-sess-heading]').textContent = old ? 'Edit session' : 'Add a session';
    sessModal.querySelector('[data-sess-delete]').hidden = !old;
    sessModal.classList.add('on'); setTimeout(function () { f.elements[old ? 'topic' : 'topic'].focus(); }, 40);
  }
  document.addEventListener('click', function (e) {
    var ed = e.target.closest('[data-sess-edit]'); if (ed) { openSession(ed.getAttribute('data-sess-edit')); return; }
    if (e.target.closest('[data-sess-new]')) openSession(null);
  });

  function mountChip() {
    if (chip && chip.isConnected) { var tr0 = document.querySelector('.topbar .tr'); if (tr0 && !chip.closest('.topbar')) tr0.insertBefore(chip, tr0.firstChild); return; }
    chip = document.createElement('button'); chip.type = 'button'; chip.className = 'nx-chip'; chip.setAttribute('aria-label', 'Streak and daily spark');
    var tr = document.querySelector('.topbar .tr'); if (tr) tr.insertBefore(chip, tr.firstChild); else document.body.appendChild(chip);
    chip.addEventListener('click', toggleSpark);
  }
  function updateChip() {
    if (!ready()) return; mountChip();
    var I = dayIndex(), S = streakInfo(I), G = sparkGoals(I), done = G.filter(function (g) { return g.p >= 1; }).length, alive = S.aliveToday;
    chip.className = 'nx-chip' + (alive ? ' lit' : ' dim') + (S.cur >= 7 ? ' hot' : '');
    chip.innerHTML = '<span class="nx-flame">' + (alive ? '🔥' : '🕯️') + '</span><span class="nx-chip-n">' + S.cur + '</span><span class="nx-chip-l">day streak</span><span class="nx-pips">' + G.map(function (g) { return '<i class="' + (g.p >= 1 ? 'on' : '') + '"></i>'; }).join('') + '</span>';
    if (sparkEl && sparkEl.classList.contains('on')) paintSpark(I, S, G);
    var r = info(I, todayKey());
    if (lastDone !== null && r.tot && r.done === r.tot && lastDone < r.tot) { burst(chip, 110); toastX('Perfect day! 🎉', 'Every habit done — streak locked in.', 'gold'); }
    lastDone = r.done;
    var cel = nx().cele, M = [3, 7, 14, 30, 60, 100, 200, 365];
    if (lastStreak !== null && S.cur > lastStreak && M.indexOf(S.cur) >= 0 && cel.indexOf(S.cur) < 0) { cel.push(S.cur); persist(); rain(); toastX(S.cur + '-day streak! 🔥', 'Milestone unlocked. Keep the flame alive.', 'gold'); }
    lastStreak = S.cur;
    if (done === 3 && !nx().spark[todayKey()]) { nx().spark[todayKey()] = 1; persist(); rain(); toastX('Daily Spark complete ⚡', 'All three mini-goals done today.', 'gold'); }
  }
  function toggleSpark() {
    if (!sparkEl) { sparkEl = document.createElement('div'); sparkEl.className = 'nx-spark-panel'; document.body.appendChild(sparkEl); sparkEl.addEventListener('click', function (e) { var g = e.target.closest('[data-nx-go]'); if (g) { go(g.getAttribute('data-nx-go')); sparkEl.classList.remove('on'); } if (e.target.closest('[data-nx-min]')) { var v = parseInt(e.target.getAttribute('data-nx-min'), 10); nx().goalMin = v; persist(); updateChip(); } }); document.addEventListener('click', function (e) { if (sparkEl.classList.contains('on') && !e.target.closest('.nx-spark-panel,.nx-chip')) sparkEl.classList.remove('on'); }); }
    var on = sparkEl.classList.toggle('on'); if (on) { var I = dayIndex(); paintSpark(I, streakInfo(I), sparkGoals(I)); }
  }
  function paintSpark(I, S, G) {
    var days = ''; for (var i = 13; i >= 0; i--) { var k = key(addDays(new Date(), -i)), r = info(I, k); days += '<i class="' + (r.active ? 'on' : '') + (i === 0 ? ' today' : '') + '" title="' + nice(k) + '"></i>'; }
    sparkEl.innerHTML = '<div class="nx-sp-h"><b>⚡ Daily Spark</b><span>Best streak: ' + S.best + '</span></div>' +
      G.map(function (g) { return '<div class="nx-goal ' + (g.p >= 1 ? 'ok' : '') + '">' + ring(g.p, g.p >= 1 ? '#34d399' : '#60a5fa', 38) + '<div><b>' + g.label + '</b><small>' + g.txt + '</small></div><span>' + (g.p >= 1 ? '✓' : g.icon) + '</span></div>'; }).join('') +
      '<div class="nx-sp-s">Last 14 days</div><div class="nx-days">' + days + '</div>' +
      '<div class="nx-sp-s">Study goal</div><div class="nx-mins">' + [15, 30, 60, 120].map(function (m) { return '<button type="button" data-nx-min="' + m + '" class="' + ((nx().goalMin || 30) === m ? 'on' : '') + '">' + m + 'm</button>'; }).join('') + '</div>' +
      '<div class="nx-sp-act"><button type="button" class="nx-btn" data-nx-go="habits">Do a habit</button><button type="button" class="nx-btn pri" data-nx-go="focus">Start focus</button></div>';
  }

  /* ================================================================ nudge banner (comeback / streak at risk) */
  function nudge() {
    if (!ready()) return; var dash = $('page-dashboard'); if (!dash) return;
    if (A.data.settings && A.data.settings.dailyNudgesEnabled === false) { var muted = $('nx-nudge'); if (muted) muted.remove(); return; }
    var I = dayIndex(), S = streakInfo(I), msg = '', cls = '';
    var y = info(I, key(addDays(new Date(), -1)));
    if (!S.aliveToday && S.cur > 0) { msg = '🌿 You’ve built a ' + S.cur + '-day rhythm. If it fits today, try one small step. Rest is part of a steady routine too.'; cls = 'back'; }
    else if (!S.aliveToday && !y.active && Object.keys(A.data.log || {}).length) { msg = '👋 Welcome back. No catch-up needed — choose one small thing for today and let yesterday stay in the past.'; cls = 'back'; }
    else if (S.aliveToday && info(I, todayKey()).p < 1 && I.hs.length) { msg = '✨ You’ve already shown up today. Another small habit is there if it helps; your progress counts either way.'; cls = 'ok'; }
    var el = $('nx-nudge');
    if (!msg) { if (el) el.remove(); return; }
    try { if (localStorage.getItem('shadowNudgeDismissed') === todayKey()) { if (el) el.remove(); return; } } catch (e) {}
    if (!el) { el = document.createElement('div'); el.id = 'nx-nudge'; dash.insertBefore(el, dash.firstChild); }
    el.className = 'nx-nudge ' + cls;
    if (el.dataset.message !== msg) { el.dataset.message = msg; el.innerHTML = '<span>' + msg + '</span><div class="nx-nudge-actions"><button type="button" class="nx-btn" data-nx-go="' + (cls === 'ok' ? 'habits' : 'focus') + '">' + (cls === 'ok' ? 'View habits' : 'Try a focus session') + '</button><button type="button" class="nx-nudge-dismiss" data-nx-dismiss aria-label="Hide this prompt for today">Not now</button></div>'; }
    if (!el.__w) { el.__w = 1; el.addEventListener('click', function (e) { if (e.target.closest('[data-nx-dismiss]')) { try { localStorage.setItem('shadowNudgeDismissed', todayKey()); } catch (err) {} el.remove(); return; } var g = e.target.closest('[data-nx-go]'); if (g) { try { localStorage.setItem('shadowNudgeDismissed', todayKey()); } catch (err) {} el.remove(); go(g.getAttribute('data-nx-go')); } }); }
  }
  function go(p) { try { if (typeof nav === 'function') nav(p); else window.nav(p); } catch (e) {} }

  /* Ctrl/Cmd+K is owned by the single app-wide Quick Search in 03-inline.js. */
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closePeek(); if (sparkEl) sparkEl.classList.remove('on'); }
  });

  /* ================================================================ wiring */
  function mountAll() {
    if (!ready()) return;
    var c = mountShell('page-calendar', [{ id: 'native', icon: '▦', label: 'Month' }, { id: 'plan', icon: '☰', label: 'Study plans' }, { id: 'board', icon: '▤', label: 'Board' }, { id: 'days', icon: '◷', label: 'Past days' }], 'native');
    var a = mountShell('page-analytics', [{ id: 'native', icon: '▲', label: 'Overview' }, { id: 'subjects', icon: '☰', label: 'Subjects' }, { id: 'habits', icon: '✓', label: 'Habits' }, { id: 'sessions', icon: '◍', label: 'Sessions' }, { id: 'tasks', icon: '▤', label: 'Plans' }], 'native');
    if (c && !c.drawn) { c.drawn = 1; render('page-calendar'); }
    if (a && !a.drawn) { a.drawn = 1; render('page-analytics'); }
  }
  function refreshAll(soft) {
    updateChip(); nudge();
    var cal = $('page-calendar'); if (cal && cal.classList.contains('on') && shells['page-calendar'] && shells['page-calendar'].tab === 'native' && typeof window.renderCal === 'function') window.renderCal();
    Object.keys(shells).forEach(function (id) { var s = shells[id]; if (s.tab !== 'native' && $(id) && $(id).classList.contains('on')) renderBody(id); });
  }
  function boot() {
    if (!ready()) return setTimeout(boot, 300);
    // Keep plan actions working even when their view is re-rendered or nested in a composite surface.
    if (!document.__nxPlanActionDelegation) {
      document.__nxPlanActionDelegation = true;
      document.addEventListener('click', function (e) {
        var f = e.target && e.target.closest ? e.target.closest('[data-task-focus]') : null;
        if (f) { e.preventDefault(); e.stopPropagation(); focusTask(f.getAttribute('data-task-focus')); return; }
        var ed = e.target && e.target.closest ? e.target.closest('[data-task-edit]') : null;
        if (ed) { e.preventDefault(); e.stopPropagation(); openTask(ed.getAttribute('data-task-edit')); return; }
        // Day rows are handled by the calendar database shell's bubble listener.
        // Do not intercept them here: switching the native calendar during the
        // capture phase can replace the clicked DOM before the detail action runs.
      }, true);
    }
    document.body.classList.add('nx-ready');
    mountAll(); updateChip(); nudge();
    // Watch page navigation only. Do not modify the observed page class here:
    // doing so retriggers this observer indefinitely and freezes the dashboard.
    var mo = new MutationObserver(function (records) {
      mountAll();
      var changed = records.some(function (r) { return r.target && r.target.classList && r.target.classList.contains('on'); });
      if (!changed) return;
      var on = document.querySelector('.page.on');
      if (on) {
        if (on.id === 'page-dashboard') nudge();
        Object.keys(shells).forEach(function (id) { if (on.id === id) render(id); });
      }
    });
    document.addEventListener('click', function (e) { var b = e.target.closest('[data-plan-add]'); if (b) openTask(null, b.getAttribute('data-plan-add')); });
    document.querySelectorAll('.page').forEach(function (p) { mo.observe(p, { attributes: true, attributeFilter: ['class'] }); });
    setInterval(function () { updateChip(); nudge(); }, 4000);
    window.addEventListener('storage', function () { refreshAll(); });
    // Re-render database views whenever the user changes data anywhere (habit tick, session saved…)
    document.addEventListener('click', function () { setTimeout(function () { updateChip(); Object.keys(shells).forEach(function (id) { var s = shells[id]; if (s.tab !== 'native' && $(id).classList.contains('on') && !peekEl?.classList.contains('on')) renderBody(id); }); }, 350); }, true);
    window.ShadowNotion = { openTask: openTask, openSession: openSession, focusTask: focusTask, tasks: tasks, refresh: refreshAll, peek: peek, burst: burst, palette: function () { var q = document.getElementById('ap-quick-open'); if (q) q.click(); }, newTask: function (date) { go('calendar'); if (date) A.calDate = parse(date); openTask(null, date); }, setTab: function (pageId, tab) { var s = shells[pageId]; if (!s) return; s.tab = tab; s.st.sk = defaultSort(tab); s.st.dir = tab === 'plan' ? 1 : -1; render(pageId); } };
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
