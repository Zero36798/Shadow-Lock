// Shared storage helpers. Loaded by the background worker, options, popup and
// blocked pages, and (in part) by the content script.
//
// Concurrency model
// -----------------
// Several contexts (background alarm, popup, options page, and the floating
// widget on every open tab) can touch the same storage keys at nearly the same
// moment. Every read-modify-write goes through withLock() so updates can't
// overwrite each other. Content scripts live in each web page's origin and
// can't share a lock with the extension, so they ask the background worker to
// run the operation instead (see callOp / OPS below).

const DEFAULT_STATE = {
  enabled: false,          // lock mode on/off
  allowlist: [],           // array of bare domains, e.g. "github.com"
  minutesSavedPerBlock: 5, // used only for the "time saved" estimate
  pendingAdds: []          // [{ id, domain, requestedAt, readyAt }] — time-delayed unlock requests
};

const UNLOCK_DELAY_MS = 10 * 60 * 1000; // 10 minutes — delay before a new allowed site can be confirmed
const DISABLE_HOLD_MS = 10 * 1000;      // 10 seconds — hold-to-confirm before lock mode can be turned off

const IS_EXT_PAGE = typeof location !== "undefined" && location.protocol === "chrome-extension:";

// ---------------------------------------------------------------------------
// Locking + operation bridge
// ---------------------------------------------------------------------------

let _memChain = Promise.resolve();
function withLock(fn) {
  if (IS_EXT_PAGE && typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("focus-lock-storage", fn);
  }
  const run = _memChain.then(fn, fn);
  _memChain = run.catch(() => {});
  return run;
}

// Named operations. Everything that mutates shared state is registered here
// (implemented further down). Extension pages run them under the lock;
// content scripts forward them to the background worker, which does.
const OPS = {};
const CONTENT_OPS = new Set([
  "startTimer", "startPlanned", "setBlockPrefs", "beginBlock", "extendTimer", "pauseTimer", "restartTimer", "stopTimer",
  "setTimerSubject", "addSubjectAndSelect", "beat", "setTimerTarget", "markTargetHit", "lockNow"
]);

function callOp(name, ...args) {
  if (IS_EXT_PAGE) return withLock(() => OPS[name](...args));
  return chrome.runtime.sendMessage({ type: "fl-op", name, args }).then((res) => {
    if (!res) throw new Error("no-response");
    if (res.error) throw new Error(res.error);
    return res.result;
  });
}

// ---------------------------------------------------------------------------
// Utilities
// ---------------------------------------------------------------------------

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
}

function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function dateFromKey(key) {
  const [year, month, day] = String(key).split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1);
}

function flTodayKey() {
  return localDateKey();
}

// ---------------------------------------------------------------------------
// Lock state: allowlist, pending requests, block stats
// ---------------------------------------------------------------------------

async function getState() {
  const { state } = await chrome.storage.local.get("state");
  const merged = { ...DEFAULT_STATE, ...(state || {}) };
  // Fresh copies so callers can never mutate DEFAULT_STATE's shared arrays.
  merged.allowlist = Array.isArray(merged.allowlist) ? [...merged.allowlist] : [];
  merged.pendingAdds = Array.isArray(merged.pendingAdds) ? [...merged.pendingAdds] : [];
  return merged;
}

// Unlocked write; callers must already hold the lock.
async function _writeState(partial, { silent = false } = {}) {
  const current = await getState();
  const next = { ...current, ...partial };
  await chrome.storage.local.set({ state: next });
  if (!silent && ("allowlist" in partial || "enabled" in partial || "minutesSavedPerBlock" in partial)) {
    await _writeMeta({ prefsUpdatedAt: Date.now() });
  }
  return next;
}

function setState(partial, opts) {
  return withLock(() => _writeState(partial, opts));
}

async function getStats() {
  const { stats } = await chrome.storage.local.get("stats");
  const today = flTodayKey();
  if (!stats || stats.date !== today) return { date: today, count: 0, minutesSaved: 0 };
  return stats;
}

function bumpStats(minutesPerBlock) {
  return withLock(async () => {
    const stats = await getStats();
    stats.count += 1;
    stats.minutesSaved += minutesPerBlock;
    await chrome.storage.local.set({ stats });
    return stats;
  });
}

// Accepts "github.com", "https://www.GitHub.com/foo?x=1", "localhost:3000",
// "192.168.1.5" … and returns a bare, validated hostname — or null.
const HOST_LABEL = "(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)";
const HOST_RE = new RegExp(`^(?:${HOST_LABEL}\\.)+${HOST_LABEL}$`);
const IPV4_RE = /^(?:\d{1,3}\.){3}\d{1,3}$/;

