/* Shadow Lock — popup tour. Runs once the first time the toolbar popup is opened; the "?" button replays it. */
(function () {
  'use strict';
  var KEY = 'popupTourSeen';
  var STEPS = [
    { t: 'Your toolbar popup', d: 'A small control panel you can open on any tab, without leaving what you are doing. Here is what each part does.' },
    { sel: '#lock-btn', t: 'Lock now', d: 'One tap turns Lock Mode on or off. While it is on, <b>every site is blocked except the ones you allowed</b>. The line under it shows how many sites are allowed.' },
    { sel: '.tiles .tile:nth-child(2)', t: 'Blocked today', d: 'How many times Shadow Lock stopped you from opening a distracting site today.' },
    { sel: '.tiles .tile:nth-child(3)', t: 'Time saved', d: 'An estimate of the time those stops gave back to you.' },
    { sel: '#subject-select', t: 'Pick a subject', d: 'Choose what you are studying before you start. The session is saved under it in your Study Log. Use it to add a new subject too.' },
    { sel: '.timer-ring-wrap', t: 'Focus timer', d: 'The ring fills as you work and shows how close you are to today’s goal.' },
    { sel: '#target-row', t: 'Session length', d: '<b>Free</b> runs until you stop. Or pick 25, 45 or 60 minutes and it ends on its own.' },
    { sel: '.controls-row', t: 'Start, restart, stop', d: 'The big button starts or pauses. Restart saves this run and begins a new one. Stop saves it and resets to 00:00.' },
    { sel: '.header-actions', t: 'Shortcuts at the top', d: 'The arrow opens the full Shadow Lock app. The gear opens blocking settings, where you manage your allowed sites.' },
    { sel: '#open-settings', t: 'All set', d: 'This opens the full app with your plans, habits, missions and analytics. Tap the <b>?</b> at the top any time to replay this tour.' }
  ];
  function store(k, v) { try { var o = {}; o[k] = v; chrome.storage.local.set(o); } catch (e) {} }
  var kit = TourKit.create({
    steps: STEPS, label: 'Popup tour',
    onEnd: function () { store(KEY, true); }
  });
  function addReplay() {
    var box = document.querySelector('.header-actions'); if (!box || document.getElementById('tour-btn')) return;
    var b = document.createElement('button'); b.id = 'tour-btn'; b.type = 'button'; b.className = 'icon-btn'; b.title = 'Replay the popup tour'; b.setAttribute('aria-label', 'Replay the popup tour');
    b.innerHTML = '<span style="font:700 14px system-ui">?</span>'; b.addEventListener('click', function () { kit.start(); });
    box.insertBefore(b, box.firstChild);
  }
  function init() {
    addReplay();
    try {
      chrome.storage.local.get(KEY, function (r) { if (!(r && r[KEY])) setTimeout(function () { kit.start(); }, 1100); });
    } catch (e) { /* storage unavailable: skip the auto-start, replay button still works */ }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
