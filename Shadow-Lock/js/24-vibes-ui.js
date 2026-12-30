/* Vibe picker + theme plumbing: one choice restyles app, popup, block page and the on-page stopwatch. */
(function () {
  'use strict';
  var V = window.ShadowVibes; if (!V) return;
  var $ = function (id) { return document.getElementById(id); };
  var curId = function () { try { return (A.data.settings.vibe && V.list[A.data.settings.vibe]) ? A.data.settings.vibe : 'midnight'; } catch (e) { return 'midnight'; } };

  /* wrap the app's applyTheme so every call also applies the vibe */
  var base = window.applyTheme;
  if (typeof base === 'function') {
    window.applyTheme = function () {
      base.apply(this, arguments);
      try {
        var s = A.data.settings, id = curId(), th = { acc: s.acc, sec: s.sec };
        V.apply(id, th);
        /* the Text contrast pickers stay authoritative, so a custom text colour survives a vibe change */
        var rs = document.documentElement.style;
        if (V.HEX.test(s.fc || '')) rs.setProperty('--t1', s.fc);
        if (V.HEX.test(s.fc2 || '')) rs.setProperty('--t2', s.fc2);
        V.remember(id, th); paint();
      } catch (e) { console.warn('vibe', e); }
    };
  }

  function preview(id) {
    var v = V.list[id], c = document.createElement('div');
    c.className = 'vibe-prev';
    c.style.cssText = '--pv-bg:' + v.bg[0] + ';--pv-side:' + v.bg[1] + ';--pv-card:' + v.bg[3] + ';--pv-t:' + v.t[0] + ';--pv-a:' + v.acc + ';--pv-b:' + v.sec;
    c.innerHTML = '<i class="vp-side"></i><i class="vp-l1"></i><i class="vp-l2"></i><i class="vp-card"></i><i class="vp-acc"></i><i class="vp-dot"></i>';
    return c;
  }
  function build() {
    var g = $('vibe-grid'); if (!g || g.dataset.built) return; g.dataset.built = '1';
    V.order.forEach(function (id) {
      var v = V.list[id], b = document.createElement('button');
      b.type = 'button'; b.className = 'vibe-card'; b.dataset.vibe = id;
      b.appendChild(preview(id));
      var n = document.createElement('div'); n.className = 'vibe-name'; n.textContent = v.name;
      var t = document.createElement('div'); t.className = 'vibe-tag'; t.textContent = v.tag;
      b.append(n, t);
      b.addEventListener('click', function () { choose(id); });
      g.appendChild(b);
    });
    paint();
  }
  function paint() {
    var id = curId();
    document.querySelectorAll('.vibe-card').forEach(function (c) { c.classList.toggle('on', c.dataset.vibe === id); });
  }
  function choose(id) {
    if (!V.list[id] || id === curId()) return;
    var run = function () {
      var s = A.data.settings, v = V.list[id];
      s.vibe = id; s.acc = v.acc; s.sec = v.sec; s.fc = v.t[0]; s.fc2 = v.t[1];
      [['fc1', v.t[0]], ['fc2', v.t[1]]].forEach(function (p) { var i = $(p[0]), h = $(p[0] + '-hex'); if (i) i.value = p[1]; if (h) h.textContent = p[1]; });
      var a = $('st-acc'), b = $('st-sec'); if (a) a.value = v.acc; if (b) b.value = v.sec;
      var ah = $('acc-hex'), bh = $('sec-hex'); if (ah) ah.textContent = v.acc; if (bh) bh.textContent = v.sec;
      window.applyTheme(); save();
    };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(run); else run();
    try { window.ShadowSfx && ShadowSfx.configure({ vibe: id }); ShadowSfx.play('vibe'); } catch (e) {}
    try { toast(V.list[id].name + ' vibe', V.list[id].tag, 'blue'); } catch (e) {}
  }
  /* theme.js-less pages mirror the choice; also keep presets working (they only change colours) */
  document.addEventListener('DOMContentLoaded', build);
  addEventListener('load', function () { build(); try { window.applyTheme(); } catch (e) {} });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-page="settings"]')) setTimeout(build, 0); });
})();
