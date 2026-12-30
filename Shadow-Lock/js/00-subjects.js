/* Shadow Lock — SubjectHub
   One list of subjects for the whole product. The extension (chrome.storage 'subjects') owns it;
   this page mirrors it, so a subject added in the popup, the on-page stopwatch or here appears everywhere.
   Study entries keep the subject *name* (Shadow's format), the timer keeps the subject *id*; this maps between them. */
(function () {
  'use strict';
  const EXT = !!(window.chrome && chrome.runtime && chrome.runtime.id && chrome.storage);
  const CK = 'ss_subjects_cache';
  const DEFAULTS = [
    { id: 'sub-physics', name: 'Physics', color: '#4f8ef7' },
    { id: 'sub-chemistry', name: 'Chemistry', color: '#7c5cdb' },
    { id: 'sub-mathematics', name: 'Mathematics', color: '#22c55e' }
  ];
  const FALLBACK = '#8892a8';
  const SELECTS = ['sl-sub', 'qs-sub'];
  const listeners = new Set();

  function readCache() {
    try { const r = JSON.parse(localStorage.getItem(CK)); return Array.isArray(r) && r.length ? r : null; } catch (e) { return null; }
  }
  let list = readCache() || DEFAULTS.map((s) => ({ ...s }));

  const lc = (s) => String(s || '').trim().toLowerCase();
  const find = (name) => list.find((s) => lc(s.name) === lc(name));

  function tint(name, a) {
    const hex = color(name).replace('#', '');
    if (!/^[0-9a-f]{6}$/i.test(hex)) return 'rgba(136,146,168,' + a + ')';
    const n = parseInt(hex, 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function color(name) { const s = find(name); return s && /^#[0-9a-f]{6}$/i.test(s.color || '') ? s.color : FALLBACK; }

  function fill(sel) {
    if (!sel) return;
    const keep = sel.value;
    sel.innerHTML = list.map((s) => '<option>' + esc(s.name) + '</option>').join('');
    if (keep && find(keep)) sel.value = find(keep).name;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  function apply(next, from) {
    if (!Array.isArray(next) || !next.length) return;
    const clean = next.filter((s) => s && typeof s.name === 'string' && s.name);
    if (!clean.length) return;
    list = clean;
    try { localStorage.setItem(CK, JSON.stringify(list)); } catch (e) { /* storage full */ }
    SELECTS.forEach((id) => fill(document.getElementById(id)));
    listeners.forEach((fn) => { try { fn(list, from); } catch (e) { console.warn(e); } });
    try { if (typeof window.renderStudy === 'function' && document.getElementById('sl-body')) window.renderStudy(); } catch (e) { /* not ready */ }
  }

  const op = (name, ...args) => EXT
    ? chrome.runtime.sendMessage({ type: 'fl-op', name, args }).then((r) => { if (!r) throw new Error('no-response'); if (r.error) throw new Error(r.error); return r.result; })
    : Promise.reject(new Error('not-in-extension'));

  const Hub = {
    list: () => list.slice(),
    names: () => list.map((s) => s.name),
    /* every subject name plus any name used by an entry that isn't registered (deleted subjects keep their hours) */
    namesWith(entries) {
      const out = list.map((s) => s.name), seen = new Set(out.map(lc));
      (entries || []).forEach((e) => { const n = e && e.subject; if (n && !seen.has(lc(n))) { seen.add(lc(n)); out.push(String(n)); } });
      return out;
    },
    has: (n) => !!find(n),
    byId: (id) => list.find((s) => s.id === id) || null,
    byName: find,
    nameOf: (id) => { const s = list.find((x) => x.id === id); return s ? s.name : null; },
    color, tint,
    onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    fill,
    /* add (or find) a subject; resolves to {id,name} */
    async add(name) {
      const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!clean) return null;
      if (!EXT) {
        if (!find(clean)) apply(list.concat({ id: 'local-' + Date.now().toString(36), name: clean, color: '#c08552' }), 'local');
        return find(clean);
      }
      const r = await op('addSubjectAndSelect', clean);
      if (r && Array.isArray(r.subjects)) apply(r.subjects, 'op');
      return find(clean);
    },
    async remove(id) {
      if (!EXT) return;
      const r = await op('removeSubject', id);
      if (Array.isArray(r) && r.length) apply(r, 'op'); else if (Array.isArray(r)) { /* never leave Shadow without a subject */ apply(DEFAULTS.map((s) => ({ ...s })), 'op'); }
    }
  };
  window.SubjectHub = Hub;

  function boot() {
    SELECTS.forEach((id) => fill(document.getElementById(id)));
    if (!EXT) return;
    chrome.storage.local.get('subjects').then((g) => { if (Array.isArray(g.subjects) && g.subjects.length) apply(g.subjects, 'boot'); });
    chrome.storage.onChanged.addListener((ch, area) => {
      if (area === 'local' && ch.subjects && Array.isArray(ch.subjects.newValue)) apply(ch.subjects.newValue, 'storage');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
