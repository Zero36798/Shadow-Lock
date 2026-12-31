/* Shadow Lock — Diagnostics: records real errors so they can be read and fixed.
   Page errors go to "shadowErrors"; background errors go to "shadowErrorsBg" (see background.js). */
(function () {
  'use strict';
  var KEY = 'shadowErrors', BG = 'shadowErrorsBg', buf = [], last = '';
  function save() { try { var o = {}; o[KEY] = buf; chrome.storage.local.set(o); } catch (e) { /* ignore */ } }
  function push(kind, msg, src) {
    msg = String(msg == null ? '' : msg).slice(0, 300); var sig = kind + msg + src; if (sig === last) return; last = sig;
    buf.push({ t: Date.now(), k: kind, m: msg, s: src || '' }); buf = buf.slice(-30); save();
  }
  try { chrome.storage.local.get(KEY, function (r) { if (r && Array.isArray(r[KEY])) { buf = r[KEY].concat(buf).slice(-30); } }); } catch (e) { /* ignore */ }
  window.addEventListener('error', function (e) { push('error', e.message, (e.filename || '').split('/').pop() + ':' + (e.lineno || 0)); });
  window.addEventListener('unhandledrejection', function (e) { push('promise', e.reason && e.reason.message || e.reason, ''); });
  var ce = console.error; console.error = function () { try { push('console', Array.prototype.slice.call(arguments).join(' '), ''); } catch (e) { /* ignore */ } return ce.apply(console, arguments); };

  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function all(cb) {
    try { chrome.storage.local.get([KEY, BG], function (r) { var a = (r[KEY] || []).concat(r[BG] || []); a.sort(function (x, y) { return x.t - y.t; }); cb(a.slice(-40)); }); } catch (e) { cb([]); }
  }
  function browser() { var u = navigator.userAgent; return /Edg\//.test(u) ? 'Edge ' + (u.match(/Edg\/([\d.]+)/) || [])[1] : /OPR\//.test(u) ? 'Opera' : /Brave/.test(u) ? 'Brave' : 'Chrome ' + ((u.match(/Chrome\/([\d.]+)/) || [])[1] || ''); }
  function fmt(e) { return new Date(e.t).toLocaleString() + '  [' + e.k + ']  ' + e.m + (e.s ? '  (' + e.s + ')' : ''); }

  function card() {
    var host = document.getElementById('page-settings'); if (!host || document.getElementById('dg-set')) return;
    var c = h('div', 'card fl-set'); c.id = 'dg-set'; var hd = h('div', 'ch'); hd.appendChild(h('span', 'ct', 'Diagnostics')); c.appendChild(hd);
    var bd = h('div', 'cb'); c.appendChild(bd);
    var sum = h('div', 'dg-sum'), list = h('pre', 'dg-list'), health = h('pre', 'dg-list'); health.hidden = true;
    var row = h('div', 'fl-row');
    function paint() {
      all(function (a) {
        var v = ''; try { v = chrome.runtime.getManifest().version; } catch (e) { /* ignore */ }
        sum.textContent = 'Version ' + v + '  ·  ' + browser() + '  ·  ' + (a.length ? a.length + ' recorded error' + (a.length > 1 ? 's' : '') : 'No errors recorded');
        list.textContent = a.length ? a.map(fmt).join('\n') : 'Nothing to report. If something breaks, come back here and press Copy report.'; });
    }
    var cp = h('button', 'btn', 'Copy report'); cp.type = 'button';
    cp.addEventListener('click', function () { all(function (a) { var t = sum.textContent + '\n' + navigator.userAgent + '\n\n' + (a.length ? a.map(fmt).join('\n') : 'No errors'); Promise.resolve().then(() => navigator.clipboard.writeText(t)).then(() => { cp.textContent = 'Copied'; setTimeout(function () { cp.textContent = 'Copy report'; }, 1500); }).catch(() => { cp.textContent = 'Select and copy manually'; }); }); });
    var cl = h('button', 'btn', 'Clear'); cl.type = 'button';
    cl.addEventListener('click', function () { buf = []; last = ''; try { var o = {}; o[KEY] = []; o[BG] = []; chrome.storage.local.set(o, paint); } catch (e) { paint(); } });
    var hc = h('button', 'btn', 'Run health check'); hc.type = 'button';
    hc.addEventListener('click', function () {
      var out = [], done = 0, need = 3, fin = function () { if (++done === need) { health.textContent = out.join('\n'); health.hidden = false; } };
      out.push('Chrome sign-in (getAuthToken): ' + (chrome.identity && typeof chrome.identity.getAuthToken === 'function' ? 'API present' : 'not available (web fallback needed)'));
      out.push('Google web client set: ' + (typeof GOOGLE_WEB_CLIENT_ID !== 'undefined' && GOOGLE_WEB_CLIENT_ID ? 'yes' : 'no'));
      try { chrome.notifications.getPermissionLevel(function (l) { out.push('Notifications: ' + l); fin(); }); } catch (e) { out.push('Notifications: unavailable'); fin(); }
      try { chrome.storage.local.getBytesInUse(null, function (b) { out.push('Stored data: ' + Math.round((b || 0) / 1024) + ' KB'); fin(); }); } catch (e) { out.push('Storage: unavailable'); fin(); }
      try { chrome.alarms.getAll(function (al) { out.push('Background alarms: ' + (al || []).map(function (x) { return x.name; }).join(', ')); fin(); }); } catch (e) { out.push('Alarms: unavailable'); fin(); }
    });
    [cp, cl, hc].forEach(function (b) { row.appendChild(b); });
    bd.appendChild(sum); bd.appendChild(list); bd.appendChild(row); bd.appendChild(health); host.appendChild(c); paint();
    try { chrome.storage.onChanged.addListener(function (ch, area) { if (area === 'local' && (ch[KEY] || ch[BG])) paint(); }); } catch (e) { /* ignore */ }
    document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.ni[data-page="settings"]')) setTimeout(paint, 60); });
  }
  function boot() { if (!document.getElementById('page-settings')) return setTimeout(boot, 400); card(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
