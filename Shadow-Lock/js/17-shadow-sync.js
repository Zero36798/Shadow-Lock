/* ===== Shadow <-> extension sync (v2) =====
   Shadow keeps its document (habits, XP, missions, notes, study log...) in this page's localStorage ('ss_v3').
   The background worker, the popup, the on-page stopwatch and Google Drive can't read page storage, so every real
   change is mirrored into chrome.storage.local — in ONE atomic write:
     shadowData       the whole document (rides along in backups / Drive)
     shadowUpdatedAt  when it last changed
     shadowDigest     { goalMin, byDay:{date:ms}, hunter:{lv,xp,need,rank} } — what every other screen shows
     shadowHunter / shadowTheme / dailyGoalMinutes   small compatibility mirrors
   A newer document from another device arrives as 'shadowIncoming' and is applied here (this page owns the data),
   after keeping a safety copy of what was replaced. */
(function () {
  'use strict';
  const EXT = !!(window.chrome && chrome.runtime && chrome.runtime.id && chrome.storage);
  if (!EXT) return;
  const KEY = 'ss_v3', SAFE = 'ss_v3.pre-sync-backup', BKEY = 'shadowBridge';
  const DEBOUNCE = 650;
  const ls = window.localStorage;
  const rawSet = Storage.prototype.setItem, rawRemove = Storage.prototype.removeItem;
  let applying = false, timer = null, lastMirrored = null, inFlight = null;

  // A fresh install has nothing worth syncing. Compare against the app defaults
  // so small but meaningful edits (for example a custom habit or setting) are
  // not mistaken for an empty profile and overwritten without a safety copy.
  function stable(value, key) {
    if (Array.isArray(value)) return value.map((v) => stable(v));
    if (value && typeof value === 'object') {
      const out = {};
      Object.keys(value).filter((k) => k !== 'id').sort().forEach((k) => { out[k] = stable(value[k], k); });
      return out;
    }
    if (/date$/i.test(key || '') && typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return '__date__';
    return value;
  }
  function fillMissing(value, defaults) {
    if (!value || typeof value !== 'object' || Array.isArray(value) || !defaults || typeof defaults !== 'object' || Array.isArray(defaults)) return value;
    Object.keys(defaults).forEach((k) => {
      if (!Object.prototype.hasOwnProperty.call(value, k)) value[k] = JSON.parse(JSON.stringify(defaults[k]));
      else fillMissing(value[k], defaults[k]);
    });
    return value;
  }
  function pristine(raw) {
    try {
      const d = JSON.parse(raw);
      if (!d || !d.player || typeof fresh !== 'function') return false;
      const base = fresh();
      // These fields are added by startup migrations and optional modules even
      // on a brand-new profile. Compare them at their actual empty defaults.
      base.habitXP = {};
      base.dailyReviewDate = base.player.lastDate;
      base.missRun = 0;
      base.restDays = [];
      base.exams = [];
      base.onboard = { done: {}, hidden: false };
      base.settings.appearanceGlassV2 = true;
      base.settings.dailyPenaltyEnabled = false;
      base.settings.dailyPenaltyXp = 50;
      base.settings.dailyNudgesEnabled = true;
      const same = (b) => JSON.stringify(stable(fillMissing(JSON.parse(raw), b))) === JSON.stringify(stable(b));
      if (same(base)) return true;
      // Profiles created before v1.31 started with an empty look and no starter content.
      const old = JSON.parse(JSON.stringify(base));
      Object.assign(old.player, { avatar: null, banner: null });
      Object.assign(old.settings, { bg: null, sbAlpha: 55, sbBlur: 20, cardAlpha: 86, cardBlur: 18 }); delete old.settings.sfx;
      delete old.cats; delete old.catStat; delete old.nx;
      return same(old);
    } catch (e) { return false; }
  }

  Storage.prototype.setItem = function (k) {
    if (this === ls && k === KEY) { if (applying) return; schedule(); }
    return rawSet.apply(this, arguments);
  };
  Storage.prototype.removeItem = function (k) {
    if (this === ls && k === KEY) { if (applying) return; schedule(); }
    return rawRemove.apply(this, arguments);
  };

  const HEX = /^#[0-9a-f]{6}$/i;
  const needFor = (lv) => Math.floor(160 * Math.pow(1.42, Math.max(1, lv) - 1));

  /* Everything the other screens need, derived from the document. Kept small: no notes, no images. */
  function digestOf(doc) {
    const by = {}, limit = Date.now() - 100 * 86400000;
    (Array.isArray(doc.study) ? doc.study : []).forEach((e) => {
      if (!e || !e.date || !Number.isFinite(+e.hours) || +e.hours <= 0) return;
      const t = Date.parse(e.date + 'T12:00:00');
      if (Number.isFinite(t) && t < limit) return;
      by[e.date] = (by[e.date] || 0) + Math.round(+e.hours * 3600000);
    });
    const pl = doc.player || {}, st = doc.settings || {};
    const lv = Math.max(1, (pl.lv | 0) || 1);
    const goalMin = Math.max(5, Math.min(1440, Math.round((Number(st.target) || 4) * 60)));
    const tk = (() => { const x = new Date(); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); })();
    const hl = (doc.log && doc.log[tk]) || {};
    const act = (Array.isArray(doc.habits) ? doc.habits : []).filter((h) => h && !h.arch).sort((a, b) => (a.order || 0) - (b.order || 0));
    const pend = act.filter((h) => !hl[h.id]);
    const xe = (Array.isArray(doc.xph) ? doc.xph : []).find((h) => h && h.date === tk);
    return {
      at: Date.now(), goalMin, byDay: by,
      habits: { done: act.length - pend.length, total: act.length, next: pend.slice(0, 4).map((h) => ({ id: String(h.id), name: String(h.name || '').slice(0, 40) })) },
      xpToday: xe ? Math.round(xe.xp || 0) : 0, streak: pl.streak | 0, name: String(pl.name || 'Hunter').slice(0, 24),
      hunter: { lv, xp: Math.round(pl.xp || 0), need: needFor(lv), rank: pl.rank || 'E' },
      theme: { sfx: { on: !(st.sfx && st.sfx.on === false), vol: (st.sfx && isFinite(st.sfx.vol)) ? +st.sfx.vol : 0.5 }, vibe: (st.vibe || 'midnight'), acc: HEX.test(st.acc || '') ? st.acc : '#4f8ef7', sec: HEX.test(st.sec || '') ? st.sec : '#7c5cdb' }
    };
  }

  function mirrorPatch(doc, raw, updatedAt) {
    const dg = digestOf(doc);
    return {
      shadowData: raw,
      shadowUpdatedAt: updatedAt,
      shadowDigest: { at: dg.at, goalMin: dg.goalMin, byDay: dg.byDay, hunter: dg.hunter, habits: dg.habits, xpToday: dg.xpToday, streak: dg.streak, name: dg.name },
      shadowHunter: dg.hunter,
      shadowTheme: dg.theme,
      dailyGoalMinutes: dg.goalMin
    };
  }

  function schedule() { clearTimeout(timer); timer = setTimeout(mirror, DEBOUNCE); }

  async function markReset() {
    const g = await chrome.storage.local.get(['shadowUpdatedAt', 'shadowIncoming']);
    const tombstoneAt = Math.max(Date.now(), (g.shadowIncoming && g.shadowIncoming.updatedAt || 0) + 1, (g.shadowUpdatedAt || 0) + 1);
    await chrome.storage.local.set({ shadowUpdatedAt: tombstoneAt });
    await chrome.storage.local.remove(['shadowData', 'shadowIncoming', 'shadowDigest', 'shadowHunter', 'shadowTheme', 'dailyGoalMinutes']);
    try { lastMirrored = ls.getItem(KEY); } catch (e) { lastMirrored = null; }
    chrome.runtime.sendMessage({ type: 'request-sync', minIntervalMs: 0 }).catch(() => {});
  }
  // The explicit Reset action must also create a tombstone when this device has
  // no local mirror yet but its Drive account may still contain an older copy.
  window.__shadowResetSync = markReset;

  async function mirror() {
    if (applying) return;
    if (inFlight) { await inFlight.catch(() => {}); }
    let raw = null;
    try { raw = ls.getItem(KEY); } catch (e) { return; }
    if (raw === lastMirrored) return;
    inFlight = (async () => {
      if (!raw || pristine(raw)) {
        // Reset (or never used): forget the mirror, but stamp "now" so an older copy elsewhere can't resurrect it.
        const g = await chrome.storage.local.get(['shadowData', 'shadowIncoming']);
        if (g.shadowData || (g.shadowIncoming && g.shadowIncoming.data)) {
          // A reset must outrank any copy that existed before it, including a document
          // that was waiting to be applied when this page was opened.
          await markReset();
        } else {
          await chrome.storage.local.remove(['shadowIncoming', 'shadowDigest', 'shadowHunter', 'shadowTheme', 'dailyGoalMinutes']);
        }
        lastMirrored = raw;
        return;
      }
      let doc = null;
      try { doc = JSON.parse(raw); } catch (e) { return; }
      await chrome.storage.local.set(mirrorPatch(doc, raw, Date.now()));
      await chrome.storage.local.remove('shadowIncoming');
      lastMirrored = raw;
      chrome.runtime.sendMessage({ type: 'request-sync', minIntervalMs: 60000 }).catch(() => {});
    })();
    try { await inFlight; } catch (e) { console.warn('[shadow-sync] mirror failed', e); }
    inFlight = null;
  }

  async function applyIncoming() {
    if (applying) return;
    const g = await chrome.storage.local.get(['shadowIncoming', 'shadowUpdatedAt', 'shadowData', BKEY]);
    const inc = g.shadowIncoming;
    if (!inc) return;
    let raw = null;
    try { raw = ls.getItem(KEY); } catch (e) {}
    const localAt = g.shadowUpdatedAt || 0;
    // A local edit that has not reached chrome.storage yet wins over a remote
    // update; mirror it instead of replacing it during the debounce window.
    if (raw && g.shadowData && raw !== g.shadowData && !pristine(raw) && !inc.force) {
      await chrome.storage.local.remove('shadowIncoming');
      schedule();
      return;
    }
    // Freshness alone is not enough: a reset is a newer local event, so an old
    // incoming copy must never resurrect it just because the profile is empty.
    if (!(inc.force || inc.updatedAt > localAt)) {
      await chrome.storage.local.remove('shadowIncoming');
      return;
    }
    applying = true;
    clearTimeout(timer);
    try {
      if (inc.deleted === true) {
        if (raw && !pristine(raw)) rawSet.call(ls, SAFE, raw);
        if (raw) rawRemove.call(ls, KEY);
        await chrome.storage.local.remove(['shadowData', 'shadowDigest', 'shadowHunter', 'shadowTheme', 'dailyGoalMinutes']);
        await chrome.storage.local.set({ shadowUpdatedAt: inc.updatedAt });
        await chrome.storage.local.remove('shadowIncoming');
        lastMirrored = null;
        window.toast && window.toast('Reset synced', 'The reset from your other device was applied.', 'blue');
        setTimeout(() => location.reload(), 900);
        return;
      }
      if (!inc.data) { await chrome.storage.local.remove('shadowIncoming'); return; }
      const next = JSON.stringify(inc.data);
      if (raw && !pristine(raw)) rawSet.call(ls, SAFE, raw);   // safety copy of what is being replaced
      rawSet.call(ls, KEY, next);
      const prev = g[BKEY] || {};
      const br = inc.bridge || {};
      await chrome.storage.local.set({
        ...mirrorPatch(inc.data, next, inc.updatedAt),
        // the document and its "already imported sessions" list travel together, so nothing is imported twice
        [BKEY]: { since: br.since || prev.since || Date.now(), ids: br.ids && br.ids.length ? br.ids : (prev.ids || []) }
      });
      await chrome.storage.local.remove('shadowIncoming');
      lastMirrored = next;
      window.toast && window.toast('Synced', 'Shadow data updated from another device', 'blue');
      setTimeout(() => location.reload(), 900);
    } catch (e) {
      applying = false;
      console.warn('[shadow-sync] apply failed', e);
    }
  }

  chrome.storage.onChanged.addListener((ch, area) => {
    if (area === 'local' && ch.shadowIncoming && ch.shadowIncoming.newValue) applyIncoming();
  });

  // Startup: apply anything that arrived while Shadow was closed; make sure the digest exists so other screens are current.
  (async function init() {
    try {
      await applyIncoming();
      if (applying) return;
      const raw = ls.getItem(KEY);
      const g = await chrome.storage.local.get(['shadowData', 'shadowDigest']);
      if (raw && !pristine(raw) && (!g.shadowData || !g.shadowDigest)) await mirror();
      else lastMirrored = raw;
    } catch (e) { console.warn('[shadow-sync] init failed', e); }
  })();

  /* Commands from the popup (e.g. "tick this habit"): queued in storage, applied here — this page owns the data. */
  const CMD = 'shadowCmds';
  async function runCmds() {
    if (applying || typeof A === 'undefined' || !A.data || !A.data.player || typeof window.toggleHabit !== 'function') return;
    const run = async () => {
      const g = await chrome.storage.local.get(CMD), list = Array.isArray(g[CMD]) ? g[CMD] : [];
      if (!list.length) return;
      for (const c of list) {
        if (!c || c.type !== 'habit') continue;
        const h = (A.data.habits || []).find((x) => String(x.id) === String(c.id) && !x.arch);
        const done = h && A.data.log && A.data.log[dk()] && A.data.log[dk()][h.id];
        if (h && !done) { try { window.toggleHabit(h.id); } catch (e) { console.warn('[shadow-sync] cmd failed', e); } }
      }
      await chrome.storage.local.remove(CMD);
    };
    return navigator.locks ? navigator.locks.request('shadow-cmds', run) : run();
  }
  chrome.storage.onChanged.addListener((ch, area) => { if (area === 'local' && ch[CMD] && ch[CMD].newValue) runCmds(); });
  addEventListener('load', () => setTimeout(runCmds, 1800));

  window.ShadowSync = { flush() { clearTimeout(timer); timer = null; return mirror(); }, digestOf };

  // Flush a pending mirror if the tab is hidden or closed right after an edit.
  const flushNow = () => { if (timer) { clearTimeout(timer); timer = null; mirror(); } };
  addEventListener('pagehide', flushNow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushNow(); });
})();