function normalizeDomain(input) {
  if (typeof input !== "string") return null;
  let d = input.trim().toLowerCase();
  if (!d || /\s/.test(d)) return null;
  d = d.replace(/^[a-z][a-z0-9+.-]*:\/\//, "");   // scheme
  d = d.split(/[/?#]/)[0];                         // path, query, fragment
  d = d.replace(/^[^@]*@/, "");                    // user:pass@
  d = d.replace(/:\d*$/, "");                      // port
  d = d.replace(/\.+$/, "").replace(/^www\./, ""); // trailing dot, www.
  if (!d) return null;
  try { d = new URL("http://" + d).hostname; } catch (e) { return null; } // punycode for unicode names
  if (d.length > 253) return null;
  if (d === "localhost") return d;
  if (IPV4_RE.test(d)) return d.split(".").every((n) => Number(n) <= 255) ? d : null;
  return HOST_RE.test(d) && /[a-z]/.test(d.split(".").pop()) ? d : null;
}

function isHostnameAllowed(hostname, allowlist) {
  const host = String(hostname || "").toLowerCase().replace(/\.$/, "");
  return allowlist.some((d) => host === d || host.endsWith("." + d));
}

// If `domain` is already covered by an entry ("docs.google.com" ⊂ "google.com"),
// returns that entry; otherwise null.
function coveringEntry(domain, allowlist) {
  return allowlist.find((d) => domain === d || domain.endsWith("." + d)) || null;
}

// ---------------------------------------------------------------------------
// Local sync metadata (lives here so every context can bump it)
// ---------------------------------------------------------------------------

async function getLocalMeta() {
  const { syncMeta } = await chrome.storage.local.get("syncMeta");
  return { prefsUpdatedAt: 0, lastSyncedAt: null, lastUploadHash: null, deletedSubjects: {}, ...(syncMeta || {}) };
}

async function _writeMeta(partial) {
  const next = { ...(await getLocalMeta()), ...partial };
  await chrome.storage.local.set({ syncMeta: next });
  return next;
}

function setLocalMeta(partial) {
  return withLock(() => _writeMeta(partial));
}

// ---------------------------------------------------------------------------
// Study stopwatch + subjects
// ---------------------------------------------------------------------------

const NO_SUBJECT = "_none";
const MAX_SUBJECT_NAME = 40;
const MIN_SESSION_MS = 5000; // ignore accidental start/stop taps in the timeline

// Sleep / crash protection. Every minute (and whenever a widget pings) the
// running timer records a heartbeat. If the next heartbeat is more than
// BEAT_GAP_MS late, the computer slept or the browser was closed — we credit
// only up to the last heartbeat instead of hours of time nobody studied.
const BEAT_GAP_MS = 5 * 60 * 1000;
const BEAT_GRACE_MS = 60 * 1000;

const DEFAULT_TIMER = {
  running: false,
  startedAt: null,     // ms; resets on every flush (basis for the next increment)
  segmentStart: null,  // ms when this Start→Pause run began; constant across flushes
  sessionMs: 0,        // total ms shown on the stopwatch since the last stop/restart
  subjectId: NO_SUBJECT,
  lastBeat: null,      // ms of the last heartbeat while running
  notice: null,        // { type: "away", at } — set when the timer was auto-paused
  targetMs: null,      // optional session target (e.g. 25 min); null = free-running
  targetHit: false,    // set once the stopwatch has reached targetMs
  mode: "free",        // "focus" | "short" | "long" (breaks) | "free"
  taskId: null,        // planned task this focus block belongs to (saved onto the session when it is recorded)
  taskTitle: null,     // title of that task (so the popup and on-page timer can show it without opening Shadow)
  resumeTaskId: null,  // task to return to after a break
  resumeTaskTitle: null,
  cycle: 0,            // focus blocks finished since the last long break
  handoff: null        // { at, from, to, cycle } set when a finished block hands over to the next one (shown once as a toast)
};
const TIMER_MODES = ["focus", "short", "long", "free"];
const MAX_TARGET_MS = 12 * 3600 * 1000;
const isBreakMode = (t) => !!t && (t.mode === "short" || t.mode === "long");

const DEFAULT_TIMER_SETTINGS = {
  widgetEnabled: true // show the floating draggable stopwatch on web pages
};

const DEFAULT_WIDGET_POS = { x: null, y: null }; // null => default corner on first inject

const SUBJECT_COLORS = [
  "#C6A153", "#7C93A8", "#A6685C", "#8A9A6E",
  "#B08BB0", "#5B8C8C", "#C08552", "#7D7C9E"
];

async function getTimer() {
  const { timer } = await chrome.storage.local.get("timer");
  return timer ? { ...DEFAULT_TIMER, ...timer } : { ...DEFAULT_TIMER };
}

// Unlocked write; callers must already hold the lock.
async function _writeTimer(partial) {
  const next = { ...(await getTimer()), ...partial };
  await chrome.storage.local.set({ timer: next });
  return next;
}

async function getTimerSettings() {
  const { timerSettings } = await chrome.storage.local.get("timerSettings");
  return timerSettings ? { ...DEFAULT_TIMER_SETTINGS, ...timerSettings } : { ...DEFAULT_TIMER_SETTINGS };
}

function setTimerSettings(partial) {
  return withLock(async () => {
    const next = { ...(await getTimerSettings()), ...partial };
    await chrome.storage.local.set({ timerSettings: next });
    return next;
  });
}

async function getWidgetPos() {
  const { widgetPos } = await chrome.storage.local.get("widgetPos");
  return widgetPos ? { ...DEFAULT_WIDGET_POS, ...widgetPos } : { ...DEFAULT_WIDGET_POS };
}

async function setWidgetPos(pos) {
  await chrome.storage.local.set({ widgetPos: pos });
}

// --- Subjects ---

async function getSubjects() {
  const { subjects } = await chrome.storage.local.get("subjects");
  return Array.isArray(subjects) ? subjects : [];
}

async function _writeSubjects(list) {
  await chrome.storage.local.set({ subjects: list });
  await _writeMeta({ prefsUpdatedAt: Date.now() });
}

function setSubjects(list) {
  return withLock(() => _writeSubjects(list));
}

function cleanSubjectName(name) {
  return String(name || "").replace(/\s+/g, " ").trim().slice(0, MAX_SUBJECT_NAME);
}

OPS.addSubject = async function (name) {
  const trimmed = cleanSubjectName(name);
  const subs = await getSubjects();
  if (!trimmed) return subs;
  if (subs.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) return subs;
  const subject = {
    id: crypto.randomUUID(),
    name: trimmed,
    color: SUBJECT_COLORS[subs.length % SUBJECT_COLORS.length]
  };
  const next = [...subs, subject];
  await _writeSubjects(next);
  return next;
};

OPS.removeSubject = async function (id) {
  const subs = (await getSubjects()).filter((s) => s.id !== id);
  await _writeSubjects(subs);
  const meta = await getLocalMeta();
  await _writeMeta({ deletedSubjects: { ...meta.deletedSubjects, [id]: Date.now() } });
  const t = await getTimer();
  if (t.subjectId === id && !t.running) await _writeTimer({ subjectId: NO_SUBJECT });
  return subs;
};

const addSubject = (name) => callOp("addSubject", name);
const removeSubject = (id) => callOp("removeSubject", id);

function subjectLabel(subjects, subjectId) {
  if (subjectId === NO_SUBJECT || !subjectId) return "No subject";
  const s = subjects.find((x) => x.id === subjectId);
  return s ? s.name : "Deleted subject";
}

function subjectColor(subjects, subjectId) {
  const s = subjects.find((x) => x.id === subjectId);
  return s ? s.color : "#6b7280";
}

// --- Study log: { "YYYY-MM-DD": { total: ms, bySubject: { subjectId: ms } } } ---
// (Older data may be a bare number for the day — normalized on read.)

async function getStudyLog() {
  const { studyLog } = await chrome.storage.local.get("studyLog");
  return studyLog || {};
}

// Always returns an entry whose total equals the sum of its subjects.
function normalizeDayEntry(entry) {
  if (typeof entry === "number") return { total: entry, bySubject: entry > 0 ? { [NO_SUBJECT]: entry } : {} };
  if (!entry) return { total: 0, bySubject: {} };
  const bySubject = { ...(entry.bySubject || {}) };
  const sum = Object.values(bySubject).reduce((a, b) => a + (Number(b) || 0), 0);
  const total = Number(entry.total) || 0;
  if (total > sum) bySubject[NO_SUBJECT] = (bySubject[NO_SUBJECT] || 0) + (total - sum);
  return { total: Math.max(total, sum), bySubject };
}

function dayTotal(log, date) {
  return normalizeDayEntry(log[date]).total;
}

// Credit [startMs, endMs) to the log, splitting at local midnight so a
// session that crosses midnight lands on both days. Caller holds the lock.
async function _creditInterval(startMs, endMs, subjectId = NO_SUBJECT) {
  if (!(endMs > startMs)) return;
  const log = await getStudyLog();
  let cursor = startMs;
  while (cursor < endMs) {
    const d = new Date(cursor);
    const nextMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
    const sliceEnd = Math.min(endMs, nextMidnight);
    const key = localDateKey(d);
    const entry = normalizeDayEntry(log[key]);
    const ms = sliceEnd - cursor;
    entry.total += ms;
    entry.bySubject[subjectId] = (entry.bySubject[subjectId] || 0) + ms;
    log[key] = entry;
    cursor = sliceEnd;
  }
  await chrome.storage.local.set({ studyLog: log });
}

OPS.addStudyMs = async function (ms, subjectId = NO_SUBJECT) {
  if (!ms || ms <= 0) return;
  const now = Date.now();
  await _creditInterval(now - ms, now, subjectId);
};
const addStudyMs = (ms, subjectId) => callOp("addStudyMs", ms, subjectId);

// --- Session timeline ("which subject, what time") ---

const MAX_SESSIONS = 1000;

async function getSessions() {
  const { sessions } = await chrome.storage.local.get("sessions");
  return Array.isArray(sessions) ? sessions : [];
}

async function _appendSession(session) {
  if (session.ms < MIN_SESSION_MS) return;
  const list = await getSessions();
  list.unshift(session); // newest first
  if (list.length > MAX_SESSIONS) list.length = MAX_SESSIONS;
  await chrome.storage.local.set({ sessions: list });
}

// --- Timer actions (the only ways timer/studyLog/sessions should change) ---

// Where does credited time stop? Normally "now" — but if the heartbeat is
// stale, only up to the last heartbeat (+ a minute of grace).
function settleTimer(t, now = Date.now()) {
  const beat = t.lastBeat || t.startedAt || now;
  if (now - beat > BEAT_GAP_MS) return { end: Math.min(now, beat + BEAT_GRACE_MS), away: true };
  return { end: now, away: false };
}

// Break time is kept apart from study time: { "YYYY-MM-DD": ms }, newest 120 days.
async function _creditBreak(startMs, endMs) {
  if (!(endMs > startMs)) return;
  const { breakLog } = await chrome.storage.local.get("breakLog");
  const log = breakLog && typeof breakLog === "object" ? breakLog : {};
  const key = localDateKey(new Date(endMs));
  log[key] = (log[key] || 0) + (endMs - startMs);
  const keys = Object.keys(log).sort();
  while (keys.length > 120) delete log[keys.shift()];
  await chrome.storage.local.set({ breakLog: log });
}

// Commit the running segment; returns the settle result.
async function _commitSegment(t, now) {
  const { end, away } = settleTimer(t, now);
  if (isBreakMode(t)) {
    if (end > t.startedAt) await _creditBreak(t.startedAt, end);
    return { end, away };
  }
  if (end > t.startedAt) await _creditInterval(t.startedAt, end, t.subjectId);
  if (t.segmentStart) {
    const session = {
      id: crypto.randomUUID(),
      subjectId: t.subjectId || NO_SUBJECT,
      start: t.segmentStart,
      end,
      ms: end - t.segmentStart
    };
    // The task link is written here, at the moment the session is recorded.
    if (t.taskId) session.taskId = String(t.taskId).slice(0, 80);
    await _appendSession(session);
  }
  return { end, away };
}

const STOPPED = { running: false, startedAt: null, segmentStart: null, lastBeat: null };
// When a block is finished or discarded the timer returns to a plain free state. A break's target is cleared;
// a focus target is kept (existing behaviour for the popup and on-page stopwatch).
const _IDLE_BLOCK = (t) => ({ mode: "free", taskId: null, taskTitle: null, resumeTaskId: null, resumeTaskTitle: null, cycle: 0, ...(isBreakMode(t) ? { targetMs: null } : {}) });

async function _validSubject(subjectId) {
  if (!subjectId || subjectId === NO_SUBJECT) return NO_SUBJECT;
  return (await getSubjects()).some((s) => s.id === subjectId) ? subjectId : NO_SUBJECT;
}

function _cleanTarget(ms) {
  const v = Number(ms);
  return Number.isFinite(v) && v >= 60000 ? Math.min(v, MAX_TARGET_MS) : null;
}
function _cleanTaskId(id) {
  return typeof id === "string" && id && id.length <= 80 ? id : null;
}
function _cleanTitle(v) {
  return typeof v === "string" && v.trim() ? v.trim().slice(0, 100) : null;
}

// Block preferences shared by every surface (Focus page, popup, on-page timer, background auto-cycling).
const MODE_LABELS = { focus: "Focus", short: "Short break", long: "Long break", free: "Free timer" };
const DEFAULT_BLOCK_PREFS = { mode: "focus", fMin: 25, sMin: 5, lMin: 15, cycleLen: 3, handoff: true, auto: false, snd: true, plan: null, planTitle: null };
async function getBlockPrefs() {
  const { blockPrefs } = await chrome.storage.local.get("blockPrefs");
  return { ...DEFAULT_BLOCK_PREFS, ...(blockPrefs && typeof blockPrefs === "object" ? blockPrefs : {}) };
}
function _cleanPrefs(p, base) {
  const o = { ...base };
  const len = (v, d) => { v = Math.round(Number(v)); return v >= 1 && v <= 180 ? v : d; };
  if (p.mode !== undefined && TIMER_MODES.includes(p.mode)) o.mode = p.mode;
  if (p.fMin !== undefined) o.fMin = len(p.fMin, base.fMin);
  if (p.sMin !== undefined) o.sMin = len(p.sMin, base.sMin);
  if (p.lMin !== undefined) o.lMin = len(p.lMin, base.lMin);
  if (p.cycleLen !== undefined) { const c = Math.round(Number(p.cycleLen)); o.cycleLen = c >= 2 && c <= 12 ? c : base.cycleLen; }
  if (p.handoff !== undefined) o.handoff = p.handoff !== false;
  if (p.auto !== undefined) o.auto = p.auto === true;
  if (p.snd !== undefined) o.snd = p.snd !== false;
  if (p.plan !== undefined) { o.plan = _cleanTaskId(p.plan); o.planTitle = o.plan ? _cleanTitle(p.planTitle) : null; }
  return o;
}
OPS.setBlockPrefs = async function (partial) {
  const next = _cleanPrefs(partial && typeof partial === "object" ? partial : {}, await getBlockPrefs());
  await chrome.storage.local.set({ blockPrefs: next });
  return next;
};
const _prefMin = (p, mode) => (mode === "short" ? p.sMin : mode === "long" ? p.lMin : mode === "free" ? 0 : p.fMin);

// Start from the shared preferences — used by the popup and on-page timer so every surface starts the same block.
// A paused block simply resumes.
OPS.startPlanned = async function (subjectId) {
  const t = await getTimer();
  if (t.running) return t;
  if (t.sessionMs > 0) return OPS.startTimer(subjectId);
  const p = await getBlockPrefs();
  const m = _prefMin(p, p.mode);
  return OPS.startTimer(subjectId, {
    mode: p.mode, targetMs: m ? m * 60000 : null,
    taskId: p.mode === "focus" || p.mode === "free" ? p.plan : null, taskTitle: p.planTitle
  });
};

// What every timer surface shows, computed in one place.
function blockInfo(t, now = Date.now()) {
  const mode = TIMER_MODES.includes(t && t.mode) ? t.mode : "free";
  const brk = mode === "short" || mode === "long";
  const el = computeElapsedMs(t, now), tg = (t && t.targetMs) || 0;
  const idle = !t.running && el === 0, hit = !!tg && el >= tg;
  const clock = !tg ? formatHMS(el) : idle ? formatHMS(tg) : el < tg ? formatHMS(tg - el) : "+" + formatHMS(el - tg);
  const state = t.running ? (hit ? (brk ? "Break over" : "Block done") : brk ? "On break" : "Running") : el > 0 ? "Paused" : "Ready";
  return { mode, label: MODE_LABELS[mode], brk, hit, idle, clock, state, task: brk ? "" : (t.taskTitle || ""), target: tg, elapsed: el };
}

// opts (optional): { mode, targetMs, taskId } — only used for a fresh start from the Focus page.
// Resuming a paused block, or starting from the popup / on-page stopwatch, passes no opts and keeps what is set.
OPS.startTimer = async function (subjectId, opts) {
  const t = await getTimer();
  if (t.running) return t;
  const now = Date.now();
  const chosen = await _validSubject(subjectId !== undefined && subjectId !== null ? subjectId : t.subjectId);
  const patch = {};
  if (opts && typeof opts === "object" && !(t.sessionMs > 0)) {
    patch.mode = TIMER_MODES.includes(opts.mode) ? opts.mode : "free";
    patch.targetMs = _cleanTarget(opts.targetMs);
    const brkMode = patch.mode === "short" || patch.mode === "long";
    patch.taskId = brkMode ? null : _cleanTaskId(opts.taskId);
    patch.taskTitle = patch.taskId ? _cleanTitle(opts.taskTitle) : null;
    patch.resumeTaskId = null;
    patch.resumeTaskTitle = null;
  }
  return _writeTimer({
    running: true, startedAt: now, segmentStart: now, lastBeat: now,
    subjectId: chosen, notice: null, targetHit: false, ...patch
  });
};

// Finish the current block (saving focus time as a session) and begin another in one step.
// expectSeg guards against two windows both reacting to the same end-of-block: only the first one acts.
OPS.beginBlock = async function (opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const t = await getTimer();
  if (o.expectSeg && t.segmentStart !== o.expectSeg) return t;
  const now = Date.now();
  let cycle = t.cycle || 0;
  let resume = t.resumeTaskId || null, resumeTitle = t.resumeTaskTitle || null;
  if (t.running && t.startedAt) await _commitSegment(t, now);
  if (t.mode === "focus" && (t.running || t.sessionMs > 0)) { cycle += 1; if (t.taskId) { resume = t.taskId; resumeTitle = t.taskTitle || null; } }
  const mode = TIMER_MODES.includes(o.mode) && o.mode !== "free" ? o.mode : "focus";
  const brk = mode === "short" || mode === "long";
  const taskId = brk ? null : (_cleanTaskId(o.taskId) || resume);
  const taskTitle = taskId ? (_cleanTitle(o.taskTitle) || (taskId === resume ? resumeTitle : null)) : null;
  return _writeTimer({
    running: true, startedAt: now, segmentStart: now, lastBeat: now, sessionMs: 0, notice: null,
    mode, targetMs: _cleanTarget(o.targetMs), targetHit: false, taskId, taskTitle,
    resumeTaskId: brk ? resume : null, resumeTaskTitle: brk ? resumeTitle : null, cycle: mode === "long" ? 0 : cycle,
    subjectId: await _validSubject(o.subjectId !== undefined && o.subjectId !== null ? o.subjectId : t.subjectId)
  });
};

// When a block reaches its target: save it and get the NEXT block ready, but do not start it. The person presses Start.
//   focus -> short break (or the long break once `cycleLen` focus blocks are done) -> focus -> ...
// A long break resets the count. expectSeg guards against two surfaces reacting to the same block end.
OPS.handoffBlock = async function (opts) {
  const o = opts && typeof opts === "object" ? opts : {};
  const t = await getTimer();
  if (o.expectSeg && t.segmentStart !== o.expectSeg) return t;
  if (t.mode === "free" || !(t.running || t.sessionMs > 0)) return t;
  const p = await getBlockPrefs();
  const now = Date.now();
  if (t.running && t.startedAt) await _commitSegment(t, now);
  const len = Math.max(2, Math.round(Number(p.cycleLen)) || 3);
  let cycle = t.cycle || 0, next;
  if (isBreakMode(t)) { next = "focus"; if (t.mode === "long") cycle = 0; }
  else { cycle += 1; next = cycle >= len ? "long" : "short"; }
  await chrome.storage.local.set({ blockPrefs: { ...p, mode: next } });
  return _writeTimer({
    ...STOPPED, sessionMs: 0, notice: null, targetHit: false,
    mode: "free", targetMs: null, taskId: null, taskTitle: null, resumeTaskId: null, resumeTaskTitle: null,
    cycle, handoff: { at: now, from: t.mode, to: next, cycle }
  });
};

// Add time to the block's target, or (ms <= 0) remove the target so the block simply keeps going.
OPS.extendTimer = async function (ms) {
  const t = await getTimer();
  const v = Number(ms);
  if (!(v > 0)) return _writeTimer({ targetMs: null, targetHit: false });
  const elapsed = computeElapsedMs(t);
  const targetMs = Math.min(Math.max(t.targetMs || 0, elapsed) + v, MAX_TARGET_MS);
  return _writeTimer({ targetMs, targetHit: elapsed >= targetMs });
};

OPS.pauseTimer = async function () {
  const t = await getTimer();
  if (!t.running || !t.startedAt) return t;
  const now = Date.now();
  const { end, away } = await _commitSegment(t, now);
  return _writeTimer({
    ...STOPPED,
    sessionMs: t.sessionMs + Math.max(0, end - t.startedAt),
    notice: away ? { type: "away", at: now } : null
  });
};

// Save the current run and zero the counter — but keep going if it was running.
OPS.restartTimer = async function () {
  const t = await getTimer();
  if (!t.running || !t.startedAt) return _writeTimer({ ...STOPPED, sessionMs: 0, notice: null, targetHit: false });
  const now = Date.now();
  const { away } = await _commitSegment(t, now);
  if (away) return _writeTimer({ ...STOPPED, sessionMs: 0, notice: { type: "away", at: now }, targetHit: false });
  return _writeTimer({ running: true, startedAt: now, segmentStart: now, lastBeat: now, sessionMs: 0, notice: null, targetHit: false });
};

// Save the current run, zero the counter, and stop.
OPS.stopTimer = async function () {
  const t = await getTimer();
  let notice = null;
  if (t.running && t.startedAt) {
    const { away } = await _commitSegment(t, Date.now());
    if (away) notice = { type: "away", at: Date.now() };
  }
  return _writeTimer({ ...STOPPED, sessionMs: 0, notice, targetHit: false, ..._IDLE_BLOCK(t) });
};

// Throw the current run away without saving it (Shadow System's "Discard").
// Segments already committed by an earlier pause stay in the log.
OPS.discardTimer = async function () {
  const t = await getTimer();
  return _writeTimer({ ...STOPPED, sessionMs: 0, notice: null, targetHit: false, ..._IDLE_BLOCK(t) });
};

// Called every minute by the background alarm. Commits elapsed time into the
// daily log (without ending the session block) and auto-pauses if the
// heartbeat shows the machine was asleep.
OPS.flushTimer = async function () {
  const t = await getTimer();
  if (!t.running || !t.startedAt) return t;
  const now = Date.now();
  const { end, away } = settleTimer(t, now);
  if (away) {
    await _commitSegment(t, now);
    return _writeTimer({ ...STOPPED, sessionMs: t.sessionMs + Math.max(0, end - t.startedAt), notice: { type: "away", at: now } });
  }
  if (now <= t.startedAt) return t;
  if (isBreakMode(t)) await _creditBreak(t.startedAt, now);
  else await _creditInterval(t.startedAt, now, t.subjectId);
  const sessionMs = t.sessionMs + (now - t.startedAt);
  const hit = !!t.targetMs && (t.targetHit || sessionMs >= t.targetMs);
  return _writeTimer({ startedAt: now, lastBeat: now, sessionMs, targetHit: hit });
};

// Lightweight heartbeat from visible widgets. Must not mask a real gap.
OPS.beat = async function () {
  const t = await getTimer();
  if (!t.running) return t;
  const now = Date.now();
  if (now - (t.lastBeat || t.startedAt || now) > BEAT_GAP_MS) return OPS.flushTimer();
  return _writeTimer({ lastBeat: now });
};

// Set (or clear with null) the session target in ms.
OPS.setTimerTarget = async function (ms) {
  const v = Number(ms);
  const targetMs = Number.isFinite(v) && v >= 60000 ? Math.min(v, 12 * 3600 * 1000) : null;
  const t = await getTimer();
  return _writeTimer({ targetMs, targetHit: targetMs ? computeElapsedMs(t) >= targetMs : false });
};

// Turn Lock Mode ON from a page's control center. Only ever stricter, never
// looser: it can't turn the lock off, and does nothing with an empty allowlist
// (that would block every site).
OPS.lockNow = async function () {
  const st = await getState();
  if (st.enabled || st.allowlist.length === 0) return st;
  return _writeState({ enabled: true });
};

// Returns the timer with targetHit set the first time the stopwatch reaches
// the target (every context calls this; only the first call flips it).
OPS.markTargetHit = async function () {
  const t = await getTimer();
  if (!t.running || !t.targetMs || t.targetHit || computeElapsedMs(t) < t.targetMs) return t;
  return _writeTimer({ targetHit: true });
};

OPS.setTimerSubject = async function (subjectId) {
  const t = await getTimer();
  if (t.running) return t; // subject can't change mid-run
  return _writeTimer({ subjectId: await _validSubject(subjectId) });
};

// Add (or find) a subject and select it — one atomic step for the inline
// "+ Add subject" controls.
OPS.addSubjectAndSelect = async function (name) {
  const subjects = await OPS.addSubject(name);
  const wanted = cleanSubjectName(name).toLowerCase();
  const found = subjects.find((s) => s.name.toLowerCase() === wanted);
  const timer = found ? await OPS.setTimerSubject(found.id) : await getTimer();
  return { subjects, subjectId: found ? found.id : NO_SUBJECT, timer, existed: !!found };
};

const startTimer = (subjectId) => callOp("startPlanned", subjectId);
const beginBlock = (opts) => callOp("beginBlock", opts);
const extendTimer = (ms) => callOp("extendTimer", ms);
const setBlockPrefs = (p) => callOp("setBlockPrefs", p);
const pauseTimer = () => callOp("pauseTimer");
const restartTimer = () => callOp("restartTimer");
const stopTimer = () => callOp("stopTimer");
const resetTimer = stopTimer; // legacy name
const flushTimer = () => callOp("flushTimer");
const setTimerTarget = (ms) => callOp("setTimerTarget", ms);
const markTargetHit = () => callOp("markTargetHit");
const lockNow = () => callOp("lockNow");
const discardTimer = () => callOp("discardTimer");
const setTimerSubject = (id) => callOp("setTimerSubject", id);
const addSubjectAndSelect = (name) => callOp("addSubjectAndSelect", name);

// ms of the current run that isn't in the daily log yet (0 if paused).
function liveUnflushedMs(t, now = Date.now()) {
  if (!t || !t.running || !t.startedAt || isBreakMode(t)) return 0;
  return Math.max(0, settleTimer(t, now).end - t.startedAt);
}

function computeElapsedMs(t, now = Date.now()) {
  // Break blocks run the same clock (for the countdown) but are never study time.
  if (t && t.running && t.startedAt && isBreakMode(t)) return (t.sessionMs || 0) + Math.max(0, settleTimer(t, now).end - t.startedAt);
  return (t.sessionMs || 0) + liveUnflushedMs(t, now);
}

// Today's total including the not-yet-flushed live run.
function todayMsLive(log, t, now = Date.now()) {
  return dayTotal(log, flTodayKey()) + liveUnflushedMs(t, now);
}

// ms left until the session target (null if none / already reached).
function targetRemainingMs(t, now = Date.now()) {
  if (!t || !t.targetMs) return null;
  return Math.max(0, t.targetMs - computeElapsedMs(t, now));
}

function formatHMS(ms) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n) => String(n).padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

// Whole minutes, rounded down — matches the stopwatch and never overstates.
function formatDuration(ms) {
  const totalMin = Math.max(0, Math.floor(ms / 60000));
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0 && m === 0) return "0m";
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function formatClock(ms) {
  return new Date(ms).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

function dateKeyDaysAgo(n) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - n);
  return localDateKey(d);
}

function sumLastNDays(log, n) {
  let total = 0;
  for (let i = 0; i < n; i++) total += dayTotal(log, dateKeyDaysAgo(i));
  return total;
}

function currentMonthPrefix() {
  return flTodayKey().slice(0, 7); // "YYYY-MM"
}

function sumCurrentMonth(log) {
  const prefix = currentMonthPrefix();
  return Object.keys(log)
    .filter((date) => date.startsWith(prefix))
    .reduce((sum, date) => sum + dayTotal(log, date), 0);
}

// Monday-to-Sunday week containing today — the same definition the Reports
// dashboard uses, so the widget and the dashboard always agree.
function sumCurrentWeek(log) {
  return weekDateKeys(startOfWeekMonday(new Date())).reduce((sum, k) => sum + dayTotal(log, k), 0);
}

function monthlyBreakdown(log) {
  const totals = {};
  for (const date of Object.keys(log)) {
    const month = date.slice(0, 7);
    totals[month] = (totals[month] || 0) + dayTotal(log, date);
  }
  return Object.entries(totals).sort((a, b) => (a[0] < b[0] ? 1 : -1));
}

function dailyBreakdown(log, days) {
  const rows = [];
  for (let i = 0; i < days; i++) {
    const key = dateKeyDaysAgo(i);
    rows.push([key, dayTotal(log, key)]);
  }
  return rows;
}

// Aggregate per-subject totals across a set of date keys.
function subjectBreakdown(log, dateKeys) {
  const totals = {}; // subjectId -> ms
  for (const date of dateKeys) {
    const entry = normalizeDayEntry(log[date]);
    for (const [subjectId, ms] of Object.entries(entry.bySubject)) {
      totals[subjectId] = (totals[subjectId] || 0) + ms;
    }
  }
  return Object.entries(totals).sort((a, b) => b[1] - a[1]); // [[subjectId, ms], ...] desc
}

function subjectBreakdownToday(log) {
  return subjectBreakdown(log, [flTodayKey()]);
}

function subjectBreakdownLastNDays(log, n) {
  const keys = [];
  for (let i = 0; i < n; i++) keys.push(dateKeyDaysAgo(i));
  return subjectBreakdown(log, keys);
}

function subjectBreakdownCurrentMonth(log) {
  const prefix = currentMonthPrefix();
  return subjectBreakdown(log, Object.keys(log).filter((d) => d.startsWith(prefix)));
}

// ---------------------------------------------------------------------------
// Goals, streaks, and the consistency heatmap
// ---------------------------------------------------------------------------

const DEFAULT_GOAL_MINUTES = 120;

async function getDailyGoalMinutes() {
  const { dailyGoalMinutes } = await chrome.storage.local.get("dailyGoalMinutes");
  return dailyGoalMinutes || DEFAULT_GOAL_MINUTES;
}

async function setDailyGoalMinutes(minutes) {
  const n = Math.round(Number(minutes));
  const clamped = Number.isFinite(n) ? Math.max(5, Math.min(1440, n)) : DEFAULT_GOAL_MINUTES;
  await chrome.storage.local.set({ dailyGoalMinutes: clamped });
  await setLocalMeta({ prefsUpdatedAt: Date.now() });
  return clamped;
}

// Current streak: consecutive days with any logged study time, ending today.
// If today has nothing logged yet, that alone doesn't break the streak (the
// day isn't over) — it just starts counting from yesterday instead.
function computeCurrentStreak(log) {
  let offset = dayTotal(log, flTodayKey()) > 0 ? 0 : 1;
  let streak = 0;
  while (dayTotal(log, dateKeyDaysAgo(offset)) > 0) {
    streak++;
    offset++;
  }
  return streak;
}

// Same, but a running timer counts today even before its first flush.
function computeCurrentStreakLive(log, t) {
  if (dayTotal(log, flTodayKey()) === 0 && liveUnflushedMs(t) > 0) {
    return computeCurrentStreak({ ...log, [flTodayKey()]: liveUnflushedMs(t) });
  }
  return computeCurrentStreak(log);
}

function computeLongestStreak(log) {
  const dates = Object.keys(log)
    .filter((d) => dayTotal(log, d) > 0)
    .sort();
  if (dates.length === 0) return 0;
  let longest = 1;
  let current = 1;
  for (let i = 1; i < dates.length; i++) {
    const diffDays = Math.round((dateFromKey(dates[i]) - dateFromKey(dates[i - 1])) / 86400000);
    current = diffDays === 1 ? current + 1 : 1;
    longest = Math.max(longest, current);
  }
  return longest;
}

// Returns columns (weeks) of 7 {date, ms, dow} cells (or null for padding),
// most recent week last, with Monday at the top of each column.
function heatmapWeeks(log, weeks) {
  const totalCells = weeks * 7;
  const cells = [];
  for (let i = totalCells - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = localDateKey(d);
    cells.push({ date: key, ms: dayTotal(log, key), dow: d.getDay() });
  }
  const mondayIndex = (cells[0].dow + 6) % 7;
  const padded = Array(mondayIndex).fill(null).concat(cells);
  const columns = [];
  for (let i = 0; i < padded.length; i += 7) columns.push(padded.slice(i, i + 7));
  return columns;
}

function heatLevel(ms, goalMinutes) {
  if (!ms) return 0;
  const pct = ms / (goalMinutes * 60000);
  if (pct >= 1) return 4;
  if (pct >= 0.66) return 3;
  if (pct >= 0.33) return 2;
  return 1;
}

// ---------------------------------------------------------------------------
// Calendar / week helpers for the Study Reports dashboard
// ---------------------------------------------------------------------------

function startOfWeekMonday(date) {
  const d = new Date(date);
  const day = d.getDay(); // 0=Sun..6=Sat
  const diff = (day === 0 ? -6 : 1) - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function weekDateKeys(weekStart) {
  const keys = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    keys.push(localDateKey(d));
  }
  return keys;
}

function formatWeekRange(weekStart) {
  const end = new Date(weekStart);
  end.setDate(end.getDate() + 6);
  const opts = { month: "short", day: "numeric" };
  return `${weekStart.toLocaleDateString(undefined, opts)} \u2013 ${end.toLocaleDateString(undefined, opts)}`;
}

// Detail for one specific date, derived from the session timeline.
function dayDetail(sessions, dateKey) {
  const daySessions = sessions.filter(
    (s) => localDateKey(new Date(s.start)) === dateKey
  );
  if (daySessions.length === 0) {
    return { total: 0, maxSessionMs: 0, startMs: null, endMs: null, count: 0 };
  }
  const total = daySessions.reduce((sum, s) => sum + s.ms, 0);
  const maxSessionMs = Math.max(...daySessions.map((s) => s.ms));
  const startMs = Math.min(...daySessions.map((s) => s.start));
  const endMs = Math.max(...daySessions.map((s) => s.end));
  return { total, maxSessionMs, startMs, endMs, count: daySessions.length };
}

// Monday-first calendar grid for a given year/month (month is 0-11). Returns
// rows of 7 cells each; a cell is null for padding or { date, day, ms }.
function monthCalendarGrid(log, year, month) {
  const first = new Date(year, month, 1);
  const startOffset = first.getDay() === 0 ? 6 : first.getDay() - 1;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month, d);
    const key = localDateKey(dt);
    cells.push({ date: key, day: d, ms: dayTotal(log, key) });
  }
  while (cells.length % 7 !== 0) cells.push(null);
  const rows = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));
  return rows;
}

