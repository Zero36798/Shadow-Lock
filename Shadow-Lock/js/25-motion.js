/* Motion layer: sliding nav highlight, button ripples, number count-up. Purely cosmetic, never blocks. */
(function () {
  'use strict';
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  /* ---- sliding pill behind the active nav item ---- */
  var pill, scroller;
  function place(animate) {
    if (!pill || !scroller) return;
    var on = $('.ni.on', scroller); if (!on) return;
    var sr = scroller.getBoundingClientRect(), r = on.getBoundingClientRect();
    if (!r.height) return;
    pill.style.height = r.height + 'px';
    if (!animate) pill.style.transition = 'none';
    pill.style.setProperty('--py', (r.top - sr.top + scroller.scrollTop) + 'px');
    if (!animate) { pill.offsetHeight; pill.style.transition = ''; }
    // Only touch the class when it is missing: re-adding an existing class still fires the
    // observer below, which re-ran place() every frame in an endless loop.
    if (!pill.classList.contains('ready')) pill.classList.add('ready');
  }
  function initPill() {
    scroller = $('.sb-scroll'); if (!scroller || pill) return;
    pill = document.createElement('div'); pill.className = 'nav-pill'; scroller.prepend(pill);
    place(false);
    var queued = false;
    new MutationObserver(function (ml) {
      if (queued || ml.every(function (m) { return m.target === pill; })) return;
      queued = true; requestAnimationFrame(function () { queued = false; place(true); });
    })
      .observe(scroller, { subtree: true, attributes: true, attributeFilter: ['class'] });
    addEventListener('resize', function () { place(false); });
    scroller.addEventListener('scroll', function () { /* pill lives inside the scroller, nothing to do */ }, { passive: true });
    setTimeout(function () { place(false); }, 400); setTimeout(function () { place(false); }, 1400);
  }

  /* ---- ripple on buttons ---- */
  document.addEventListener('pointerdown', function (e) {
    if (reduce) return;
    var b = e.target.closest && e.target.closest('.btn,.tbb,.sfb,.lu-btn'); if (!b) return;
    var r = b.getBoundingClientRect(), d = Math.max(r.width, r.height) * 2, s = document.createElement('span');
    s.className = 'sl-rip'; s.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + (e.clientX - r.left - d / 2) + 'px;top:' + (e.clientY - r.top - d / 2) + 'px';
    b.appendChild(s); setTimeout(function () { s.remove(); }, 700);
  }, { passive: true });

  /* ---- count-up for XP chip ---- */
  var shown = {};
  function tween(el) {
    var txt = el.textContent, m = txt.match(/-?[\d,]+/); if (!m) return;
    var to = parseInt(m[0].replace(/,/g, ''), 10), from = shown[el.id];
    shown[el.id] = to;
    if (reduce || from == null || from === to || Math.abs(to - from) > 5000) return;
    var t0 = performance.now(), dur = 700, pre = txt.slice(0, m.index), post = txt.slice(m.index + m[0].length);
    (function step(t) {
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3), v = Math.round(from + (to - from) * e);
      el.textContent = pre + v.toLocaleString() + post;
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }
  function initCount() {
    ['tb-xp'].forEach(function (id) {
      var el = document.getElementById(id); if (!el) return;
      shown[id] = parseInt((el.textContent.match(/-?[\d,]+/) || ['0'])[0].replace(/,/g, ''), 10);
      var busy = false;
      new MutationObserver(function () { if (busy) return; busy = true; tween(el); setTimeout(function () { busy = false; }, 760); }).observe(el, { childList: true, characterData: true, subtree: true });
    });
  }
  function init() { initPill(); initCount(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  addEventListener('load', init);
})();
