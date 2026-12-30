/* Sound effects for the app: global UI sounds + a Sound card in Settings → Theme. */
(function () {
  'use strict';
  var S = window.ShadowSfx; if (!S) return;
  var $ = function (id) { return document.getElementById(id); };
  var cfg = function () { try { var s = A.data.settings; if (!s.sfx || typeof s.sfx !== 'object') s.sfx = { on: true, vol: 0.5 }; return s.sfx; } catch (e) { return { on: true, vol: 0.5 }; } };
  var vibe = function () { try { return A.data.settings.vibe || 'midnight'; } catch (e) { return 'midnight'; } };
  function sync() { var c = cfg(); S.configure({ on: c.on !== false, vol: c.vol, vibe: vibe() }); }

  /* keep in step with every theme apply */
  var prev = window.applyTheme;
  if (typeof prev === 'function') window.applyTheme = function () { var r = prev.apply(this, arguments); sync(); paintUi(); return r; };

  /* ---- global UI sounds ---- */
  var TAP = '.btn,.tbb,.chip,.sfb,.icb,.fz-btn,.mg-pill,.vibe-card,.an-tabs button,.cd';
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var h = t.closest('.hck');
    if (h) { var row = h.closest('.hr'); S.play(row && row.classList.contains('done') ? 'undo' : 'success'); return; }
    if (t.closest('.ni')) { S.play('nav'); return; }
    if (t.closest('#sfx-test')) return;
    if (t.closest('.tg, .tgl, .switch, input[type=checkbox]')) { S.play('on'); return; }
    if (t.closest(TAP)) S.play('tap');
  }, true);

  function watch() {
    var toasts = $('toasts');
    if (toasts) new MutationObserver(function (ms) {
      ms.forEach(function (m) { m.addedNodes.forEach(function (n) {
        if (!n.classList || !n.classList.contains('toast')) return;
        var d = n.querySelector('.tdot');
        S.play(d && d.classList.contains('red') ? 'error' : d && d.classList.contains('green') ? 'success' : 'toast');
      }); });
    }).observe(toasts, { childList: true });
    var lv = $('lvlup');
    if (lv) new MutationObserver(function () { if (lv.classList.contains('show')) S.play('levelup'); }).observe(lv, { attributes: true, attributeFilter: ['class'] });
    document.querySelectorAll('.moverlay').forEach(function (o) {
      new MutationObserver(function () { S.play(o.classList.contains('open') ? 'modal' : 'tap'); }).observe(o, { attributes: true, attributeFilter: ['class'] });
    });
  }

  /* ---- settings card ---- */
  function build() {
    var g = $('vibe-grid'); if (!g || $('sfx-card')) return;
    var box = document.createElement('div'); box.className = 'fg'; box.id = 'sfx-card';
    box.innerHTML = '<label class="fl">Sound effects</label>' +
      '<div class="sfx-row"><button type="button" class="sfx-tog" id="sfx-tog" role="switch" aria-checked="true" aria-label="Sound effects"><i></i></button>' +
      '<div class="sfx-meta"><b id="sfx-state">On</b><span>Clicks, check-offs, timers and level-ups. Each vibe has its own voice.</span></div></div>' +
      '<div class="sfx-row"><span class="sfx-lbl">Volume</span><input type="range" id="sfx-vol" min="0" max="100" step="1" aria-label="Sound volume"/><span class="sfx-pct" id="sfx-pct">50%</span>' +
      '<button type="button" class="btn btn-s" id="sfx-test">Preview</button></div>';
    g.parentNode.insertBefore(box, g.nextSibling);
    $('sfx-tog').addEventListener('click', function () { var c = cfg(); c.on = c.on === false; sync(); if (c.on) S.play('on'); persist(); paintUi(); });
    $('sfx-vol').addEventListener('input', function (e) { var c = cfg(); c.vol = +e.target.value / 100; sync(); paintUi(); });
    $('sfx-vol').addEventListener('change', function () { S.play('success'); persist(); });
    $('sfx-test').addEventListener('click', function () { S.play('success'); setTimeout(function () { S.play('levelup'); }, 420); });
    paintUi();
  }
  function persist() { try { save(); } catch (e) {} }
  function paintUi() {
    var c = cfg(), on = c.on !== false, tg = $('sfx-tog'); if (!tg) return;
    tg.setAttribute('aria-checked', String(on)); tg.classList.toggle('on', on);
    $('sfx-state').textContent = on ? 'On' : 'Off';
    var v = Math.round((c.vol == null ? .5 : c.vol) * 100); $('sfx-vol').value = v; $('sfx-pct').textContent = v + '%';
    $('sfx-vol').style.setProperty('--p', v + '%'); $('sfx-vol').disabled = !on;
  }

  function init() { sync(); watch(); build(); }
  document.addEventListener('DOMContentLoaded', init);
  addEventListener('load', function () { init(); build(); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-page="settings"]')) setTimeout(build, 30); });
  /* browsers keep audio locked until the first gesture; prime it early so the first real sound is instant */
  addEventListener('pointerdown', function () { S.prime(); }, { once: true, capture: true });
})();