function formatMinutesOnly(ms) {
  return `${Math.floor(Math.max(0, ms) / 60000)}m`;
}

async function getWidgetCollapsed() {
  const { widgetCollapsed } = await chrome.storage.local.get("widgetCollapsed");
  return !!widgetCollapsed;
}

async function setWidgetCollapsed(collapsed) {
  await chrome.storage.local.set({ widgetCollapsed: !!collapsed });
}

// ---------------------------------------------------------------------------
// Import validation (used by backup-restore and Drive sync)
// ---------------------------------------------------------------------------

const DAY_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAY_MS = 24 * 3600 * 1000;

function finiteNonNeg(n, max = Infinity) {
  const v = Number(n);
  return Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0;
}

// Turns untrusted JSON into a payload the rest of the code can rely on, or
// throws if it's clearly not a Focus Lock export.
function sanitizePayload(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("not-an-object");
  const out = {};

  out.updatedAt = finiteNonNeg(raw.updatedAt);
  out.enabled = typeof raw.enabled === "boolean" ? raw.enabled : null;

  out.allowlist = Array.isArray(raw.allowlist)
    ? [...new Set(raw.allowlist.map(normalizeDomain).filter(Boolean))].slice(0, 1000)
    : null;

  out.minutesSavedPerBlock = raw.minutesSavedPerBlock === undefined
    ? null : Math.min(120, finiteNonNeg(raw.minutesSavedPerBlock));

  out.dailyGoalMinutes = raw.dailyGoalMinutes === undefined
    ? null : Math.max(5, Math.min(1440, Math.round(finiteNonNeg(raw.dailyGoalMinutes)) || DEFAULT_GOAL_MINUTES));

  out.subjects = Array.isArray(raw.subjects)
    ? raw.subjects
        .filter((s) => s && typeof s.id === "string" && s.id.length > 0 && s.id.length <= 64 && typeof s.name === "string")
        .map((s, i) => ({
          id: s.id,
          name: cleanSubjectName(s.name) || "Subject",
          color: /^#[0-9a-f]{6}$/i.test(s.color || "") ? s.color : SUBJECT_COLORS[i % SUBJECT_COLORS.length]
        }))
        .slice(0, 200)
    : null;

  out.deletedSubjects = {};
  if (raw.deletedSubjects && typeof raw.deletedSubjects === "object") {
    for (const [id, ts] of Object.entries(raw.deletedSubjects)) out.deletedSubjects[id] = finiteNonNeg(ts);
  }

  out.studyLog = {};
  if (raw.studyLog && typeof raw.studyLog === "object") {
    for (const [date, entryRaw] of Object.entries(raw.studyLog)) {
      if (!DAY_KEY_RE.test(date)) continue;
      const bySubject = {};
      const src = typeof entryRaw === "number" ? { total: entryRaw, bySubject: {} } : (entryRaw || {});
      for (const [sid, ms] of Object.entries(src.bySubject || {})) {
        const v = finiteNonNeg(ms, MAX_DAY_MS);
        if (v > 0) bySubject[sid] = v;
      }
      const entry = normalizeDayEntry({ total: finiteNonNeg(src.total, MAX_DAY_MS), bySubject });
      if (entry.total > 0) out.studyLog[date] = entry;
    }
  }

  out.sessions = Array.isArray(raw.sessions)
    ? raw.sessions
        .filter((s) => s && typeof s.id === "string" && Number.isFinite(s.start) && Number.isFinite(s.end) && s.end > s.start)
        .map((s) => ({
          id: s.id,
          subjectId: typeof s.subjectId === "string" ? s.subjectId : NO_SUBJECT,
          start: s.start,
          end: s.end,
          ms: Math.min(finiteNonNeg(s.ms, MAX_DAY_MS), s.end - s.start),
          ...(typeof s.taskId === "string" && s.taskId.length <= 80 ? { taskId: s.taskId } : {})
        }))
        .slice(0, MAX_SESSIONS)
    : [];

  // Shadow System document (habits, XP, missions, notes...). One versioned blob, newest wins.
  // A null shadow plus this timestamp is a deletion marker for cross-device reset sync.
  out.shadowUpdatedAt = finiteNonNeg(raw.shadowUpdatedAt);
  out.shadow = null;
  const sh = raw.shadow;
  if (sh && typeof sh === "object" && sh.data && typeof sh.data === "object" && !Array.isArray(sh.data) &&
      sh.data.player && typeof sh.data.player === "object") {
    const at = finiteNonNeg(sh.updatedAt);
    let size = 0;
    try { size = JSON.stringify(sh.data).length; } catch (e) { size = Infinity; }
    if (at > 0 && size < 9 * 1024 * 1024) {
      const br = sh.bridge && typeof sh.bridge === "object" ? sh.bridge : {};
      out.shadow = {
        data: sh.data,
        updatedAt: at,
        bridge: {
          since: finiteNonNeg(br.since),
          ids: Array.isArray(br.ids) ? br.ids.filter((x) => typeof x === "string").slice(-3000) : []
        }
      };
    }
  }

  return out;
}

