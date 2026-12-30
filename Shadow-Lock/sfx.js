/* Shadow Lock — ShadowSfx
   Tiny synthesized sound effects (Web Audio, no audio files). Every vibe has its own voice.
   ShadowSfx.configure({on, vol, vibe}) · ShadowSfx.play('tap'|'nav'|'on'|'off'|'success'|'undo'|'start'|'pause'|'stop'|'levelup'|'error'|'toast'|'modal'|'vibe') */
(function (root) {
  'use strict';
  var cfg = { on: true, vol: 0.5, vibe: 'midnight' }, ctx = null, master = null, wet = null, last = {};

  /* voice per vibe: wave, pitch multiplier, brightness (lowpass Hz), echo amount, overtone (bell) amount, tick (noise click) */
  var VOICES = {
    midnight: { w: 'sine', p: 1,    lp: 6000, echo: .12, bell: 0,   tick: 0 },
    aurora:   { w: 'sine', p: 1.12, lp: 7000, echo: .38, bell: .25, tick: 0 },
    sakura:   { w: 'triangle', p: 1.26, lp: 8000, echo: .22, bell: .55, tick: 0 },
    ember:    { w: 'triangle', p: .84, lp: 3200, echo: .1,  bell: 0,   tick: .1 },
    terminal: { w: 'square', p: 1,  lp: 2600, echo: 0,   bell: 0,   tick: .15 },
    synth:    { w: 'sawtooth', p: .94, lp: 4200, echo: .32, bell: 0, tick: 0, detune: 9 },
    noir:     { w: 'sine', p: .74,  lp: 2400, echo: .05, bell: 0,   tick: .35 },
    black:    { w: 'sine', p: .8,   lp: 2600, echo: .03, bell: 0,   tick: .3  },
    paper:    { w: 'triangle', p: 1.05, lp: 5000, echo: .04, bell: .12, tick: .55 }
  };
  var v = function () { return VOICES[cfg.vibe] || VOICES.midnight; };

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = root.AudioContext || root.webkitAudioContext; if (!AC) return null;
    ctx = new AC();
    var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 6;
    master = ctx.createGain(); master.connect(comp); comp.connect(ctx.destination);
    var d = ctx.createDelay(.6); d.delayTime.value = .17;
    var fb = ctx.createGain(); fb.gain.value = .38; wet = ctx.createGain(); wet.gain.value = 1;
    var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
    wet.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(master);
    return ctx;
  }

  /* one voiced note */
  function note(freq, t0, dur, o) {
    o = o || {}; var c = ctx, V = v(), vol = (o.vol == null ? .5 : o.vol);
    var f = freq * V.p, out = c.createGain(), flt = c.createBiquadFilter();
    flt.type = 'lowpass'; flt.frequency.value = o.lp || V.lp; flt.Q.value = .6;
    var a = o.attack || .006, end = t0 + dur;
    out.gain.setValueAtTime(0.0001, t0);
    out.gain.exponentialRampToValueAtTime(vol, t0 + a);
    out.gain.exponentialRampToValueAtTime(0.0001, end);
    out.connect(flt); flt.connect(master);
    if (V.echo) { var s = c.createGain(); s.gain.value = V.echo * (o.echo == null ? 1 : o.echo); flt.connect(s); s.connect(wet); }
    function osc(type, fr, g, det) {
      var os = c.createOscillator(), gg = c.createGain(); os.type = type; os.frequency.setValueAtTime(fr, t0);
      if (o.to) os.frequency.exponentialRampToValueAtTime(o.to * V.p, end);
      if (det) os.detune.value = det; gg.gain.value = g; os.connect(gg); gg.connect(out); os.start(t0); os.stop(end + .05);
    }
    osc(V.w, f, 1);
    if (V.detune) osc(V.w, f, .7, V.detune);
    if (V.bell) osc('sine', f * 2.76, V.bell * .5);
    if (V.bell) osc('sine', f * 5.4, V.bell * .18);
  }
  /* noise tick (wood / key click) */
  function tick(t0, vol, hp) {
    var c = ctx, n = Math.floor(c.sampleRate * .03), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
    var s = c.createBufferSource(); s.buffer = b;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = hp || 1800; f.Q.value = 1.2;
    var g = c.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(master); s.start(t0);
  }
  function whoosh(t0, dur, vol, from, to) {
    var c = ctx, n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    var s = c.createBufferSource(); s.buffer = b;
    var f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.4;
    f.frequency.setValueAtTime(from, t0); f.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    var g = c.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + dur * .35); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0);
  }

  var C5 = 523.25;
  var SOUNDS = {
    tap:     function (t) { var V = v(); note(880, t, .09, { vol: .22 }); if (V.tick) tick(t, V.tick * .5, 2400); },
    nav:     function (t) { note(660, t, .09, { vol: .2 }); note(880, t + .055, .12, { vol: .22 }); },
    on:      function (t) { note(587, t, .1, { vol: .28 }); note(880, t + .07, .16, { vol: .3 }); },
    off:     function (t) { note(880, t, .1, { vol: .26 }); note(520, t + .07, .16, { vol: .26 }); },
    success: function (t) { [C5, C5 * 1.26, C5 * 1.5].forEach(function (f, i) { note(f, t + i * .075, .28, { vol: .32 }); }); if (v().tick) tick(t, v().tick * .6, 1400); },
    undo:    function (t) { note(660, t, .1, { vol: .24 }); note(440, t + .07, .16, { vol: .24 }); },
    start:   function (t) { note(330, t, .22, { vol: .32, to: 660 }); note(990, t + .16, .24, { vol: .26 }); if (v().tick) tick(t, v().tick, 1600); },
    pause:   function (t) { note(660, t, .1, { vol: .26 }); note(495, t + .08, .18, { vol: .24 }); },
    stop:    function (t) { note(523, t, .12, { vol: .28 }); note(392, t + .1, .14, { vol: .26 }); note(262, t + .2, .3, { vol: .28 }); },
    levelup: function (t) { [1, 1.26, 1.5, 2, 2.52].forEach(function (m, i) { note(C5 * m, t + i * .09, .5, { vol: .34, echo: 1.4 }); }); [1, 1.26, 1.5, 2].forEach(function (m) { note(C5 * m, t + .5, .9, { vol: .2, attack: .02, echo: 1.6 }); }); },
    error:   function (t) { var s = v(); note(196, t, .12, { vol: .3, lp: 1800 }); note(165, t + .13, .2, { vol: .3, lp: 1800 }); if (s.tick) tick(t, s.tick, 700); },
    toast:   function (t) { note(1175, t, .22, { vol: .2 }); note(1568, t + .06, .26, { vol: .16 }); },
    modal:   function (t) { whoosh(t, .16, .12, 500, 2400); note(740, t + .06, .12, { vol: .12 }); },
    vibe:    function (t) { note(330, t, .5, { vol: .26, to: 1320, attack: .02, echo: 1.6 }); note(660, t + .12, .5, { vol: .16, to: 1760, echo: 1.6 }); }
  };
  var GAP = { tap: 40, nav: 60, toast: 120, modal: 150, success: 90 };

  function play(name) {
    if (!cfg.on || !SOUNDS[name]) return;
    var now = Date.now(); if (last[name] && now - last[name] < (GAP[name] || 70)) return; last[name] = now;
    try {
      if (!ensure()) return;
      master.gain.value = Math.pow(Math.max(0, Math.min(1, cfg.vol)), 1.6);
      SOUNDS[name](ctx.currentTime + .005);
    } catch (e) { /* audio is never allowed to break the app */ }
  }
  function configure(c) {
    if (!c) return;
    if (c.on != null) cfg.on = !!c.on;
    if (c.vol != null && isFinite(c.vol)) cfg.vol = Math.max(0, Math.min(1, +c.vol));
    if (c.vibe) cfg.vibe = c.vibe;
    if (ctx && master) master.gain.value = Math.pow(cfg.vol, 1.6);
  }
  root.ShadowSfx = { prime: function () { try { ensure(); } catch (e) {} }, play: play, configure: configure, get: function () { return { on: cfg.on, vol: cfg.vol, vibe: cfg.vibe }; }, names: Object.keys(SOUNDS) };
})(typeof window !== 'undefined' ? window : this);
