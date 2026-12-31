/* Shadow Lock — Google Calendar (optional, manual, free to set up).
   - You press the buttons; nothing syncs in the background.
   - "Send plans" creates/updates one all-day event per study plan (tracked by a private property so it never duplicates).
   - "Bring in events" copies your next 30 days of Google events into a read-only list shown in the day panel.
   - Signs in via GoogleAuth (config.js): chrome.identity.getAuthToken in Chrome (client ID + scopes from manifest.json "oauth2"), launchWebAuthFlow fallback elsewhere. Scope: calendar.events.
   - Nothing is shown as connected unless Google actually returned a token. */
(function () {
  'use strict';
  var SCOPE = 'https://www.googleapis.com/auth/calendar.events', API = 'https://www.googleapis.com/calendar/v3';
  var HAS = typeof chrome !== 'undefined' && chrome.identity && chrome.storage && chrome.storage.local;
  var events = [], status = { msg: '', kind: '' }, busy = false;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function get(k) { return new Promise(function (r) { chrome.storage.local.get(k, function (v) { r(v || {}); }); }); }
  function set(o) { return new Promise(function (r) { chrome.storage.local.set(o, r); }); }
  function del(k) { return new Promise(function (r) { chrome.storage.local.remove(k, r); }); }
  function say(msg, kind) { status = { msg: msg, kind: kind || '' }; paint(); }

  function manifestAuth() { try { return chrome.runtime.getManifest().oauth2 || {}; } catch (e) { return {}; } }
  async function clientId() { return String(manifestAuth().client_id || '').trim(); }
  function getTok(interactive) { return GoogleAuth.getToken(!!interactive); }
  function dropTok(t) { return GoogleAuth.dropToken(t); }
  async function token() { try { return await getTok(false); } catch (e) { return null; } }
  async function signIn() {
    var oa = manifestAuth();
    if (!oa.client_id) throw new Error('No oauth2.client_id in manifest.json.');
    if (!(oa.scopes || []).includes(SCOPE)) throw new Error('manifest.json oauth2.scopes is missing ' + SCOPE + '.');
    try { return await getTok(true); } catch (e) { if (/no-web-client-id/.test(String(e && e.message))) throw new Error('This browser can\u2019t use the Chrome sign-in. Add a Web-application client ID as GOOGLE_WEB_CLIENT_ID in src/scripts/shared/config.js (see the setup steps).'); throw e; }
  }
  async function ensureToken() { return (await token()) || signIn(); }
  async function api(path, opt, retried) {
    var at = await ensureToken();
    var res = await fetch(API + path, Object.assign({ headers: { Authorization: 'Bearer ' + at, 'Content-Type': 'application/json' } }, opt || {}));
    if (res.status === 401) { await dropTok(at); if (!retried) return api(path, opt, true); throw new Error('Google session expired. Press the button again.'); }
    if (res.status === 403) throw new Error('Google refused (403). Check that the Google Calendar API is enabled and your account is a test user.');
    if (!res.ok && res.status !== 404) throw new Error('Google Calendar error ' + res.status);
    return res;
  }

  /* ---- send plans (one-way, local → Google) ---- */
  async function sendPlans() {
    var A_ = window.A, tasks = (A_ && A_.data && A_.data.nx && A_.data.nx.tasks) || [], t0 = dkey(new Date(Date.now() - 86400000));
    var list = tasks.filter(function (t) { return t && t.id && t.title && t.date >= t0 && t.status !== 'Skipped'; }).slice(0, 120);
    if (!list.length) return say('No upcoming plans to send yet. Add one under Study plans first.', 'warn');
    var made = 0, upd = 0;
    for (var i = 0; i < list.length; i++) {
      var t = list[i], next = new Date(t.date + 'T12:00:00'); next.setDate(next.getDate() + 1);
      var body = { summary: (t.status === 'Done' ? '\u2713 ' : '\uD83D\uDCDA ') + t.title, description: (t.subject || 'General') + (t.minutes ? ' \u00b7 ' + t.minutes + ' min planned' : '') + '\nStatus: ' + (t.status || 'Planned') + '\nFrom Shadow Lock', start: { date: t.date }, end: { date: dkey(next) }, transparency: 'transparent', extendedProperties: { private: { shadowLockPlan: t.id } } };
      var gid = t.gcalId;
      if (!gid) {
        var q = await (await api('/calendars/primary/events?privateExtendedProperty=' + encodeURIComponent('shadowLockPlan=' + t.id) + '&maxResults=1')).json();
        if (q.items && q.items[0]) gid = q.items[0].id;
      }
      var res = gid ? await api('/calendars/primary/events/' + encodeURIComponent(gid), { method: 'PATCH', body: JSON.stringify(body) }) : null;
      if (!res || res.status === 404) { res = await api('/calendars/primary/events', { method: 'POST', body: JSON.stringify(body) }); made++; } else upd++;
      var ev = await res.json(); if (ev && ev.id) t.gcalId = ev.id;
    }
    try { save(); } catch (e) {}
    say('Sent ' + list.length + ' plan' + (list.length === 1 ? '' : 's') + ' (' + made + ' new, ' + upd + ' updated). Open Google Calendar to see them.', 'ok');
  }

  /* ---- bring events in (Google → local, read-only list) ---- */
  async function bringIn() {
    var a = new Date(); a.setHours(0, 0, 0, 0); var b = new Date(a.getTime() + 30 * 86400000);
    var res = await api('/calendars/primary/events?' + new URLSearchParams({ timeMin: a.toISOString(), timeMax: b.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: '150' }));
    var j = await res.json(), out = [];
    (j.items || []).forEach(function (e) {
      if (!e || e.status === 'cancelled') return;
      if (e.extendedProperties && e.extendedProperties.private && e.extendedProperties.private.shadowLockPlan) return; /* our own */
      var s = e.start || {}, allDay = !!s.date, d = allDay ? s.date : (s.dateTime || '').slice(0, 10); if (!d) return;
      out.push({ id: e.id, date: d, allDay: allDay, time: allDay ? '' : (s.dateTime || '').slice(11, 16), title: String(e.summary || '(no title)').slice(0, 120) });
    });
    events = out; await set({ gcalEvents: out, gcalSyncedAt: Date.now() });
    refreshCal(); say('Brought in ' + out.length + ' event' + (out.length === 1 ? '' : 's') + ' for the next 30 days. They show in each day\u2019s panel and are read-only.', 'ok');
  }
  function refreshCal() { try { window.CAL && CAL.render && CAL.render(); } catch (e) {} paint(); }

  /* ---- day panel hook (used by 28-calendar.js) ---- */
  window.ShadowGcal = {
    dayHTML: function (k) {
      var l = events.filter(function (e) { return e.date === k; }); if (!l.length) return '';
      return '<div class="ag-sec">Google Calendar</div>' + l.map(function (e) { return '<div class="ag-row gc-row"><span class="ag-dot gc-dot"></span><span class="ag-nm">' + esc(e.title) + '<small>' + (e.allDay ? 'All day' : esc(e.time)) + '</small></span></div>'; }).join('');
    }
  };

  /* ---- UI card on the Calendar page ---- */
  async function paint() {
    var c = $('gcal-card'); if (!c || !HAS) return;
    var id = await clientId(), tok = await token(), meta = await get(['gcalSyncedAt']);
    var extId = chrome.runtime.id;
    var h = '<div class="gc-head"><div><span class="command-kicker">OPTIONAL</span><h3>Google Calendar</h3></div><span class="gc-state ' + (tok ? 'on' : '') + '">' + (tok ? 'Signed in' : id ? 'Ready to connect' : 'Needs setup') + '</span></div>';
    h += '<p class="gc-line">Send your study plans to Google Calendar and see your Google events next to them. You press the buttons; nothing syncs by itself.</p>';
    if (status.msg) h += '<div class="gc-status ' + status.kind + '" role="status">' + esc(status.msg) + '</div>';
    if (id) {
      h += '<div class="gc-acts"><button type="button" class="btn btn-s" data-gc="send"' + (busy ? ' disabled' : '') + '>' + (tok ? 'Send plans to Google' : 'Connect &amp; send plans') + '</button><button type="button" class="btn btn-s" data-gc="bring"' + (busy ? ' disabled' : '') + '>' + (tok ? 'Bring in Google events' : 'Connect &amp; bring in events') + '</button>' + (tok ? '<button type="button" class="btn btn-s" data-gc="out">Sign out</button>' : '') + '</div>';
      if (meta.gcalSyncedAt) h += '<div class="gc-mut">Last brought in: ' + esc(new Date(meta.gcalSyncedAt).toLocaleString()) + '</div>';
    }
    h += '<details class="gc-setup"' + (id ? '' : ' open') + '><summary>' + (id ? 'Setup details' : 'How to connect (free, about 5 minutes)') + '</summary><ol>' +
      '<li>Open <b>console.cloud.google.com</b> and create a project (free; no card needed for Calendar).</li>' +
      '<li><b>APIs &amp; Services → Library</b> → enable <b>Google Calendar API</b> (and <b>Google Drive API</b> for backup sync).</li>' +
      '<li><b>OAuth consent screen</b> → External → add yourself under <b>Test users</b>. Leave it in Testing mode.</li>' +
      '<li><b>Credentials → Create credentials → OAuth client ID → Chrome Extension</b>. Set <b>Item ID</b> to this extension\u2019s ID:<br><code class="gc-code" id="gc-redirect">' + esc(extId) + '</code> <button type="button" class="btn btn-s btn-sm" data-gc="copy">Copy</button></li>' +
      '<li>Put the Client ID in <b>manifest.json</b> under <code>oauth2.client_id</code>, then reload the extension.' + (id ? '<br>Current: <code class="gc-code">' + esc(id) + '</code>' : '') + '</li>' +
      '<li><b>Edge, Brave or another non-Chrome browser?</b> Also create an OAuth client ID of type <b>Web application</b> with Authorized redirect URI:<br><code class="gc-code">' + esc(GoogleAuth.redirectUrl()) + '</code><br>and paste its ID into <code>GOOGLE_WEB_CLIENT_ID</code> in <b>src/scripts/shared/config.js</b>, then reload the extension.</li>' +
      '</ol><p class="gc-mut">While in Testing mode Google shows an \u201cunverified app\u201d notice. That is normal for a personal project. The Item ID must match the ID shown above; an unpacked extension\u2019s ID changes if its folder changes unless manifest.json has a fixed <code>key</code>.</p></details>';
    if (c.getAttribute('data-sig') !== h && !(document.activeElement && document.activeElement.id === 'gc-id')) { c.innerHTML = h; c.setAttribute('data-sig', h); }
  }
  async function run(fn) {
    if (busy) return; busy = true; say('Working\u2026', ''); 
    try { await fn(); } catch (e) { say(String(e && e.message || e), 'bad'); } finally { busy = false; paint(); }
  }
  function build() {
    var pg = $('page-calendar'); if (!pg || $('gcal-card') || !HAS) return;
    var c = document.createElement('section'); c.id = 'gcal-card'; c.className = 'card gc-card';
    pg.appendChild(c);
    c.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gc]'); if (!b) return; var a = b.getAttribute('data-gc');
      if (a === 'send') run(sendPlans); else if (a === 'bring') run(bringIn);
      else if (a === 'out') run(async function () { await GoogleAuth.signOut(); await del(['gcalToken', 'gcalClientId']); say('Signed out of Google Calendar.', 'ok'); });
      else if (a === 'copy') { Promise.resolve().then(() => navigator.clipboard.writeText(chrome.runtime.id)).then(() => say('Extension ID copied.', 'ok')).catch(() => say('Select and copy the ID manually.', 'warn')); }
    });
    paint();
  }
  async function boot() {
    if (!HAS) return;
    var g = await get('gcalEvents'); events = Array.isArray(g.gcalEvents) ? g.gcalEvents : [];
    (function wait() { if (!$('page-calendar')) return setTimeout(wait, 300); build(); })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
