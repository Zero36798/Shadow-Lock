// Shared by the popup, the block page and the on-page stopwatch: follows the vibe + accent chosen in Shadow Settings.
(function () {
  function apply(t) {
    if (!t) return;
    if (window.ShadowSfx) ShadowSfx.configure({ on: t.sfx ? t.sfx.on : true, vol: t.sfx ? t.sfx.vol : 0.5, vibe: t.vibe || 'midnight' });
    var V = window.ShadowVibes;
    if (V) { V.apply(V.list[t.vibe] ? t.vibe : "midnight", t); V.remember(t.vibe || "midnight", t); return; }
    if (!/^#[0-9a-f]{6}$/i.test(t.acc || "")) return;
    var r = document.documentElement.style;
    r.setProperty("--accent", t.acc); r.setProperty("--blue", t.acc);
    if (/^#[0-9a-f]{6}$/i.test(t.sec || "")) r.setProperty("--purple", t.sec);
  }
  try {
    chrome.storage.local.get("shadowTheme").then((g) => apply(g.shadowTheme));
    chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && ch.shadowTheme) apply(ch.shadowTheme.newValue); });
  } catch (e) { /* not in an extension context */ }
})();
