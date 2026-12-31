importScripts("../shared/storage.js", "../shared/config.js", "driveSync.js", "reminders-core.js", "notionSync.js");

// Record background errors so they can be read in Settings → Diagnostics.
function logBgError(kind, msg) {
  try {
    chrome.storage.local.get("shadowErrorsBg", (r) => {
      const a = Array.isArray(r && r.shadowErrorsBg) ? r.shadowErrorsBg : [];
      a.push({ t: Date.now(), k: "background-" + kind, m: String(msg == null ? "" : msg).slice(0, 300) });
      chrome.storage.local.set({ shadowErrorsBg: a.slice(-20) });
    });
  } catch (e) { /* ignore */ }
}
self.addEventListener("error", (e) => logBgError("error", e.message));
self.addEventListener("unhandledrejection", (e) => logBgError("promise", e.reason && e.reason.message || e.reason));

const SYNC_EVERY_RUNNING_MS = 5 * 60 * 1000;   // while a study session is running
const SYNC_EVERY_IDLE_MS = 30 * 60 * 1000;     // otherwise

// ---------------------------------------------------------------------------
// Alarm + startup housekeeping
// ---------------------------------------------------------------------------

// Runs every time the worker wakes, so the alarm can never go missing.
// First run: Focus Lock starts with the same three subjects as Shadow (fixed ids so devices never duplicate them).
withLock(() => OPS.seedSubjects()).catch(() => {});

chrome.alarms.get("study-flush", (alarm) => {
  if (!alarm) chrome.alarms.create("study-flush", { periodInMinutes: 1 });
});

chrome.runtime.onInstalled.addListener(async (details) => {
  await withLock(async () => {
    const { state } = await chrome.storage.local.get("state");
    if (!state) await chrome.storage.local.set({ state: DEFAULT_STATE });
  });
  chrome.alarms.create("study-flush", { periodInMinutes: 1 });
  if (details.reason === "install") {
    openShadow("welcome");
  }
  refreshBadge();
  driveSyncNow({ interactive: false });
});

chrome.runtime.onStartup.addListener(async () => {
  // If the browser was closed mid-session, settle it now: only time up to the
  // last heartbeat is credited, and the timer is paused.
  await flushTimer();
  refreshBadge();
  driveSyncNow({ interactive: false });
});

// ---------------------------------------------------------------------------
// Block cycling. When a block reaches its target the next one is made ready (focus -> short break -> focus ... long break after
// `cycleLen` focus blocks). The person presses Start, unless they turned on "start the next block by itself".
// Runs here so it works with no Shadow page open. Safe to call from several triggers at once:
// beginBlock holds the storage lock and only acts if the block it saw is still the current one,
// so a block can never advance twice and a session can never be saved twice.
// ---------------------------------------------------------------------------
async function advanceIfDue() {
  try {
    const prefs = await getBlockPrefs();
    const t = await withLock(() => OPS.markTargetHit());
    if (!t.running || !t.targetMs || !t.targetHit || t.mode === "free") return;
    const len = Math.max(2, Math.round(Number(prefs.cycleLen)) || 3);
    if (prefs.auto) {
      // start the next block straight away
      const next = t.mode === "focus" ? ((t.cycle || 0) + 1) >= len ? "long" : "short" : "focus";
      const min = next === "short" ? prefs.sMin : next === "long" ? prefs.lMin : prefs.fMin;
      await withLock(() => OPS.beginBlock({ mode: next, targetMs: min * 60000, expectSeg: t.segmentStart }));
    } else if (prefs.handoff !== false) {
      // save the finished block and get the next one ready; the person presses Start
      await withLock(() => OPS.handoffBlock({ expectSeg: t.segmentStart }));
    }
  } catch (e) { /* try again on the next trigger */ }
}

