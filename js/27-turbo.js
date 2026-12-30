/* Shadow Lock — scroll helper (v5.6.3).
   Scrolling is now 100% NATIVE (compositor-driven, runs off the main thread).
   The old version hijacked the mouse wheel and moved scrollTop from JavaScript every frame, which kept the
   main thread busy and made scrolling feel heavy. Chrome's own smooth wheel scrolling is already eased.

   What this file still does (all passive, nothing blocks scrolling):
   - Marks the scroller with .scrolling while it moves, so CSS can freeze hover effects (no hover repaint storms).
   - Exposes ShadowScroll.busy() so background timers can skip a re-render instead of hitching mid-scroll. */
(function () {
  'use strict';
  var root = document.documentElement;
  var el = null, idleT = 0, on = false, vibe = false, held = false;

  function scroller() { return el && el.isConnected ? el : (el = document.querySelector('.content')); }

  function onScroll() {
    var n = el; if (!n) return;
    if (!on && !held) {
      on = true;
      n.classList.add('scrolling');
      vibe = root.hasAttribute('data-vibe') && root.getAttribute('data-vibe') !== 'default';
      if (vibe) root.classList.add('is-scrolling');   /* only needed to pause animated vibe backdrops */
    }
    clearTimeout(idleT);
    idleT = setTimeout(done, 120);
  }
  function done() {
    on = false;
    if (el) el.classList.remove('scrolling');
    if (vibe) root.classList.remove('is-scrolling');
  }

  /* never freeze the page while a mouse button is held or a drag is running (drag-reorder, text selection, auto-scroll while dragging) */
  function hold(v) { return function (e) { if (e && e.type === 'pointerdown' && e.pointerType !== 'mouse') return; held = v; if (v && on) done(); }; }
  addEventListener('pointerdown', hold(true), true);
  addEventListener('dragstart', hold(true), true);
  ['pointerup', 'pointercancel', 'dragend', 'drop'].forEach(function (t) { addEventListener(t, hold(false), true); });

  window.ShadowScroll = { busy: function () { return on; } };

  function init() {
    var n = scroller(); if (!n || n.__ssBound) return;
    n.__ssBound = true;
    n.addEventListener('scroll', onScroll, { passive: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  addEventListener('load', init);
})();
