/* Shadow Lock — TourKit. A tiny, dependency-free spotlight + arrow engine shared by the main app and the popup.
   Selector forms for a step's `sel` / `ring`:
     'css'                 first match
     'host >>> inner'      pierce an open shadow root (e.g. the Quest Board and the flow dock)
     '^css' / '^^css'      the parent / grandparent of the first match
     'css::text'           first match whose text contains `text` (case-insensitive) */
(function (root) {
  'use strict';
  if (root.TourKit) return;
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function visible(el) { if (!el) return false; var r = el.getBoundingClientRect(); return r.width > 4 && r.height > 4 && !!(el.offsetParent || getComputedStyle(el).position === 'fixed'); }

  function query(sel) {
    if (!sel) return null;
    var up = 0; while (sel.charAt(0) === '^') { up++; sel = sel.slice(1); }
    var scope = document, parts = sel.split('>>>'), el = null;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i].trim(), txt = null, k = p.indexOf('::');
      if (k > -1) { txt = p.slice(k + 2).toLowerCase(); p = p.slice(0, k).trim(); }
      var list = []; try { list = scope.querySelectorAll(p); } catch (e) { return null; }
      el = null;
      for (var j = 0; j < list.length; j++) { if (txt == null || (list[j].textContent || '').toLowerCase().indexOf(txt) > -1) { el = list[j]; if (visible(el) || i < parts.length - 1) break; } }
      if (!el) return null;
      if (i < parts.length - 1) { scope = el.shadowRoot; if (!scope) return null; }
    }
    while (up-- > 0 && el && el.parentElement) el = el.parentElement;
    return el;
  }
  function waitFor(sel, ms) {
    return new Promise(function (res) {
      var t0 = Date.now(); (function poll() {
        var el = sel ? query(sel) : null; if (!sel || visible(el)) return res(el || null);
        if (Date.now() - t0 > ms) return res(null); setTimeout(poll, 80);
      })();
    });
  }

  function create(o) {
    var steps = o.steps, S = { i: 0, on: false, els: null, ringEl: null, tok: 0, target: null }, evt = [];

    function build() {
      var mask = h('div', 'tr-mask'), hole = h('div', 'tr-hole none'), tip = h('div', 'tr-tip');
      tip.setAttribute('role', 'dialog'); tip.setAttribute('aria-live', 'polite'); tip.setAttribute('aria-label', o.label || 'Guided tour');
      document.body.appendChild(mask); document.body.appendChild(hole); document.body.appendChild(tip);
      S.els = { mask: mask, hole: hole, tip: tip };
      mask.addEventListener('click', function (e) { e.stopPropagation(); });
      tip.addEventListener('click', function (e) {
        var b = e.target.closest('[data-tr]'); if (!b) return; var a = b.getAttribute('data-tr');
        if (a === 'next') step(S.i + 1); else if (a === 'back') step(S.i - 1); else if (a === 'skip') end(false);
        else if (a === 'finish') end(true); else if (a === 'primary') { end(true); try { o.primary && o.primary.run(); } catch (x) {} }
      });
      window.addEventListener('resize', place); window.addEventListener('scroll', place, true);
      document.addEventListener('keydown', onKey, true);
    }
    function onKey(e) {
      if (!S.on) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); }
      else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); step(S.i + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); step(S.i - 1); }
    }
    function clearRing() { if (S.ringEl) { S.ringEl.classList.remove('tr-ring'); S.ringEl = null; } }

    async function step(i) {
      if (i < 0) i = 0; if (i >= steps.length) return end(true);
      var tok = ++S.tok, st = steps[i]; S.i = i; clearRing();
      var moved = false; if (o.before) { try { moved = await o.before(st); } catch (e) {} }
      var el = await waitFor(st.sel, moved ? 1500 : 600); if (tok !== S.tok) return; // wait longer only right after switching pages
      S.target = el;
      if (el) { try { el.scrollIntoView({ block: 'center', inline: 'nearest' }); } catch (e) {} }
      if (st.ring) { var rg = query(st.ring); if (visible(rg)) { rg.classList.add('tr-ring'); S.ringEl = rg; } }
      paint(st, i); await new Promise(function (r) { setTimeout(r, 60); }); if (tok === S.tok) place();
      // pages animate in; keep re-measuring until the layout settles so the spotlight lands exactly
      [140, 300, 520, 800].forEach(function (ms) { setTimeout(function () {
        if (tok !== S.tok || !S.on) return;
        if (st.sel) { var cur = query(st.sel); if (cur && cur !== S.target && visible(cur)) S.target = cur; }
        if (S.target && visible(S.target)) { try { var r0 = S.target.getBoundingClientRect(); if (r0.top < 0 || r0.bottom > innerHeight) S.target.scrollIntoView({ block: 'center' }); } catch (e) {} }
        place();
      }, ms); });
    }

    function paint(st, i) {
      var n = steps.length, dots = '';
      for (var k = 0; k < n; k++) dots += '<i' + (k <= i ? ' class="on"' : '') + '></i>';
      var last = i === n - 1, first = i === 0;
      S.els.tip.innerHTML = '<div class="tr-dots" aria-hidden="true">' + dots + '</div><div class="tr-step">STEP ' + (i + 1) + ' OF ' + n + '</div><h3>' + st.t + '</h3><p>' + st.d + '</p>' +
        '<div class="tr-act">' + (last ? '' : '<button class="tr-btn ghost" data-tr="skip">' + (first ? 'Skip tour' : 'Skip') + '</button>') +
        '<span class="sp"></span>' + (!first ? '<button class="tr-btn" data-tr="back">Back</button>' : '') +
        (last ? '<button class="tr-btn' + (o.primary ? '' : ' pri') + '" data-tr="finish">' + (o.primary ? 'Finish' : 'Done') + '</button>' + (o.primary ? '<button class="tr-btn pri" data-tr="primary">' + o.primary.text + '</button>' : '')
              : '<button class="tr-btn pri" data-tr="next">' + (first ? 'Start' : 'Next') + '</button>') + '</div>';
      var nb = S.els.tip.querySelector('.tr-btn.pri'); if (nb) nb.focus({ preventScroll: true });
    }

    function place() {
      if (!S.on) return; var tip = S.els.tip, hole = S.els.hole, el = S.target;
      var old = tip.querySelector('.tr-arrow'); if (old) old.remove();
      if (!el || !visible(el)) { hole.className = 'tr-hole none'; tip.classList.add('center'); tip.style.left = tip.style.top = ''; return; }
      tip.classList.remove('center'); hole.className = 'tr-hole';
      var r = el.getBoundingClientRect(), pad = 6, vw = window.innerWidth, vh = window.innerHeight;
      var hx = Math.max(0, r.left - pad), hy = Math.max(0, r.top - pad), hw = Math.min(vw - hx, r.width + pad * 2), hh = Math.min(vh - hy, r.height + pad * 2);
      hole.style.left = hx + 'px'; hole.style.top = hy + 'px'; hole.style.width = hw + 'px'; hole.style.height = hh + 'px';
      var tw = tip.offsetWidth, th = tip.offsetHeight, gap = 18, m = 12;
      var space = { right: vw - (hx + hw), left: hx, bottom: vh - (hy + hh), top: hy };
      var order = ['right', 'bottom', 'left', 'top'], pick = null;
      for (var k = 0; k < order.length; k++) { var s = order[k]; if ((s === 'right' || s === 'left') ? space[s] >= tw + gap + m : space[s] >= th + gap + m) { pick = s; break; } }
      if (!pick) { tip.style.left = Math.max(m, Math.min(vw - tw - m, hx + hw / 2 - tw / 2)) + 'px'; tip.style.top = Math.max(m, vh - th - m) + 'px'; return; }
      var x, y, ax = hx + hw / 2, ay = hy + hh / 2;
      if (pick === 'right') { x = hx + hw + gap; y = ay - th / 2; } else if (pick === 'left') { x = hx - gap - tw; y = ay - th / 2; }
      else if (pick === 'bottom') { x = ax - tw / 2; y = hy + hh + gap; } else { x = ax - tw / 2; y = hy - gap - th; }
      x = Math.max(m, Math.min(vw - tw - m, x)); y = Math.max(m, Math.min(vh - th - m, y));
      tip.style.left = x + 'px'; tip.style.top = y + 'px';
      var ar = h('span', 'tr-arrow ' + ({ right: 'left', left: 'right', bottom: 'top', top: 'bottom' })[pick]);
      if (pick === 'right' || pick === 'left') ar.style.top = Math.max(16, Math.min(th - 28, ay - y - 8)) + 'px'; else ar.style.left = Math.max(16, Math.min(tw - 28, ax - x - 8)) + 'px';
      tip.appendChild(ar);
    }

    function start(at) {
      if (S.on) return; S.on = true;
      if (!S.els) build(); else ['mask', 'hole', 'tip'].forEach(function (k) { S.els[k].style.display = ''; });
      document.body.classList.add('tr-on'); step(at || 0);
    }
    function end(finished) {
      S.on = false; S.tok++; clearRing();
      if (S.els) ['mask', 'hole', 'tip'].forEach(function (k) { S.els[k].style.display = 'none'; });
      document.body.classList.remove('tr-on');
      try { o.onEnd && o.onEnd(!!finished); } catch (e) {}
    }
    return { start: start, end: end, isOn: function () { return S.on; }, count: steps.length };
  }
  root.TourKit = { create: create, query: query };
})(window);
