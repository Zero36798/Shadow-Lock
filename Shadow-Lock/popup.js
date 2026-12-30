(async function () {
  const $ = (id) => document.getElementById(id);
  const lockBtn = $("lock-btn"), lockEmoji = $("lock-emoji"), lockState = $("lock-state"), lockSub = $("lock-sub");
  const statCount = $("stat-count"), statTime = $("stat-time");
  const timerDisplay = $("timer-display"), timerToggle = $("timer-toggle"), timerReset = $("timer-reset"), timerStop = $("timer-stop");
  const timerToday = $("timer-today"), subjectSelect = $("subject-select");
  const ringFill = $("ring-fill"), goalPctEl = $("goal-pct"), streakText = $("streak-text"), timerGoalEl = $("timer-goal");
  const subjectStateLabel = $("subject-state-label");
  const addRow = $("add-subject-row"), addInput = $("add-subject-input");
  const noteEl = $("popup-note");

  const RING_CIRCUMFERENCE = 2 * Math.PI * 88; // matches r=88 in the SVG
  const ADD_SUBJECT_VALUE = "__add__";

  const LOCK_ICON = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  const OPEN_ICON = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.4-2"/></svg>';
  const PLAY_ICON = `<svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor"><path d="M6 4.5v11l9-5.5-9-5.5Z"/></svg>`;
  const PAUSE_ICON = `<svg width="18" height="18" viewBox="0 0 20 20" fill="currentColor"><rect x="4.5" y="4" width="4" height="12" rx="1"/><rect x="11.5" y="4" width="4" height="12" rx="1"/></svg>`;

  const q = getRandomQuote();
  $("quote-text").textContent = `\u201c${q.text}\u201d`;
  $("quote-author").textContent = `\u2014 ${q.author}`;

  let noteTimer = null;
  function showNote(text) {
    noteEl.textContent = text;
    noteEl.hidden = !text;
    clearTimeout(noteTimer);
    if (text) noteTimer = setTimeout(() => { noteEl.hidden = true; }, 9000);
  }
  noteEl.addEventListener("click", () => { noteEl.hidden = true; }); // click to dismiss

  let cachedTimer = await getTimer();
  let snap = await loadSnapshot();
  let goalMinutes = snap.goalMin;
  const statsNow = () => snapshotStats({ ...snap, timer: cachedTimer });
  let lockedState = await getState();

  // ---- Lock status -------------------------------------------------------

  async function refreshBlockStats() {
    const [state, stats] = await Promise.all([getState(), getStats()]);
    lockedState = state;
    lockEmoji.innerHTML = state.enabled ? LOCK_ICON : OPEN_ICON;
    lockBtn.dataset.on = state.enabled ? "1" : "0";
    lockState.textContent = state.enabled ? "Locked" : "Not locked";
    lockState.classList.toggle("is-active", state.enabled);
    lockSub.textContent = state.enabled
      ? `${state.allowlist.length} site${state.allowlist.length === 1 ? "" : "s"} allowed`
      : (state.allowlist.length ? "Tap to lock now" : "Tap to set up");
    statCount.textContent = stats.count;
    statTime.textContent = formatDuration(stats.minutesSaved * 60000);
  }

  lockBtn.addEventListener("click", async () => {
    const state = await getState();
    // Turning the lock OFF needs the deliberate friction in Settings; turning
    // it ON is instant — but only if there's something on the allowlist,
    // otherwise every site would be blocked.
    if (state.enabled || state.allowlist.length === 0) {
      chrome.runtime.sendMessage({ type: "open-options-blocking" });
      window.close();
      return;
    }
    await setState({ enabled: true });
    await refreshBlockStats();
    showNote("Lock Mode is on. Tabs on sites that aren't allowed are being blocked.");
  });

  // ---- Subjects ----------------------------------------------------------

  async function populateSubjects() {
    const subjects = await getSubjects();
    subjectSelect.innerHTML = "";
    const add = (value, label) => {
      const opt = document.createElement("option");
      opt.value = value;
      opt.textContent = label;
      subjectSelect.appendChild(opt);
    };
    add(NO_SUBJECT, "No subject");
    subjects.forEach((s) => add(s.id, s.name));
    add(ADD_SUBJECT_VALUE, "+ Add subject\u2026");
    const wanted = cachedTimer.subjectId || NO_SUBJECT;
    subjectSelect.value = subjects.some((s) => s.id === wanted) ? wanted : NO_SUBJECT;
  }

  function showAddRow(show) {
    addRow.hidden = !show;
    if (show) { addInput.value = ""; addInput.focus(); }
    else subjectSelect.value = cachedTimer.subjectId || NO_SUBJECT;
  }

  async function submitNewSubject() {
    const name = addInput.value.trim();
    if (!name) { showAddRow(false); return; }
    const res = await addSubjectAndSelect(name);
    cachedTimer = res.timer;
    addRow.hidden = true;
    await populateSubjects();
    if (res.existed) showNote(`\u201c${name}\u201d already exists \u2014 selected it.`);
  }

  subjectSelect.addEventListener("change", async () => {
    if (subjectSelect.value === ADD_SUBJECT_VALUE) { showAddRow(true); return; }
    cachedTimer = await setTimerSubject(subjectSelect.value);
  });
  $("add-subject-ok").addEventListener("click", submitNewSubject);
  $("add-subject-cancel").addEventListener("click", () => showAddRow(false));
  addInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") submitNewSubject();
    else if (e.key === "Escape") { e.stopPropagation(); showAddRow(false); }
  });

  // ---- Timer -------------------------------------------------------------

  const targetRow = $("target-row");
  const caption = document.querySelector(".timer-caption");
  const flame = document.querySelector(".footer-emoji");
  let markingTarget = false, goalCelebrating = false, shownNoticeAt = 0;

  let streakChecked = false;
  function celebrate() {
    flConfetti(document.body, window.innerWidth / 2, 230);
    flChime();
  }

  targetRow.addEventListener("click", async (e) => {
    const b = e.target.closest(".chip");
    if (!b) return;
    const min = Number(b.dataset.min);
    blockPrefsCache = await setBlockPrefs(min ? { mode: "focus", fMin: min } : { mode: "free" });
    if (!cachedTimer.running && !(cachedTimer.sessionMs > 0)) cachedTimer = await setTimerTarget(min ? min * 60000 : null);
    else if (cachedTimer.mode === "focus" || cachedTimer.mode === "free") cachedTimer = await setTimerTarget(min ? min * 60000 : null);
    render();
  });

  async function checkCelebrations(todayMs) {
    if (cachedTimer.running && cachedTimer.targetMs && !cachedTimer.targetHit && !markingTarget && computeElapsedMs(cachedTimer) >= cachedTimer.targetMs) {
      markingTarget = true;
      markTargetHit().finally(() => { markingTarget = false; });
    }
    if (cachedTimer.running && !goalCelebrating && todayMs >= goalMinutes * 60000) {
      goalCelebrating = true;
      const { goalCelebratedOn } = await chrome.storage.local.get("goalCelebratedOn");
      if (goalCelebratedOn !== flTodayKey()) {
        await chrome.storage.local.set({ goalCelebratedOn: flTodayKey() });
        celebrate();
        showNote("Daily goal reached \u2014 amazing work! \u{1F389}");
      }
    }
  }

  let blockPrefsCache = { ...DEFAULT_BLOCK_PREFS };
  getBlockPrefs().then((p) => { blockPrefsCache = p; render(); });
  chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && ch.blockPrefs) { blockPrefsCache = { ...DEFAULT_BLOCK_PREFS, ...ch.blockPrefs.newValue }; render(); } });

  // Calm end-of-block choice (same actions as the Focus page; each acts only on the block it was shown for).
  const choiceEl = $("block-choice");
  function renderChoice(info) {
    const show = cachedTimer.running && info.hit && cachedTimer.mode !== "free";
    const sig = show ? info.mode + cachedTimer.segmentStart : "";
    if (choiceEl.dataset.sig === sig) return;
    choiceEl.dataset.sig = sig; choiceEl.hidden = !show;
    if (!show) { choiceEl.innerHTML = ""; return; }
    const nb = (cachedTimer.cycle + 1) % 4 === 0 ? "long" : "short";
    choiceEl.innerHTML = info.brk
      ? '<button type="button" class="mini-btn mini-btn-primary" data-c="focus">Start focus</button><button type="button" class="mini-btn" data-c="ext">+5 min</button><button type="button" class="mini-btn" data-c="end">End break</button>'
      : `<button type="button" class="mini-btn mini-btn-primary" data-c="break">Take a ${nb} break</button><button type="button" class="mini-btn" data-c="more">Keep going</button><button type="button" class="mini-btn" data-c="end">Finish</button>`;
  }
  choiceEl.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-c]"); if (!b) return;
    const seg = cachedTimer.segmentStart, p = blockPrefsCache, c = b.dataset.c;
    const nb = (cachedTimer.cycle + 1) % 4 === 0 ? "long" : "short";
    if (c === "break") cachedTimer = await beginBlock({ mode: nb, targetMs: (nb === "long" ? p.lMin : p.sMin) * 60000, expectSeg: seg });
    else if (c === "focus") cachedTimer = await beginBlock({ mode: "focus", targetMs: p.fMin * 60000, expectSeg: seg });
    else if (c === "more") cachedTimer = await extendTimer(0);
    else if (c === "ext") cachedTimer = await extendTimer(5 * 60000);
    else if (c === "end") cachedTimer = await stopTimer();
    render();
  });

  function render() {
    const info = blockInfo(cachedTimer);
    const idleMode = info.idle ? blockPrefsCache.mode : info.mode;
    const shown = info.idle ? { ...info, mode: idleMode, label: MODE_LABELS[idleMode], brk: idleMode === "short" || idleMode === "long", task: idleMode === "focus" || idleMode === "free" ? (blockPrefsCache.planTitle || "") : "" } : info;
    timerDisplay.textContent = info.idle && !cachedTimer.targetMs && shown.mode !== "free" ? formatHMS(((shown.mode === "short" ? blockPrefsCache.sMin : shown.mode === "long" ? blockPrefsCache.lMin : blockPrefsCache.fMin) || 25) * 60000) : info.clock;
    document.getElementById("popup").dataset.mode = shown.mode;
    renderChoice(info);
    timerToggle.innerHTML = cachedTimer.running ? PAUSE_ICON : PLAY_ICON;
    timerToggle.title = cachedTimer.running ? "Pause" : "Start";
    subjectSelect.disabled = cachedTimer.running;
    $("hero").classList.toggle("running", !!cachedTimer.running);
    subjectStateLabel.textContent = `${shown.label} \u00b7 ${info.state}`;

    // Goal ring + labels include the live, not-yet-saved part of the run.
    const todayMs = statsNow().todayMs;
    const pct = Math.min(100, Math.round((todayMs / (goalMinutes * 60000)) * 100));
    timerToday.textContent = `Today: ${formatDuration(todayMs)}`;
    goalPctEl.textContent = `${pct}% of goal`;
    timerGoalEl.textContent = `${pct}% of daily goal`;
    ringFill.style.strokeDashoffset = String(RING_CIRCUMFERENCE * (1 - pct / 100));
    ringFill.classList.toggle("goal-met", pct >= 100);
    const streak = statsNow().streak;
    streakText.textContent = streak === 1 ? "1 day streak" : `${streak} day streak`;
    flame.classList.toggle("flame-on", streak > 0);

    const tMin = cachedTimer.targetMs ? Math.round(cachedTimer.targetMs / 60000) : 0;
    targetRow.querySelectorAll(".chip").forEach((c) => c.classList.toggle("active", Number(c.dataset.min) === tMin || (!tMin && c.dataset.min === "0")));
    const left = targetRemainingMs(cachedTimer);
    caption.classList.toggle("has-target", left !== null);
    caption.textContent = shown.task ? `${shown.label}: ${shown.task}` : (left === null ? shown.label : (left > 0 ? `${shown.label} \u00b7 time left` : `${shown.label} complete \u2713`));
    $("timer-stop").title = shown.brk ? "End break" : "Stop \u2014 save this run and reset to 00:00";
    paintShadowCard();
    const mv = motivation(statsNow(), cachedTimer.running), mb = $("motiv");
    if (mb.dataset.tone !== mv.tone) mb.dataset.tone = mv.tone;
    if ($("motiv-t").textContent !== mv.text) { $("motiv-t").textContent = mv.text; $("motiv-i").textContent = mv.icon; }
    ringFill.classList.toggle("near", pct >= 75 && pct < 100);
    if (!streakChecked && [3, 7, 14, 30, 50, 100, 200, 365].includes(streak) && todayMs > 0) {
      streakChecked = true;
      chrome.storage.local.get("streakCelebrated").then(async (g) => {
        if (g.streakCelebrated === streak) return;
        await chrome.storage.local.set({ streakCelebrated: streak });
        celebrate(); showNote(`\u{1F525} ${streak}-day streak! Consistency is what separates hunters from the rest.`);
      });
    }
    checkCelebrations(todayMs);

    const n = cachedTimer.notice;
    if (n && n.at !== shownNoticeAt && Date.now() - n.at < 6 * 3600 * 1000 && !cachedTimer.running) {
      shownNoticeAt = n.at;
      showNote("Timer was paused automatically \u2014 your computer was asleep or the browser was closed. Time up to then was saved.");
    }
  }

  const queuedHabits = new Set();
  async function tickHabit(id) {
    queuedHabits.add(id);
    const g = await chrome.storage.local.get("shadowCmds"), list = Array.isArray(g.shadowCmds) ? g.shadowCmds : [];
    list.push({ type: "habit", id, at: Date.now() });
    await chrome.storage.local.set({ shadowCmds: list });
    showNote("Habit queued \u2014 Shadow applies it the moment it is open.");
    paintShadowCard();
  }
  function paintShadowCard() {
    const card = $("shadow-card"), h = hunterInfo(snap), d = snap.digest;
    if (!h && !d) { card.hidden = true; return; }
    card.hidden = false;
    if (h) { $("sc-lvl").textContent = `LV ${h.lv} \u00b7 RANK ${h.rank} \u00b7 ${h.xp}/${h.need} XP`; $("sc-fill").style.width = h.pct.toFixed(1) + "%"; }
    $("sc-xp").textContent = d && d.xpToday != null ? `${d.xpToday >= 0 ? "+" : ""}${d.xpToday} XP today` : "";
    const hb = d && d.habits;
    $("sc-habits").textContent = hb ? `${hb.done}/${hb.total}` : "\u2014";
    const ckey = JSON.stringify([hb && hb.next, [...queuedHabits]]);
    const nx = $("sc-next");
    if (nx.dataset.k === ckey) { paintWeek(); return; }
    nx.dataset.k = ckey; nx.innerHTML = "";
    if (hb) (hb.next || []).forEach((n) => {
      const id = typeof n === "string" ? "" : n.id, name = typeof n === "string" ? n : n.name;
      const s = document.createElement("button"); s.type = "button"; s.textContent = name; s.title = id ? "Tick off" : "";
      if (queuedHabits.has(id)) s.classList.add("queued"); else if (id) s.addEventListener("click", () => tickHabit(id));
      nx.appendChild(s);
    });
    paintWeek();
  }
  function paintWeek() {
    const st = statsNow(), wk = $("sc-week"), key = st.last7.map((x) => x.date + x.ms).join() + goalMinutes;
    if (wk.dataset.k !== key) {
      wk.dataset.k = key; wk.innerHTML = "";
      const max = Math.max(st.goalMs, ...st.last7.map((x) => x.ms), 1), nm = ["S", "M", "T", "W", "T", "F", "S"];
      st.last7.forEach((x, i) => {
        const c = document.createElement("div"); c.className = (i === 6 ? "now " : "") + (x.ms >= st.goalMs ? "hit" : ""); c.title = x.date + " \u00b7 " + formatDuration(x.ms);
        const b = document.createElement("i"); b.style.height = Math.max(x.ms ? 8 : 0, Math.round((x.ms / max) * 100)) + "%";
        const l = document.createElement("span"); l.textContent = nm[new Date(x.date + "T12:00:00").getDay()];
        c.append(b, l); wk.appendChild(c);
      });
    }
  }

  async function reload() {
    snap = await loadSnapshot(); cachedTimer = snap.timer; goalMinutes = snap.goalMin;
    render();
  }

  await populateSubjects();
  render();
  refreshBlockStats();
  setInterval(render, 1000);

  timerToggle.addEventListener("click", async () => {
    cachedTimer = cachedTimer.running ? await pauseTimer() : await startTimer(subjectSelect.value);
    showNote("");
    await reload();
  });
  // Restart: save this run and immediately begin a fresh one at 00:00.
  timerReset.addEventListener("click", async () => {
    cachedTimer = await restartTimer();
    showNote("");
    await reload();
  });
  // Stop: save this run and reset to 00:00, stopped.
  timerStop.addEventListener("click", async () => {
    cachedTimer = await stopTimer();
    showNote("");
    await reload();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.timer) {
      const wasHit = !!(changes.timer.oldValue && changes.timer.oldValue.targetHit);
      cachedTimer = { ...DEFAULT_TIMER, ...changes.timer.newValue };
      if (cachedTimer.targetHit && !wasHit) { celebrate(); showNote(cachedTimer.mode === "short" || cachedTimer.mode === "long" ? "Break time is up \u2014 start again whenever you like." : "Focus block complete. Break, keep going, or finish \u2014 your call."); }
      render();
    }
    if (changes.studyLog || changes.dailyGoalMinutes || changes.shadowDigest || changes.shadowBridge || changes.sessions) reload();
    if (changes.shadowHunter) showHunter();
    if (changes.shadowDigest) { queuedHabits.clear(); paintShadowCard(); }
    if (changes.subjects) populateSubjects();
    if (changes.state || changes.stats) refreshBlockStats();
  });

  function openShadowApp(hash) {
    chrome.runtime.sendMessage({ type: hash === "blocking" ? "open-options-blocking" : "open-shadow", hash });
    window.close();
  }

  /* sound effects */
  const sfx = (n) => { try { window.ShadowSfx && ShadowSfx.play(n); } catch (e) {} };
  document.addEventListener("click", (e) => {
    const b = e.target.closest && e.target.closest("button"); if (!b) return;
    if (b.id === "timer-toggle") { setTimeout(() => sfx($("hero").classList.contains("running") ? "start" : "pause"), 90); return; }
    if (b.id === "timer-stop" || b.id === "timer-reset") { sfx("stop"); return; }
    if (b.id === "lock-btn") { setTimeout(() => sfx(lockBtn.dataset.on === "1" ? "on" : "off"), 140); return; }
    if (b.id === "sc-toggle") { sfx("nav"); return; }
    if (b.closest("#sc-next")) { sfx("success"); return; }
    sfx("tap");
  });
  $("subject-select").addEventListener("change", () => sfx("nav"));
  $("sc-toggle").addEventListener("click", () => { const c = $("shadow-card"), o = !c.classList.contains("open"); c.classList.toggle("open", o); $("sc-toggle").setAttribute("aria-expanded", String(o)); });
  $("open-settings").addEventListener("click", () => openShadowApp(""));
  $("settings-icon-btn").addEventListener("click", () => openShadowApp("blocking"));
  $("shadow-btn").addEventListener("click", () => {
    chrome.runtime.sendMessage({ type: "open-shadow" });
    window.close();
  });

  // Silent background sync on open (handled by the worker so it isn't cut off
  // when the popup closes, and skipped if one just ran).
  chrome.runtime.sendMessage({ type: "request-sync", minIntervalMs: 60000 }).then(async (result) => {
    if (result && (result.changedPrefs || result.changedLog)) {
      await Promise.all([refreshBlockStats(), populateSubjects(), reload()]);
    }
  }).catch(() => {});
})();

// Hunter line under the title: level, rank and XP from the Shadow profile.
function showHunter() { chrome.storage.local.get("shadowHunter").then((g) => {
  try {
    const p = g.shadowHunter;
    if (!p) return;
    const need = Math.floor(160 * Math.pow(1.42, (p.lv || 1) - 1));
    document.getElementById("hunter-line").textContent = "LV " + (p.lv || 1) + " \u00b7 RANK " + (p.rank || "E") + " \u00b7 " + Math.round(p.xp) + "/" + need + " XP";
  } catch (e) {}
}); }
showHunter();

// Revision reminder: tap to open the Revision page when chapters are due.
function showRevDue() { chrome.storage.local.get("shadowRevDue").then((g) => {
  const n = +g.shadowRevDue || 0, el = document.getElementById("hunter-line");
  if (!el || !n) return;
  const b = document.createElement("button");
  b.type = "button"; b.className = "rev-chip"; b.textContent = "\u21BB " + n + " to revise";
  b.addEventListener("click", () => chrome.runtime.sendMessage({ type: "open-shadow", hash: "revise" }));
  el.after(b);
}).catch(() => {}); }
showRevDue();
