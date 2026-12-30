/* Shadow Lock — reminder scheduling (pure logic, no browser APIs, so it can be tested on its own).
   planReminders(nowMs, cfg, summary, state) -> { fire: [notification, ...], state }
   cfg      = { habits: { <habitId>: { on, time:"HH:MM", repeat: minutes (0 = once), until:"HH:MM" } },
                goal:   { on, times: ["HH:MM", ...] } }
   summary  = { date, target, studyToday, habits: [{ id, name, icon, desc, done }] }   (published by the app)
   state    = what was already sent today; reset automatically when the date changes. */
(function (root) {
  'use strict';
  var MAX_REPEATS = 12, GOAL_CATCHUP_MIN = 90, DEFAULT_UNTIL = '22:30';
  function pad(n) { return String(n).padStart(2, '0'); }
  function dayKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function at(day, hm) { var p = String(hm || '').split(':'); if (p.length < 2 || isNaN(+p[0]) || isNaN(+p[1])) return NaN; return new Date(day.getFullYear(), day.getMonth(), day.getDate(), +p[0], +p[1], 0, 0).getTime(); }
  function hours(n) { return (Math.round(n * 10) / 10) + 'h'; }

  function planReminders(nowMs, cfg, summary, state) {
    var now = new Date(nowMs), today = dayKey(now), fire = [];
    var st = state && state.date === today ? state : { date: today, habits: {}, goal: {} };
    st.habits = st.habits || {}; st.goal = st.goal || {};
    var sum = summary || {}, fresh = sum.date === today, list = Array.isArray(sum.habits) ? sum.habits : [];
    cfg = cfg || {};

    /* ---- one rule per habit, so any number of habits can be due at once ---- */
    var hcfg = cfg.habits || {};
    Object.keys(hcfg).forEach(function (id) {
      var c = hcfg[id]; if (!c || !c.on) return;
      var h = list.filter(function (x) { return x.id === id; })[0];
      if (!h) return;                                    // deleted, archived, or not published yet
      if (fresh && h.done) { delete st.habits[id]; return; }   // done today: stop for good
      var t0 = at(now, c.time); if (isNaN(t0) || nowMs < t0) return;
      var s = st.habits[id] || (st.habits[id] = { n: 0, last: 0, snoozeUntil: 0 });
      if (s.snoozeUntil && nowMs < s.snoozeUntil) return;
      var until = at(now, c.until || DEFAULT_UNTIL), rep = Math.max(0, +c.repeat || 0), go = false;
      if (s.n === 0) go = rep > 0 ? nowMs <= until : true;
      else if (rep > 0 && nowMs - s.last >= rep * 60000 - 1000 && nowMs <= until && s.n < MAX_REPEATS) go = true;
      if (!go) return;
      s.n += 1; s.last = nowMs; s.snoozeUntil = 0;
      fire.push({
        id: 'shadow-habit-' + id, kind: 'habit', habitId: id,
        title: (h.icon ? h.icon + ' ' : '') + h.name,
        message: (s.n === 1 ? 'Time for this habit' : 'Still open · reminder ' + s.n) + (h.desc ? ': ' + h.desc : '.') + ' Tap to open your habits.',
        buttons: ['Snooze 30 min']
      });
    });

    /* ---- daily study goal: several reminders across the day, only while under target ---- */
    var g = cfg.goal, target = +sum.target || 0;
    if (g && g.on && target > 0 && Array.isArray(g.times) && g.times.length) {
      var done = fresh ? (+sum.studyToday || 0) : 0;
      if (done < target) {
        var times = g.times.filter(function (t) { return !isNaN(at(now, t)); }).sort(), slots = st.goal.slots || (st.goal.slots = {});
        for (var i = 0; i < times.length; i++) {
          var t = times[i]; if (slots[t]) continue;
          var tt = at(now, t); if (nowMs < tt) break;
          if (nowMs - tt > GOAL_CATCHUP_MIN * 60000) { slots[t] = -1; continue; }   // missed while the browser was closed: skip, do not spam
          slots[t] = nowMs;
          fire.push({
            id: 'shadow-goal', kind: 'goal',
            title: '\uD83D\uDCDA Daily study goal',
            message: hours(done) + ' of ' + hours(target) + ' done, ' + hours(Math.max(0, target - done)) + ' to go. Reminder ' + (i + 1) + ' of ' + times.length + '. Tap to start a focus session.',
            buttons: ['Start focus']
          });
          break;                                         // one goal notification per check
        }
      }
    }
    return { fire: fire, state: st };
  }

  var api = { planReminders: planReminders, dayKey: dayKey };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ShadowRemindCore = api;
})(typeof self !== 'undefined' ? self : this);
