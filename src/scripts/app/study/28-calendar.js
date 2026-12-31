/* Shadow Lock — Calendar v2.
   Replaces renderCal/calNav/calToday/setCV/calDayClick from src/scripts/app/legacy/01-inline.js. All handlers are attached here
   (no data-on-click), so nothing depends on the CSP-event resolver.
   - Month view: fixed 6 weeks (no height jump), progress bar + study chip per day, today/selected states.
   - Week view: seven day cards.   Day view: full agenda.
   - Selecting a day never leaves the page: the side panel updates in place.
   - Keyboard: arrows (day/week), PageUp/PageDown (month), T today, M/W/D views.  Swipe left/right on touch. */
(function () {
  'use strict';
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var DOWF = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var reduce = matchMedia('(prefers-reduced-motion: reduce)');
  var sel = null;          // selected day key
  var wired = false;
  var lastView = null;

  function $(id) { return document.getElementById(id); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function key(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function todayKey() { return key(new Date()); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmtH(h) { h = +h || 0; if (h <= 0) return '0h'; if (h < 1) return Math.round(h * 60) + 'm'; return (Math.round(h * 10) / 10) + 'h'; }
  function ready() { try { return typeof A !== 'undefined' && A && A.data; } catch (e) { return false; } }
  function subjColor(n) { try { var s = window.SubjectHub && SubjectHub.byName && SubjectHub.byName(n); return s && /^#[0-9a-f]{6}$/i.test(s.color || '') ? s.color : ''; } catch (e) { return ''; } }

  /* ------------------------------------------------------------ data */
  function snapshot() {
    var d = A.data, hs = d.habits.filter(function (h) { return !h.arch; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var study = {}, xp = {};
    (d.study || []).forEach(function (s) { if (!s || !s.date) return; (study[s.date] = study[s.date] || []).push(s); });
    (d.xph || []).forEach(function (x) { if (x && x.date) xp[x.date] = (xp[x.date] || 0) + (+x.xp || 0); });
    var plans = {};
    (((d.nx || {}).tasks) || []).forEach(function (p) { if (p && p.date) (plans[p.date] = plans[p.date] || []).push(p); });
    return { habits: hs, log: d.log || {}, study: study, xp: xp, plans: plans, tot: hs.length };
  }
  function dayInfo(S, k) {
    var log = S.log[k] || {}, done = 0, i;
    for (i = 0; i < S.habits.length; i++) if (log[S.habits[i].id]) done++;
    var items = S.study[k] || [], hrs = 0;
    for (i = 0; i < items.length; i++) hrs += +items[i].hours || 0;
    return { done: done, tot: S.tot, hrs: hrs, items: items, plans: S.plans[k] || [], xp: S.xp[k] || 0, log: log,
      p: S.tot ? Math.min(1, done / S.tot) : 0 };
  }

  /* ------------------------------------------------------------ period helpers */
  function view() { return A.calView || 'month'; }
  function weekStart(d) { return addDays(d, -d.getDay()); }
  function monthGridStart(d) { var f = new Date(d.getFullYear(), d.getMonth(), 1, 12); return addDays(f, -f.getDay()); }
  function periodRange() {
    var v = view(), d = A.calDate;
    if (v === 'month') return { a: new Date(d.getFullYear(), d.getMonth(), 1, 12), b: new Date(d.getFullYear(), d.getMonth() + 1, 0, 12) };
    if (v === 'week') { var s = weekStart(d); return { a: s, b: addDays(s, 6) }; }
    return { a: new Date(d.getTime()), b: new Date(d.getTime()) };
  }
  function relLabel(k) {
    var t = parse(todayKey()), x = parse(k), n = Math.round((x - t) / 864e5);
    if (n === 0) return 'Today'; if (n === 1) return 'Tomorrow'; if (n === -1) return 'Yesterday';
    return n > 0 ? 'In ' + n + ' days' : Math.abs(n) + ' days ago';
  }

  /* ------------------------------------------------------------ header + stats */
  function renderHead(S) {
    var d = A.calDate, v = view(), t = $('cal-title'); if (!t) return;
    var main, sub = '';
    if (v === 'month') { main = MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
    else if (v === 'week') {
      var a = weekStart(d), b = addDays(a, 6);
      main = a.getMonth() === b.getMonth() ? MONTHS[a.getMonth()].slice(0, 3) + ' ' + a.getDate() + ' – ' + b.getDate() : MONTHS[a.getMonth()].slice(0, 3) + ' ' + a.getDate() + ' – ' + MONTHS[b.getMonth()].slice(0, 3) + ' ' + b.getDate();
      sub = String(b.getFullYear());
    } else { main = MONTHS[d.getMonth()] + ' ' + d.getDate(); sub = DOWF[d.getDay()] + ' · ' + d.getFullYear(); }
    t.innerHTML = esc(main) + (sub ? '<small>' + esc(sub) + '</small>' : '');
    placeTabPill();
  }
  function placeTabPill() {
    var box = document.querySelector('#page-calendar .vtabs'); if (!box) return;
    var pill = box.querySelector('.vt-pill'), on = box.querySelector('.vt.on');
    if (!pill) { pill = document.createElement('span'); pill.className = 'vt-pill'; box.insertBefore(pill, box.firstChild); }
    if (!on || !on.offsetWidth) return;
    pill.style.width = on.offsetWidth + 'px';
    pill.style.setProperty('--vx', on.offsetLeft + 'px');
  }
  function renderStats(S) {
    var box = $('cal-stats'); if (!box) return;
    var r = periodRange(), t = todayKey(), done = 0, poss = 0, perfect = 0, hrs = 0, active = 0, days = 0, xp = 0;
    for (var d = new Date(r.a.getTime()); d <= r.b; d = addDays(d, 1)) {
      var k = key(d); if (k > t) break;
      var i = dayInfo(S, k); days++;
      done += i.done; poss += i.tot; hrs += i.hrs; xp += i.xp;
      if (i.tot && i.done >= i.tot) perfect++;
      if (i.done > 0 || i.hrs > 0) active++;
    }
    var rate = poss ? Math.round(done / poss * 100) : 0;
    var word = view() === 'month' ? 'this month' : view() === 'week' ? 'this week' : 'this day';
    box.innerHTML =
      tile('Habit rate', rate + '<small>%</small>', done + ' of ' + poss + ' check-ins', 'var(--green)') +
      tile('Perfect days', perfect + '<small>/ ' + days + '</small>', 'every habit done', 'var(--gold,var(--amber))') +
      tile('Study time', fmtH(hrs), word, 'var(--blue)') +
      tile('Active days', active + '<small>/ ' + days + '</small>', (xp >= 0 ? '+' : '') + xp + ' XP ' + word, 'var(--purple)');
  }
  function tile(l, v, s, c) { return '<div class="cs" style="--c:' + c + '"><div class="cs-l">' + l + '</div><div class="cs-v">' + v + '</div><div class="cs-s">' + s + '</div></div>'; }

  /* ------------------------------------------------------------ month */
  function monthHTML(S) {
    var d = A.calDate, m = d.getMonth(), t = todayKey();
    var html = DOW.map(function (s, i) { return '<div class="cdh' + (i === 0 || i === 6 ? ' we' : '') + '">' + s + '</div>'; }).join('');
    var s0 = monthGridStart(d);
    for (var i = 0; i < 42; i++) {
      var x = addDays(s0, i), k = key(x), info = dayInfo(S, k), other = x.getMonth() !== m, fut = k > t;
      var cls = 'cd' + (other ? ' other' : '') + (k === t ? ' today' : '') + (k === sel ? ' sel' : '') + (fut ? ' fut' : '');
      if (!fut || info.done) {
        if (info.tot && info.done >= info.tot) cls += ' full'; else if (info.done > 0) cls += ' part'; else if (info.hrs > 0) cls += ' studyonly';
      }
      var ft = '';
      if (info.done > 0 && info.tot) ft += '<span class="cd-bar"><i></i></span>'; else ft += '<span class="cd-bar" style="opacity:0"><i></i></span>';
      if (info.hrs > 0) ft += '<span class="cd-h">' + fmtH(info.hrs) + '</span>';
      if (info.plans.length) ft += '<span class="cd-task-count" title="' + info.plans.length + ' study plan' + (info.plans.length === 1 ? '' : 's') + '">' + info.plans.length + ' plan' + (info.plans.length === 1 ? '' : 's') + '</span>';
      html += '<button type="button" class="' + cls + '" data-k="' + k + '" style="--p:' + info.p.toFixed(3) + ';--i:' + Math.min(i, 6) + '" aria-label="' +
        esc(DOWF[x.getDay()] + ' ' + MONTHS[x.getMonth()] + ' ' + x.getDate() + ': ' + info.done + ' of ' + info.tot + ' habits, ' + fmtH(info.hrs) + ' study') + '"' + (k === sel ? ' aria-current="date"' : '') + '>' +
        '<span class="cd-n">' + x.getDate() + '</span>' +
        (info.tot && info.done >= info.tot ? '<span class="cd-ok">✓</span>' : '') +
        '<span class="cd-ft">' + ft + '</span></button>';
    }
    return html;
  }

  /* ------------------------------------------------------------ week */
  function ringSVG(p, size) {
    var r = 14, c = 2 * Math.PI * r;
    return '<svg class="cw-ring" viewBox="0 0 36 36" width="' + size + '" height="' + size + '"><circle cx="18" cy="18" r="' + r + '" fill="none" stroke="rgba(255,255,255,.09)" stroke-width="4"/>' +
      '<circle cx="18" cy="18" r="' + r + '" fill="none" stroke="' + (p >= 1 ? 'var(--green)' : 'var(--blue)') + '" stroke-width="4" stroke-linecap="round" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + (c * (1 - p)).toFixed(2) + '" transform="rotate(-90 18 18)"/></svg>';
  }
  function weekHTML(S) {
    var s0 = weekStart(A.calDate), t = todayKey(), html = '';
    for (var i = 0; i < 7; i++) {
      var x = addDays(s0, i), k = key(x), info = dayInfo(S, k);
      var planned = info.plans.slice(0, 2).map(function (e) { return '<div class="cw-it cw-plan"><span>' + esc(e.title || 'Study plan') + '</span><b>' + esc(e.status || 'Planned') + '</b></div>'; }).join('');
      var items = planned + info.items.slice(0, Math.max(0, 3 - info.plans.length)).map(function (e) { return '<div class="cw-it"><span>' + esc(e.subject || 'Study') + '</span><b>' + fmtH(e.hours) + '</b></div>'; }).join('');
      var more = info.items.length > 3 ? '<div class="cw-empty">+' + (info.items.length - 3) + ' more</div>' : '';
      html += '<button type="button" class="cw' + (k === t ? ' today' : '') + (k === sel ? ' sel' : '') + '" data-k="' + k + '" style="--i:' + i + '">' +
        '<div class="cw-top"><div><div class="cw-dow">' + DOW[x.getDay()] + '</div><div class="cw-n">' + x.getDate() + '</div></div>' + ringSVG(info.p, 34) + '</div>' +
        '<div class="cw-meta"><b>' + (info.tot ? info.done + '/' + info.tot : '–') + '</b><span>habits</span>' + (info.hrs > 0 ? '<b class="s">' + fmtH(info.hrs) + '</b><span>study</span>' : '') + '</div>' +
        '<div class="cw-list">' + (items || '<div class="cw-empty">' + (k > t ? 'Nothing planned' : 'No study logged') + '</div>') + more + '</div></button>';
    }
    return html;
  }

  /* ------------------------------------------------------------ agenda */
  function agendaHTML(S, k, wide) {
    var x = parse(k), info = dayInfo(S, k), t = todayKey(), fut = k > t, isT = k === t;
    var pct = Math.round(info.p * 100), r = 24, c = 2 * Math.PI * r;
    var ring = '<div class="ag-ring"><svg width="60" height="60" viewBox="0 0 60 60"><defs><linearGradient id="agGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--blue)"/><stop offset="1" stop-color="var(--purple)"/></linearGradient></defs>' +
      '<circle class="tr" cx="30" cy="30" r="' + r + '"/><circle class="fg" cx="30" cy="30" r="' + r + '" stroke-dasharray="' + c.toFixed(2) + '" stroke-dashoffset="' + (c * (1 - info.p)).toFixed(2) + '"/></svg><b>' + pct + '%</b></div>';
    var hab = S.habits.map(function (h) {
      var ok = !!info.log[h.id], st = ok ? ['done', 'Done'] : fut ? ['plan', 'Planned'] : isT ? ['pend', 'Pending'] : ['miss', 'Missed'];
      return '<div class="ag-row' + (ok ? ' is-done' : '') + '"><span class="ag-ic">' + esc(h.icon || '•') + '</span><span class="ag-nm">' + esc(h.name) + '</span><span class="ag-st ' + st[0] + '">' + st[1] + '</span></div>';
    }).join('') || '<div class="ag-empty">No habits yet — add some on the Habits page.</div>';
    var stu = info.items.map(function (e) {
      var col = subjColor(e.subject);
      return '<div class="ag-row"><span class="ag-dot"' + (col ? ' style="--c:' + col + '"' : '') + '></span><span class="ag-nm">' + esc(e.subject || 'Study') + (e.topic ? '<small>' + esc(e.topic) + '</small>' : '') + '</span><span class="ag-hr">' + fmtH(e.hours) + '</span></div>';
    }).join('') || '<div class="ag-empty">' + (fut ? 'Nothing logged yet — this day is still ahead.' : 'No study sessions on this day.') + '</div>';
    var plans = info.plans.map(function (p) {
      var st = p.status || 'Planned';
      return '<div class="ag-row ag-plan-row"><span class="ag-dot"></span><span class="ag-nm">' + esc(p.title || 'Study plan') + '<small>' + esc(p.subject || 'General') + (p.minutes ? ' · ' + (+p.minutes || 0) + ' min' : '') + '</small></span><span class="ag-st ' + (st === 'Done' ? 'done' : st === 'In progress' ? 'pend' : 'plan') + '">' + esc(st) + '</span></div>';
    }).join('') || '<div class="ag-empty">No study plans for this day yet.</div>';
    plans += (window.ShadowGcal ? window.ShadowGcal.dayHTML(k) : '');
    var xpv = (info.xp > 0 ? '+' : '') + info.xp;
    var head = '<div class="ag-top"><div><div class="ag-k">' + relLabel(k) + '</div><div class="ag-t">' + esc(DOWF[x.getDay()]) + ', ' + x.getDate() + ' ' + MONTHS[x.getMonth()] + '</div></div>' + ring + '</div>' +
      '<div class="ag-sum"><div><span>Habits</span><b>' + info.done + '/' + info.tot + '</b></div><div><span>Study</span><b>' + fmtH(info.hrs) + '</b></div><div><span>XP</span><b class="' + (info.xp > 0 ? 'pos' : info.xp < 0 ? 'neg' : '') + '">' + xpv + '</b></div></div>';
    if (wide) {
      return '<div class="ag-wide ag-in">' + head + '<div class="ag-cols"><div><div class="ag-sec">Habits</div>' + hab + '</div><div><div class="ag-sec">Study plans</div>' + plans + '<button type="button" class="btn btn-s ag-plan-add" data-plan-add="' + esc(k) + '">+ Add plan</button><div class="ag-sec">Study sessions</div>' + stu + '</div></div></div>';
    }
    return '<div class="ag-in">' + head + '<div class="ag-sec">Study plans</div>' + plans + '<button type="button" class="btn btn-s ag-plan-add" data-plan-add="' + esc(k) + '">+ Add plan</button><div class="ag-sec">Habits</div>' + hab + '<div class="ag-sec">Study sessions</div>' + stu +
      '<button type="button" class="btn btn-s ag-open" data-cal="view:day">Open full day</button></div>';
  }

  /* ------------------------------------------------------------ render */
  function animateGrid(dir) {
    var g = $('cal-grid'); if (!g || !g.animate || reduce.matches) return;
    // slide only: fading the grid made every day cell lose its blur while it animated
    var kf = dir ? [{ transform: 'translate3d(' + (dir > 0 ? 26 : -26) + 'px,0,0)' }, { transform: 'none' }]
      : [{ transform: 'translate3d(0,8px,0) scale(.992)' }, { transform: 'none' }];
    try { g.getAnimations().forEach(function (a) { a.cancel(); }); g.animate(kf, { duration: dir ? 280 : 240, easing: 'cubic-bezier(.22,1,.36,1)' }); } catch (e) { }
  }
  function renderCal(dir) {
    if (!ready() || !$('cal-grid')) return;
    var v = view(), S = snapshot(), g = $('cal-grid'), body = document.querySelector('#page-calendar .cal-body'), side = $('cal-side');
    if (!sel) sel = key(A.calDate);
    var sd = parse(sel);
    // keep the selection inside the visible period
    var r = periodRange(); if (sd < r.a || sd > r.b) { sel = v === 'month' && key(A.calDate) <= key(r.b) && key(A.calDate) >= key(r.a) ? key(A.calDate) : key(r.a); }
    if (v === 'day') sel = key(A.calDate);
    renderHead(S); renderStats(S);
    if (body) body.classList.toggle('single', v === 'day');
    g.className = 'cgr' + (v === 'week' ? ' week' : v === 'day' ? ' day' : '');
    if (v === 'month') { g.innerHTML = monthHTML(S); if (side) side.innerHTML = agendaHTML(S, sel, false); }
    else if (v === 'week') { g.innerHTML = weekHTML(S); if (side) side.innerHTML = agendaHTML(S, sel, false); }
    else { g.innerHTML = agendaHTML(S, sel, true); }
    var viewChanged = lastView !== v; lastView = v;
    animateGrid(viewChanged && dir === undefined ? 0 : (dir || 0));
  }
  function select(k, opts) {
    opts = opts || {};
    var S = snapshot(), v = view(); if (!S) return;
    sel = k; var x = parse(k);
    if (v === 'month') {
      if (x.getMonth() !== A.calDate.getMonth() || x.getFullYear() !== A.calDate.getFullYear()) {
        var dir = x > A.calDate ? 1 : -1; A.calDate = x; renderCal(dir); return;
      }
      A.calDate = x;
    } else A.calDate = x;
    var g = $('cal-grid');
    if (v !== 'day' && g) {
      var prev = g.querySelector('.sel'); if (prev) { prev.classList.remove('sel'); prev.removeAttribute('aria-current'); }
      var nxt = g.querySelector('[data-k="' + k + '"]'); if (nxt) { nxt.classList.add('sel'); nxt.setAttribute('aria-current', 'date'); }
      var side = $('cal-side'); if (side) side.innerHTML = agendaHTML(S, k, false);
      if (v === 'week') { renderHead(S); }
      if (opts.reveal && side && window.innerWidth <= 1180) { try { side.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'nearest' }); } catch (e) { } }
    } else renderCal(0);
  }

  /* ------------------------------------------------------------ navigation */
  function go(dir) {
    var v = view(), d = A.calDate, n;
    if (v === 'month') { n = new Date(d.getFullYear(), d.getMonth() + dir, 1, 12); var t = new Date(); sel = (n.getFullYear() === t.getFullYear() && n.getMonth() === t.getMonth()) ? todayKey() : key(n); A.calDate = parse(sel); }
    else if (v === 'week') { A.calDate = addDays(d, dir * 7); sel = key(A.calDate); }
    else { A.calDate = addDays(d, dir); sel = key(A.calDate); }
    renderCal(dir);
  }
  function goToday() {
    var before = key(A.calDate); A.calDate = new Date(); sel = todayKey();
    renderCal(key(A.calDate) === before ? 0 : (key(A.calDate) > before ? 1 : -1));
  }
  function setView(v) {
    if (v === view()) return;
    A.calView = v;
    document.querySelectorAll('#page-calendar [data-cv]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-cv') === v); });
    if (sel) A.calDate = parse(sel);
    renderCal(undefined);
  }
  function move(days) {
    var v = view(); if (!sel) sel = key(A.calDate);
    var x = addDays(parse(sel), days);
    if (v === 'day') { A.calDate = x; sel = key(x); renderCal(days > 0 ? 1 : -1); return; }
    if (v === 'week') { var a = weekStart(A.calDate), b = addDays(a, 6); if (x < a || x > b) { A.calDate = x; sel = key(x); renderCal(days > 0 ? 1 : -1); return; } }
    select(key(x));
  }

  /* ------------------------------------------------------------ wiring */
  function wire() {
    if (wired) return; var page = $('page-calendar'); if (!page) return; wired = true;
    page.addEventListener('click', function (e) {
      var c = e.target.closest('[data-cal]');
      if (c) {
        var a = c.getAttribute('data-cal');
        if (e.detail > 0 && c.blur) c.blur();
        if (a === 'prev') go(-1); else if (a === 'next') go(1); else if (a === 'today') goToday();
        else if (a.indexOf('view:') === 0) {
          setView(a.slice(5));
          /* "Open full day" sits below the grid on narrow windows: bring the opened date into view */
          if (c.classList.contains('ag-open')) { var head = $('cal-title'); if (head) head.scrollIntoView({ block: 'center' }); }
        }
        return;
      }
      var cell = e.target.closest('.cd[data-k],.cw[data-k]');
      if (cell) select(cell.getAttribute('data-k'), { reveal: true });
    });
    page.addEventListener('dblclick', function (e) { var cell = e.target.closest('.cd[data-k],.cw[data-k]'); if (cell) { sel = cell.getAttribute('data-k'); A.calDate = parse(sel); setView('day'); } });
    var sx = 0, sy = 0, st = 0, grid = $('cal-grid');
    if (grid) {
      grid.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
      grid.addEventListener('touchend', function (e) { var t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; if (Date.now() - st < 600 && Math.abs(dx) > 60 && Math.abs(dy) < 40) go(dx < 0 ? 1 : -1); }, { passive: true });
    }
    document.addEventListener('keydown', function (e) {
      if (!page.classList.contains('on') || e.ctrlKey || e.metaKey || e.altKey) return;
      var tg = e.target; if (tg && /^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || (tg && tg.isContentEditable)) return;
      var k = e.key;
      if (k === 'ArrowLeft') move(-1); else if (k === 'ArrowRight') move(1);
      else if (k === 'ArrowUp') move(view() === 'month' ? -7 : -1); else if (k === 'ArrowDown') move(view() === 'month' ? 7 : 1);
      else if (k === 'PageUp') go(-1); else if (k === 'PageDown') go(1);
      else if (k === 't' || k === 'T') goToday(); else if (k === 'm' || k === 'M') setView('month'); else if (k === 'w' || k === 'W') setView('week'); else if (k === 'd' || k === 'D') setView('day');
      else return;
      e.preventDefault();
    });
    addEventListener('resize', function () { placeTabPill(); });
  }

  /* ------------------------------------------------------------ install over the old implementation */
  window.renderCal = function () { wire(); sel = sel || key(A.calDate); renderCal(0); };
  window.calNav = function (d) { go(d); };
  window.calToday = goToday;
  window.setCV = function (v) { setView(v); };
  window.calDayClick = function (k) { sel = k; A.calDate = parse(k); setView('day'); };
  window.CAL = { render: window.renderCal, select: select, go: go, today: goToday, view: setView };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire); else wire();
  addEventListener('load', function () { wire(); if ($('page-calendar') && $('page-calendar').classList.contains('on') && ready()) renderCal(0); });
})();
