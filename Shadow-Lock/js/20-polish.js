/* Polish glue: lock hero state, theme swatches. No logic of its own — everything reads the real lock state. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  async function paint() {
    try {
      const g = await chrome.storage.local.get('state'), on = !!(g.state && g.state.enabled);
      const hero = $('lock-hero'); if (!hero) return;
      hero.classList.toggle('on', on);
      const t = $('lh-title'); if (t) t.textContent = on ? 'Locked in' : 'Open';
    } catch (e) {}
  }
  try {
    chrome.storage.onChanged.addListener((ch, a) => { if (a === 'local' && ch.state) paint(); });
    addEventListener('load', () => setTimeout(paint, 600));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) paint(); });
    const tg = $('lock-toggle'); if (tg) tg.addEventListener('change', () => setTimeout(paint, 250));
  } catch (e) {}
})();
