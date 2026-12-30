/* Shadow Lock — reminders.
   Habit reminders: each habit can have its own time, and optionally repeats until it is ticked.
   Daily study goal: several reminders a day (default 4) while you are under today's target.
   This page keeps the settings in the app data and publishes a small summary; background.js shows the notifications. */
(function () {
  'use strict';
  var KEY = 'shadowRemind', REPEATS = [[0, 'Once'], [15, 'Every 15 min'], [30, 'Every 30 min'], [60, 'Every hour'], [120, 'Every 2 hours']];
  var GOAL_DEFAULTS = { 1: ['18:00'], 2: ['12:00', '18:00'], 3: ['10:00', '14:00', '18:00'], 4: ['10:00', '13:00', '16:00', '19:00'],
    5: ['09:00', '12:00', '15:00', '18:00', '20:30'], 6: ['09:00', '11:30', '14:00', '16:30', '19:00', '21:00'], 7: ['09:00', '10:30', '12:00', '14:00', '16:00', '18:00', '20:00'], 8: ['09:00', '10:30', '12:00', '14:00', '15:30', '17:00', '18:30', '20:00'] };
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function get(k, cb) { try { chrome.storage.local.get(k, cb); } catch (e) { cb({}); } }
  function data() { try { return A.data; } catch (e) { return null; } }
  function persist() { try { window.save(); } catch (e) {} publish(); }
  function habits() { var d = data(); return d ? (d.habits || []).filter(function (x) { return !x.arch; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }) : []; }

  /* ---- the daily-goal setting lives in the app data (so it is backed up with everything else) ---- */
  function goalCfg() {
    var d = data(), g = d && d.settings && d.settings.goalRem;
    if (g && Array.isArray(g.times)) return g;
    return { on: true, times: GOAL_DEFAULTS[4].slice() };      // default: 4 reminders a day
  }
  function setGoal(patch) { var d = data(); if (!d) return; d.settings = d.settings || {}; d.settings.goalRem = Object.assign({}, goalCfg(), patch); persist(); }
  function habitRem(hb) { var r = hb && hb.rem; return { on: !!(r && r.on), time: (r && r.time) || '08:00', repeat: (r && +r.repeat) || 0 }; }

  /* ---- publish: what the background worker needs, nothing else ---- */
  function publish() {
    try {
      var d = data(); if (!d) return;
      var day = window.dk(), act = habits(), log = (d.log || {})[day] || {};
      var list = act.map(function (x) { return { id: x.id, name: x.name, icon: x.icon || '', desc: x.desc || '', done: !!log[x.id] }; });
      var target = +(d.settings && d.settings.target) || 0, today = typeof window.todayS === 'function' ? window.todayS() : 0;
      var cfg = { v: 2, habits: {}, goal: goalCfg() };
      act.forEach(function (x) { var r = habitRem(x); if (r.on) cfg.habits[x.id] = { on: true, time: r.time, repeat: r.repeat }; });
      chrome.storage.local.set({
        shadowSummary: { date: day, habitsTotal: list.length, habitsPending: list.filter(function (x) { return !x.done; }).length, studyToday: today, target: target, habits: list },
        shadowReminders2: cfg
      });
    } catch (e) { /* storage unavailable */ }
  }
  var timer = null;
  function publishSoon() { clearTimeout(timer); timer = setTimeout(publish, 250); }

  /* ---- Settings > Reminders manager: enable, disable, edit and delete every reminder in one place ---- */
  function timeInput(val, cb) { var t = h('input', 'fi rm-time'); t.type = 'time'; t.value = val; t.addEventListener('change', function () { cb(t.value || val); }); return t; }
  function repeatSelect(val, cb) {
    var s = h('select', 'fs rm-rep'); REPEATS.forEach(function (r) { var o = h('option', null, r[1]); o.value = r[0]; if (+val === r[0]) o.selected = true; s.appendChild(o); });
    s.addEventListener('change', function () { cb(+s.value); }); return s;
  }
  function section(title, sub) { var s = h('div', 'rm-sec'); var t = h('div', 'rm-st'); t.appendChild(h('b', null, title)); if (sub) t.appendChild(h('small', null, sub)); s.appendChild(t); return s; }

  function buildCard() {
    var host = document.getElementById('page-settings'); if (!host || !data()) return;
    var old = document.getElementById('rm-set'); if (old) old.remove();
    var c = h('div', 'card fl-set'); c.id = 'rm-set'; var hd = h('div', 'ch'); hd.appendChild(h('span', 'ct', 'Reminders')); c.appendChild(hd);
    var bd = h('div', 'cb'); c.appendChild(bd);

    // --- daily study goal
    var g = goalCfg(), gs = section('Daily study goal', 'Reminders only go out while you are under today’s target (' + ((data().settings && data().settings.target) || 0) + 'h). Finish the goal and the rest are skipped.');
    var top = h('div', 'rm-row'), on = h('input'); on.type = 'checkbox'; on.checked = !!g.on; on.addEventListener('change', function () { setGoal({ on: on.checked }); });
    top.appendChild(on); top.appendChild(h('span', 'rm-t', 'Remind me about my study goal'));
    var cnt = h('select', 'fs rm-rep'); for (var n = 1; n <= 8; n++) { var o = h('option', null, n + (n === 1 ? ' time a day' : ' times a day')); o.value = n; if (n === g.times.length) o.selected = true; cnt.appendChild(o); }
    cnt.addEventListener('change', function () { setGoal({ times: GOAL_DEFAULTS[+cnt.value].slice() }); buildCard(); });
    top.appendChild(cnt); gs.appendChild(top);
    var tl = h('div', 'rm-times');
    g.times.forEach(function (tv, i) {
      var cell = h('label', 'rm-tcell'); cell.appendChild(h('small', null, 'Reminder ' + (i + 1)));
      cell.appendChild(timeInput(tv, function (v) { var ts = goalCfg().times.slice(); ts[i] = v; setGoal({ times: ts }); })); tl.appendChild(cell);
    });
    gs.appendChild(tl);
    var reset = h('button', 'btn btn-s btn-sm', 'Reset to 4 a day'); reset.type = 'button'; reset.addEventListener('click', function () { setGoal({ on: true, times: GOAL_DEFAULTS[4].slice() }); buildCard(); });
    gs.appendChild(reset); bd.appendChild(gs);

    // --- habits
    var hs = section('Habit reminders', 'Each habit has its own time. Repeats stop as soon as you tick the habit. Delete removes the reminder, not the habit.');
    var list = habits();
    if (!list.length) hs.appendChild(h('p', 'hint small', 'No habits yet. Add one first, then set its reminder here or in the habit form.'));
    list.forEach(function (hb) {
      var r = habitRem(hb), row = h('div', 'rm-row rm-habit');
      var cb = h('input'); cb.type = 'checkbox'; cb.checked = r.on; cb.title = 'Turn this reminder on or off';
      var nm = h('span', 'rm-t'); nm.appendChild(h('b', null, (hb.icon ? hb.icon + ' ' : '') + hb.name));
      var set = function (patch) { hb.rem = Object.assign({}, habitRem(hb), patch); persist(); };
      cb.addEventListener('change', function () { set({ on: cb.checked }); row.classList.toggle('off', !cb.checked); });
      var tm = timeInput(r.time, function (v) { set({ time: v, on: true }); cb.checked = true; row.classList.remove('off'); });
      var rp = repeatSelect(r.repeat, function (v) { set({ repeat: v, on: true }); cb.checked = true; row.classList.remove('off'); });
      var del = h('button', 'btn btn-s btn-sm', 'Delete'); del.type = 'button'; del.title = 'Delete this reminder';
      del.addEventListener('click', function () { delete hb.rem; persist(); buildCard(); });
      if (!r.on) row.classList.add('off');
      row.appendChild(cb); row.appendChild(nm); row.appendChild(tm); row.appendChild(rp); row.appendChild(del); hs.appendChild(row);
    });
    bd.appendChild(hs);

    // --- revision (unchanged)
    var rs = section('Revision', 'Only when chapters are due for revision.');
    get(KEY, function (r0) {
      var cfg = r0[KEY] || {}, cur = cfg.revision || { on: false, time: '09:00' }, row = h('div', 'rm-row');
      var cb = h('input'); cb.type = 'checkbox'; cb.checked = !!cur.on; row.appendChild(cb); row.appendChild(h('span', 'rm-t', 'Revision due'));
      var tm = h('input', 'fi rm-time'); tm.type = 'time'; tm.value = cur.time || '09:00';
      var save = function () { get(KEY, function (rr) { var n = rr[KEY] || {}; n.revision = { on: cb.checked, time: tm.value || '09:00' }; var o = {}; o[KEY] = n; chrome.storage.local.set(o); }); };
      cb.addEventListener('change', save); tm.addEventListener('change', save); row.appendChild(tm); rs.appendChild(row);
    });
    bd.appendChild(rs);

    var test = h('button', 'btn', 'Send a test notification'); test.type = 'button';
    test.addEventListener('click', function () {
      var hb = habits()[0], t = hb ? (hb.icon ? hb.icon + ' ' : '') + hb.name : 'Your habit';
      try { chrome.notifications.create('shadow-test', { type: 'basic', iconUrl: 'icons/icon128.png', title: t, message: 'Test reminder. This is how a habit reminder looks.' }); } catch (e) {}
    });
    bd.appendChild(test);
    bd.appendChild(h('p', 'hint small', 'Reminders run while the browser is open. Notifications name the habit or goal that needs attention, and have a Snooze button. Your data stays on this device.'));
    host.appendChild(c);
  }

  /* ---- reminder fields inside the habit form (Add / Edit habit) ---- */
  function injectHabitFields() {
    if (document.getElementById('hf-rem-wrap')) return true;
    var cat = document.getElementById('hf-cat'), anchor = cat && cat.closest('.fg'); if (!anchor) return false;
    var w = h('div', 'fg'); w.id = 'hf-rem-wrap';
    w.innerHTML = '<label class="fl">Reminder</label><div class="rm-form"><label class="rm-check"><input type="checkbox" id="hf-rem-on"> Remind me</label>' +
      '<input class="fi rm-time" type="time" id="hf-rem-time" value="08:00"><select class="fs rm-rep" id="hf-rem-rep">' + REPEATS.map(function (r) { return '<option value="' + r[0] + '">' + r[1] + '</option>'; }).join('') + '</select></div>' +
      '<small class="rm-note">Repeats stop as soon as you tick the habit (and after 10:30 pm).</small>';
    anchor.parentNode.insertBefore(w, anchor.nextSibling); return true;
  }
  function fillHabitFields() {
    if (!injectHabitFields()) return;
    var id = (document.getElementById('hf-id') || {}).value, hb = id ? (data().habits || []).filter(function (x) { return x.id === id; })[0] : null, r = habitRem(hb);
    document.getElementById('hf-rem-on').checked = r.on; document.getElementById('hf-rem-time').value = r.time; document.getElementById('hf-rem-rep').value = String(r.repeat);
  }
  function wrapForms() {
    var om = window.openM;
    if (typeof om === 'function' && !om.__rem) { window.openM = function (id) { var r = om.apply(this, arguments); if (id === 'm-habit') { try { fillHabitFields(); } catch (e) { console.warn(e); } } return r; }; window.openM.__rem = true; }
    var sh = window.saveHabit;
    if (typeof sh === 'function' && !sh.__rem) {
      window.saveHabit = function () {
        var d = data(), id = (document.getElementById('hf-id') || {}).value, n0 = d.habits.length, on = document.getElementById('hf-rem-on');
        var rem = on ? { on: on.checked, time: document.getElementById('hf-rem-time').value || '08:00', repeat: +document.getElementById('hf-rem-rep').value || 0 } : null;
        var r = sh.apply(this, arguments);
        var hb = id ? d.habits.filter(function (x) { return x.id === id; })[0] : (d.habits.length > n0 ? d.habits[d.habits.length - 1] : null);
        if (hb && rem) { if (rem.on || hb.rem) hb.rem = rem; persist(); }
        return r;
      };
      window.saveHabit.__rem = true;
    }
  }

  function boot() {
    if (!data() || !document.getElementById('page-settings')) return setTimeout(boot, 400);
    document.addEventListener('shadow:settings-open', function () { buildCard(); });
    wrapForms(); buildCard(); publish(); setInterval(publish, 30000);
    var sv = window.save;
    if (typeof sv === 'function' && !sv.__rem) { window.save = function () { var r = sv.apply(this, arguments); publishSoon(); return r; }; window.save.__rem = true; }  // ticking a habit updates the summary right away
    var nv = window.nav; if (typeof nv === 'function' && !nv.__rem) { window.nav = function (p) { var r = nv.apply(this, arguments); if (p === 'settings') buildCard(); return r; }; window.nav.__rem = true; }
    document.addEventListener('visibilitychange', publish); window.addEventListener('pagehide', publish);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