// ---------------------------------------------------------------------------
// One snapshot for every screen
// ---------------------------------------------------------------------------
// The popup, the on-page stopwatch, the block page and the Shadow app all draw their numbers from the same
// storage keys through the functions below, so they can never disagree about "today", the streak or the goal.
// Shadow (the app) mirrors a small digest of its study entries into 'shadowDigest'; anything Focus Lock saved
// that Shadow hasn't imported yet is added on top ("pending"), so a number is right even while Shadow is closed.

const SEED_SUBJECTS = [
  { id: "sub-physics", name: "Physics", color: "#4f8ef7" },
  { id: "sub-chemistry", name: "Chemistry", color: "#7c5cdb" },
  { id: "sub-mathematics", name: "Mathematics", color: "#22c55e" }
];

// First run only: give Focus Lock the same three subjects Shadow starts with (fixed ids, so devices never duplicate them).
OPS.seedSubjects = async function () {
  const g = await chrome.storage.local.get(["subjects", "subjectsSeeded"]);
  const cur = Array.isArray(g.subjects) ? g.subjects : [];
  if (g.subjectsSeeded) return cur;
  if (cur.length) { await chrome.storage.local.set({ subjectsSeeded: true }); return cur; }
  await chrome.storage.local.set({ subjects: SEED_SUBJECTS, subjectsSeeded: true });
  return SEED_SUBJECTS;
};

