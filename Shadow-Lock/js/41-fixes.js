/* Shadow Lock v5.6.4 — small fixes that don't belong to any one module. */
(function () {
  'use strict';
  /* version label always matches the manifest (it said V5.2 forever) */
  try {
    var v = chrome.runtime.getManifest().version;
    var el = document.querySelector('.sb-ver');
    if (el && v) el.textContent = 'ASCENSION PROTOCOL · V' + v;
  } catch (e) {}
})();

/* Enter submits the form you are typing in (Esc already closed modals; Enter did nothing anywhere). */
(function () {
  'use strict';
  var INLINE = { 'sl-top': 'addStudy', 'sl-hrs': 'addStudy', 'qs-top': 'quickLog', 'qs-hrs': 'quickLog' };
  var OK_TYPES = { text: 1, number: 1, email: 1, url: 1, tel: 1, date: 1, time: 1 };
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || e.defaultPrevented) return;
    var t = e.target;
    if (!t || t.tagName !== 'INPUT' || !OK_TYPES[(t.type || 'text').toLowerCase()]) return;
    var fn = INLINE[t.id];
    if (fn && typeof window[fn] === 'function') { e.preventDefault(); window[fn](); return; }
    var m = t.closest('.moverlay.open, .rv-modal');
    if (!m) return;
    var btn = m.querySelector('#rvf-ok, .mf .btn-p');
    if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
  });
})();
