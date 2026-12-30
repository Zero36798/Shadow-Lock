/* Shadow Lock — Notion backup.
   Saves a full copy of your data into a Notion database in YOUR workspace (one page per backup) and can restore from it.
   Needs a Notion "internal integration" token and a Notion page shared with that integration. Uses the same payload
   Google Drive sync uses (buildLocalPayload / mergeRemoteIntoLocal in driveSync.js) and runs from the background worker,
   so backups happen even when the app tab is closed. The token lives only in chrome.storage.local and is never part of a backup. */
const NOTION_VERSION = "2022-06-28";
const NOTION_BASE = "https://api.notion.com/v1";
const NOTION_CFG_KEY = "notionCfg";
const NOTION_CHUNK = 1900;          // a Notion text piece holds at most 2000 characters
const NOTION_PIECES_PER_BLOCK = 50; // text pieces per code block (about 95 KB of data)
const NOTION_OMITTED = "__omitted_image__";
const NOTION_MAX_BYTES = 2500000;

const nSleep = (ms) => new Promise((r) => setTimeout(r, ms));
class NotionError extends Error { constructor(message, code, status) { super(message); this.code = code; this.status = status; } }

function notionFriendly(status, code, message) {
  if (status === 401) return "Notion rejected the token. Copy the integration's secret again (it starts with ntn_ or secret_).";
  if (status === 403) return "This integration is not allowed to do that. In Notion, open the integration and allow it to read, update and insert content.";
  if (status === 404) return "Notion can't see that page. Open it in Notion, press the ••• menu, choose Connections, and add your integration.";
  if (status === 400 && code === "validation_error") return "Notion refused the request: " + (message || "invalid data") + ".";
  if (status === 429) return "Notion is busy. Try again in a minute.";
  return message || ("Notion returned an error (" + status + ").");
}
async function notionGetCfg() { const g = await chrome.storage.local.get(NOTION_CFG_KEY); return g[NOTION_CFG_KEY] || null; }
async function notionSetCfg(patch) { const next = { ...((await notionGetCfg()) || {}), ...patch }; await chrome.storage.local.set({ [NOTION_CFG_KEY]: next }); return next; }