const SNAP_KEYS = [
  "timer", "state", "stats", "subjects", "studyLog", "sessions", "dailyGoalMinutes",
  "shadowDigest", "shadowBridge", "shadowHunter", "shadowTheme", "timerSettings", "lockLog", "breakLog", "blockPrefs"
];

function buildSnapshot(g) {
  const goalMin = Number((g.shadowDigest && g.shadowDigest.goalMin) || g.dailyGoalMinutes) || DEFAULT_GOAL_MINUTES;
  const stats = g.stats && g.stats.date === flTodayKey() ? g.stats : { date: flTodayKey(), count: 0, minutesSaved: 0 };
  return {
    timer: g.timer ? { ...DEFAULT_TIMER, ...g.timer } : { ...DEFAULT_TIMER },
    state: { ...DEFAULT_STATE, ...(g.state || {}), allowlist: (g.state && g.state.allowlist) || [], pendingAdds: (g.state && g.state.pendingAdds) || [] },
    stats,
    subjects: Array.isArray(g.subjects) ? g.subjects : [],
    log: g.studyLog || {},
    sessions: Array.isArray(g.sessions) ? g.sessions : [],
    prefs: { ...DEFAULT_BLOCK_PREFS, ...(g.blockPrefs && typeof g.blockPrefs === "object" ? g.blockPrefs : {}) },
    breaks: g.breakLog && typeof g.breakLog === "object" ? g.breakLog : {},
    goalMin: Math.max(5, Math.min(1440, goalMin)),
    digest: g.shadowDigest || null,
    bridge: g.shadowBridge || null,
    hunter: g.shadowHunter || null,
    theme: g.shadowTheme || null,
    widgetEnabled: !(g.timerSettings && g.timerSettings.widgetEnabled === false)
  };
}

