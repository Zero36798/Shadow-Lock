/* Shadow Lock — daily study workflow: Plan → Focus → Reflect.
   The task ↔ session link is written by the timer itself (taskId on the saved session); nothing here guesses by time.
   Dashboard "Today" card + optional reflection after a focus session.
   Uses existing data only: A.data.nx.tasks (plans) and A.data.study (sessions). Local only. */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function ready() { try { return typeof A !== 'undefined' && A && A.data && Array.isArray(A.data.study) && window.ShadowNotion && window.ShadowNotion.tasks; } catch (e) { return false; } }
  function nxd() { var d = A.data; d.nx = d.nx || {}; return d.nx; }
  function persist() { try { if (typeof save === 'function') save(); } catch (e) {} }
  function mins(h) { var m = Math.round((+h || 0) * 60); return m >= 60 ? (Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : '')) : m + 'm'; }

  function todaysTasks() {
    return window.ShadowNotion.tasks().filter(function (t) { return t && t.date === today() && t.status !== 'Done' && t.status !== 'Skipped'; });
  }
  function lastFocusSession() {
    var list = A.data.study.filter(function (s) { return s && s.date === today() && s.src === 'focus'; });
    return list.length ? list[list.length - 1] : null;
  }

  function build() {
    var dash = $('page-dashboard'), jr = dash && dash.querySelector('.study-journey');
    if (!dash || !jr || $('wf-card')) return;
    var c = document.createElement('section'); c.id = 'wf-card'; c.className = 'card mg12 wf-card'; c.setAttribute('aria-labelledby', 'wf-title');
    jr.parentNode.insertBefore(c, jr.nextSibling);
    c.addEventListener('click', function (e) {
      var b = e.target.closest('[data-wf]'); if (!b) return; var a = b.getAttribute('data-wf'), id = b.getAttribute('data-id');
      if (a === 'plan') window.ShadowNotion.openTask(null, today());
      else if (a === 'focus') { if (window.FZ && window.FZ.startPlan) window.FZ.startPlan(id); else window.ShadowNotion.focusTask(id); }
      else if (a === 'done') { var t = window.ShadowNotion.tasks().filter(function (x) { return x.id === id; })[0]; if (t) { t.status = 'Done'; t.updatedAt = Date.now(); persist(); window.ShadowNotion.refresh(); paint(); } }
      else if (a === 'save-note') saveNote();
      else if (a === 'skip-note') { nxd().reflectSkip = lastFocusSession() && lastFocusSession().id; persist(); paint(); }
      else if (a === 'add-session') window.ShadowNotion.openSession(null);
      else if (a === 'edit-session') window.ShadowNotion.openSession(id);
    });
    paint();
  }

  function saveNote() {
    var ta = $('wf-note'), s = lastFocusSession(); if (!ta || !s) return;
    var v = ta.value.trim(); if (!v) return;
    s.note = v;
    var t = s.taskId && window.ShadowNotion.tasks().filter(function (x) { return x.id === s.taskId; })[0];
    if (t) { t.notes = (t.notes ? t.notes + '\n' : '') + v; t.updatedAt = Date.now(); }
    persist(); window.ShadowNotion.refresh(); paint();
    try { toast('Saved', 'Your note is attached to this session.', 'green'); } catch (e) {}
  }

  function paint() {
    var c = $('wf-card'); if (!c || !ready()) return;
    var tasks = todaysTasks(), ls = lastFocusSession();
    var needNote = ls && !ls.note && nxd().reflectSkip !== ls.id;
    var h = '<div class="wf-head"><div><span class="command-kicker">TODAY</span><h3 id="wf-title">Your study for today</h3></div>' +
      '<div class="wf-head-actions"><button type="button" class="wf-btn" data-wf="add-session">Log a past session</button><button type="button" class="wf-btn pri" data-wf="plan">+ Plan a task</button></div></div>';
    if (!tasks.length) {
      h += '<div class="wf-empty"><b>Nothing planned yet.</b><span>Pick one specific thing, such as “Practice 10 integration problems”. Small is fine.</span></div>';
    } else {
      h += '<ul class="wf-list">';
      tasks.forEach(function (t) {
        var on = t.status === 'In progress';
        h += '<li class="wf-item' + (on ? ' on' : '') + '"><div class="wf-main"><b>' + esc(t.title) + '</b><small>' + esc(t.subject || 'General') + (t.minutes ? ' · ' + t.minutes + ' min planned' : '') + (t.status === 'In progress' ? ' · in progress' : '') + '</small></div>' +
          '<div class="wf-acts"><button type="button" class="wf-btn pri" data-wf="focus" data-id="' + esc(t.id) + '">Start focus</button><button type="button" class="wf-btn" data-wf="done" data-id="' + esc(t.id) + '" aria-label="Mark ' + esc(t.title) + ' done">Mark done</button></div></li>';
      });
      h += '</ul>';
    }
    if (needNote) {
      h += '<div class="wf-reflect"><label for="wf-note"><b>Optional:</b> what did you learn, or what is next? <small>(' + esc(ls.topic || 'Focus session') + ' · ' + mins(ls.hours) + ')</small></label>' +
        '<textarea id="wf-note" rows="2" maxlength="500" placeholder="One line is plenty"></textarea>' +
        '<div class="wf-acts"><button type="button" class="wf-btn pri" data-wf="save-note">Save note</button><button type="button" class="wf-btn" data-wf="skip-note">Not now</button></div></div>';
    } else if (ls && ls.note) {
      h += '<div class="wf-reflect done"><small>Latest note · ' + esc(ls.topic || 'Focus session') + '</small><p>' + esc(ls.note) + '</p><div class="wf-acts"><button type="button" class="wf-btn" data-wf="edit-session" data-id="' + esc(ls.id) + '">Edit session</button></div></div>';
    }
    if (c.getAttribute('data-sig') !== h) { var keep = $('wf-note') && document.activeElement === $('wf-note'); if (!keep) { c.innerHTML = h; c.setAttribute('data-sig', h); } }
  }

  function boot() { if (!ready() || !$('page-dashboard') || !document.querySelector('.study-journey')) return setTimeout(boot, 400); build(); document.addEventListener('shadow:journey-refresh', paint); document.addEventListener('click', function () { setTimeout(paint, 250); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
