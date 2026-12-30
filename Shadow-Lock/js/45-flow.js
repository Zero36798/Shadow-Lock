/* Shadow Lock — Flow layer for the Shadow app: greeting strip, zen mode, shortcuts, tidy sidebar.
   The Flow dock itself lives in flowdock.js (shared with websites). Additive only. */
(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var typing = /^(input|textarea|select)$/i;

  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function go(p) { try { window.nav(p); } catch (e) {} }
  function flow() { return window.ShadowFlow || null; }
  function toast(msg) {
    var t = h('div', 'fl-toast', msg); document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); }, 2600); setTimeout(function () { t.remove(); }, 3100);
  }

  /* ---------- Google sign-in visibility (hidden by default) ---------- */
  function applyGoogle() { document.body.classList.toggle('show-google', localStorage.getItem('sl_show_google') === '1'); }

  /* ---------- zen + help ---------- */
  function toggleZen() { var on = document.body.classList.toggle('fl-zen'); toast(on ? 'Zen mode on. Press Z or Esc to exit.' : 'Zen mode off'); }
  function showHelp() {
    var ov = h('div', 'fl-overlay'), box = h('div', 'fl-pal fl-help'); box.appendChild(h('div', 'fl-pop-t', 'Keyboard shortcuts'));
    [['Ctrl / ⌘ + K', 'Search pages, habits, notes'], ['Ctrl + Shift + F', 'Start flow, or pause / resume'], ['G then D / H / F / S / C / A', 'Dashboard, Habits, Focus, Study, Calendar, Analytics'], ['N', 'Add a habit'], ['Z', 'Zen mode'], ['?', 'This list']].forEach(function (r) {
      var row = h('div', 'fl-help-row'); row.appendChild(h('kbd', null, r[0])); row.appendChild(h('span', null, r[1])); box.appendChild(row);
    });
    ov.appendChild(box); document.body.appendChild(ov); ov.addEventListener('mousedown', function () { ov.remove(); });
    document.addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { ov.remove(); document.removeEventListener('keydown', esc); } });
  }

  /* ---------- dashboard greeting strip ---------- */
  function openSearch() {
    var btn = Array.prototype.slice.call(document.querySelectorAll('.topbar .tbb, .topbar button')).filter(function (x) { return /search/i.test(x.textContent + (x.getAttribute('aria-label') || '')); })[0];
    if (btn) btn.click();
  }
  function studiedToday() { try { return +window.todayS() || 0; } catch (e) { return 0; } }
  function buildStrip() {
    var host = $('#page-dashboard'); if (!host || $('#fl-strip')) return;
    var s = h('div', 'fl-strip'); s.id = 'fl-strip';
    var hr = new Date().getHours(), g = hr < 5 ? 'Late night' : hr < 12 ? 'Good morning' : hr < 18 ? 'Good afternoon' : 'Good evening';
    var l = h('div', 'fl-strip-l'); l.appendChild(h('div', 'fl-strip-t', g)); var sub = h('div', 'fl-strip-s'); sub.id = 'fl-strip-s'; l.appendChild(sub); s.appendChild(l);
    var r = h('div', 'fl-row');
    var a = h('button', 'btn btn-p', 'Start flow'); a.addEventListener('click', function () { if (flow()) flow().openSetup(); }); r.appendChild(a);
    var b = h('button', 'btn', 'Search  Ctrl K'); b.addEventListener('click', openSearch); r.appendChild(b); s.appendChild(r);
    host.insertBefore(s, host.firstChild); paintStrip();
  }
  function paintStrip() {
    var e = $('#fl-strip-s'); if (!e) return; var hrs = studiedToday();
    e.textContent = hrs > 0 ? (Math.round(hrs * 10) / 10) + 'h studied today. Keep the rhythm.' : 'Pick one thing and begin. A single session starts your streak.';
  }

  /* ---------- Settings card ---------- */
  function buildSettings() {
    var host = $('#page-settings'); if (!host || $('#fl-set')) return;
    var c = h('div', 'card fl-set'); c.id = 'fl-set';
    var hd = h('div', 'ch'); hd.appendChild(h('span', 'ct', 'Flow & interface')); c.appendChild(hd);
    var bd = h('div', 'cb');
    var row = h('label', 'fl-setrow'); var cb = h('input'); cb.type = 'checkbox'; cb.checked = localStorage.getItem('sl_show_google') === '1';
    cb.addEventListener('change', function () { try { localStorage.setItem('sl_show_google', cb.checked ? '1' : '0'); } catch (e) {} applyGoogle(); });
    var tx = h('span'); tx.appendChild(h('b', null, 'Show Google sign-in')); tx.appendChild(h('small', null, 'Optional Calendar and Drive sync. Hidden by default; the app works fully without it.'));
    row.appendChild(cb); row.appendChild(tx); bd.appendChild(row);
    var rs = h('button', 'btn', 'Reset Flow position'); rs.type = 'button'; rs.style.marginRight = '8px';
    rs.addEventListener('click', function () { try { chrome.storage.local.remove('flowDockPos'); } catch (e) {} toast('Flow is back at the bottom centre'); });
    bd.appendChild(rs);
    var kb = h('button', 'btn', 'Keyboard shortcuts  (?)'); kb.addEventListener('click', showHelp); bd.appendChild(kb);
    c.appendChild(bd); host.appendChild(c);
  }

  /* ---------- sidebar: overlapping game pages -> one collapsed group ---------- */
  var GAME = ['quests', 'board', 'levels', 'achievements', 'rewards'];
  function tidyNav() {
    var first = $('.sb-scroll .ng'); if (!first || $('#nav-game')) return;
    var d = document.createElement('details'); d.className = 'ng nav-game'; d.id = 'nav-game';
    d.appendChild(h('summary', 'nl', 'Game & rewards'));
    GAME.forEach(function (p) { var b = $('.ni[data-page="' + p + '"]'); if (b) d.appendChild(b); });
    first.parentNode.insertBefore(d, first.nextSibling);
    if ($('.nav-game .ni.on')) d.open = true;
    var _n = window.nav; window.nav = function (p) { var r = _n.apply(this, arguments); if (GAME.indexOf(p) >= 0) d.open = true; return r; };
  }

  /* ---------- keys ---------- */
  var gPending = 0, G = { d: 'dashboard', h: 'habits', f: 'focus', s: 'study', c: 'calendar', a: 'analytics', q: 'quests', b: 'blocking' };
  document.addEventListener('keydown', function (e) {
    var tgt = e.target, isTyping = tgt && (typing.test(tgt.tagName) || tgt.isContentEditable);
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'f') { e.preventDefault(); if (flow()) flow().toggle(); return; }
    if (e.key === 'Escape') { if (document.body.classList.contains('fl-zen')) toggleZen(); return; }
    if (isTyping || e.ctrlKey || e.metaKey || e.altKey) return;
    var k = e.key.toLowerCase();
    if (gPending && Date.now() - gPending < 1200) { gPending = 0; if (G[k]) { e.preventDefault(); go(G[k]); } return; }
    if (k === 'g') { gPending = Date.now(); return; }
    if (k === 'z') toggleZen(); else if (k === 'n') { try { window.openAddHabit(); } catch (x) {} } else if (e.key === '?') showHelp();
  });

  /* ---------- boot ---------- */
  function boot() {
    applyGoogle(); buildStrip(); buildSettings(); tidyNav();
    var _nav = window.nav; if (typeof _nav === 'function') window.nav = function (p) { document.body.setAttribute('data-flow-page', p); return _nav.apply(this, arguments); };
    document.body.setAttribute('data-flow-page', ($('.ni.on') || {}).getAttribute ? $('.ni.on').getAttribute('data-page') : 'dashboard');
    setInterval(paintStrip, 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