async function loadSnapshot() {
  return buildSnapshot(await chrome.storage.local.get(SNAP_KEYS));
}

// ms of the current Start→Pause run only. (sessionMs also holds earlier, already-saved runs of the same
// stopwatch session, which Shadow has imported — counting them again is what made "today" jump.)
function segmentLiveMs(t, now = Date.now()) {
  if (!t || !t.running || !t.segmentStart || isBreakMode(t)) return 0;
  return Math.max(0, settleTimer(t, now).end - t.segmentStart);
}

// Saved sessions that Shadow hasn't turned into Study Log entries yet, counted for one day.
function pendingSessionMs(snap, dayKey) {
  const br = snap.bridge;
  if (!snap.digest || !br || !Number.isFinite(br.since)) return 0;
  const seen = new Set(br.ids || []);
  let ms = 0;
  for (const s of snap.sessions) {
    if (!s || seen.has(s.id) || s.end < br.since || !(s.ms >= 30000)) continue;
    if (localDateKey(new Date(s.end)) === dayKey) ms += s.ms;
  }
  return ms;
}

// Today / week / streak / goal / last 7 days — the one definition used by every screen.
function snapshotStats(snap, now = Date.now()) {
  const today = flTodayKey();
  const d = snap.digest;
  const byDay = {};
  let todayMs;
  if (d && d.byDay) {
    Object.assign(byDay, d.byDay);
    todayMs = (byDay[today] || 0) + pendingSessionMs(snap, today) + segmentLiveMs(snap.timer, now);
  } else {
    for (const k of Object.keys(snap.log)) byDay[k] = dayTotal(snap.log, k);
    todayMs = dayTotal(snap.log, today) + liveUnflushedMs(snap.timer, now);
  }
  byDay[today] = todayMs;
  const at = (n) => (n === 0 ? todayMs : (byDay[dateKeyDaysAgo(n)] || 0));
  const goalMs = snap.goalMin * 60000;
  let off = todayMs > 0 ? 0 : 1, streak = 0;
  while (at(off) > 0 && streak < 3650) { streak++; off++; }
  const last7 = [];
  for (let i = 6; i >= 0; i--) last7.push({ date: dateKeyDaysAgo(i), ms: at(i) });
  const weekMs = weekDateKeys(startOfWeekMonday(new Date(now))).reduce((s, k) => s + (k === today ? todayMs : (byDay[k] || 0)), 0);
  const prefix = today.slice(0, 7);
  const monthMs = Object.keys(byDay).filter((k) => k.startsWith(prefix)).reduce((sum, k) => sum + (byDay[k] || 0), 0);
  return {
    todayMs, goalMs, pct: Math.min(100, Math.round((todayMs / goalMs) * 100)), streak, last7, weekMs, monthMs,
    source: d && d.byDay ? "shadow" : "focus"
  };
}

