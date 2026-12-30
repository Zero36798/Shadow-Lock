/* ==========================================================================
   Shadow Lock — Vibes
   One source of truth for the look of every surface: app, popup, block page
   and the on-page stopwatch. A vibe is a whole mood (surfaces, text, radius,
   type, background, glow), not just an accent colour.
   ShadowVibes.apply(id, {acc, sec}, element?)  -> sets CSS variables inline
   ========================================================================== */
(function (root) {
  'use strict';
  var SANS = "Inter,system-ui,-apple-system,'Segoe UI',sans-serif";
  var MONO = "'JetBrains Mono',ui-monospace,Consolas,monospace";
  var SYSMONO = "ui-monospace,'SF Mono','Cascadia Mono',Consolas,'Liberation Mono',Menlo,monospace";
  var ROUND = "ui-rounded,'SF Pro Rounded','Nunito','Quicksand',Inter,system-ui,sans-serif";
  var SERIF = "'Iowan Old Style','Palatino Linotype',Palatino,Georgia,'Times New Roman',serif";
  var mix = function (v, p) { return 'color-mix(in srgb,var(--' + v + ') ' + p + '%,transparent)'; };

  var VIBES = {
    midnight: {
      name: 'Midnight', tag: 'Deep blue, calm glow', dark: true, acc: '#4f8ef7', sec: '#7c5cdb',
      bg: ['#07080d', '#0c0e16', '#10131e', '#151828', '#1a1e2e'], t: ['#e2e6f0', '#8892a8', '#4a5370', '#272f48'],
      wr: '255,255,255', card: '16,19,30', sb: '12,14,22', r: [4, 8, 12, 16], fs: SANS, fm: MONO, fd: SANS,
      shadow: '0 10px 34px rgba(0,0,0,.28)', sw: ['#07080d', '#4f8ef7', '#7c5cdb'],
      body: 'radial-gradient(ellipse 520px 460px at 4% 14%,' + mix('blue', 30) + ',transparent 70%),radial-gradient(ellipse 560px 520px at 14% 88%,' + mix('purple', 28) + ',transparent 70%),radial-gradient(ellipse 700px 600px at 92% 80%,' + mix('purple', 16) + ',transparent 70%),radial-gradient(ellipse 600px 400px at 70% -5%,' + mix('blue', 12) + ',transparent 70%)'
    },
    aurora: {
      name: 'Aurora', tag: 'Northern lights, glassy', dark: true, acc: '#2dd4bf', sec: '#a78bfa',
      bg: ['#03100f', '#061918', '#0a2423', '#0f2f2d', '#153b39'], t: ['#e6fbf7', '#8fbab3', '#52827b', '#244340'],
      wr: '230,255,250', card: '8,30,29', sb: '4,20,19', r: [6, 10, 15, 22], fs: SANS, fm: MONO, fd: SANS,
      shadow: '0 14px 44px rgba(0,16,14,.45)', sw: ['#03100f', '#2dd4bf', '#a78bfa'],
      body: 'radial-gradient(ellipse 900px 380px at 12% -8%,' + mix('blue', 34) + ',transparent 70%),radial-gradient(ellipse 800px 420px at 88% 8%,' + mix('purple', 30) + ',transparent 72%),radial-gradient(ellipse 1000px 460px at 50% 112%,' + mix('blue', 22) + ',transparent 72%),linear-gradient(160deg,transparent 40%,' + mix('purple', 7) + ' 70%,transparent)'
    },
    sakura: {
      name: 'Sakura', tag: 'Plum night, soft and round', dark: true, acc: '#f472b6', sec: '#c084fc',
      bg: ['#120a14', '#1a0f1c', '#241527', '#2e1b32', '#39233e'], t: ['#fdeef6', '#cba1ba', '#8c657c', '#4d3246'],
      wr: '255,230,245', card: '36,21,38', sb: '26,15,28', r: [8, 12, 18, 26], fs: ROUND, fm: MONO, fd: ROUND,
      shadow: '0 14px 40px rgba(18,4,20,.5)', sw: ['#120a14', '#f472b6', '#c084fc'],
      body: 'radial-gradient(ellipse 620px 520px at 8% 10%,' + mix('blue', 26) + ',transparent 70%),radial-gradient(ellipse 560px 560px at 96% 92%,' + mix('purple', 24) + ',transparent 70%),radial-gradient(circle 240px at 82% 12%,' + mix('blue', 14) + ',transparent 70%),radial-gradient(circle 180px at 20% 80%,' + mix('purple', 12) + ',transparent 70%)'
    },
    ember: {
      name: 'Ember', tag: 'Warm charcoal, glowing edges', dark: true, acc: '#f97316', sec: '#ef4444',
      bg: ['#0b0705', '#130c08', '#1c120c', '#261811', '#311f16'], t: ['#fbeee0', '#b99d85', '#7d6552', '#41332a'],
      wr: '255,236,220', card: '26,16,11', sb: '18,11,8', r: [4, 8, 12, 16], fs: SANS, fm: MONO, fd: SANS,
      shadow: '0 12px 38px rgba(20,6,0,.5)', sw: ['#0b0705', '#f97316', '#ef4444'],
      body: 'radial-gradient(ellipse 720px 420px at 50% 118%,' + mix('blue', 30) + ',transparent 70%),radial-gradient(ellipse 520px 380px at 0% 0%,' + mix('purple', 16) + ',transparent 70%),radial-gradient(ellipse 420px 320px at 100% 30%,' + mix('blue', 10) + ',transparent 70%)'
    },
    terminal: {
      name: 'Terminal', tag: 'Phosphor green, all mono', dark: true, acc: '#19c37d', sec: '#06b6d4', onAcc: '#02140b',
      bg: ['#000000', '#040a05', '#08120a', '#0d1b10', '#122515'], t: ['#d4ffe2', '#6dbb88', '#3b7a52', '#1b3d29'],
      wr: '140,255,190', card: '4,12,7', sb: '2,8,4', r: [0, 2, 3, 4], fs: SYSMONO, fm: MONO, fd: SYSMONO,
      shadow: '0 0 0 1px rgba(25,195,125,.08),0 10px 30px rgba(0,0,0,.5)', sw: ['#000000', '#19c37d', '#06b6d4'],
      body: 'radial-gradient(ellipse 700px 500px at 100% 0%,' + mix('blue', 10) + ',transparent 70%),radial-gradient(ellipse 600px 400px at 0% 100%,' + mix('purple', 7) + ',transparent 70%)'
    },
    synth: {
      name: 'Synthwave', tag: 'Neon dusk, retro grid', dark: true, acc: '#ff2e97', sec: '#22d3ee',
      bg: ['#0a0420', '#10072b', '#190b3a', '#220f4b', '#2c155e'], t: ['#f7ebff', '#bb9fdc', '#7e62a6', '#42295f'],
      wr: '240,220,255', card: '24,10,56', sb: '16,7,40', r: [2, 6, 10, 14], fs: SANS, fm: MONO, fd: SANS,
      shadow: '0 14px 44px rgba(10,0,40,.55)', sw: ['#0a0420', '#ff2e97', '#22d3ee'],
      body: 'radial-gradient(ellipse 800px 360px at 50% 108%,' + mix('blue', 34) + ',transparent 68%),radial-gradient(ellipse 600px 420px at 100% -6%,' + mix('purple', 30) + ',transparent 70%),radial-gradient(ellipse 500px 380px at 0% 14%,' + mix('blue', 14) + ',transparent 70%)'
    },
    black: {
      name: 'Black', tag: 'Pure black, flat, easy on OLED', dark: true, acc: '#3b82f6', sec: '#8b5cf6',
      bg: ['#000000', '#0a0a0a', '#111111', '#191919', '#242424'], t: ['#f5f5f5', '#a3a3a3', '#6e6e6e', '#333333'],
      wr: '255,255,255', card: '17,17,17', sb: '0,0,0', r: [4, 8, 12, 16], fs: SANS, fm: MONO, fd: SANS,
      shadow: '0 10px 30px rgba(0,0,0,.7)', sw: ['#000000', '#3b82f6', '#f5f5f5'],
      body: 'none'
    },
    noir: {
      name: 'Noir', tag: 'Ink black, editorial serif', dark: true, acc: '#e11d48', sec: '#fb7185',
      bg: ['#070707', '#0e0e0e', '#151515', '#1d1d1d', '#262626'], t: ['#f4f4f2', '#a6a6a2', '#6c6c69', '#363634'],
      wr: '255,255,255', card: '16,16,16', sb: '10,10,10', r: [2, 4, 6, 8], fs: SANS, fm: MONO, fd: SERIF,
      shadow: '0 8px 28px rgba(0,0,0,.55)', sw: ['#070707', '#e11d48', '#f4f4f2'],
      body: 'radial-gradient(ellipse 800px 420px at 50% -12%,rgba(255,255,255,.06),transparent 70%),radial-gradient(ellipse 500px 400px at 100% 100%,' + mix('blue', 10) + ',transparent 70%)'
    },
    paper: {
      name: 'Paper', tag: 'Warm light, soft shadows', dark: false, acc: '#4f46e5', sec: '#db2777',
      bg: ['#f2ede3', '#f8f4ec', '#fffdf8', '#f0eadf', '#e6dfd0'], t: ['#1d1b24', '#58545f', '#8d8894', '#d2cbbd'],
      wr: '40,34,52', card: '255,253,248', sb: '248,243,234', r: [6, 10, 14, 18], fs: SANS, fm: MONO, fd: SANS,
      shadow: '0 10px 30px rgba(60,44,20,.10),0 1px 0 rgba(255,255,255,.7) inset', sw: ['#f2ede3', '#4f46e5', '#db2777'],
      body: 'radial-gradient(ellipse 700px 460px at 0% 0%,' + mix('blue', 10) + ',transparent 70%),radial-gradient(ellipse 640px 460px at 100% 100%,' + mix('purple', 9) + ',transparent 70%)'
    }
  };
  var ORDER = ['midnight', 'black', 'aurora', 'sakura', 'ember', 'terminal', 'synth', 'noir', 'paper'];
  var HEX = /^#[0-9a-f]{6}$/i;

  function rgbOf(hex) { var h = hex.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function alpha(hex, a) { var c = rgbOf(hex); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function lum(hex) { var c = rgbOf(hex).map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; }
  /* readable text on top of the accent colour */
  function onAccent(hex, v) { if (v && v.onAcc) return v.onAcc; return lum(hex) > .52 ? '#0b0d12' : '#ffffff'; }

  function get(id) { return VIBES[id] || VIBES.midnight; }

  /* every CSS variable a vibe sets (also used by the on-page widget, which lives in a shadow root) */
  function vars(id, theme) {
    var v = get(id), acc = theme && HEX.test(theme.acc || '') ? theme.acc : v.acc, sec = theme && HEX.test(theme.sec || '') ? theme.sec : v.sec;
    var o = {
      '--blue': acc, '--accent': acc, '--purple': sec, '--on-acc': onAccent(acc, v),
      '--bd': alpha(acc, .12), '--bg': alpha(acc, .22), '--ba': alpha(acc, .18),
      '--bg0-rgb': rgbOf(v.bg[0]).join(','), '--bg0': v.bg[0], '--bg1': v.bg[1], '--bg2': v.bg[2], '--bg3': v.bg[3], '--bg4': v.bg[4],
      '--t1': v.t[0], '--t2': v.t[1], '--t3': v.t[2], '--t4': v.t[3],
      '--wr': v.wr, '--b1': 'rgba(' + v.wr + ',' + (v.dark ? '.07' : '.10') + ')', '--b2': 'rgba(' + v.wr + ',' + (v.dark ? '.035' : '.05') + ')',
      '--card-rgb': v.card, '--sb-rgb': v.sb,
      '--r4': v.r[0] + 'px', '--r8': v.r[1] + 'px', '--r12': v.r[2] + 'px', '--r16': v.r[3] + 'px',
      '--fs': v.fs, '--fm': v.fm, '--fd': v.fd, '--body-bg': v.body, '--card-shadow': v.shadow,
      '--glow': alpha(acc, v.dark ? .35 : .22)
    };
    return o;
  }

  function apply(id, theme, el) {
    id = VIBES[id] ? id : 'midnight';
    var target = el || root.document.documentElement, o = vars(id, theme), k;
    for (k in o) target.style.setProperty(k, o[k]);
    target.style.setProperty('color-scheme', get(id).dark ? 'dark' : 'light');
    if (!el) { try { root.document.documentElement.setAttribute('data-vibe', id); } catch (e) {} }
    return id;
  }

  /* remember the choice synchronously so the next page paints in the right vibe on first frame */
  var KEY = 'sl-vibe';
  function remember(id, theme) { try { localStorage.setItem(KEY, JSON.stringify({ v: id, a: theme && theme.acc, s: theme && theme.sec })); } catch (e) {} }
  function recall() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }

  root.ShadowVibes = { list: VIBES, order: ORDER, get: get, vars: vars, apply: apply, remember: remember, recall: recall, onAccent: onAccent, alpha: alpha, HEX: HEX };

  /* paint instantly from the cached choice (pages only — content scripts have their own localStorage) */
  try {
    if (root.document && root.document.documentElement && location.protocol === 'chrome-extension:') {
      var c = recall();
      if (c && VIBES[c.v]) apply(c.v, { acc: c.a, sec: c.s });
    }
  } catch (e) {}
})(typeof window !== 'undefined' ? window : this);