async function notionApi(token, method, path, body, tries = 4) {
  for (let i = 0; i < tries; i++) {
    let res;
    try {
      res = await fetch(NOTION_BASE + path, { method, headers: { Authorization: "Bearer " + token, "Notion-Version": NOTION_VERSION, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    } catch (e) { if (i < tries - 1) { await nSleep(800 * (i + 1)); continue; } throw new NotionError("Can't reach Notion. Check your internet connection.", "network", 0); }
    if (res.status === 429) { await nSleep(((+res.headers.get("Retry-After")) || 1) * 1000 + 200); continue; }
    if (res.status >= 500 && i < tries - 1) { await nSleep(800 * (i + 1)); continue; }
    let json = null; try { json = await res.json(); } catch (e) { /* no body */ }
    if (!res.ok) throw new NotionError(notionFriendly(res.status, json && json.code, json && json.message), json && json.code, res.status);
    return json;
  }
  throw new NotionError(notionFriendly(429), "rate_limited", 429);
}

function notionPageId(input) {
  const s = String(input || "");
  const dashed = s.match(/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/g);
  if (dashed) return dashed[dashed.length - 1].replace(/-/g, "").toLowerCase();
  // a share link looks like .../Page-Title-<32 hex characters>?pvs=4 : take the 32-character run that is not part of a longer word
  const plain = s.match(/(?<![0-9a-zA-Z])[0-9a-fA-F]{32}(?![0-9a-zA-Z])/g);
  return plain ? plain[plain.length - 1].toLowerCase() : null;
}

/* ---- connect: check the token, check the page, create the backup database ---- */
async function notionConnect(token, pageInput) {
  token = String(token || "").trim();
  const pageId = notionPageId(pageInput);
  if (!token) throw new NotionError("Paste your integration token first.", "input", 0);
  if (!pageId) throw new NotionError("That doesn't look like a Notion page link. Open the page in Notion, press Share, and copy its link.", "input", 0);
  const me = await notionApi(token, "GET", "/users/me");
  await notionApi(token, "GET", "/pages/" + pageId);
  const db = await notionApi(token, "POST", "/databases", {
    parent: { type: "page_id", page_id: pageId },
    icon: { type: "emoji", emoji: "🛡️" },
    title: [{ type: "text", text: { content: "Shadow Lock Backups" } }],
    properties: {
      Name: { title: {} }, "Saved at": { date: {} }, "Size (KB)": { number: { format: "number" } },
      Trigger: { select: { options: [{ name: "Auto", color: "blue" }, { name: "Manual", color: "green" }] } },
      Level: { number: {} }, Streak: { number: {} }, "Study hours": { number: {} }, Habits: { number: {} }
    }
  });
  const workspace = (me.bot && me.bot.workspace_name) || me.name || "Notion";
  return notionSetCfg({ token, pageId, dbId: db.id, dbUrl: db.url || "", workspace, auto: true, everyMin: 30, keep: 30, connectedAt: Date.now(), lastError: null, lastHash: null, lastBackupAt: 0, lastCheckAt: 0 });
}

/* ---- what goes into Notion ---- */
function notionPrepare(payload) {
  const copy = JSON.parse(JSON.stringify(payload));
  const d = copy && copy.shadow && copy.shadow.data;
  if (d) {
    // large pictures (background, avatar, banner) stay on this device; a marker keeps them on restore
    const big = (v) => typeof v === "string" && v.startsWith("data:") && v.length > 8000;
    if (d.settings && big(d.settings.bg)) d.settings.bg = NOTION_OMITTED;
    if (d.player && big(d.player.avatar)) d.player.avatar = NOTION_OMITTED;
    if (d.player && big(d.player.banner)) d.player.banner = NOTION_OMITTED;
  }
  return JSON.stringify(copy);
}
function notionSummary(payload) {
  const d = (payload && payload.shadow && payload.shadow.data) || {}, p = d.player || {};
  return { level: +p.lv || 0, streak: +p.streak || 0, hours: Math.round((+p.sh || 0) * 10) / 10, habits: Array.isArray(d.habits) ? d.habits.length : 0 };
}
const notionCodeBlock = (pieces, i, n) => ({ object: "block", type: "code", code: { language: "json", caption: [{ type: "text", text: { content: "data part " + (i + 1) + " of " + n } }], rich_text: pieces.map((c) => ({ type: "text", text: { content: c } })) } });

/* ---- back up now ---- */
async function notionBackup(trigger) {
  const cfg = await notionGetCfg();
  if (!cfg || !cfg.token || !cfg.dbId) throw new NotionError("Connect Notion first.", "input", 0);
  const payload = await buildLocalPayload();
  const text = notionPrepare(payload);
  if (text.length > NOTION_MAX_BYTES) throw new NotionError("Your data is larger than this backup can hold (" + Math.round(text.length / 1024) + " KB).", "too_large", 0);
  const hash = hashString(text);
  if (trigger === "Auto" && cfg.lastHash === hash) { await notionSetCfg({ lastCheckAt: Date.now() }); return { skipped: true }; }

  const pieces = []; for (let i = 0; i < text.length; i += NOTION_CHUNK) pieces.push(text.slice(i, i + NOTION_CHUNK));
  const blocks = []; for (let i = 0; i < pieces.length; i += NOTION_PIECES_PER_BLOCK) blocks.push(pieces.slice(i, i + NOTION_PIECES_PER_BLOCK));
  const now = new Date(), s = notionSummary(payload), sizeKb = Math.round(text.length / 102.4) / 10;
  const title = "Backup · " + now.toISOString().slice(0, 16).replace("T", " ") + " UTC";
  const page = await notionApi(cfg.token, "POST", "/pages", {
    parent: { database_id: cfg.dbId },
    icon: { type: "emoji", emoji: "💾" },
    properties: {
      Name: { title: [{ type: "text", text: { content: title } }] }, "Saved at": { date: { start: now.toISOString() } },
      "Size (KB)": { number: sizeKb }, Trigger: { select: { name: trigger === "Auto" ? "Auto" : "Manual" } },
      Level: { number: s.level }, Streak: { number: s.streak }, "Study hours": { number: s.hours }, Habits: { number: s.habits }
    },
    children: [
      { object: "block", type: "callout", callout: { icon: { type: "emoji", emoji: "🛡️" }, rich_text: [{ type: "text", text: { content: "Shadow Lock backup. Restore it from Shadow Lock → Settings → Notion backup. Do not edit the data blocks below." } }] } },
      notionCodeBlock(blocks[0], 0, blocks.length)
    ]
  });
  for (let i = 1; i < blocks.length; i++) { await nSleep(350); await notionApi(cfg.token, "PATCH", "/blocks/" + page.id + "/children", { children: [notionCodeBlock(blocks[i], i, blocks.length)] }); }
  await notionSetCfg({ lastBackupAt: Date.now(), lastCheckAt: Date.now(), lastHash: hash, lastSizeKb: sizeKb, lastPageUrl: page.url || "", lastError: null });
  try { await notionPrune(); } catch (e) { /* tidying old copies is optional */ }
  return { ok: true, sizeKb, url: page.url || "" };
}

async function notionPrune() {
  const cfg = await notionGetCfg(); if (!cfg) return;
  const keep = Math.max(3, +cfg.keep || 30);
  const r = await notionApi(cfg.token, "POST", "/databases/" + cfg.dbId + "/query", { sorts: [{ property: "Saved at", direction: "descending" }], page_size: 100 });
  const extra = (r.results || []).slice(keep);
  for (const p of extra) { await nSleep(350); await notionApi(cfg.token, "PATCH", "/pages/" + p.id, { archived: true }); }
}

async function notionList(limit) {
  const cfg = await notionGetCfg(); if (!cfg || !cfg.token || !cfg.dbId) throw new NotionError("Connect Notion first.", "input", 0);
  const r = await notionApi(cfg.token, "POST", "/databases/" + cfg.dbId + "/query", { sorts: [{ property: "Saved at", direction: "descending" }], page_size: Math.min(50, limit || 12) });
  const num = (p) => (p && typeof p.number === "number" ? p.number : 0);
  return (r.results || []).map((p) => { const pr = p.properties || {}; return {
    id: p.id, url: p.url, savedAt: pr["Saved at"] && pr["Saved at"].date ? pr["Saved at"].date.start : p.created_time,
    sizeKb: num(pr["Size (KB)"]), trigger: pr.Trigger && pr.Trigger.select ? pr.Trigger.select.name : "", level: num(pr.Level), streak: num(pr.Streak), hours: num(pr["Study hours"]), habits: num(pr.Habits) }; });
}

async function notionFetchBackup(pageId) {
  const cfg = await notionGetCfg(); if (!cfg || !cfg.token) throw new NotionError("Connect Notion first.", "input", 0);
  let text = "", cursor = null, guard = 0;
  do {
    const r = await notionApi(cfg.token, "GET", "/blocks/" + pageId + "/children?page_size=100" + (cursor ? "&start_cursor=" + encodeURIComponent(cursor) : ""));
    for (const b of r.results || []) if (b.type === "code") text += (b.code.rich_text || []).map((t) => (t.plain_text != null ? t.plain_text : (t.text && t.text.content) || "")).join("");
    cursor = r.has_more ? r.next_cursor : null;
  } while (cursor && ++guard < 60);
  let payload; try { payload = JSON.parse(text); } catch (e) { throw new NotionError("That backup page doesn't contain readable Shadow Lock data.", "corrupt", 0); }
  if (!payload || typeof payload !== "object" || (!payload.shadow && !payload.subjects)) throw new NotionError("That page isn't a Shadow Lock backup.", "corrupt", 0);
  return payload;
}

async function notionRestore(pageId) {
  const payload = await notionFetchBackup(pageId);
  const d = payload.shadow && payload.shadow.data;
  if (d) {   // pictures that were left out of the backup stay as they are on this device
    const g = await chrome.storage.local.get("shadowData"); let cur = null; try { cur = JSON.parse(g.shadowData || "null"); } catch (e) { /* none */ }
    const keep = (obj, key, from) => { if (obj && obj[key] === NOTION_OMITTED) obj[key] = (from && from[key]) || null; };
    keep(d.settings, "bg", cur && cur.settings); keep(d.player, "avatar", cur && cur.player); keep(d.player, "banner", cur && cur.player);
  }
  return mergeRemoteIntoLocal(payload, { forceShadow: true });
}

/* ---- automatic backups: called once a minute by the background worker ---- */
async function notionAutoBackup() {
  const cfg = await notionGetCfg();
  if (!cfg || !cfg.token || !cfg.dbId || !cfg.auto) return;
  const every = Math.max(10, +cfg.everyMin || 30) * 60000, last = Math.max(cfg.lastBackupAt || 0, cfg.lastCheckAt || 0);
  if (Date.now() - last < every) return;
  await notionSetCfg({ lastCheckAt: Date.now() });   // never retry faster than the chosen interval, even after an error
  try { await notionBackup("Auto"); } catch (e) { await notionSetCfg({ lastError: e.message || String(e), lastErrorAt: Date.now() }); }
}

/* ---- messages from the Settings screen ---- */
async function notionHandle(msg) {
  try {
    switch (msg.type) {
      case "notion-connect": { await notionConnect(msg.token, msg.page); const r = await notionBackup("Manual"); return { ok: true, backup: r }; }
      case "notion-status": { const c = await notionGetCfg(); if (!c) return { ok: true, connected: false }; const { token, ...rest } = c; return { ok: true, connected: !!(token && c.dbId), ...rest }; }
      case "notion-backup": return { ok: true, backup: await notionBackup("Manual") };
      case "notion-list": return { ok: true, items: await notionList(msg.limit) };
      case "notion-restore": return { ok: true, result: await notionRestore(msg.id) };
      case "notion-update": { const p = {}; if (typeof msg.auto === "boolean") p.auto = msg.auto; if (msg.everyMin) p.everyMin = Math.max(10, +msg.everyMin); if (msg.keep) p.keep = Math.max(3, +msg.keep); await notionSetCfg(p); return { ok: true }; }
      case "notion-disconnect": await chrome.storage.local.remove(NOTION_CFG_KEY); return { ok: true };
    }
    return { ok: false, error: "Unknown request." };
  } catch (e) {
    const err = e && e.message ? e.message : String(e);
    if (msg.type === "notion-backup" || msg.type === "notion-connect") { try { await notionSetCfg({ lastError: err, lastErrorAt: Date.now() }); } catch (x) { /* ignore */ } }
    return { ok: false, error: err };
  }
}