// Level line for the popup / block page / widget. Falls back to nothing if Shadow has never been opened.
function hunterInfo(snap) {
  const h = (snap.digest && snap.digest.hunter) || snap.hunter;
  if (!h) return null;
  const lv = h.lv || 1;
  const need = h.need || Math.floor(160 * Math.pow(1.42, lv - 1));
  return { lv, rank: h.rank || "E", xp: Math.round(h.xp || 0), need, pct: Math.max(0, Math.min(100, ((h.xp || 0) / need) * 100)) };
}

// Re-run `fn(snapshot)` whenever anything a screen shows changes (coalesced to one call per frame).
function watchSnapshot(fn) {
  let queued = false, pending = {};
  chrome.storage.onChanged.addListener((ch, area) => {
    if (area !== "local" || !SNAP_KEYS.some((k) => k in ch)) return;
    // Merge every change that lands inside the frame, so no key (e.g. "sessions") is lost to coalescing.
    for (const k of Object.keys(ch)) pending[k] = pending[k] ? { oldValue: pending[k].oldValue, newValue: ch[k].newValue } : ch[k];
    if (queued) return;
    queued = true;
    setTimeout(async () => {
      queued = false;
      const seen = pending; pending = {};
      try { fn(await loadSnapshot(), seen); } catch (e) { /* context gone */ }
    }, 16);
  });
}

