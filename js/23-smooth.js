/* ==========================================================================
   Shadow Lock — smooth layer (loads last, deferred)
   1. Loading screen: real progress, never shorter than BOOT_MIN_MS, one long smooth exit.
   2. Analytics: pre-built while the loader plays, instant when data is unchanged,
      skeleton-first when it is not, charts built one per frame (see js/12).
   3. Scroll: card blur is suspended while scrolling (skipped with a wallpaper).
   ========================================================================== */
(function () {
  'use strict';
  var BOOT_MIN_MS = 900;    /* loader is never shown for less than this */
  var BOOT_MAX_MS = 5200;   /* safety, must stay below the 7 s net in 00-boot.js */
  var EXIT_MS = 700;
  var root = document.documentElement;
  var T0 = window.__bootT || performance.now();
  var $ = function (id) { return document.getElementById(id); };
  var raf = function (f) { return requestAnimationFrame(f); };
  var idle = window.requestIdleCallback ? function (f, t) { return requestIdleCallback(f, { timeout: t || 500 }); } : function (f) { return setTimeout(f, 30); };

  /* ------------------------------------------------------------------ BOOT */
  var target = .1, shown = 0, released = false, finished = false;
  var stages = { data: false, load: false, fonts: false, warm: false };
  var W = { data: .3, load: .22, fonts: .13, warm: .25 };
  function stage(n) {
    stages[n] = true; var p = .1;
    for (var k in stages) if (stages[k]) p += W[k];
    target = Math.min(1, p);
  }
  var lastT = performance.now();
  function tick() {
    if (finished) return;
    var now = performance.now(), dt = Math.min(120, now - lastT); lastT = now;
    shown += (target - shown) * (1 - Math.exp(-dt / 110)) + (target < 1 ? .0008 : 0);   /* time-based: same speed on any frame rate */
    if (target >= 1 && shown > .97) shown = 1;
    if (shown > target) shown = target;
    var b = $('boot'); if (b) b.style.setProperty('--bp', shown.toFixed(4));
    var el = performance.now() - T0;
    if (released && shown > .97 && el >= BOOT_MIN_MS) return exit();
    if (el >= BOOT_MAX_MS) { shown = 1; return exit(); }
    raf(tick);
  }
  function exit() {
    if (finished) return; finished = true;
    var b = $('boot'); if (b) b.style.setProperty('--bp', 1);
    raf(function () { raf(function () {
      root.classList.add('boot-exit');
      if (!b) { root.classList.remove('booting', 'boot-exit'); return; }
      b.classList.add('out');
      var done = false, rm = function () { if (done) return; done = true; if (b.parentNode) b.remove(); root.classList.remove('booting', 'boot-exit'); };
      b.addEventListener('transitionend', function (e) { if (e.target === b && e.propertyName === 'opacity') rm(); });
      setTimeout(rm, EXIT_MS + 250);
    }); });
  }
  window.__releaseBoot = function () { if (released) return; released = true; stage('data'); prewarm(); };
  if (document.readyState === 'complete') stage('load'); else addEventListener('load', function () { stage('load'); }, { once: true });
  var fd = function () { stage('fonts'); };
  try { Promise.race([document.fonts && document.fonts.ready || Promise.resolve(), new Promise(function (r) { setTimeout(r, 700); })]).then(fd, fd); } catch (e) { fd(); }
  raf(tick);

  /* ------------------------------------------------------------- ANALYTICS */
  var lastSig = null, built = false, pendingWeekly = 0, token = 0;

  function range() { var b = document.querySelector('#an2 .an-tabs .on'); return b ? b.dataset.r : '30'; }
  function sig() {
    try {
      var d = A.data, n = 0, h = 0, k, id, log = d.log, i;
      for (k in log) { var l = log[k]; for (id in l) if (l[id]) { n++; h = (h * 31 + k.charCodeAt(9) + k.charCodeAt(6) * 7 + k.charCodeAt(3)) | 0; } }
      var sh = 0; for (i = 0; i < d.study.length; i++) sh += (+d.study[i].hours || 0) * 100 + i + ((d.study[i].to | 0) % 97);
      var xs = 0; for (i = 0; i < d.xph.length; i++) xs += (+d.xph[i].xp || 0);
      var s = d.settings || {};
      return [n, h, d.study.length, Math.round(sh), d.xph.length, Math.round(xs), d.habits.length, d.habits.filter(function (x) { return x.arch; }).length,
        d.player.streak, d.player.txp, s.target, s.acc, s.sec, (typeof SubjectHub !== 'undefined' ? SubjectHub.namesWith(d.study).join(',') : ''), range(), dk()].join('|');
    } catch (e) { return null; }
  }
  function skel(on) {
    var pg = $('page-analytics'); if (!pg) return;
    var s = $('an-skel');
    if (!on) { if (s) { s.classList.add('gone'); setTimeout(function () { if (s.parentNode) s.remove(); }, 260); } return; }
    if (s) return;
    s = document.createElement('div'); s.id = 'an-skel';
    s.innerHTML = '<div class="sk-row"><i></i><i></i><i></i><i></i></div><div class="sk-grid"><i class="w8"></i><i class="w4"></i><i></i><i></i><i></i><i></i></div>';
    pg.insertBefore(s, pg.firstChild);
  }
  function resizeAll() {
    try { var RC = Object.getPrototypeOf(window.Chart), inst = RC && RC.instances; if (inst) Object.keys(inst).forEach(function (k) { var c = inst[k]; try { var cv = c.canvas; if (cv && cv.clientWidth && (Math.abs(cv.clientWidth - c.width) > 1 || Math.abs(cv.clientHeight - c.height) > 1)) c.resize(); } catch (e) {} }); } catch (e) {}
  }
  function whenCharts(t, cb) {
    var t0 = performance.now();
    (function poll() {
      if (t !== token) return;
      var pend = window.__chartsPending ? window.__chartsPending() : 0;
      if ((pend === 0 && performance.now() - t0 > 60) || performance.now() - t0 > 2500) return cb();
      raf(poll);
    })();
  }
  function install() {
    var base = window.renderAnalytics; if (typeof base !== 'function' || base.__sm) return;
    var w = function () {
      var visible = $('page-analytics') && $('page-analytics').classList.contains('on');
      var s = sig();
      if (s && s === lastSig && built && $('an2') && $('an2').firstChild) {   /* nothing changed: instant */
        if (visible) raf(function () { resizeAll(); });
        return;
      }
      lastSig = s;
      var t = ++token;
      var has = $('an2') && $('an2').firstChild;
      if (visible) { if (has) $('an2').classList.add('an-refresh'); else skel(true); }
      var run = function () {
        if (t !== token) return;
        try { base.apply(null, arguments); } catch (e) { console.warn('analytics', e); }
        built = true;
        whenCharts(t, function () { skel(false); var r = $('an2'); if (r) r.classList.remove('an-refresh'); if (visible) resizeAll(); });
      };
      if (visible) raf(run); else run();   /* let the page paint first */
    };
    w.__sm = true; window.renderAnalytics = w;
    var wr = window.renderWeeklyReview;
    if (typeof wr === 'function' && !wr.__sm) {
      var w2 = function () { var id = ++pendingWeekly; idle(function () { if (id === pendingWeekly) { try { wr.call(window); } catch (e) {} } }, 600); };
      w2.__sm = true; window.renderWeeklyReview = w2;
    }
  }
  function prewarm() {
    stage('warm');   /* Analytics now builds on first visit (cached after) instead of stealing time right after launch */
    try { if (typeof A !== 'undefined' && A.data && A.data.player) install(); } catch (e) {}
  }
  /* lighter charts: shorter animation, pixel density capped (3x/4x screens redraw 2-4x more pixels for no visible gain) */
  try { if (window.Chart && Chart.defaults) { Chart.defaults.devicePixelRatio = Math.min(2, window.devicePixelRatio || 1); Chart.defaults.animation.duration = 650; Chart.defaults.animation.easing = 'easeOutCubic'; } } catch (e) {}

  /* ---------------------------------------------------------------- SCROLL */
  /* Scrolling deliberately does not mutate card filters or global interaction styles.
     Keeping paint styles stable prevents flicker and nested-scroll interference. */

  /* install early enough that nav() hits the wrapped version even before prewarm runs */
  var tries = 0; (function early() { if (typeof A !== 'undefined' && A.data) install(); else if (tries++ < 40) setTimeout(early, 100); })();
  /* if the app never calls __releaseBoot (older path) don't hang */
  setTimeout(function () { if (!released) window.__releaseBoot(); }, 3500);
})();
