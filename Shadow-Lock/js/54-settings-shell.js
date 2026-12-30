/* Shadow Lock — Settings popup. Clicking Settings opens a dialog over the current page:
   a searchable, two-level list on the left (groups with sub-pages), the selected page on the right with a breadcrumb, title and description,
   every setting as an icon + title + description + control row, a "Changed" counter and a status bar.
   The existing sections are re-homed inside it, so every control keeps working. */
(function () {
  'use strict';
  var KEY = 'ssPage', IDLE = 'Changes are saved on this device as you make them.';
  var S = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var IC = {
    profile: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/>',
    appearance: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" opacity=".45"/>',
    study: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/>',
    flow: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    notify: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21a2 2 0 0 0 4 0"/>',
    backup: '<path d="M7 18a4 4 0 0 1-.6-7.95A6 6 0 0 1 18 11.5 3.3 3.3 0 0 1 17.5 18z"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    drop: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
    blur: '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8" stroke-dasharray="2 3"/>',
    gauge: '<path d="M4 17a8 8 0 1 1 16 0"/><path d="M12 17l4-5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/>',
    down: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>',
    palette: '<path d="M12 3a9 9 0 1 0 0 18c1.6 0 2-1 1.5-2s0-2 1.5-2h2a3 3 0 0 0 3-3c0-5-4.5-11-8-11z"/><circle cx="8" cy="11" r="1"/><circle cx="12" cy="7.5" r="1"/>',
    text: '<path d="M4 19L10 5l6 14M6.5 14.5h7M17 19l2.5-7 2.5 7M18 17h3"/>',
    gen: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/>'
  };
  var svg = function (k) { return S + (IC[k] || IC.gen) + '</svg>'; };
  var ROWICON = [[/font|text size|scale/i, 'text'], [/opacity|transparen/i, 'drop'], [/blur/i, 'blur'], [/target|goal/i, 'study'], [/difficulty|penalt|xp|reward/i, 'gauge'], [/remind|notif|nudge|prompt/i, 'notify'], [/background|image|picture|banner|avatar|photo/i, 'image'], [/export|import|restore|download|upload|save|backup/i, 'down'], [/contrast|colou?r|theme|vibe/i, 'palette'], [/integrity|safety|care|diagnos/i, 'shield']];

  var CATS = [
    { id: 'profile', t: 'Profile', i: 'profile', pages: ['profile'] },
    { id: 'appearance', t: 'Appearance', i: 'appearance', pages: ['theme', 'display', 'contrast', 'performance'] },
    { id: 'study', t: 'Study & goals', i: 'study', pages: ['goals', 'accountability'] },
    { id: 'flow', t: 'Flow & interface', i: 'flow', pages: ['flow'] },
    { id: 'notify', t: 'Notifications', i: 'notify', pages: ['reminders'] },
    { id: 'backup', t: 'Backup & data', i: 'backup', pages: ['savefile', 'notion', 'safety'] }
  ];
  var PAGES = {
    profile: { t: 'Profile', d: 'Your name, avatar and banner', r: [/^Profile/] },
    theme: { t: 'Theme', d: 'Choose the look of Shadow Lock: theme, colours and background', r: [/^Theme/] },
    display: { t: 'Display & glass', d: 'Text size, and how see-through the sidebar and cards are', r: [/^Appearance/] },
    contrast: { t: 'Text contrast', d: 'Make text easier to read', r: [/^Text Contrast/] },
    performance: { t: 'Performance', d: 'Lighter effects for slower computers', r: [/^Performance/] },
    goals: { t: 'Goals & difficulty', d: 'Your daily study target and how strict the XP system is', r: [/^Study System/] },
    accountability: { t: 'Accountability', d: 'Optional consequences for missed days', r: [/^Daily Accountability/] },
    flow: { t: 'Flow & interface', d: 'The flow dock and interface behaviour', r: [/^Flow & interface/] },
    reminders: { t: 'Reminders', d: 'Reminders for habits and your daily study goal', r: [/^Reminders/] },
    savefile: { t: 'Backup file', d: 'Export or import everything as one file', r: [/^Unified System Save/] },
    notion: { t: 'Notion backup', d: 'Keep a safe copy of your data in your own Notion', r: [/^Notion backup/] },
    safety: { t: 'Data & safety', d: 'Integrity checks, export, import and reset', r: [/^System Care/, /^Data/, /^Diagnostics/] }
  };
  var host, modal, wrap, nav, pane, body, title, crumb, sub, pill, status, search, active = 'theme', query = '', busy = false, origNav = null, expanded = {};
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function isOpen() { return !!(modal && modal.classList.contains('open')); }
  function catOfPage(pid) { return CATS.filter(function (c) { return c.pages.indexOf(pid) > -1; })[0]; }
  function pageOf(el) { var t = (el.textContent || '').trim().slice(0, 40), ids = Object.keys(PAGES); for (var i = 0; i < ids.length; i++) for (var j = 0; j < PAGES[ids[i]].r.length; j++) if (PAGES[ids[i]].r[j].test(t)) return { id: ids[i], o: j }; return { id: 'safety', o: 9 }; }
  function chev() { return '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>'; }

  function build() {
    if (modal) return true;
    host = document.getElementById('page-settings');
    var grid = host && host.querySelector('.settings-columns'); if (!grid) return false;
    modal = h('div', 'ss-modal'); modal.id = 'ss-modal'; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', 'Settings');
    var dlg = h('div', 'ss-dialog'); wrap = h('div', 'ss-wrap'); nav = h('aside', 'ss-nav'); nav.appendChild(h('div', 'ss-navtitle', 'Settings'));
    var sw = h('div', 'ss-search'); search = h('input'); search.type = 'search'; search.placeholder = 'Search settings'; search.setAttribute('aria-label', 'Search settings');
    sw.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>'; sw.appendChild(search); nav.appendChild(sw);
    var list = h('div', 'ss-list'); nav.appendChild(list); nav.list = list;
    pane = h('section', 'ss-pane'); var head = h('header', 'ss-head'); crumb = h('div', 'ss-crumb'); var row = h('div', 'ss-titlerow'); title = h('h2'); pill = h('span', 'ss-pill'); row.appendChild(title); row.appendChild(pill);
    sub = h('p'); head.appendChild(crumb); head.appendChild(row); head.appendChild(sub);
    body = h('div', 'ss-body'); pane.appendChild(head); pane.appendChild(body);
    wrap.appendChild(nav); wrap.appendChild(pane); dlg.appendChild(wrap);
    status = h('div', 'ss-status'); status.innerHTML = '<span class="ss-sic">' + svg('shield') + '</span><span class="ss-stext" role="status">' + IDLE + '</span><span class="ss-sact"></span>'; dlg.appendChild(status);
    var x = h('button', 'ss-close'); x.type = 'button'; x.setAttribute('aria-label', 'Close settings'); x.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    x.addEventListener('click', close); dlg.appendChild(x); modal.appendChild(dlg); document.body.appendChild(modal);

    [].slice.call(grid.querySelectorAll('.settings-column > *')).forEach(place); grid.classList.add('ss-hide');
    [].slice.call(host.children).forEach(function (el) { if (el !== grid) adopt(el); });
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat],[data-page]'); if (!b) return; search.value = ''; query = '';
      if (b.dataset.page) { show(b.dataset.page); return; }
      var c = CATS.filter(function (k) { return k.id === b.dataset.cat; })[0]; if (!c) return;
      if (c.pages.length === 1) { show(c.pages[0]); return; }
      var inCat = c.pages.indexOf(active) > -1;
      if (inCat) { expanded[c.id] = expanded[c.id] === false; renderNav(); } else { expanded[c.id] = true; show(c.pages[0]); }
    });
    search.addEventListener('input', function () { query = search.value.trim().toLowerCase(); render(); });
    search.addEventListener('keydown', function (e) { if (e.key === 'Escape' && search.value) { e.stopPropagation(); search.value = ''; query = ''; render(); } });
    modal.addEventListener('mousedown', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && isOpen() && !document.body.classList.contains('tr-on')) { e.preventDefault(); close(); } });
    pane.addEventListener('input', function (e) { if (AUTO[e.target.id]) pending = true; if (e.target.type === 'range') fill(e.target); });
    pane.addEventListener('change', function (e) { if (AUTO[e.target.id]) { pending = true; flush(); } });
    document.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === ',') { e.preventDefault(); if (isOpen()) close(); else open(); }
      else if (e.key.toLowerCase() === 's' && isOpen()) { e.preventDefault(); flush(); note('Saved ✓'); }
    });
    window.addEventListener('pagehide', flush);
    var t = null; pane.addEventListener('input', function () { clearTimeout(t); t = setTimeout(count, 300); }, true); pane.addEventListener('change', function () { clearTimeout(t); t = setTimeout(count, 300); }, true);
    try { var saved = localStorage.getItem(KEY); if (saved && PAGES[saved]) active = saved; } catch (e) {}
    var sweep = function () { [].slice.call(grid.querySelectorAll('.settings-column > *')).forEach(place); [].slice.call(host.children).forEach(function (el) { if (el !== grid) adopt(el); }); render(); };
    new MutationObserver(function () { if (busy) return; busy = true; setTimeout(function () { busy = false; sweep(); }, 30); }).observe(host, { childList: true, subtree: true });
    setTimeout(sweep, 800); setTimeout(sweep, 2500);
    render(); return true;
  }
  function place(el) {
    if (el.nodeType !== 1) return;
    var p = pageOf(el); el.setAttribute('data-ss-page', p.id); el.setAttribute('data-ss-o', p.o);
    var next = [].slice.call(body.children).filter(function (x) { return x !== el && x.getAttribute('data-ss-page') === p.id && +x.getAttribute('data-ss-o') > p.o; })[0];
    body.insertBefore(el, next || null); el.removeAttribute('data-ss-dec');
  }
  function adopt(el) {
    if (el.nodeType !== 1 || el.classList.contains('sth') || el.classList.contains('settings-columns')) return;
    if (/save settings/i.test((el.textContent || '').trim().slice(0, 30)) && el.querySelector('button')) { var act = status.querySelector('.ss-sact'); act.innerHTML = ''; act.hidden = true; el.classList.add('ss-savebar'); act.appendChild(el); return; }
    if (el.id || el.classList.contains('card') || el.classList.contains('ssec')) { var old = el.id ? body.querySelector('#' + el.id) : null; if (old && old !== el) old.remove(); place(el); }
  }
  /* turn each field of a section into an icon + title + description + control row */
  function decorate(sec) {
    var rows = [].slice.call(sec.querySelectorAll(':scope > .fg, :scope > .ap-switch-row'));
    if (rows.length) sec.classList.add('ss-rows');
    rows.forEach(function (r) {
      var ctl = [].filter.call(r.children, function (c) { return !c.matches('.ss-ri,.fl,.fhint,.mg-note,small,input[type=file],input[type=hidden]'); });
      r.classList.toggle('ss-wide', !r.classList.contains('ap-switch-row') && (ctl.length > 1 || !!r.querySelector('.vibe-grid,.presets')));
      if (r.querySelector(':scope > .ss-ri')) return;
      var lab = (r.querySelector('.fl,b') || {}).textContent || '', k = 'gen';
      for (var i = 0; i < ROWICON.length; i++) if (ROWICON[i][0].test(lab)) { k = ROWICON[i][1]; break; }
      var ic = h('span', 'ss-ri'); ic.innerHTML = svg(k); r.insertBefore(ic, r.firstChild); r.classList.add('ss-row');
    });
    [].forEach.call(sec.querySelectorAll('input[type=range]'), fill);
  }
  function fill(i) { var mn = +i.min || 0, mx = i.max === '' ? 100 : +i.max; i.style.setProperty('--p', Math.max(0, Math.min(100, (+i.value - mn) / ((mx - mn) || 1) * 100)) + '%'); }
  /* name, target and multiplier used to wait for a Save button: save them as soon as they change */
  var AUTO = { 'st-name': 1, 'st-target': 1, 'st-mult': 1 }, pending = false, noteT = null;
  function note(msg) {
    var el = status.querySelector('.ss-stext'); clearTimeout(noteT); el.textContent = msg;
    noteT = setTimeout(function () { el.textContent = IDLE; }, 2600);
  }
  function flush() {
    if (!pending) return; pending = false;
    var t = document.getElementById('st-target'), bad = t && !(parseFloat(t.value) >= 1);
    if (bad) t.value = A.data.settings.target || 2;
    try { window.saveSettings(); note(bad ? 'Study target must be at least 1 hour. Kept the previous value.' : 'Saved ✓'); } catch (e) { note('Could not save: ' + e.message); }
    count();
  }
  /* search: within a field section, show only the fields that match */
  function filterSection(s, toks) {
    var pid = s.getAttribute('data-ss-page'), c = catOfPage(pid), pg = PAGES[pid] || {};
    var head = [pg.t, pg.d, c && c.t, (s.querySelector('.stitle,.ct') || {}).textContent].join(' ').toLowerCase();
    var has = function (text) { return toks.every(function (k) { return text.indexOf(k) > -1; }); };
    var rows = [].slice.call(s.querySelectorAll(':scope > .fg, :scope > .ap-switch-row')), whole = has(head), hits = 0;
    rows.forEach(function (r) { var m = whole || has((head + ' ' + r.textContent).toLowerCase()); r.classList.toggle('ss-hide', !m); if (m) hits++; });
    return whole || hits > 0 || (!rows.length && has((head + ' ' + s.textContent).toLowerCase()));
  }
  function renderNav() {
    var L = document.createElement('div'), ap = catOfPage(active), q = !!query;
    CATS.forEach(function (c) {
      var multi = c.pages.length > 1, open = multi && !q && (expanded[c.id] || (ap && ap.id === c.id && expanded[c.id] !== false)), isActiveCat = !q && ap && ap.id === c.id;
      var b = h('button', 'ss-item' + (isActiveCat && !multi ? ' on' : '') + (isActiveCat && multi ? ' cat-on' : '')); b.type = 'button'; b.dataset.cat = c.id;
      var ic = h('span', 'ss-ic'); ic.innerHTML = svg(c.i); b.appendChild(ic); b.appendChild(h('span', 'ss-lb', c.t));
      var n = q ? c.pages.reduce(function (a, p) { return a + [].slice.call(body.children).filter(function (s) { return s.getAttribute('data-ss-page') === p && !s.classList.contains('ss-hide'); }).length; }, 0) : 0;
      if (q) { b.appendChild(h('span', 'ss-n', n ? String(n) : '')); if (!n) b.classList.add('dim'); }
      if (multi) { var cv = h('span', 'ss-chev' + (open ? ' open' : '')); cv.innerHTML = chev(); b.appendChild(cv); }
      L.appendChild(b);
      if (open) c.pages.forEach(function (pid) { var s = h('button', 'ss-sub' + (pid === active ? ' on' : '')); s.type = 'button'; s.dataset.page = pid; s.textContent = PAGES[pid].t; L.appendChild(s); });
    });
    /* replace the buttons only when something changed, so a click in progress is never lost */
    if (nav.list.innerHTML !== L.innerHTML) nav.list.replaceChildren.apply(nav.list, [].slice.call(L.childNodes));
  }
  function render() {
    if (!modal) return;
    var secs = [].slice.call(body.children), ap = catOfPage(active);
    if (query) {
      var toks = query.split(/\s+/).filter(Boolean), shown = 0;
      secs.forEach(function (s) { decorate(s); var m = filterSection(s, toks); s.classList.toggle('ss-hide', !m); if (m) shown++; });
      crumb.textContent = ''; title.textContent = 'Search results';
      sub.textContent = shown ? shown + (shown === 1 ? ' section matches “' : ' sections match “') + search.value.trim() + '”' : 'Nothing matches “' + search.value.trim() + '”. Try a shorter word.';
      body.classList.add('ss-searching');
    } else {
      var pg = PAGES[active] || PAGES.theme;
      secs.forEach(function (s) { [].forEach.call(s.querySelectorAll(':scope > .ss-hide'), function (r) { r.classList.remove('ss-hide'); }); var on = s.getAttribute('data-ss-page') === active; s.classList.toggle('ss-hide', !on); if (on) decorate(s); });
      crumb.innerHTML = ap && ap.pages.length > 1 ? '<span>' + ap.t + '</span><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6l6 6-6 6"/></svg>' : '';
      title.textContent = pg.t; sub.textContent = pg.d; body.classList.remove('ss-searching');
    }
    renderNav(); count();
  }
  function count() {
    var n = 0;
    try {
      var cur = (A.data && A.data.settings) || {}, base = (typeof fresh === 'function' ? fresh().settings : {}) || {}, keys = Object.keys(base).concat(['vibe', 'goalRem']);
      keys.forEach(function (k) { var d = k === 'vibe' ? 'midnight' : base[k]; if (cur[k] !== undefined && JSON.stringify(cur[k]) !== JSON.stringify(d)) n++; });
    } catch (e) {}
    pill.textContent = n ? n + (n === 1 ? ' setting' : ' settings') + ' changed from default' : ''; pill.style.display = n ? '' : 'none';
  }
  function show(pid) {
    if (!PAGES[pid]) { var c = CATS.filter(function (k) { return k.id === pid; })[0]; if (!c) return; pid = c.pages[0]; }
    active = pid; query = ''; if (search) search.value = ''; var c2 = catOfPage(pid); if (c2) expanded[c2.id] = true;
    try { localStorage.setItem(KEY, pid); } catch (e) {} render(); if (pane) pane.scrollTop = 0;
  }
  function open(page) {
    if (!build()) return false;
    try { document.dispatchEvent(new CustomEvent('shadow:settings-open')); } catch (e) {}
    if (!isOpen()) { try { window.loadSettings(); } catch (e) {} }
    if (page) show(page); else render();
    modal.classList.add('open'); document.documentElement.classList.add('ss-lock');
    setTimeout(function () { try { search.focus({ preventScroll: true }); } catch (e) {} }, 60); return true;
  }
  function close() { if (!modal) return; flush(); modal.classList.remove('open'); document.documentElement.classList.remove('ss-lock'); }
  function hook() {
    var cur = window.nav; if (typeof cur !== 'function' || cur.__ss) return; origNav = cur;
    window.nav = function (p) { if (p === 'settings') { if (open()) return; } else if (isOpen()) close(); return origNav.apply(this, arguments); };
    window.nav.__ss = true;
  }
  function boot() { if (!build()) return setTimeout(boot, 400); hook(); }
  window.ShadowSettings = { open: function (c) { return open(c); }, close: close, isOpen: isOpen };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 500); }); else setTimeout(boot, 500);
})();