// Motivation line shared by the popup, the Focus page and the block page. It leans on well-known effects:
// goal gradient (effort feels easier near the finish), loss aversion (an open streak is worth protecting),
// and a tiny first step ("just 5 minutes") to beat the resistance of starting.
function motivation(stats, running) {
  const left = Math.max(0, stats.goalMs - stats.todayMs), fmt = (ms) => formatDuration(Math.max(60000, ms));
  if (stats.todayMs >= stats.goalMs) return { tone: "gold", icon: "\u2605", text: "Daily goal reached \u2014 everything from here is bonus." };
  if (stats.pct >= 75) return { tone: "green", icon: "\u26A1", text: `Almost there \u2014 only ${fmt(left)} to go.` };
  if (stats.todayMs === 0 && stats.streak > 0) return { tone: "amber", icon: "\u{1F525}", text: `Your ${stats.streak}-day streak ends tonight. Just 5 minutes keeps it alive.` };
  if (running) return { tone: "blue", icon: "\u25C9", text: stats.streak > 1 ? `In the zone \u00b7 day ${stats.streak + (stats.todayMs > 0 ? 0 : 1)} of your streak` : "In the zone \u2014 deep focus compounds." };
  if (stats.todayMs === 0) return { tone: "blue", icon: "\u25B6", text: "Start with just 5 minutes. Starting is the hardest part." };
  if (stats.pct >= 40) return { tone: "blue", icon: "\u25D0", text: `Past the halfway mark \u2014 ${fmt(left)} to your goal.` };
  return { tone: "blue", icon: "\u25D1", text: `${fmt(left)} to your daily goal. One session at a time.` };
}
