/* Shadow Lock — ultra-smooth runtime (loads last).
   - nav(): new page starts at the top, and gets an `entering` flag for its entrance animation only.
   - First paint: the page that is open at load also gets the entrance.
   Never blocks; any failure falls back to the original behaviour. */
(function () {
  'use strict';
  var timer = 0;
  function enter(pg) {
    if (!pg) return;
    pg.classList.add('entering');
    clearTimeout(timer);
    timer = setTimeout(function () { pg.classList.remove('entering'); }, 700);
  }
  function install() {
    var base = window.nav;
    if (typeof base !== 'function') return false;
    if (base.__ul) return true;
    var w = function (p) {
      var same = false;
      try { var cur = document.querySelector('.page.on'); same = !!cur && cur.id === 'page-' + p; } catch (e) { }
      var r = base.apply(this, arguments);
      try {
        var pg = document.getElementById('page-' + p);
        if (!same) {
          var c = document.querySelector('.content');
          if (c) c.scrollTop = 0;
          enter(pg);
        }
      } catch (e) { }
      return r;
    };
    w.__ul = true;
    window.nav = w;
    return true;
  }
  var tries = 0;
  (function wait() { if (!install() && tries++ < 60) setTimeout(wait, 100); })();
  addEventListener('load', function () { install(); enter(document.querySelector('.page.on')); });
})();
