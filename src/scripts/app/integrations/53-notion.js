/* Shadow Lock — Settings > Notion backup. All the work happens in the background worker (notionSync.js); this is the screen. */
(function () {
  'use strict';
  function h(t, c, x) { var e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }
  function ask(msg) { return new Promise(function (res) { try { chrome.runtime.sendMessage(msg, function (r) { res(r || { ok: false, error: chrome.runtime.lastError ? chrome.runtime.lastError.message : 'No answer from the extension.' }); }); } catch (e) { res({ ok: false, error: 'Open Shadow Lock from the extension to use Notion backup.' }); } }); }
  function when(ts) { if (!ts) return 'never'; var d = new Date(ts); return isNaN(d) ? 'never' : d.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }); }
  var busy = false, msgEl = null;
  function say(text, kind) { if (msgEl) { msgEl.textContent = text || ''; msgEl.className = 'nt-msg' + (kind ? ' ' + kind : ''); } }
  function toast(a, b) { try { window.toast(a, b || '', 'green'); } catch (e) {} }

  function steps() {
    var ol = h('ol', 'nt-steps');
    [['Open ', 'notion.so/my-integrations', ' and create a new integration (type: Internal). Copy its secret.'],
     ['In Notion, make or pick a page for your backups. Press ', '•••  →  Connections', ' and add your integration to that page.'],
     ['Paste the secret and that page\u2019s link below. Shadow Lock creates a "Shadow Lock Backups" database inside the page.', '', '']].forEach(function (p) {
      var li = h('li'); li.appendChild(document.createTextNode(p[0])); if (p[1]) { li.appendChild(h('b', null, p[1])); } li.appendChild(document.createTextNode(p[2])); ol.appendChild(li); });
    return ol;
  }

  function render() {
    var host = document.getElementById('page-settings'); if (!host) return;
    var old = document.getElementById('nt-set'); if (old) old.remove();
    var c = h('div', 'card fl-set'); c.id = 'nt-set'; var hd = h('div', 'ch'); hd.appendChild(h('span', 'ct', 'Notion backup')); c.appendChild(hd);
    var bd = h('div', 'cb'); c.appendChild(bd);
    bd.appendChild(h('p', 'nt-lead', 'Keep a safe copy of everything (habits, XP, study log, plans, settings) in your own Notion. If this browser is reset or you move computers, restore it in one click.'));
    msgEl = h('div', 'nt-msg'); host.appendChild(c);
    ask({ type: 'notion-status' }).then(function (st) { if (!st.connected) return connectView(bd, st); connectedView(bd, st); });
  }

  function connectView(bd, st) {
    bd.appendChild(steps());
    var tok = h('input', 'fi'); tok.type = 'password'; tok.placeholder = 'Integration secret (ntn_… or secret_…)'; tok.autocomplete = 'off';
    var pg = h('input', 'fi'); pg.type = 'text'; pg.placeholder = 'Link to your Notion page'; pg.autocomplete = 'off';
    var go = h('button', 'btn btn-p', 'Connect and back up now'); go.type = 'button';
    go.addEventListener('click', function () {
      if (busy) return; busy = true; go.disabled = true; say('Connecting to Notion and saving your first backup…');
      ask({ type: 'notion-connect', token: tok.value, page: pg.value }).then(function (r) {
        busy = false; go.disabled = false;
        if (r.ok) { toast('Notion connected', 'First backup saved'); render(); } else say(r.error, 'err');
      });
    });
    var row = h('div', 'nt-form'); row.appendChild(tok); row.appendChild(pg); row.appendChild(go); bd.appendChild(row); bd.appendChild(msgEl);
    if (st && st.lastError) say(st.lastError, 'err');
    bd.appendChild(h('p', 'hint small', 'The secret is stored only on this device, never inside a backup. Anyone with it can read and change the pages you shared with the integration, so keep it private.'));
  }

  function connectedView(bd, st) {
    var info = h('div', 'nt-info');
    info.appendChild(h('div', 'nt-ok', '● Connected to ' + (st.workspace || 'Notion')));
    info.appendChild(h('div', 'nt-sub', 'Last backup: ' + when(st.lastBackupAt) + (st.lastSizeKb ? ' · ' + st.lastSizeKb + ' KB' : '')));
    if (st.lastError) info.appendChild(h('div', 'nt-sub err', 'Last problem: ' + st.lastError));
    bd.appendChild(info);

    var row = h('div', 'nt-row');
    var auto = h('input'); auto.type = 'checkbox'; auto.checked = st.auto !== false;
    auto.addEventListener('change', function () { ask({ type: 'notion-update', auto: auto.checked }); });
    var lab = h('label', 'nt-check'); lab.appendChild(auto); lab.appendChild(document.createTextNode(' Back up automatically every '));
    var ev = h('select', 'fs'); [[15, '15 minutes'], [30, '30 minutes'], [60, 'hour'], [180, '3 hours'], [720, '12 hours']].forEach(function (o) { var op = h('option', null, o[1]); op.value = o[0]; if (+st.everyMin === o[0]) op.selected = true; ev.appendChild(op); });
    ev.addEventListener('change', function () { ask({ type: 'notion-update', everyMin: +ev.value }); });
    lab.appendChild(ev); row.appendChild(lab);
    var keep = h('label', 'nt-check'); keep.appendChild(document.createTextNode('Keep the last '));
    var ks = h('select', 'fs'); [10, 30, 60, 100].forEach(function (n) { var op = h('option', null, n + ' backups'); op.value = n; if (+st.keep === n) op.selected = true; ks.appendChild(op); });
    ks.addEventListener('change', function () { ask({ type: 'notion-update', keep: +ks.value }); }); keep.appendChild(ks); row.appendChild(keep);
    bd.appendChild(row);
    bd.appendChild(h('p', 'hint small', 'Automatic backups only save when something changed, and run while the browser is open.'));

    var acts = h('div', 'nt-acts');
    var now = h('button', 'btn btn-p', 'Back up now'); now.type = 'button';
    now.addEventListener('click', function () { if (busy) return; busy = true; now.disabled = true; say('Saving to Notion…'); ask({ type: 'notion-backup' }).then(function (r) { busy = false; now.disabled = false; if (r.ok) { toast('Backed up to Notion', ''); render(); } else say(r.error, 'err'); }); });
    var open = h('button', 'btn btn-s', 'Open in Notion'); open.type = 'button'; open.addEventListener('click', function () { if (st.dbUrl) window.open(st.dbUrl, '_blank'); });
    var off = h('button', 'btn btn-s', 'Disconnect'); off.type = 'button';
    off.addEventListener('click', function () { if (confirm('Disconnect Notion? Your backups stay in Notion. This device forgets the secret.')) ask({ type: 'notion-disconnect' }).then(render); });
    acts.appendChild(now); if (st.dbUrl) acts.appendChild(open); acts.appendChild(off); bd.appendChild(acts); bd.appendChild(msgEl);

    var lh = h('div', 'nt-lh', 'Your backups'); bd.appendChild(lh);
    var list = h('div', 'nt-list'); list.appendChild(h('div', 'nt-sub', 'Loading…')); bd.appendChild(list);
    ask({ type: 'notion-list', limit: 12 }).then(function (r) {
      list.innerHTML = '';
      if (!r.ok) return list.appendChild(h('div', 'nt-sub err', r.error));
      if (!r.items.length) return list.appendChild(h('div', 'nt-sub', 'No backups yet. Press "Back up now".'));
      r.items.forEach(function (it) {
        var row2 = h('div', 'nt-item'), t = h('div', 'nt-it');
        t.appendChild(h('b', null, when(Date.parse(it.savedAt))));
        t.appendChild(h('small', null, [it.trigger, 'Lv ' + it.level, it.streak + '-day streak', it.hours + 'h studied', it.habits + ' habits', it.sizeKb + ' KB'].filter(Boolean).join(' · ')));
        var rb = h('button', 'btn btn-s btn-sm', 'Restore'); rb.type = 'button';
        rb.addEventListener('click', function () {
          if (busy) return;
          if (!confirm('Restore the backup from ' + when(Date.parse(it.savedAt)) + '?\n\nThis replaces the data on this device with that copy. A safety copy of the current data is kept.')) return;
          busy = true; rb.disabled = true; say('Reading the backup from Notion…');
          ask({ type: 'notion-restore', id: it.id }).then(function (rr) { busy = false; rb.disabled = false; if (rr.ok) { say('Restored. Reloading…', 'ok'); setTimeout(function () { location.reload(); }, 2500); } else say(rr.error, 'err'); });
        });
        row2.appendChild(t); if (it.url) { var ob = h('button', 'btn btn-s btn-sm', 'Open'); ob.type = 'button'; ob.addEventListener('click', function () { window.open(it.url, '_blank'); }); row2.appendChild(ob); }
        row2.appendChild(rb); list.appendChild(row2);
      });
    });
  }

  function boot() {
    if (!document.getElementById('page-settings')) return setTimeout(boot, 400);
    document.addEventListener('shadow:settings-open', function () { render(); });
    render();
    var nv = window.nav; if (typeof nv === 'function' && !nv.__nt) { window.nav = function (p) { var r = nv.apply(this, arguments); if (p === 'settings' && !busy) render(); return r; }; window.nav.__nt = true; }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
