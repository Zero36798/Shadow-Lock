// Small visual/audio effects shared by the popup and the floating widget.

function flReducedMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Confetti burst from (x, y) inside `container` (a shadow root, body, or element).
function flConfetti(container, x, y, { count = 90, fixed = true } = {}) {
  if (flReducedMotion()) return;
  const canvas = document.createElement("canvas");
  const w = fixed ? window.innerWidth : container.clientWidth;
  const h = fixed ? window.innerHeight : container.clientHeight;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = w * dpr; canvas.height = h * dpr;
  canvas.style.cssText = `position:${fixed ? "fixed" : "absolute"};left:0;top:0;width:${w}px;height:${h}px;pointer-events:none;z-index:2147483647`;
  container.appendChild(canvas);
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  const colors = ["#4f8ef7", "#e6bc58", "#ffffff", "#7c5cdb", "#ff8fa3", "#b6f2a5"];
  const parts = Array.from({ length: count }, () => {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4;
    const v = 5 + Math.random() * 8;
    return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 3 + Math.random() * 4, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: colors[(Math.random() * colors.length) | 0] };
  });
  const start = performance.now();
  (function frame(now) {
    const t = now - start;
    ctx.clearRect(0, 0, w, h);
    parts.forEach((p) => {
      p.vy += 0.22; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t / 2600);
      ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c;
      ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
      ctx.restore();
    });
    if (t < 2600) requestAnimationFrame(frame); else canvas.remove();
  })(start);
}

// Soft two-note chime. Silently does nothing if the browser blocks audio.
function flChime() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    const ac = new AC();
    [[659.25, 0], [880, 0.16]].forEach(([f, d]) => {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ac.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.12, ac.currentTime + d + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + d + 0.6);
      o.connect(g); g.connect(ac.destination); o.start(ac.currentTime + d); o.stop(ac.currentTime + d + 0.65);
    });
    setTimeout(() => ac.close().catch(() => {}), 1500);
  } catch (e) { /* ignore */ }
}
