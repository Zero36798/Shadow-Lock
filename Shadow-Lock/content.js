(function () {
  if (window.__focusLockWidgetInjected) return;
  window.__focusLockWidgetInjected = true;

  const HOST_ID = "focus-lock-widget-host";

  const WIDGET_CSS = `
    :host {
      --fl-accent: #4f8ef7;
      --fl-sec: #7c5cdb;
      --fl-card: 10,12,20; --fl-wr: 255,255,255; --fl-t1: #e2e6f0; --fl-t2: #8892a8; --fl-on: #fff;
      all: initial;
      position: fixed;
      top: 0;
      left: 0;
      will-change: transform;
      contain: layout style;
      z-index: 2147483647;
      font-family: Inter, system-ui, -apple-system, "Segoe UI", sans-serif;
      color-scheme: dark;
      isolation: isolate;
    }
    * { box-sizing: border-box; }

    .fl-widget {
      position: relative;
      display: flex;
      align-items: center;
      gap: 8px;
      width: max-content;
      min-height: 48px;
      padding: 6px 8px 6px 11px;
      border: 1px solid color-mix(in srgb,var(--fl-accent) 22%,transparent);
      border-radius: 999px;
      background:
        radial-gradient(100px 50px at 18% 0%, color-mix(in srgb,var(--fl-accent) 8%,transparent), transparent 72%),
        rgba(var(--fl-card),.97);
      box-shadow: 0 4px 12px rgba(0,0,0,.4), inset 0 1px 0 rgba(var(--fl-wr),.05);
      user-select: none;
      opacity: 0;
      transform: translateY(-5px) scale(.97);
      transition: opacity .32s cubic-bezier(.22,1,.36,1), transform .42s cubic-bezier(.34,1.4,.5,1), box-shadow .3s ease, border-color .3s ease;
    }
    .fl-widget::before {
      content: "";
      position: absolute;
      left: 16px; right: 16px; top: -1px; height: 1px;
      background: linear-gradient(90deg, transparent, color-mix(in srgb,var(--fl-accent) 55%,transparent), transparent);
      opacity: .75;
    }
    .fl-widget.fl-in { opacity: 1; transform: none; }
    .fl-widget:hover {
      border-color: color-mix(in srgb,var(--fl-accent) 34%,transparent);
      box-shadow: 0 15px 35px rgba(0,0,0,.38), 0 0 32px color-mix(in srgb,var(--fl-accent) 12%,transparent), inset 0 1px 0 rgba(var(--fl-wr),.06);
    }

    .fl-drag {
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 66px;
      padding: 2px 2px;
      cursor: grab;
      touch-action: none;
    }
    .fl-drag:active { cursor: grabbing; }

    .fl-dot {
      width: 7px; height: 7px; flex: 0 0 auto;
      border-radius: 50%;
      background: #556170;
      transition: background .2s ease, box-shadow .2s ease;
    }
    .fl-dot.running {
      background: var(--fl-accent);
      box-shadow: 0 0 0 3px color-mix(in srgb,var(--fl-accent) 10%,transparent), 0 0 12px color-mix(in srgb,var(--fl-accent) 60%,transparent);
    }
    @keyframes fl-dot-pulse { 50% { box-shadow: 0 0 0 5px color-mix(in srgb,var(--fl-accent) 0%,transparent), 0 0 14px color-mix(in srgb,var(--fl-accent) 80%,transparent); } }

    .fl-mode { font-size:10px; letter-spacing:.06em; text-transform:uppercase; opacity:.75; max-width:120px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; margin-left:6px; }
    .fl-mode[hidden] { display:none; }
    .fl-mode { display:none !important; }
    .fl-time {
      min-width: 59px;
      color: var(--fl-t1);
      font-family: "JetBrains Mono", ui-monospace, Consolas, monospace;
      font-size: 12.5px;
      font-weight: 750;
      letter-spacing: .25px;
      line-height: 1;
    }

    .fl-ring-wrap { position: relative; width: 34px; height: 34px; flex: 0 0 auto; }
    .fl-progress-ring { position:absolute; inset:0; width:34px; height:34px; transform:rotate(-90deg); }
    .fl-ring-track { fill:none; stroke:rgba(var(--fl-wr),.075); stroke-width:2.8; }
    .fl-ring-fill {
      fill:none; stroke:var(--fl-accent); stroke-width:2.8; stroke-linecap:round;
      stroke-dasharray:81.68; stroke-dashoffset:81.68;
      transition:stroke-dashoffset .45s ease, stroke .25s ease;
    }
    .fl-ring-fill.goal-met { stroke:#e6bc58; }

    .fl-btn {
      width: 29px; height: 29px; flex: 0 0 auto;
      display:flex; align-items:center; justify-content:center;
      padding:0; border:1px solid rgba(var(--fl-wr),.07); border-radius:50%;
      background:rgba(var(--fl-wr),.045); color:var(--fl-t2); font-size:12px;
      cursor:pointer;
      transition:transform .12s ease, background .15s ease, color .15s ease, border-color .15s ease, box-shadow .15s ease;
    }
    .fl-btn:hover { color:var(--fl-t1); background:rgba(var(--fl-wr),.09); border-color:rgba(var(--fl-wr),.13); }
    .fl-btn:active { transform:scale(.90); }
    .fl-play {
      position:absolute; inset:3px; width:28px; height:28px;
      border:none; color:#fff;
      background:linear-gradient(135deg,var(--fl-accent),var(--fl-sec)); color:var(--fl-on);
      box-shadow:0 5px 14px color-mix(in srgb,var(--fl-accent) 23%,transparent), inset 0 1px 0 rgba(var(--fl-wr),.26);
    }
    .fl-play.running { background:linear-gradient(135deg,#22c55e,#16a34a); }
    .fl-play:hover { color:#fff; box-shadow:0 7px 16px color-mix(in srgb,var(--fl-accent) 30%,transparent), inset 0 1px 0 rgba(var(--fl-wr),.3); }

    .fl-panel {
      position:absolute;
      top:calc(100% + 8px);
      right:0;
      width:232px;
      padding:13px;
      border:1px solid color-mix(in srgb,var(--fl-accent) 20%,transparent);
      border-radius:15px;
      background:rgba(var(--fl-card),.98);
      box-shadow:0 8px 20px rgba(0,0,0,.5), inset 0 1px 0 rgba(var(--fl-wr),.04);
      opacity:0;
      transform:translateY(-5px) scale(.985);
      transform-origin:top right;
      transition:opacity .16s ease, transform .16s ease;
    }
    .fl-panel.open { opacity:1; transform:none; }
    .fl-panel.fl-panel-left { left:0; right:auto; transform-origin:top left; }
    .fl-panel.fl-panel-up { top:auto; bottom:calc(100% + 8px); transform-origin:bottom right; }
    .fl-panel.fl-panel-left.fl-panel-up { transform-origin:bottom left; }

    .fl-panel::before { content:""; position:absolute; left:15px; right:15px; top:-1px; height:1px; background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--fl-accent) 48%,transparent),transparent); }
    .fl-panel-row { display:flex; align-items:center; justify-content:space-between; gap:12px; padding:6px 2px; font-size:11.5px; color:var(--fl-t2); }
    .fl-panel-row + .fl-panel-row { border-top:1px solid rgba(var(--fl-wr),.045); }
    .fl-panel-row span:last-child { color:var(--fl-accent); font-family:"JetBrains Mono",ui-monospace,Consolas,monospace; font-weight:750; }

    .fl-subject-dropdown { position:relative; margin-bottom:9px; }
    .fl-subject-btn {
      width:100%; display:flex; align-items:center; justify-content:space-between; gap:10px;
      padding:8px 10px; border:1px solid rgba(var(--fl-wr),.08); border-radius:9px;
      color:var(--fl-t2); background:rgba(var(--fl-wr),.035); font-size:11px; cursor:pointer;
      transition:border-color .15s ease, background .15s ease;
    }
    .fl-subject-btn:hover, .fl-subject-btn.open { border-color:color-mix(in srgb,var(--fl-accent) 32%,transparent); background:color-mix(in srgb,var(--fl-accent) 6%,transparent); }
    .fl-subject-btn:disabled { opacity:.5; cursor:not-allowed; }
    .fl-subject-btn-label { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .fl-chevron { flex:0 0 auto; color:var(--fl-accent); transition:transform .15s ease; }
    .fl-subject-btn.open .fl-chevron { transform:rotate(180deg); }

    .fl-subject-list {
      position:absolute; top:calc(100% + 5px); left:0; right:0; z-index:20; padding:4px;
      max-height:180px; overflow-y:auto; border:1px solid color-mix(in srgb,var(--fl-accent) 22%,transparent); border-radius:9px;
      background:#111a24; box-shadow:0 14px 35px rgba(0,0,0,.48);
    }
    .fl-subject-option { padding:7px 9px; border-radius:6px; color:var(--fl-t2); font-size:11px; cursor:pointer; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; transition:background .12s ease, color .12s ease; }
    .fl-subject-option:hover { background:color-mix(in srgb,var(--fl-accent) 10%,transparent); color:var(--fl-t1); }
    .fl-subject-option.selected { background:var(--fl-accent); color:var(--fl-on); font-weight:700; }
    .fl-subject-option.add-new { margin-top:4px; padding-top:8px; color:var(--fl-accent); border-top:1px solid rgba(var(--fl-wr),.06); }
    .fl-subject-option.add-new:hover { background:color-mix(in srgb,var(--fl-accent) 8%,transparent); }
    .fl-lvl { margin:0 0 8px; padding:8px 10px; border:1px solid rgba(var(--fl-wr),.07); border-radius:10px; background:rgba(var(--fl-wr),.03); }
    .fl-lvl-text { display:block; font:600 10px "JetBrains Mono",ui-monospace,Consolas,monospace; letter-spacing:.7px; color:var(--fl-t2); margin-bottom:6px; }
    .fl-lvl-bar { height:4px; border-radius:4px; background:rgba(var(--fl-wr),.07); overflow:hidden; }
    .fl-lvl-bar i { display:block; height:100%; width:0; border-radius:4px; background:linear-gradient(90deg,var(--fl-accent),var(--fl-sec)); transition:width .5s ease; }
    .fl-mv { margin:0 0 8px; padding:8px 10px; border-radius:10px; font-size:11.5px; line-height:1.45; color:var(--fl-t1); border:1px solid rgba(79,142,247,.25); background:rgba(79,142,247,.08); }
    .fl-mv[data-tone=green] { border-color:rgba(34,197,94,.35); background:rgba(34,197,94,.09); }
    .fl-mv[data-tone=amber] { border-color:rgba(245,158,11,.38); background:rgba(245,158,11,.09); }
    .fl-mv[data-tone=gold] { border-color:rgba(219,169,74,.45); background:rgba(219,169,74,.1); }
    .fl-panel-divider { height:1px; background:rgba(var(--fl-wr),.06); margin:9px 0 7px; }

    .fl-streak { display:flex; align-items:center; justify-content:center; gap:5px; padding-top:9px; margin-top:5px; border-top:1px solid rgba(var(--fl-wr),.06); color:#6a7390; font-size:10.5px; font-weight:650; }
    .fl-streak.active { color:#eef4f2; }
    .fl-streak .fl-flame { filter:grayscale(1); opacity:.35; }
    .fl-streak.active .fl-flame { filter:none; opacity:1; }
    .fl-link { width:100%; margin-top:7px; padding:5px 0; border:0; background:none; color:var(--fl-accent); font-size:10.5px; font-weight:700; cursor:pointer; }
    .fl-link:hover { color:#6de7d4; }

    /* Compact mode: the ring stays visible with elapsed minutes in the centre.
       A single click starts/pauses; double-click expands. */
    .fl-widget.fl-collapsed {
      width:58px; height:58px; min-height:58px; padding:3px; gap:0; justify-content:center; border-radius:50%;
      border-color:color-mix(in srgb,var(--fl-accent) 30%,transparent);
    }
    .fl-widget.fl-collapsed .fl-drag { position:absolute; inset:0; z-index:3; width:100%; min-width:0; height:100%; padding:0; justify-content:center; cursor:grab; }
    .fl-widget.fl-collapsed .fl-dot { display:none; }
    .fl-widget.fl-collapsed .fl-ring-wrap { display:block; width:50px; height:50px; }
    .fl-widget.fl-collapsed .fl-progress-ring { width:50px; height:50px; }
    .fl-widget.fl-collapsed .fl-ring-track, .fl-widget.fl-collapsed .fl-ring-fill { stroke-width:2.5; }
    .fl-widget.fl-collapsed .fl-time { position:absolute; left:50%; top:50%; min-width:0; transform:translate(-50%,-50%); z-index:4; width:max-content; max-width:46px; overflow:hidden; text-overflow:ellipsis; text-align:center; font-size:11px; line-height:1; letter-spacing:-.2px; }
    .fl-widget.fl-collapsed .fl-btn { display:none; }
    .fl-widget.fl-collapsed .fl-play { display:none; }
    @keyframes fl-compact-breathe { 50% { box-shadow:0 16px 34px rgba(0,0,0,.38), 0 0 28px color-mix(in srgb,var(--fl-accent) 16%,transparent), inset 0 1px 0 rgba(var(--fl-wr),.05); } }

    .fl-widget { cursor: grab; touch-action: none; }
    .fl-widget.fl-dragging {
      cursor: grabbing !important;
      transition: none !important;
      animation: none !important;
      backdrop-filter: none !important;
      -webkit-backdrop-filter: none !important;
      background: rgba(var(--fl-card),.97) !important;
      box-shadow: 0 8px 20px rgba(0,0,0,.36) !important;
    }
    .fl-widget.fl-dragging .fl-dot { animation: none !important; transition: none !important; }
    .fl-widget.fl-dragging .fl-ring-fill { filter: none !important; transition: none !important; }

    /* Control center */
    .fl-cc-title { margin:2px 2px 7px; color:var(--fl-t2); font-size:9.5px; font-weight:750; letter-spacing:.9px; text-transform:uppercase; }
    .fl-cc-lock {
      width:100%; display:flex; align-items:center; gap:9px; padding:8px 10px; margin-bottom:9px;
      border:1px solid rgba(var(--fl-wr),.08); border-radius:10px; background:rgba(var(--fl-wr),.035);
      color:var(--fl-t2); text-align:left; font:inherit; cursor:pointer;
      transition:border-color .15s ease, background .15s ease;
    }
    .fl-cc-lock:hover { border-color:color-mix(in srgb,var(--fl-accent) 32%,transparent); background:color-mix(in srgb,var(--fl-accent) 6%,transparent); }
    .fl-cc-lock-emoji { font-size:15px; flex:0 0 auto; }
    .fl-cc-lock-text { flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
    .fl-cc-lock-main { font-size:11.5px; font-weight:750; color:var(--fl-t1); }
    .fl-cc-lock-main.on { color:var(--fl-accent); }
    .fl-cc-lock-sub { font-size:10px; color:var(--fl-t2); }
    .fl-cc-lock-act { flex:0 0 auto; font-size:10px; font-weight:700; color:var(--fl-accent); }
    .fl-cc-label { margin:0 2px 5px; color:#6a7390; font-size:10px; font-weight:650; }
    .fl-chips { display:flex; gap:5px; margin-bottom:9px; }
    .fl-chip {
      flex:1; padding:6px 0; border:1px solid rgba(var(--fl-wr),.08); border-radius:8px;
      background:rgba(var(--fl-wr),.035); color:#aeb9c0; font:inherit; font-size:10.5px; font-weight:700; cursor:pointer;
      transition:background .15s ease, color .15s ease, border-color .15s ease;
    }
    .fl-chip:hover { border-color:color-mix(in srgb,var(--fl-accent) 32%,transparent); color:var(--fl-t1); }
    .fl-chip.active { background:var(--fl-accent); border-color:var(--fl-accent); color:#fff; }
    .fl-cc-actions { display:flex; gap:6px; }
    .fl-cc-btn {
      flex:1; padding:7px 0; border:1px solid rgba(var(--fl-wr),.08); border-radius:8px;
      background:rgba(var(--fl-wr),.04); color:var(--fl-t2); font:inherit; font-size:10.5px; font-weight:700; cursor:pointer;
      transition:background .15s ease, color .15s ease, border-color .15s ease;
    }
    .fl-cc-btn:disabled { opacity:.38; cursor:not-allowed; }
    .fl-cc-btn:disabled:hover { background:rgba(var(--fl-wr),.04); color:var(--fl-t2); border-color:rgba(var(--fl-wr),.08); }
    .fl-cc-btn:hover { background:rgba(var(--fl-wr),.09); color:var(--fl-t1); border-color:rgba(var(--fl-wr),.14); }

    .fl-drag:focus-visible { outline:2px solid var(--fl-accent); outline-offset:2px; border-radius:999px; }
    .fl-widget.fl-collapsed .fl-drag { border-radius:50%; }
    .fl-note {
      position:absolute; top:calc(100% + 8px); left:0; width:max-content; max-width:240px; padding:8px 11px;
      border:1px solid rgba(230,188,88,.35); border-radius:10px; background:rgba(var(--fl-card),.96);
      color:var(--fl-t1); font-size:11px; line-height:1.4; box-shadow:0 12px 30px rgba(0,0,0,.4);
    }
    .fl-add-row { display:flex; gap:4px; padding:4px 2px 2px; }
    .fl-add-input { flex:1; min-width:0; padding:6px 8px; border:1px solid color-mix(in srgb,var(--fl-accent) 35%,transparent); border-radius:7px; background:#0a1119; color:var(--fl-t1); font:inherit; font-size:11px; outline:none; }
    .fl-add-ok { padding:0 9px; border:0; border-radius:7px; background:var(--fl-accent); color:#fff; font-weight:700; font-size:11px; cursor:pointer; }
    @media print { :host { display:none !important; } }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation:none !important; transition:none !important; }
    }
  `;

  const WIDGET_HTML = `
    <div class="fl-widget" id="fl-widget">
      <div class="fl-drag" id="fl-drag" role="button" tabindex="0" aria-label="Focus timer" title="Drag to move · double-click to shrink">
        <span class="fl-dot" id="fl-dot"></span>
        <span class="fl-time" id="fl-time">00:00</span>
        <span class="fl-mode" id="fl-mode"></span>
      </div>
      <div class="fl-ring-wrap">
        <svg class="fl-progress-ring" viewBox="0 0 32 32">
          <circle class="fl-ring-track" cx="16" cy="16" r="13"></circle>
          <circle class="fl-ring-fill" id="fl-ring-fill" cx="16" cy="16" r="13"></circle>
        </svg>
        <button class="fl-btn fl-play" id="fl-play" title="Start" aria-label="Start or pause">&#9654;</button>
      </div>
      <button class="fl-btn" id="fl-reset" title="Restart (saves this run, starts a new one)" aria-label="Restart">&#8635;</button>
      <button class="fl-btn" id="fl-expand" title="Study stats" aria-label="Study stats">&#9662;</button>
    </div>
    <div class="fl-note" id="fl-note" hidden role="status"></div>
    <div class="fl-panel" id="fl-panel" hidden>
      <div class="fl-subject-dropdown" id="fl-subject-dropdown">
        <button type="button" class="fl-subject-btn" id="fl-subject-btn">
          <span class="fl-subject-btn-label" id="fl-subject-btn-label">No subject</span>
          <svg class="fl-chevron" width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </button>
        <div class="fl-subject-list" id="fl-subject-list" hidden></div>
      </div>
      <div class="fl-lvl" id="fl-lvl" hidden><span class="fl-lvl-text" id="fl-lvl-text"></span><div class="fl-lvl-bar"><i id="fl-lvl-fill"></i></div></div>
      <div class="fl-mv" id="fl-mv"></div>
      <div class="fl-panel-row"><span>Today</span><span id="fl-today">0m</span></div>
      <div class="fl-panel-row"><span>This week</span><span id="fl-week">0m</span></div>
      <div class="fl-panel-row"><span>This month</span><span id="fl-month">0m</span></div>
      <div class="fl-streak" id="fl-streak"><span class="fl-flame">&#128293;</span><span id="fl-streak-text">0 day streak</span></div>
      <div class="fl-panel-divider"></div>
      <div class="fl-cc-title">Control center</div>
      <button type="button" class="fl-cc-lock" id="fl-cc-lock">
        <span class="fl-cc-lock-emoji" id="fl-cc-lock-emoji">&#128274;</span>
        <span class="fl-cc-lock-text">
          <span class="fl-cc-lock-main" id="fl-cc-lock-main">Lock Mode</span>
          <span class="fl-cc-lock-sub" id="fl-cc-lock-sub"></span>
        </span>
        <span class="fl-cc-lock-act" id="fl-cc-lock-act">Settings</span>
      </button>
      <div class="fl-cc-label">Session target</div>
      <div class="fl-chips" id="fl-chips" role="group" aria-label="Session target">
        <button type="button" class="fl-chip" data-min="0">Free</button>
        <button type="button" class="fl-chip" data-min="25">25m</button>
        <button type="button" class="fl-chip" data-min="45">45m</button>
        <button type="button" class="fl-chip" data-min="60">60m</button>
      </div>
      <div class="fl-cc-actions">
        <button type="button" class="fl-cc-btn" id="fl-cc-stop" title="Save this run and reset to 00:00">&#9632; Stop &amp; save</button>
        <button type="button" class="fl-cc-btn" id="fl-cc-settings">&#9881; Settings</button>
      </div>
      <button class="fl-link" id="fl-open-stats">View full stats &rarr;</button>
    </div>
  `;

  async function init() {
    if (document.getElementById(HOST_ID)) return;
    const settings = await getTimerSettings();
    if (!settings.widgetEnabled) return;

    const host = document.createElement("div");
    host.id = HOST_ID;
    const shadow = host.attachShadow({ mode: "open" });
    // Same accent colour as the Shadow app (Settings → appearance).
    const applyTheme = (t) => {
      if (!t) return;
      if (window.ShadowSfx) ShadowSfx.configure({ on: t.sfx ? t.sfx.on : true, vol: t.sfx ? t.sfx.vol : 0.5, vibe: t.vibe || "midnight" });
      const V = window.ShadowVibes, ok = (x) => /^#[0-9a-f]{6}$/i.test(x || "");
      if (V) {
        const id = V.list[t.vibe] ? t.vibe : "midnight", v = V.list[id], o = V.vars(id, t), st = host.style;
        st.setProperty("--fl-accent", o["--blue"]); st.setProperty("--fl-sec", o["--purple"]);
        st.setProperty("--fl-card", v.card); st.setProperty("--fl-wr", v.wr);
        st.setProperty("--fl-t1", v.t[0]); st.setProperty("--fl-t2", v.t[1]); st.setProperty("--fl-on", o["--on-acc"]);
        st.setProperty("color-scheme", v.dark ? "dark" : "light");
        return;
      }
      if (ok(t.acc)) host.style.setProperty("--fl-accent", t.acc);
      if (ok(t.sec)) host.style.setProperty("--fl-sec", t.sec);
    };
    try {
      chrome.storage.local.get("shadowTheme").then((g) => applyTheme(g.shadowTheme));
      chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && ch.shadowTheme) applyTheme(ch.shadowTheme.newValue); });
    } catch (e) {}
    shadow.innerHTML = `<style>${WIDGET_CSS}</style>${WIDGET_HTML}`;
    document.documentElement.appendChild(host);

    const $ = (id) => shadow.getElementById(id);
    const widgetEl = $("fl-widget");
    const timeEl = $("fl-time");
    shadow.addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest("button"); if (!b || !window.ShadowSfx) return;
      if (b.id === "fl-play") setTimeout(() => ShadowSfx.play(b.classList.contains("running") ? "start" : "pause"), 120);
      else if (b.id === "fl-stop" || b.classList.contains("fl-stop")) ShadowSfx.play("stop");
      else ShadowSfx.play("tap");
    });
    const playBtn = $("fl-play");
    const resetBtn = $("fl-reset");
    const dot = $("fl-dot");
    const expandBtn = $("fl-expand");
    const panel = $("fl-panel");
    const noteEl = $("fl-note");
    const todayEl = $("fl-today");
    const weekEl = $("fl-week");
    const monthEl = $("fl-month");
    const openStatsBtn = $("fl-open-stats");
    const dragHandle = $("fl-drag");
    const subjectBtn = $("fl-subject-btn");
    const subjectBtnLabel = $("fl-subject-btn-label");
    const subjectList = $("fl-subject-list");
    const ringFill = $("fl-ring-fill");
    const streakRow = $("fl-streak");
    const streakText = $("fl-streak-text");
    const ccLock = $("fl-cc-lock"), ccLockEmoji = $("fl-cc-lock-emoji"), ccLockMain = $("fl-cc-lock-main");
    const ccLockSub = $("fl-cc-lock-sub"), ccLockAct = $("fl-cc-lock-act");
    const chipsEl = $("fl-chips"), ccStop = $("fl-cc-stop"), ccSettings = $("fl-cc-settings");

    const FL_RING_CIRCUMFERENCE = 2 * Math.PI * 13;
    const clampX = (x) => Math.max(4, Math.min(Math.max(4, window.innerWidth - host.offsetWidth - 4), x));
    const clampY = (y) => Math.max(4, Math.min(Math.max(4, window.innerHeight - host.offsetHeight - 4), y));

    // The pill is positioned with a transform only (left/top stay 0): moving it never
    // triggers layout, and there is no left/top "commit" step that could flicker.
    let px = 0, py = 0;
    function place(x, y) {
      px = clampX(x); py = clampY(y);
      host.style.transform = `translate3d(${px}px, ${py}px, 0)`;
    }

    const pos = await getWidgetPos();
    if (pos.x !== null && pos.y !== null) place(pos.x, pos.y);
    else place(window.innerWidth - host.offsetWidth - 18, 18);

    let cachedTimer = await getTimer();
    let snap = await loadSnapshot();
    const statsNow = () => snapshotStats({ ...snap, timer: cachedTimer });
    let collapsed = await getWidgetCollapsed();
    let cachedState = await getState();
    let dead = false;
    let noteTimer = null;
    let lastNoticeAt = cachedTimer.notice ? cachedTimer.notice.at : 0;

    // After an extension reload/update this orphaned script can no longer talk
    // to the extension: quietly remove the widget instead of throwing errors.
    function teardown() {
      if (dead) return;
      dead = true;
      clearInterval(tickInterval);
      clearInterval(beatInterval);
      host.remove();
      window.__focusLockWidgetInjected = false;
    }
    const alive = () => !!(chrome.runtime && chrome.runtime.id);
    async function safe(fn) {
      if (!alive()) { teardown(); return; }
      try { return await fn(); } catch (e) {
        if (!alive() || /context invalidated/i.test(String(e && e.message))) teardown();
        else showNote("Something went wrong \u2014 please try again.");
      }
    }

    function showNote(text) {
      noteEl.textContent = text;
      noteEl.hidden = false;
      noteEl.classList.toggle("fl-note-left", host.getBoundingClientRect().left > window.innerWidth / 2);
      if (window.innerHeight - host.getBoundingClientRect().bottom < 90) { noteEl.style.top = "auto"; noteEl.style.bottom = "calc(100% + 8px)"; }
      else { noteEl.style.top = ""; noteEl.style.bottom = ""; }
      if (host.getBoundingClientRect().left > window.innerWidth / 2) { noteEl.style.left = "auto"; noteEl.style.right = "0"; } else { noteEl.style.left = "0"; noteEl.style.right = ""; }
      clearTimeout(noteTimer);
      noteTimer = setTimeout(() => { noteEl.hidden = true; }, 7000);
    }

    // ---- Rendering -------------------------------------------------------

    function todayLive() { return statsNow().todayMs; }

    async function refreshLog() {
      snap = await loadSnapshot();
      renderRing();
      if (!panel.hasAttribute("hidden")) renderPanelStats();
    }

    function celebrate(message) {
      if (document.visibilityState !== "visible") return;
      const r = host.getBoundingClientRect();
      flConfetti(shadow, r.left + r.width / 2, r.top + r.height / 2);
      flChime();
      if (message) showNote(message);
    }

    let goalCelebrating = false, goalDay = flTodayKey();
    async function renderRing() {
      if (goalDay !== flTodayKey()) { goalDay = flTodayKey(); goalCelebrating = false; }
      const rawPct = (todayLive() / (snap.goalMin * 60000)) * 100;
      const pct = Math.min(100, Math.round(rawPct));
      // First time today's goal is reached (only while actually studying): celebrate once per day.
      if (rawPct >= 100 && cachedTimer.running && !goalCelebrating) {
        goalCelebrating = true;
        const { goalCelebratedOn } = await chrome.storage.local.get("goalCelebratedOn");
        if (goalCelebratedOn !== flTodayKey()) {
          await chrome.storage.local.set({ goalCelebratedOn: flTodayKey() });
          celebrate("Daily goal reached \u2014 amazing work! \u{1F389}");
        }
      }
      ringFill.style.strokeDashoffset = String(FL_RING_CIRCUMFERENCE * (1 - pct / 100));
      ringFill.classList.toggle("goal-met", pct >= 100);
      const streak = statsNow().streak;
      streakText.textContent = streak === 1 ? "1 day streak" : `${streak} day streak`;
      streakRow.classList.toggle("active", streak > 0);
    }

    function renderPanelStats() {
      const st = statsNow();
      todayEl.textContent = formatDuration(st.todayMs);
      weekEl.textContent = formatDuration(st.weekMs);
      monthEl.textContent = formatDuration(st.monthMs);
      const h = hunterInfo(snap), lvlEl = $("fl-lvl");
      lvlEl.hidden = !h;
      if (h) { $("fl-lvl-text").textContent = `LV ${h.lv} \u00b7 RANK ${h.rank} \u00b7 ${h.xp}/${h.need} XP`; $("fl-lvl-fill").style.width = h.pct.toFixed(1) + "%"; }
      const mv = motivation(st, cachedTimer.running), mb = $("fl-mv");
      mb.dataset.tone = mv.tone; mb.textContent = mv.icon + "  " + mv.text;
    }

    function stopBtnTitle(bi) { try { ccStop.title = bi.brk ? "End break" : "Stop and save"; } catch (e) {} }
    function render() {
      // The Flow dock stands in while idle; this timer appears once a session has started.
      host.style.display = (cachedTimer.running || computeElapsedMs(cachedTimer) >= 1000) ? "" : "none";
      playBtn.innerHTML = cachedTimer.running ? "&#10073;&#10073;" : "&#9654;";
      playBtn.title = cachedTimer.running ? "Pause" : "Start";
      playBtn.classList.toggle("running", !!cachedTimer.running);
      dot.classList.toggle("running", cachedTimer.running);
      const bi = blockInfo(cachedTimer), modeEl = $("fl-mode");
      timeEl.textContent = collapsed
        ? (bi.target && !bi.idle ? formatMinutesOnly(Math.abs(bi.target - bi.elapsed)) : formatMinutesOnly(bi.elapsed))
        : (bi.idle ? formatHMS(bi.elapsed) : bi.clock);
      if (modeEl) {
        modeEl.hidden = collapsed;
        const txt = bi.idle ? "" : bi.label + (bi.task ? " \u00b7 " + bi.task : "") + (bi.hit ? " \u00b7 " + (bi.brk ? "break over" : "block done") : "");
        if (modeEl.textContent !== txt) modeEl.textContent = txt;
        modeEl.title = txt;
      }
      stopBtnTitle(bi);
      subjectBtn.disabled = cachedTimer.running;
      ccStop.disabled = !cachedTimer.running && computeElapsedMs(cachedTimer) < 1000;
      widgetEl.classList.toggle("fl-collapsed-running", collapsed && cachedTimer.running);
      dragHandle.title = collapsed
        ? "Click: start/pause \u00b7 double-click: expand \u00b7 drag: move"
        : "Drag to move \u00b7 double-click to shrink";
    }

    let markingTarget = false;
    function tick() {
      if (dead || document.hidden || dragging) return;
      if (!alive()) { teardown(); return; }
      if (!cachedTimer.running && !cachedTimer.targetHit) return;   // idle: nothing changes second to second
      render();
      // Session target reached: flip the shared flag once; every tab then celebrates via storage.onChanged.
      if (cachedTimer.running && cachedTimer.targetMs && !cachedTimer.targetHit && !markingTarget && computeElapsedMs(cachedTimer) >= cachedTimer.targetMs) {
        markingTarget = true;
        safe(() => markTargetHit()).finally(() => { markingTarget = false; });
      }
      if (cachedTimer.running) {
        renderRing();
        if (!panel.hasAttribute("hidden")) renderPanelStats();
      }
    }
    const tickInterval = setInterval(tick, 1000);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) { render(); renderRing(); } });

    // Heartbeat: lets the timer tell "computer went to sleep" from "still working".
    const beatInterval = setInterval(() => {
      if (!dead && cachedTimer.running && document.visibilityState === "visible") safe(() => callOp("beat"));
    }, 30000);

    // ---- Subjects --------------------------------------------------------

    function closeSubjectList() {
      subjectList.hidden = true;
      subjectBtn.classList.remove("open");
    }
    function openSubjectList() {
      subjectList.hidden = false;
      subjectBtn.classList.add("open");
    }

    async function populateSubjects() {
      const subjects = await getSubjects();
      const currentId = cachedTimer.subjectId || NO_SUBJECT;
      subjectBtnLabel.textContent = subjectLabel(subjects, currentId);
      subjectList.innerHTML = "";
      [{ id: NO_SUBJECT, name: "No subject" }, ...subjects].forEach((s) => {
        const row = document.createElement("div");
        row.className = "fl-subject-option" + (s.id === currentId ? " selected" : "");
        row.textContent = s.name;
        row.addEventListener("click", () => safe(async () => {
          closeSubjectList();
          cachedTimer = await setTimerSubject(s.id);
          await populateSubjects();
        }));
        subjectList.appendChild(row);
      });

      const addRow = document.createElement("div");
      addRow.className = "fl-subject-option add-new";
      addRow.textContent = "+ Add subject\u2026";
      addRow.addEventListener("click", (e) => {
        e.stopPropagation();
        // Inline field instead of window.prompt(): prompts are blocked or
        // ugly on many sites and steal focus from the page.
        addRow.className = "fl-add-row";
        addRow.innerHTML = '<input class="fl-add-input" maxlength="40" placeholder="Subject name" aria-label="New subject name"><button class="fl-add-ok" type="button">Add</button>';
        const input = addRow.querySelector("input");
        const submit = () => safe(async () => {
          const name = input.value.trim();
          if (!name) { populateSubjects(); return; }
          const res = await addSubjectAndSelect(name);
          cachedTimer = res.timer;
          closeSubjectList();
          await populateSubjects();
        });
        input.addEventListener("keydown", (ev) => {
          ev.stopPropagation();
          if (ev.key === "Enter") submit();
          else if (ev.key === "Escape") populateSubjects();
        });
        addRow.querySelector("button").addEventListener("click", submit);
        input.focus();
      });
      subjectList.appendChild(addRow);
    }

    subjectBtn.addEventListener("click", () => {
      if (subjectBtn.disabled) return;
      if (subjectList.hidden) openSubjectList(); else closeSubjectList();
    });

    // ---- Control center --------------------------------------------------

    function renderControlCenter() {
      const st = cachedState;
      const n = st.allowlist.length;
      ccLockEmoji.textContent = st.enabled ? "\u{1F512}" : "\u{1F513}";
      ccLockMain.textContent = st.enabled ? "Locked" : "Not locked";
      ccLockMain.classList.toggle("on", !!st.enabled);
      ccLockSub.textContent = st.enabled
        ? `${n} site${n === 1 ? "" : "s"} allowed`
        : (n ? "Block every other site" : "Add allowed sites first");
      ccLockAct.textContent = st.enabled ? "Settings" : (n ? "Lock now" : "Set up");
      const tMin = cachedTimer.targetMs ? Math.round(cachedTimer.targetMs / 60000) : 0;
      chipsEl.querySelectorAll(".fl-chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.min) === tMin));
    }

    ccLock.addEventListener("click", () => safe(async () => {
      cachedState = await getState();
      // Turning the lock OFF needs the friction flow in Settings; turning it ON
      // is instant, but only when something is allowed (else every site blocks).
      if (cachedState.enabled || cachedState.allowlist.length === 0) {
        chrome.runtime.sendMessage({ type: "open-options-blocking" });
        return;
      }
      cachedState = await lockNow();
      renderControlCenter();
      showNote("Lock Mode is on. Sites that aren't allowed are now blocked.");
    }));
    chipsEl.addEventListener("click", (e) => {
      const b = e.target.closest(".fl-chip");
      if (!b) return;
      const min = Number(b.dataset.min);
      safe(async () => {
        cachedTimer = await setTimerTarget(min ? min * 60000 : null);
        renderControlCenter();
        render();
      });
    });
    ccStop.addEventListener("click", () => safe(async () => {
      cachedTimer = await stopTimer();
      await refreshLog();
      render();
      renderControlCenter();
    }));
    ccSettings.addEventListener("click", () => safe(() => chrome.runtime.sendMessage({ type: "open-options" })));

    // ---- Panel open/close ------------------------------------------------

    function openPanel() {
      renderPanelStats();
      renderRing();
      safe(async () => { cachedState = await getState(); renderControlCenter(); });
      renderControlCenter();
      panel.removeAttribute("hidden");
      const rect = host.getBoundingClientRect();
      const panelH = panel.offsetHeight + 16;
      panel.classList.toggle("fl-panel-left", rect.left < 238);
      panel.classList.toggle("fl-panel-up", window.innerHeight - rect.bottom < panelH && rect.top > panelH);
      requestAnimationFrame(() => panel.classList.add("open"));
    }
    function closePanel() {
      if (panel.hasAttribute("hidden")) return;
      closeSubjectList();
      panel.classList.remove("open");
      setTimeout(() => { if (!panel.classList.contains("open")) panel.setAttribute("hidden", ""); }, 150);
    }
    expandBtn.addEventListener("click", () => {
      if (panel.hasAttribute("hidden") || !panel.classList.contains("open")) openPanel(); else closePanel();
    });
    // Click anywhere else on the page (or press Escape) to close the panel.
    document.addEventListener("pointerdown", (e) => {
      if (!e.composedPath().includes(host)) closePanel();
      else if (!e.composedPath().includes(subjectBtn) && !e.composedPath().includes(subjectList)) closeSubjectList();
    }, true);
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !panel.hasAttribute("hidden")) closePanel();
    }, true);
    openStatsBtn.addEventListener("click", () => safe(() => chrome.runtime.sendMessage({ type: "open-options-stats" })));

    // ---- Timer buttons ---------------------------------------------------

    function togglePlay() {
      return safe(async () => {
        cachedTimer = cachedTimer.running ? await pauseTimer() : await startTimer(cachedTimer.subjectId);
        await refreshLog();
        render();
      });
    }
    playBtn.addEventListener("click", togglePlay);
    resetBtn.addEventListener("click", () => safe(async () => {
      cachedTimer = await restartTimer();
      await refreshLog();
      render();
    }));

    // ---- Collapse / drag / tap ------------------------------------------

    async function toggleCollapsed() {
      collapsed = !collapsed;
      widgetEl.classList.toggle("fl-collapsed", collapsed);
      closePanel();
      render();
      place(px, py);
      safe(() => setWidgetCollapsed(collapsed));
    }
    widgetEl.classList.toggle("fl-collapsed", collapsed);

    // Dragging: transform-only, one update per animation frame, blur/animations paused while
    // it moves, and the pill is anchored to the pointer the moment the drag starts (no 4px jump).
    let dragging = false, moved = false, startX = 0, startY = 0;
    let baseX = 0, baseY = 0, curX = 0, curY = 0, raf = 0, tapOnHandle = false;
    let lastTap = 0, tapTimer = null, settleTimer = null, dragW = 0, dragH = 0;

    function paintDrag() {
      raf = 0;
      host.style.transform = `translate3d(${curX}px, ${curY}px, 0)`;
    }
    const clampDX = (x) => Math.max(4, Math.min(Math.max(4, window.innerWidth - dragW - 4), x));
    const clampDY = (y) => Math.max(4, Math.min(Math.max(4, window.innerHeight - dragH - 4), y));
    // Magnetic edges: release within ~28px of a screen edge and it glides to a 12px margin.
    function snapped(x, y) {
      const M = 12, T = 28;
      if (x < T) x = M; else if (window.innerWidth - dragW - x < T) x = window.innerWidth - dragW - M;
      if (y < T) y = M; else if (window.innerHeight - dragH - y < T) y = window.innerHeight - dragH - M;
      return { x: clampDX(x), y: clampDY(y) };
    }
    function finishDrag(commit) {
      if (!dragging) return;
      dragging = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      widgetEl.classList.remove("fl-dragging");
      if (moved) {
        const t = commit ? snapped(curX, curY) : { x: curX, y: curY };
        px = t.x; py = t.y;
        host.style.transition = "transform .18s cubic-bezier(.2,.8,.2,1)";
        host.style.transform = `translate3d(${px}px, ${py}px, 0)`;
        clearTimeout(settleTimer);
        settleTimer = setTimeout(() => { host.style.transition = ""; }, 200);
        if (commit) safe(() => setWidgetPos({ x: px, y: py }));
        return;
      }
      if (!commit || !tapOnHandle) return;
      // A tap (no movement) on the timer area. Two taps in quick succession toggle
      // compact mode; in compact mode a single tap starts/pauses (after the double-tap window).
      const now = performance.now();
      if (now - lastTap < 320) { clearTimeout(tapTimer); lastTap = 0; toggleCollapsed(); return; }
      lastTap = now;
      if (collapsed) tapTimer = setTimeout(togglePlay, 330);
    }

    // The whole pill is a drag handle (not just the tiny time area); only the
    // buttons keep their own click behaviour.
    widgetEl.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      const path = e.composedPath();
      if (path.some((n) => n.classList && n.classList.contains("fl-btn"))) return;
      clearTimeout(settleTimer); host.style.transition = "";
      dragging = true; moved = false;
      tapOnHandle = path.includes(dragHandle);
      startX = e.clientX; startY = e.clientY;
      baseX = px; baseY = py; curX = px; curY = py;
      dragW = host.offsetWidth; dragH = host.offsetHeight;
      try { widgetEl.setPointerCapture(e.pointerId); } catch (err) {}
    });
    widgetEl.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      if (!moved) {
        if (Math.hypot(e.clientX - startX, e.clientY - startY) < 4) return;
        moved = true;
        startX = e.clientX; startY = e.clientY;   // anchor here: no jump when the drag begins
        closePanel();
        noteEl.hidden = true;
        host.style.transition = "none";
        widgetEl.classList.add("fl-dragging");
      }
      curX = clampDX(baseX + e.clientX - startX);
      curY = clampDY(baseY + e.clientY - startY);
      if (!raf) raf = requestAnimationFrame(paintDrag);
    });
    widgetEl.addEventListener("pointerup", () => finishDrag(true));
    widgetEl.addEventListener("pointercancel", () => finishDrag(false));
    widgetEl.addEventListener("lostpointercapture", () => finishDrag(true));
    dragHandle.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (collapsed) togglePlay(); else toggleCollapsed(); }
    });

    window.addEventListener("resize", () => place(px, py));
    // Full screen: whatever is full screen is drawn alone, so the pill moves *into* that element
    // and comes back out afterwards. Only a native <video> in full screen can't hold it.
    const NO_CHILDREN = /^(VIDEO|IMG|IFRAME|CANVAS|OBJECT|EMBED)$/;
    document.addEventListener("fullscreenchange", () => {
      const fs = document.fullscreenElement;
      const blocked = !!(fs && NO_CHILDREN.test(fs.tagName));
      const parent = fs && !blocked ? fs : document.documentElement;
      if (host.parentNode !== parent) parent.appendChild(host);
      host.style.display = blocked ? "none" : "";
      requestAnimationFrame(() => place(px, py));
    });

    // ---- Live updates from other tabs / the popup ------------------------

    chrome.storage.onChanged.addListener((changes, area) => {
      if (dead || area !== "local") return;
      if (changes.timer) {
        const wasHit = !!(changes.timer.oldValue && changes.timer.oldValue.targetHit);
        const prevT = cachedTimer;
        cachedTimer = { ...DEFAULT_TIMER, ...changes.timer.newValue };
        if (cachedTimer.targetHit && !wasHit) celebrate(cachedTimer.mode === "short" || cachedTimer.mode === "long" ? "Break time is up \u2014 whenever you are ready." : "Focus block complete \u2014 open Shadow Lock or the popup to choose what is next.");
        const n = cachedTimer.notice;
        if (n && n.at !== lastNoticeAt && Date.now() - n.at < 60000 && document.visibilityState === "visible") {
          lastNoticeAt = n.at;
          showNote("Timer paused \u2014 your computer was asleep or the browser was closed. Time up to then was saved.");
        }
        render();
        renderControlCenter();
        if (prevT.subjectId !== cachedTimer.subjectId || prevT.running !== cachedTimer.running) populateSubjects();
      }
      if (changes.state) {
        getState().then((st) => { cachedState = st; renderControlCenter(); }).catch(() => {});
      }
      if (changes.subjects) populateSubjects();
      if (changes.studyLog || changes.dailyGoalMinutes || changes.shadowDigest || changes.shadowBridge || changes.sessions || changes.shadowHunter) refreshLog();
      if (changes.widgetCollapsed && changes.widgetCollapsed.newValue !== collapsed) {
        collapsed = !!changes.widgetCollapsed.newValue;
        widgetEl.classList.toggle("fl-collapsed", collapsed);
        render();
      }
      if (changes.widgetPos && !dragging) {
        const p = changes.widgetPos.newValue;
        if (p && p.x !== null && p.y !== null) place(p.x, p.y);
      }
      if (changes.timerSettings && changes.timerSettings.newValue && changes.timerSettings.newValue.widgetEnabled === false) teardown();
    });

    await populateSubjects();
    render();
    renderRing();
    renderControlCenter();
    requestAnimationFrame(() => widgetEl.classList.add("fl-in"));
    place(px, py);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