// One precise alarm at the moment the current block's target is reached (the 1-minute alarm is the backstop).
async function scheduleBlockEnd(t) {
  try {
    if (t && t.running && t.targetMs && !t.targetHit && t.startedAt) {
      const when = t.startedAt + Math.max(0, t.targetMs - (t.sessionMs || 0));
      chrome.alarms.create("block-end", { when: Math.max(Date.now() + 1000, when) });
    } else {
      chrome.alarms.clear("block-end");
    }
  } catch (e) { /* alarms unavailable */ }
}
chrome.storage.onChanged.addListener((ch, area) => {
  if (area !== "local") return;
  if (ch.timer) scheduleBlockEnd({ ...DEFAULT_TIMER, ...(ch.timer.newValue || {}) });
  if (ch.blockPrefs) getTimer().then(scheduleBlockEnd);
});
getTimer().then(scheduleBlockEnd);

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "block-end") { await advanceIfDue(); return; }
  if (alarm.name !== "study-flush") return;
  const timer = await flushTimer();
  await advanceIfDue();
  updateBadge(timer);
  checkReminders();
  notionAutoBackup().catch(() => {});
  const meta = await getLocalMeta();
  const every = timer.running ? SYNC_EVERY_RUNNING_MS : SYNC_EVERY_IDLE_MS;
  if (Date.now() - (meta.lastSyncedAt || 0) > every) driveSyncNow({ interactive: false });
});


// ---------------------------------------------------------------------------
// Reminders: habits, revision, daily study goal (once per day each, at the time you set)
// The Shadow page publishes "shadowSummary"; settings live in "shadowRemind".
// ---------------------------------------------------------------------------
async function checkReminders() {
  try {
    const g = await chrome.storage.local.get(["shadowRemind", "shadowSummary", "shadowRevDue", "shadowRemindFired", "shadowReminders2", "shadowRemindState2"]);
    await sendHabitAndGoalReminders(g);
    const cfg = g.shadowRemind; if (!cfg) return;
    const now = new Date(), pad = (n) => String(n).padStart(2, "0");
    const hm = pad(now.getHours()) + ":" + pad(now.getMinutes());
    const today = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
    const sum = g.shadowSummary || {}, fresh = sum.date === today, fired = g.shadowRemindFired || {};
    const rules = {
      habits() {
        const total = +sum.habitsTotal || 0, pend = fresh ? (+sum.habitsPending || 0) : total;
        return pend > 0 ? ["Habits still open today", pend + " of " + total + " habits to go. A quick check-in keeps your streak alive."] : null;
      },
      revision() {
        const n = +g.shadowRevDue || 0;
        return n > 0 ? ["Revision due", n + " chapter" + (n > 1 ? "s" : "") + " to revise today. Short and early beats long and late."] : null;
      },
      goal() {
        const target = +sum.target || 0, done = fresh ? (+sum.studyToday || 0) : 0;
        return target > 0 && done < target ? ["Study goal check", (Math.round(done * 10) / 10) + "h of " + target + "h done today."] : null;
      }
    };
    let changed = false;
    for (const k of Object.keys(rules)) {
      const c = cfg[k];
      if (g.shadowReminders2 && (k === "habits" || k === "goal")) continue;   // replaced by per-habit and multi-time goal reminders
      if (!c || !c.on || fired[k] === today || hm < (c.time || "99:99")) continue;
      const msg = rules[k]();
      fired[k] = today; changed = true;               // mark even when nothing to say, so we do not re-check all day
      if (msg) chrome.notifications.create("shadow-" + k, { type: "basic", iconUrl: chrome.runtime.getURL("icons/icon128.png"), title: msg[0], message: msg[1], priority: 1 });
    }
    if (changed) await chrome.storage.local.set({ shadowRemindFired: fired });
  } catch (e) { /* notifications unavailable — ignore */ }
}
// Per-habit reminders (own time, optional repeat until done) and the daily study goal (several times a day).
// All scheduling lives in reminders-core.js; this only reads the saved settings and shows the notifications.
async function sendHabitAndGoalReminders(g) {
  const cfg = g.shadowReminders2; if (!cfg) return;
  const plan = ShadowRemindCore.planReminders(Date.now(), cfg, g.shadowSummary, g.shadowRemindState2);
  await chrome.storage.local.set({ shadowRemindState2: plan.state });
  for (const n of plan.fire) {
    const opts = { type: "basic", iconUrl: chrome.runtime.getURL("icons/icon128.png"), title: n.title, message: n.message, priority: 2, buttons: (n.buttons || []).map((t) => ({ title: t })) };
    // clear first so a repeated reminder with the same id alerts again instead of silently updating
    await new Promise((res) => { try { chrome.notifications.clear(n.id, () => { chrome.notifications.create(n.id, opts, () => { void chrome.runtime.lastError; res(); }); }); } catch (e) { res(); } });
  }
}
try {
  chrome.notifications.onClicked.addListener((id) => {
    if (!String(id).startsWith("shadow-")) return;
    openShadow(id === "shadow-revision" ? "revise" : id === "shadow-habits" || String(id).startsWith("shadow-habit-") ? "habits" : id === "shadow-goal" ? "focus" : "dashboard");
    chrome.notifications.clear(id);
  });
  chrome.notifications.onButtonClicked.addListener(async (id, idx) => {
    if (String(id).startsWith("shadow-habit-")) {                 // "Snooze 30 min"
      const habitId = String(id).slice("shadow-habit-".length), g = await chrome.storage.local.get("shadowRemindState2");
      const st = g.shadowRemindState2; if (st && st.habits && st.habits[habitId]) { st.habits[habitId].snoozeUntil = Date.now() + 30 * 60000; await chrome.storage.local.set({ shadowRemindState2: st }); }
    } else if (id === "shadow-goal") { openShadow("focus"); }       // "Start focus"
    chrome.notifications.clear(id);
  });
} catch (e) { /* ignore */ }

