/* Shadow Lock — Flow dock.
   Idle: a small draggable "Start flow" pill (default: bottom centre).
   Starting a session starts the real Focus timer; on websites the familiar floating timer
   then takes over, and inside the Shadow app the dock itself turns into a timer pill.
   Runs on the Shadow pages and (as a content script) on websites. */
(function () {
  'use strict';
  if (window.top !== window || window.__shadowFlowDock) return;
  if (typeof callOp !== 'function' || typeof blockInfo !== 'function' || typeof getTimer !== 'function') return;
  window.__shadowFlowDock = true;

  var ON_PAGE = location.protocol === 'chrome-extension:' || (typeof IS_EXT_PAGE !== 'undefined' && !!IS_EXT_PAGE) || !!document.getElementById('sidebar');
  var OLD_HOST = 'focus-lock-widget-host', POS_KEY = 'flowDockPos', PREF_KEY = 'flowPrefs';
  var cur = null, subjects = [], prefs = { min: 25, subjectId: null }, pos = null;
  var host, root, dock, pop, tick = null, dragMoved = false;

  function h(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function active(t) { return !!t && (t.running || computeElapsedMs(t) >= 1000); }
  function onFocusPage() { return ON_PAGE && document.body && document.body.getAttribute('data-flow-page') === 'focus'; }
  function openFocusPage() { try { if (ON_PAGE && typeof window.nav === 'function') window.nav('focus'); else chrome.runtime.sendMessage({ type: 'open-shadow', hash: 'focus' }); } catch (e) { /* ignore */ } }

  var CSS = '\
:host{all:initial}\
*{box-sizing:border-box}\
.dock{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);display:flex;align-items:center;gap:8px;padding:6px;border-radius:999px;\
background:rgba(16,20,32,.88);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid rgba(255,255,255,.13);\
box-shadow:0 14px 40px rgba(0,0,0,.45);color:#eef1fb;font:600 13px/1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;user-select:none;touch-action:none;cursor:grab}\
.dock.moved{transform:none;bottom:auto}.dock.drag{cursor:grabbing}.dock[hidden]{display:none}\
button{font:inherit;color:inherit;border:0;cursor:pointer}\
.start{display:flex;align-items:center;gap:9px;padding:10px 18px;border-radius:999px;color:#fff;background:linear-gradient(135deg,#5b8cff,#8b6cff);box-shadow:0 6px 18px rgba(91,140,255,.4)}\
.start:hover{filter:brightness(1.1)}.dot{width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 0 4px rgba(255,255,255,.25)}\
.run{display:flex;align-items:center;gap:10px;padding:0 4px 0 12px}.rdot{width:8px;height:8px;border-radius:50%;background:#7c859c}.rdot.on{background:#3ddc97;box-shadow:0 0 0 4px rgba(61,220,151,.22);animation:p 1.6s infinite}\
@keyframes p{50%{box-shadow:0 0 0 7px rgba(61,220,151,0)}}\
.time{font:700 19px/1 ui-monospace,"SF Mono",Consolas,monospace;letter-spacing:.02em;font-variant-numeric:tabular-nums;min-width:62px}\
.ic{width:32px;height:32px;border-radius:50%;background:rgba(255,255,255,.08);font-size:12px;display:grid;place-items:center}.ic:hover{background:rgba(91,140,255,.35)}\
.pop{position:fixed;width:300px;padding:16px;border-radius:18px;background:#141a2b;border:1px solid rgba(255,255,255,.14);box-shadow:0 24px 70px rgba(0,0,0,.6);color:#eef1fb;\
font:500 13px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;flex-direction:column;gap:12px}\
.pop[hidden]{display:none}.tip{position:fixed;z-index:3;width:264px;padding:14px 16px 12px;border-radius:14px;background:#141a2b;border:1px solid rgba(130,170,255,.45);box-shadow:0 18px 50px rgba(0,0,0,.55);color:#eef1fb;font:500 13px/1.5 system-ui,-apple-system,\"Segoe UI\",Roboto,sans-serif}.tip b{font-weight:700}.tip p{margin:4px 0 10px;opacity:.88}.tip button{padding:7px 14px;border-radius:9px;color:#fff;font-weight:600;font-size:12px;background:linear-gradient(135deg,#5b8cff,#8b6cff)}.tip .ar{position:absolute;width:12px;height:12px;background:#141a2b;border:1px solid rgba(130,170,255,.45);transform:rotate(45deg)}.tip .ar.dn{bottom:-7px;border-top:0;border-left:0}.tip .ar.up{top:-7px;border-bottom:0;border-right:0}\
.top{display:flex;align-items:center;justify-content:space-between}.top b{font-size:15px}\
.chips{display:flex;gap:6px;flex-wrap:wrap}.chip{padding:8px 13px;border-radius:999px;background:rgba(255,255,255,.07);color:#aab3cb;font-weight:600;font-size:12px}\
.chip.on{background:rgba(91,140,255,.28);color:#fff;box-shadow:inset 0 0 0 1px rgba(91,140,255,.7)}\
.lbl{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#7c859c}\
.go{padding:12px;border-radius:12px;color:#fff;background:linear-gradient(135deg,#5b8cff,#8b6cff);font-weight:700;font-size:14px}.go:disabled{opacity:.6}\
.err{color:#ff8a8a;font-size:12px}';

  function build() {
    host = document.createElement('div'); host.id = 'shadow-flow-dock-host'; host.style.cssText = 'all:initial;position:fixed;left:0;top:0;width:0;height:0;z-index:2147483646';
    root = host.attachShadow({ mode: 'open' }); var st = document.createElement('style'); st.textContent = CSS; root.appendChild(st);
    dock = h('div', 'dock'); dock.hidden = true; pop = h('div', 'pop'); pop.hidden = true; root.appendChild(dock); root.appendChild(pop);
    (document.body || document.documentElement).appendChild(host);
    enableDrag(); document.addEventListener('mousedown', function (e) { if (!pop.hidden && !e.composedPath().some(function (n) { return n === pop || n === dock; })) closePop(); }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !pop.hidden) closePop(); }, true);
    window.addEventListener('resize', place);
  }

  /* ---------- position (draggable; default bottom centre) ---------- */
  function place() {
    if (!dock) return;
    if (!pos) { dock.classList.remove('moved'); dock.style.left = dock.style.top = ''; return; }
    var r = dock.getBoundingClientRect(), w = r.width || 160, hgt = r.height || 48, vw = innerWidth, vh = innerHeight;
    var x = Math.min(Math.max(8, pos.fx * vw - w / 2), Math.max(8, vw - w - 8)), y = Math.min(Math.max(8, pos.fy * vh - hgt / 2), Math.max(8, vh - hgt - 8));
    dock.classList.add('moved'); dock.style.left = x + 'px'; dock.style.top = y + 'px';
  }
  function enableDrag() {
    var sx, sy, ox, oy, down = false;
    function move(e) {
      if (!down) return; var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!dragMoved && Math.hypot(dx, dy) < 5) return;
      var r = dock.getBoundingClientRect(), x = Math.min(Math.max(8, ox + dx), Math.max(8, innerWidth - r.width - 8)), y = Math.min(Math.max(8, oy + dy), Math.max(8, innerHeight - r.height - 8));
      if (!dragMoved) { dragMoved = true; closePop(); dock.style.left = ox + 'px'; dock.style.top = oy + 'px'; dock.classList.add('drag', 'moved'); }
      dock.style.left = x + 'px'; dock.style.top = y + 'px'; pos = { fx: (x + r.width / 2) / innerWidth, fy: (y + r.height / 2) / innerHeight };
      e.preventDefault();
    }
    function up() {
      if (!down) return; down = false; dock.classList.remove('drag');
      window.removeEventListener('pointermove', move, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true);
      if (dragMoved) { try { var o = {}; o[POS_KEY] = pos; chrome.storage.local.set(o); } catch (e) { /* ignore */ } setTimeout(function () { dragMoved = false; }, 0); }
    }
    dock.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return; down = true; dragMoved = false; sx = e.clientX; sy = e.clientY; var r = dock.getBoundingClientRect(); ox = r.left; oy = r.top;
      window.addEventListener('pointermove', move, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
    });
    dock.addEventListener('click', function (e) { if (dragMoved) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* ---------- render ---------- */
  function visibleMode() {
    if (onFocusPage()) return 'none';
    if (active(cur)) return ON_PAGE ? 'run' : 'none'; // on websites the familiar floating timer takes over
    return 'idle';
  }
  function paint() {
    var m = visibleMode(); dock.hidden = m === 'none';
    if (m === 'none') { closePop(); stopTick(); return; }
    if (dock.getAttribute('data-m') !== m) { dock.setAttribute('data-m', m); dock.textContent = ''; closePop(); (m === 'idle' ? buildIdle : buildRun)(); }
    if (m === 'run') { paintRun(); startTick(); } else stopTick();
    place();
    if (m === 'idle') maybeTip();
  }

  /* first time the dock appears on a website: point at it once, explain it, never again */
  var TIP_KEY = 'flowTipSeen', tipEl = null, tipAsked = false;
  function dismissTip(remember) { if (tipEl) { tipEl.remove(); tipEl = null; } if (remember) { try { var o = {}; o[TIP_KEY] = true; chrome.storage.local.set(o); } catch (e) { /* ignore */ } } }
  function maybeTip() {
    if (ON_PAGE || tipEl || tipAsked) return; tipAsked = true;
    try {
      chrome.storage.local.get(TIP_KEY, function (r) {
        if (r && r[TIP_KEY]) return;
        setTimeout(function () {
          if (!dock || dock.hidden || tipEl) return;
          tipEl = h('div', 'tip'); tipEl.setAttribute('role', 'dialog');
          var b = h('b', null, 'This is your Flow dock'), p = h('p', null, 'Press Start flow to begin a focus session without leaving this site. Drag the dock anywhere. You will only see this note once.');
          var ok = h('button', null, 'Got it'); ok.type = 'button'; ok.addEventListener('click', function (e) { e.stopPropagation(); dismissTip(true); });
          var ar = h('span', 'ar dn'); tipEl.appendChild(b); tipEl.appendChild(p); tipEl.appendChild(ok); tipEl.appendChild(ar); root.appendChild(tipEl);
          var d = dock.getBoundingClientRect(), tw = tipEl.offsetWidth, th = tipEl.offsetHeight, vw = window.innerWidth;
          var left = Math.max(8, Math.min(vw - tw - 8, d.left + d.width / 2 - tw / 2)), above = d.top - th - 16 >= 8;
          tipEl.style.left = left + 'px'; tipEl.style.top = (above ? d.top - th - 16 : d.bottom + 16) + 'px';
          ar.className = 'ar ' + (above ? 'dn' : 'up'); ar.style.left = Math.max(12, Math.min(tw - 24, d.left + d.width / 2 - left - 6)) + 'px';
          dock.addEventListener('pointerdown', function () { dismissTip(true); }, { once: true });
          setTimeout(function () { dismissTip(false); }, 20000);
        }, 1200);
      });
    } catch (e) { /* ignore */ }
  }
  function buildIdle() {
    var b = h('button', 'start'); b.type = 'button'; b.appendChild(h('span', 'dot')); b.appendChild(h('span', null, 'Start flow')); b.title = 'Start a focus session · drag to move';
    b.addEventListener('click', function () { togglePop(); }); dock.appendChild(b);
  }
  var timeEl, dotEl, playEl;
  function buildRun() {
    var r = h('div', 'run'); dotEl = h('span', 'rdot'); timeEl = h('span', 'time', '00:00'); r.appendChild(dotEl); r.appendChild(timeEl); dock.appendChild(r);
    playEl = h('button', 'ic'); playEl.type = 'button'; playEl.addEventListener('click', function () { callOp(cur && cur.running ? 'pauseTimer' : 'startTimer', cur && cur.running ? undefined : (cur && cur.subjectId)).then(refresh).catch(function () {}); }); dock.appendChild(playEl);
    var stop = h('button', 'ic', '\u25A0'); stop.type = 'button'; stop.title = 'Stop and save'; stop.addEventListener('click', function () { callOp('stopTimer').then(refresh).catch(function () {}); }); dock.appendChild(stop);
    var open = h('button', 'ic', '\u2197'); open.type = 'button'; open.title = 'Open Focus Timer'; open.addEventListener('click', openFocusPage); dock.appendChild(open);
  }
  function paintRun() {
    if (!cur || !timeEl) return; var bi = blockInfo(cur);
    timeEl.textContent = bi.idle ? formatHMS(bi.elapsed) : bi.clock; dotEl.classList.toggle('on', !!cur.running);
    playEl.textContent = cur.running ? '\u275A\u275A' : '\u25B6'; playEl.title = cur.running ? 'Pause' : 'Resume';
  }
  function startTick() { if (!tick) tick = setInterval(function () { if (cur && !dock.hidden) paintRun(); }, 500); }
  function stopTick() { if (tick) { clearInterval(tick); tick = null; } }

  /* ---------- start popover ---------- */
  function togglePop() { if (pop.hidden) openPop(); else closePop(); }
  function closePop() { if (pop) pop.hidden = true; }
  function openPop() {
    pop.textContent = ''; var min = prefs.min || 25, sub = prefs.subjectId;
    var top = h('div', 'top'); top.appendChild(h('b', null, 'Start flow')); var x = h('button', 'ic', '\u2715'); x.type = 'button'; x.title = 'Close (Esc)'; x.addEventListener('click', closePop); top.appendChild(x); pop.appendChild(top);
    pop.appendChild(h('div', 'lbl', 'Length')); var cs = h('div', 'chips');
    [15, 25, 50, 90].forEach(function (m) { var c = h('button', 'chip' + (m === min ? ' on' : ''), m + ' min'); c.type = 'button'; c.addEventListener('click', function () { min = m; cs.querySelectorAll('.chip').forEach(function (n) { n.classList.toggle('on', n === c); }); }); cs.appendChild(c); });
    pop.appendChild(cs);
    var list = subjects.filter(function (s) { return s && s.id && !s.archived; }).slice(0, 6);
    if (list.length) {
      if (!list.some(function (s) { return s.id === sub; })) sub = (cur && list.some(function (s) { return s.id === cur.subjectId; })) ? cur.subjectId : list[0].id;
      pop.appendChild(h('div', 'lbl', 'Subject')); var ss = h('div', 'chips');
      list.forEach(function (s) { var c = h('button', 'chip' + (s.id === sub ? ' on' : ''), s.name || 'Subject'); c.type = 'button'; c.addEventListener('click', function () { sub = s.id; ss.querySelectorAll('.chip').forEach(function (n) { n.classList.toggle('on', n === c); }); }); ss.appendChild(c); });
      pop.appendChild(ss);
    }
    var err = h('div', 'err'); var go = h('button', 'go', 'Begin'); go.type = 'button';
    go.addEventListener('click', function () {
      go.disabled = true; err.textContent = '';
      callOp('startTimer', sub || undefined, { mode: 'focus', targetMs: min * 60000, taskId: null }).then(function () {
        prefs = { min: min, subjectId: sub || null }; try { var o = {}; o[PREF_KEY] = prefs; chrome.storage.local.set(o); } catch (e) { /* ignore */ }
        closePop(); refresh();
      }).catch(function (e) { go.disabled = false; err.textContent = 'Could not start: ' + (e && e.message || e); });
    });
    pop.appendChild(go); pop.appendChild(err); pop.hidden = false;
    var r = dock.getBoundingClientRect(), w = 300, left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), innerWidth - w - 8);
    pop.style.left = left + 'px';
    if (r.top > innerHeight / 2) { pop.style.top = 'auto'; pop.style.bottom = (innerHeight - r.top + 10) + 'px'; } else { pop.style.bottom = 'auto'; pop.style.top = (r.bottom + 10) + 'px'; }
  }

  /* ---------- state ---------- */
  function refresh() { return getTimer().then(function (t) { cur = t; paint(); }).catch(function () {}); }
  function loadSubjects() { return getSubjects().then(function (l) { subjects = l; }).catch(function () {}); }
  function init() {
    var go = function () {
      build();
      chrome.storage.local.get([POS_KEY, PREF_KEY], function (r) { if (r && r[POS_KEY]) pos = r[POS_KEY]; if (r && r[PREF_KEY]) prefs = Object.assign(prefs, r[PREF_KEY]); loadSubjects().then(refresh); });
      chrome.storage.onChanged.addListener(function (ch, area) {
        if (area !== 'local') return;
        if (ch.timer) { cur = Object.assign({}, cur || {}, ch.timer.newValue || {}); refresh(); }
        if (ch.subjects) loadSubjects();
        if (ch[POS_KEY] && !dragMoved) { pos = ch[POS_KEY].newValue || null; place(); }
      });
      if (ON_PAGE) new MutationObserver(paint).observe(document.body, { attributes: true, attributeFilter: ['data-flow-page'] });
      document.addEventListener('visibilitychange', function () { if (!document.hidden) refresh(); });
    };
    if (ON_PAGE) { go(); return; }
    // on websites: respect the "floating timer" setting
    getTimerSettings().then(function (s) { if (s && s.widgetEnabled) go(); }).catch(function () {});
  }
  window.ShadowFlow = {
    openSetup: function () { if (!dock) return; if (visibleMode() === 'idle') openPop(); },
    toggle: function () { if (active(cur)) callOp(cur.running ? 'pauseTimer' : 'startTimer', cur.running ? undefined : cur.subjectId).then(refresh).catch(function () {}); else this.openSetup(); },
    isActive: function () { return active(cur); }
  };
  if (document.body) init(); else document.addEventListener('DOMContentLoaded', init);
})();
