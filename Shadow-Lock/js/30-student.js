/* Shadow Lock — Student tools v1
   1. Exam countdown (dashboard) — stored in A.data.exams, so it rides along with save/backup/sync.
   2. Getting-started checklist — auto-ticks from real data, dismissible.
   3. Shortcuts help (?) and "g then letter" page jumping.
   No inline handlers (extension CSP): everything is wired with addEventListener. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ready() { try { return typeof A !== 'undefined' && A && A.data; } catch (e) { return false; } }
  function persist() { try { if (typeof save === 'function') save(); } catch (e) {} }
  function go(p) { try { nav(p); } catch (e) {} }
  function say(t, b, k) { try { toast(t, b || '', k || 'blue'); } catch (e) {} }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function keyOf(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dayNum(k) { var p = String(k).split('-'); return Math.round(new Date(+p[0], +p[1] - 1, +p[2]).getTime() / 864e5); }
  function todayNum() { return dayNum(keyOf(new Date())); }
  function subjNames() { try { return window.SubjectHub ? SubjectHub.names() : []; } catch (e) { return []; } }
  function subjColor(n) { try { return window.SubjectHub ? SubjectHub.color(n) : '#4f8ef7'; } catch (e) { return '#4f8ef7'; } }
  function prettyDate(k) { var p = k.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }

  /* ---------------------------------------------------------- exams */
  function exams() {
    if (!Array.isArray(A.data.exams)) A.data.exams = [];
    return A.data.exams;
  }
  function weekHours(subject) {
    var from = todayNum() - 6, h = 0;
    (A.data.study || []).forEach(function (s) {
      if (s && s.date && String(s.subject || '').toLowerCase() === String(subject || '').toLowerCase() && dayNum(s.date) >= from) h += +s.hours || 0;
    });
    return Math.round(h * 10) / 10;
  }
  function fmtH(h) { return h <= 0 ? '0h' : h < 1 ? Math.round(h * 60) + 'm' : h + 'h'; }

  function renderExams() {
    var host = $('st-exam-list'); if (!host || !ready()) return;
    var t = todayNum();
    var list = exams().filter(function (e) { return e && e.date && dayNum(e.date) >= t - 1; })
      .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    // quietly drop exams that finished more than 30 days ago
    var before = exams().length;
    A.data.exams = exams().filter(function (e) { return e && e.date && dayNum(e.date) >= t - 30; });
    if (A.data.exams.length !== before) persist();

    if (!list.length) {
      host.innerHTML = '<div class="st-empty"><b>No exams yet</b>Add your next exam or deadline below — a visible countdown keeps studying honest.</div>';
    } else {
      host.innerHTML = list.map(function (e) {
        var n = dayNum(e.date) - t, cls = n < 0 ? 'done' : n === 0 ? 'today' : n <= 3 ? 'urgent' : n <= 7 ? 'soon' : '';
        var big = n < 0 ? '✓' : n === 0 ? 'NOW' : n, small = n < 0 ? 'DONE' : n === 0 ? 'TODAY' : n === 1 ? 'DAY' : 'DAYS';
        var hrs = e.subject ? weekHours(e.subject) : null;
        return '<div class="st-exam ' + cls + '"><div class="st-days"><b>' + big + '</b><small>' + small + '</small></div>' +
          '<div style="min-width:0"><div class="st-nm" title="' + esc(e.name) + '">' + esc(e.name) + '</div><div class="st-meta">' +
          (e.subject ? '<span class="st-chip" style="--sc:' + esc(subjColor(e.subject)) + '"><i></i>' + esc(e.subject) + '</span>' : '') +
          '<span>' + esc(prettyDate(e.date)) + '</span>' +
          (hrs !== null && n >= 0 ? '<span>' + fmtH(hrs) + ' studied this week</span>' : '') +
          '</div></div><button class="st-x" data-del="' + esc(e.id) + '" aria-label="Delete ' + esc(e.name) + '" title="Delete">×</button></div>';
      }).join('');
    }
    var next = list.filter(function (e) { return dayNum(e.date) >= t; })[0];
    var sub = $('st-exam-sub');
    if (sub) sub.textContent = next ? 'Next: ' + next.name + ' — ' + (dayNum(next.date) - t === 0 ? 'today' : 'in ' + (dayNum(next.date) - t) + ' day' + (dayNum(next.date) - t === 1 ? '' : 's')) : '';
  }

  function fillSubjects() {
    var sel = $('st-ex-sub'); if (!sel) return;
    var cur = sel.value, names = subjNames();
    sel.innerHTML = '<option value="">— subject —</option>' + names.map(function (n) { return '<option>' + esc(n) + '</option>'; }).join('');
    if (cur && names.indexOf(cur) >= 0) sel.value = cur;
  }

  function addExam() {
    var nm = $('st-ex-name'), dt = $('st-ex-date'), sb = $('st-ex-sub');
    var name = (nm.value || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    if (!name) { nm.focus(); say('Name your exam', 'e.g. "Physics mid-term"', 'amber'); return; }
    if (!dt.value) { dt.focus(); say('Pick a date', 'Choose the exam day.', 'amber'); return; }
    exams().push({ id: 'ex' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: name, date: dt.value, subject: sb.value || '' });
    persist(); nm.value = ''; dt.value = ''; sb.value = '';
    renderExams(); renderStart(); say('Exam added', name, 'green');
  }

  /* ---------------------------------------------------------- getting started */
  function ob() {
    if (!A.data.onboard || typeof A.data.onboard !== 'object') A.data.onboard = { done: {}, hidden: false };
    if (!A.data.onboard.done) A.data.onboard.done = {};
    return A.data.onboard;
  }
  var STEPS = [
    { id: 'subjects', t: 'Set your subjects', d: 'Add the courses you study so timers and logs are labelled.', page: 'settings', btn: 'Settings',
      auto: function () { var n = subjNames().map(function (x) { return x.toLowerCase(); }); return n.some(function (x) { return ['physics', 'chemistry', 'mathematics'].indexOf(x) < 0; }); } },
    { id: 'exam', t: 'Add your next exam', d: 'A countdown keeps the deadline visible.', page: null, btn: 'Add',
      auto: function () { return exams().length > 0; } },
    { id: 'block', t: 'Block distracting sites', d: 'Add the sites that eat your time, then press Lock now.', page: 'blocking', btn: 'Blocking', auto: null },
    { id: 'focus', t: 'Finish a focus session', d: 'Start the timer, study, then Stop & save.', page: 'focus', btn: 'Focus',
      auto: function () { return (A.data.study || []).length > 0; } },
    { id: 'habit', t: 'Tick a habit', d: 'Small daily wins build your streak.', page: 'habits', btn: 'Habits',
      auto: function () { var l = A.data.log || {}; return Object.keys(l).some(function (d) { return l[d] && Object.keys(l[d]).some(function (h) { return l[d][h]; }); }); } }
  ];
  function stepDone(s) { var o = ob(); if (o.done[s.id]) return true; try { return !!(s.auto && s.auto()); } catch (e) { return false; } }

  function renderStart() {
    var card = $('st-start'), row = $('st-row'); if (!card || !ready()) return;
    var o = ob(), done = STEPS.filter(stepDone).length;
    var hide = o.hidden || done === STEPS.length;
    card.hidden = hide; if (row) row.classList.toggle('solo', hide);
    if (hide) return;
    $('st-prog-i').style.width = Math.round(done / STEPS.length * 100) + '%';
    $('st-start-sub').textContent = done + ' of ' + STEPS.length + ' done';
    $('st-steps').innerHTML = STEPS.map(function (s) {
      var ok = stepDone(s);
      return '<div class="st-step' + (ok ? ' ok' : '') + '"><button class="st-tick" data-tick="' + s.id + '" aria-label="Mark done" title="Mark done">✓</button>' +
        '<div style="min-width:0"><div class="st-st">' + esc(s.t) + '</div><div class="st-sd">' + esc(s.d) + '</div></div>' +
        (ok ? '' : '<button class="btn btn-s btn-sm st-go" data-go="' + s.id + '">' + esc(s.btn) + ' →</button>') + '</div>';
    }).join('');
  }

  /* ---------------------------------------------------------- DOM */
  function build() {
    if ($('st-row')) return true;
    var grid = document.querySelector('#page-dashboard .mg'); if (!grid) return false;
    var row = document.createElement('div'); row.id = 'st-row'; row.className = 'st-row';
    row.innerHTML =
      '<div class="card st-card st-exams"><div class="ch"><span class="ct">Exam Countdown</span><span class="fm2" id="st-exam-sub" style="font-size:calc(10px * var(--font-scale,1));color:var(--t3)"></span></div>' +
      '<div class="cb"><div class="st-list" id="st-exam-list"></div>' +
      '<div class="st-add"><div><label for="st-ex-name">EXAM / DEADLINE</label><input class="fi" id="st-ex-name" maxlength="80" placeholder="e.g. Physics mid-term" autocomplete="off"/></div>' +
      '<div><label for="st-ex-sub">SUBJECT</label><select class="fs" id="st-ex-sub"></select></div>' +
      '<div><label for="st-ex-date">DATE</label><input class="fi" type="date" id="st-ex-date"/></div>' +
      '<button class="btn btn-p" id="st-ex-add">Add</button></div></div></div>' +
      '<div class="card st-card st-start" id="st-start"><div class="ch"><span class="ct">Getting Started</span><span class="fm2" id="st-start-sub" style="font-size:calc(10px * var(--font-scale,1));color:var(--t3)"></span></div>' +
      '<div class="cb"><div class="st-prog"><i id="st-prog-i"></i></div><div id="st-steps" style="display:flex;flex-direction:column;gap:8px"></div>' +
      '<button class="btn btn-s btn-sm st-hide" id="st-hide">Hide checklist</button></div></div>';
    grid.appendChild(row); // appended (not after the hero) so existing :nth-child dashboard styling keeps working

    $('st-ex-add').addEventListener('click', addExam);
    ['st-ex-name', 'st-ex-date'].forEach(function (id) { $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addExam(); } }); });
    $('st-exam-list').addEventListener('click', function (e) {
      var b = e.target.closest('[data-del]'); if (!b) return;
      A.data.exams = exams().filter(function (x) { return x.id !== b.getAttribute('data-del'); });
      persist(); renderExams(); renderStart();
    });
    $('st-steps').addEventListener('click', function (e) {
      var t = e.target.closest('[data-tick]'), g = e.target.closest('[data-go]');
      if (t) { var id = t.getAttribute('data-tick'), o = ob(); o.done[id] = !o.done[id]; persist(); renderStart(); }
      else if (g) {
        var s = STEPS.filter(function (x) { return x.id === g.getAttribute('data-go'); })[0];
        if (s.page) go(s.page); else { var n = $('st-ex-name'); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); n.focus(); }
      }
    });
    $('st-hide').addEventListener('click', function () { ob().hidden = true; persist(); renderStart(); say('Checklist hidden', 'Find it again in Settings → Reset tips.', 'blue'); });
    fillSubjects();
    if (window.SubjectHub && SubjectHub.onChange) SubjectHub.onChange(function () { fillSubjects(); renderExams(); });
    return true;
  }

  /* ---------------------------------------------------------- shortcuts help + g-nav */
  var NAVKEYS = { d: ['dashboard', 'Dashboard'], h: ['habits', 'Habits'], m: ['quests', 'System Missions'], b: ['board', 'Quest Board'], f: ['focus', 'Focus Timer'],
    k: ['blocking', 'Blocking'], s: ['study', 'Study Log'], c: ['calendar', 'Calendar'], a: ['analytics', 'Analytics'], r: ['rewards', 'Rewards'], t: ['settings', 'Settings'] };
  function buildHelp() {
    if ($('st-help')) return;
    var box = document.createElement('div'); box.id = 'st-help'; box.className = 'st-help'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Keyboard shortcuts');
    var rows = Object.keys(NAVKEYS).map(function (k) { return '<div class="st-hr"><span>' + NAVKEYS[k][1] + '</span><span><kbd>G</kbd> <kbd>' + k.toUpperCase() + '</kbd></span></div>'; }).join('');
    box.innerHTML = '<div class="st-hbox"><h2>Keyboard shortcuts</h2><p>Everything is reachable without the mouse. Press <kbd>?</kbd> any time to see this.</p><div class="st-hg">' +
      '<h4>ANYWHERE</h4>' +
      '<div class="st-hr"><span>Search / quick actions</span><span><kbd>Ctrl</kbd> <kbd>K</kbd> or <kbd>/</kbd></span></div>' +
      '<div class="st-hr"><span>Start / pause focus timer</span><span><kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd></span></div>' +
      '<div class="st-hr"><span>Open Shadow Lock</span><span><kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>O</kbd></span></div>' +
      '<div class="st-hr"><span>Jump to page by order</span><span><kbd>Alt</kbd> <kbd>1</kbd>–<kbd>9</kbd></span></div>' +
      '<div class="st-hr"><span>Save</span><span><kbd>Ctrl</kbd> <kbd>S</kbd></span></div>' +
      '<div class="st-hr"><span>Close dialogs</span><span><kbd>Esc</kbd></span></div>' +
      '<h4>GO TO PAGE (press G, then a letter)</h4>' + rows +
      '<h4>CALENDAR</h4>' +
      '<div class="st-hr"><span>Move day / week</span><span><kbd>←</kbd> <kbd>→</kbd> <kbd>↑</kbd> <kbd>↓</kbd></span></div>' +
      '<div class="st-hr"><span>Change month</span><span><kbd>PgUp</kbd> <kbd>PgDn</kbd></span></div>' +
      '<div class="st-hr"><span>Today</span><span><kbd>T</kbd></span></div>' +
      '<div class="st-hr"><span>Month / week / day</span><span><kbd>M</kbd> <kbd>W</kbd> <kbd>D</kbd></span></div>' +
      '</div></div>';
    document.body.appendChild(box);
    box.addEventListener('click', function (e) { if (e.target === box) toggleHelp(false); });
    var tip = document.createElement('div'); tip.id = 'st-gtip'; tip.className = 'st-gtip'; tip.textContent = 'G … then: D H M B F K S C A R T'; document.body.appendChild(tip);
    var top = document.querySelector('.topbar .tr');
    if (top && !$('st-helpbtn')) {
      var b = document.createElement('button'); b.id = 'st-helpbtn'; b.className = 'st-helpbtn'; b.type = 'button'; b.textContent = '?'; b.title = 'Keyboard shortcuts (?)'; b.setAttribute('aria-label', 'Keyboard shortcuts');
      b.addEventListener('click', function () { toggleHelp(); });
      top.insertBefore(b, top.firstChild);
    }
  }
  function toggleHelp(force) { var h = $('st-help'); if (!h) return; h.classList.toggle('on', typeof force === 'boolean' ? force : !h.classList.contains('on')); }

  var gArmed = false, gTimer = 0;
  function disarm() { gArmed = false; clearTimeout(gTimer); var t = $('st-gtip'); if (t) t.classList.remove('on'); }
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var a = document.activeElement, typing = a && (/INPUT|TEXTAREA|SELECT/.test(a.tagName) || a.isContentEditable);
    if (e.key === 'Escape') { toggleHelp(false); disarm(); return; }
    if (typing) return;
    if (gArmed) {
      var k = e.key.toLowerCase(), hit = NAVKEYS[k]; disarm();
      if (hit) { e.preventDefault(); e.stopPropagation(); go(hit[0]); }
      return;
    }
    if (e.key === '?') { e.preventDefault(); toggleHelp(); return; }
    // Calendar page uses G? no — but leave single letters alone there except plain "g"
    if (e.key === 'g' || e.key === 'G') {
      var ov = document.querySelector('.moverlay.open, .ap-quick-overlay:not([hidden]), #st-help.on'); if (ov) return;
      gArmed = true; var t = $('st-gtip'); if (t) t.classList.add('on'); gTimer = setTimeout(disarm, 1600);
    }
  }, true);

  /* ---------------------------------------------------------- reset tips (Settings) */
  function addResetTip() {
    var sec = document.querySelector('#page-settings .sgrid'); if (!sec || $('st-reset-tips')) return;
    var host = sec.querySelector('.text-settings') || sec.querySelector('.ssec');
    if (!host) return;
    var b = document.createElement('button'); b.id = 'st-reset-tips'; b.className = 'btn btn-s btn-sm'; b.type = 'button'; b.textContent = 'Reset tips & checklist'; b.style.marginTop = '10px';
    b.addEventListener('click', function () { A.data.onboard = { done: {}, hidden: false }; persist(); renderStart(); say('Checklist restored', 'It is back on the dashboard.', 'green'); });
    host.appendChild(b);
  }

  /* ---------------------------------------------------------- init */
  function init(tries) {
    if (!ready() || !build()) { if ((tries || 0) < 60) setTimeout(function () { init((tries || 0) + 1); }, 250); return; }
    buildHelp(); renderExams(); renderStart();
    setTimeout(addResetTip, 900);
    setInterval(function () { if (!document.hidden && !(window.ShadowScroll&&window.ShadowScroll.busy())) { renderExams(); renderStart(); } }, 60000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { renderExams(); renderStart(); } });
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.ni[data-page="dashboard"]')) setTimeout(function () { renderExams(); renderStart(); }, 50); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(0); }); else init(0);
})();