// ---------------------------------------------------------------------------
// Toolbar badge: a green dot while the study timer is running
// ---------------------------------------------------------------------------

async function updateBadge(timer) {
  const t = timer || (await getTimer());
  try {
    const { shadowRevDue } = await chrome.storage.local.get("shadowRevDue");
    const due = Math.max(0, Math.min(99, +shadowRevDue || 0));
    if (t.running) {
      await chrome.action.setBadgeText({ text: "\u25CF" });
      await chrome.action.setBadgeBackgroundColor({ color: "#1fa595" });
      await chrome.action.setTitle({ title: "Shadow Lock \u2014 studying" });
    } else {
      await chrome.action.setBadgeText({ text: due ? String(due) : "" });
      await chrome.action.setBadgeBackgroundColor({ color: "#f5a524" });
      await chrome.action.setTitle({ title: due ? "Shadow Lock \u2014 " + due + " revision" + (due > 1 ? "s" : "") + " due today" : "Shadow Lock" });
    }
  } catch (e) { /* action API unavailable — ignore */ }
}
chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && ch.shadowRevDue) updateBadge(); });
const refreshBadge = () => updateBadge();
refreshBadge();

// ---------------------------------------------------------------------------
// Messages
// ---------------------------------------------------------------------------

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (sender.id !== chrome.runtime.id) return;

  if (msg?.type === "fl-op") {
    // Content scripts (sender.tab) may only run the timer/subject operations.
    const allowed = sender.tab ? CONTENT_OPS.has(msg.name) : true;
    if (!allowed || !OPS[msg.name]) { sendResponse({ error: "not-allowed" }); return; }
    withLock(() => OPS[msg.name](...(Array.isArray(msg.args) ? msg.args : [])))
      .then((result) => sendResponse({ result }), (err) => sendResponse({ error: String(err?.message || err) }));
    return true;
  }
  if (msg?.type === "open-shadow") {
    openShadow(msg.hash || "");
  } else if (msg?.type === "open-options") {
    openShadow("blocking");
  } else if (msg?.type === "open-options-blocking") {
    openShadow("blocking", msg.add);
  } else if (msg?.type === "open-options-stats") {
    openShadow("analytics");
  } else if (typeof msg?.type === "string" && msg.type.startsWith("notion-")) {
    notionHandle(msg).then(sendResponse);
    return true;
  } else if (msg?.type === "request-sync") {
    driveSyncNow({ interactive: false, minIntervalMs: msg.minIntervalMs || 0 }).then(sendResponse);
    return true; // keep the message channel open for the async response
  }
});

// Keyboard shortcut (Alt+Shift+S by default; change at chrome://extensions/shortcuts).
chrome.commands.onCommand.addListener((command) => {
  if (command === "open-shadow") { openShadow(""); return; }
  if (command !== "toggle-timer") return;
  withLock(async () => {
    const t = await getTimer();
    return t.running ? OPS.pauseTimer() : OPS.startTimer();
  }).catch(() => {});
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.timer) updateBadge(changes.timer.newValue);
  if (changes.state) {
    const before = changes.state.oldValue || {};
    const after = changes.state.newValue || {};
    const listChanged = JSON.stringify(before.allowlist) !== JSON.stringify(after.allowlist);
    // Turning Lock Mode on (or shrinking the list while locked) must apply to
    // tabs that are already open, not just to the next navigation.
    if (after.enabled && (!before.enabled || listChanged)) sweepOpenTabs();
  }
});

