/* Loading screen status text. Runs first (not deferred) so the stages follow the real startup. */
(function () {
  'use strict';
  document.documentElement.classList.add('booting');
  const t = performance.now(), set = (s) => { const e = document.getElementById('bt-stat'); if (e && e.textContent !== s) e.textContent = s; };
  const tips = ['Starting is the hardest part. You already did.', 'Small sessions, every day, beat big sessions once a week.', 'Lock the distractions. Keep the streak.', 'Focus finished while locked earns +50% XP.', 'One clock everywhere: popup, page and every website.'];
  document.addEventListener('DOMContentLoaded', () => {
    const tip = document.getElementById('bt-tip'); if (tip) tip.textContent = tips[Math.floor(Math.random() * tips.length)];
    set('Loading your profile\u2026');
  });
  set('Waking the system\u2026');
  addEventListener('load', () => set('Syncing Focus Lock\u2026'));
  // Flip to "Ready" the moment the app removes the screen.
  const mo = new MutationObserver(() => { const b = document.getElementById('boot'); if (!b || b.classList.contains('out')) { set('Ready'); mo.disconnect(); } });
  document.addEventListener('DOMContentLoaded', () => { const b = document.getElementById('boot'); if (b) mo.observe(b, { attributes: true, attributeFilter: ['class'] }); });
  // Safety net: never trap the user behind the loader.
  setTimeout(() => { const b = document.getElementById('boot'); if (b) { b.classList.add('out'); setTimeout(() => b.remove(), 400); } }, 7000);
  window.__bootT = t;
})();