// ---------------------------------------------------------------------------
// Blocking
// ---------------------------------------------------------------------------

function getHostname(url) {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
  } catch (e) {
    return null;
  }
}

const recentBlocks = new Map(); // "tabId|host" -> timestamp, to avoid double counting

async function blockTab(tabId, host, url, opts = {}) {
  let count = opts.count !== false;
  if (tabId == null || tabId < 0) return;
  // De-dupe only the *counting* (both navigation gates can fire for one
  // visit); the tab is always redirected, even on a quick repeat visit.
  const key = tabId + "|" + host;
  const recent = Date.now() - (recentBlocks.get(key) || 0) < 3000;
  recentBlocks.set(key, Date.now());
  if (recentBlocks.size > 200) recentBlocks.clear();
  if (recent) count = false;

  const state = await getState();
  const stats = count ? await bumpStats(state.minutesSavedPerBlock || 5) : await getStats();
  const blockedUrl =
    chrome.runtime.getURL("blocked.html") +
    "?site=" + encodeURIComponent(host) +
    "&count=" + encodeURIComponent(stats.count) +
    "&saved=" + encodeURIComponent(stats.minutesSaved) +
    "&url=" + encodeURIComponent(String(url).slice(0, 1500));
  try {
    await chrome.tabs.update(tabId, { url: blockedUrl });
  } catch (e) { /* tab was closed */ }
}

// Shared check for both gates below.
async function checkNavigation(details) {
  if (details.frameId !== 0 || details.tabId < 0) return;
  if (details.documentLifecycle && details.documentLifecycle !== "active" && details.documentLifecycle !== "pending") return;
  if (!/^https?:\/\//i.test(details.url || "")) return;

  const state = await getState();
  if (!state.enabled) return;
  const host = getHostname(details.url);
  if (!host || isHostnameAllowed(host, state.allowlist)) return;
  await blockTab(details.tabId, host, details.url);
}

// Gate 1: the URL being requested.
chrome.webNavigation.onBeforeNavigate.addListener(checkNavigation);
// Gate 2: the page that actually loaded. Catches server-side redirects, where
// an allowed site sends you on to a blocked one.
chrome.webNavigation.onCommitted.addListener(checkNavigation);

// Redirect tabs that were already open when Lock Mode turned on.
async function sweepOpenTabs() {
  const state = await getState();
  if (!state.enabled) return;
  const tabs = await chrome.tabs.query({ url: ["http://*/*", "https://*/*"] });
  for (const tab of tabs) {
    const host = getHostname(tab.url);
    if (host && !isHostnameAllowed(host, state.allowlist)) {
      await blockTab(tab.id, host, tab.url, { count: false });
    }
  }
}

// ---------------------------------------------------------------------------
// Shadow System (the app page). Reuse an open tab instead of stacking copies.
// ---------------------------------------------------------------------------

async function openShadow(hash, add) {
  const base = chrome.runtime.getURL("shadow.html");
  const search = add ? "?add=" + encodeURIComponent(add) : "";
  const target = base + search + (hash ? "#" + hash : "");
  try {
    const [existing] = await chrome.tabs.query({ url: base + "*" });
    if (existing) {
      // Same app tab: a hash change switches page in place; a query (?add=) needs a fresh load.
      if (!hash && !search) await chrome.tabs.update(existing.id, { active: true });          // just bring it forward
      else await chrome.tabs.update(existing.id, { active: true, url: target });
      if (existing.windowId != null) await chrome.windows.update(existing.windowId, { focused: true });
      return;
    }
  } catch (e) { /* fall through and open a new tab */ }
  await chrome.tabs.create({ url: target });
}

// Lock history: lets Shadow tell whether a focus session happened while Lock Mode was on (+50% XP).
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes.state) return;
  const was = !!(changes.state.oldValue && changes.state.oldValue.enabled);
  const now = !!(changes.state.newValue && changes.state.newValue.enabled);
  if (was === now) return;
  chrome.storage.local.get("lockLog").then((g) => {
    const log = (g.lockLog || []).concat({ t: Date.now(), on: now }).slice(-300);
    return chrome.storage.local.set({ lockLog: log });
  });
});
