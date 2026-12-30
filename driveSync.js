// Google Drive backup/sync. Sign-in goes through GoogleAuth (config.js):
// chrome.identity.getAuthToken with the "oauth2" client ID and scopes from
// manifest.json (OAuth client type "Chrome Extension": no redirect URI, no
// secret), with a launchWebAuthFlow fallback for Edge/Brave/etc.
//
// Data model: one JSON file named "focus-lock-data.json" in the user's Drive
// (created via the drive.file scope, so this extension can only see files it
// created itself — not the rest of their Drive).
//
// Merge rules (see mergeRemoteIntoLocal):
//   • Study time: per day, per subject, the larger value wins (safe to repeat).
//   • Sessions:   union by id.
//   • Subjects:   union, with deletion markers so removed subjects stay removed.
//   • Allowed sites / lock on-off / goal: newest change wins — EXCEPT that
//     while this device is locked, incoming data can only make things
//     stricter. New sites arrive as delayed requests and Lock Mode can't be
//     switched off remotely, so a restore or sync can never skip the friction.

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const DRIVE_FILE_NAME = "focus-lock-data.json";

// --- Local settings ---

async function getSyncSettings() {
  const { syncSettings } = await chrome.storage.local.get("syncSettings");
  return syncSettings ? { enabled: false, ...syncSettings } : { enabled: false };
}

async function setSyncSettings(partial) {
  const next = { ...(await getSyncSettings()), ...partial };
  await chrome.storage.local.set({ syncSettings: next });
  return next;
}

// --- OAuth token handling (see config.js → GoogleAuth) ---
// Chrome: chrome.identity.getAuthToken. Edge/Brave/etc.: launchWebAuthFlow fallback.

function getAuthTokenP(interactive) {
  if (!GOOGLE_DRIVE_CLIENT_ID) return Promise.reject(new Error("no-client-id"));
  return GoogleAuth.getToken(interactive);
}

function removeCachedToken(token) {
  return GoogleAuth.dropToken(token);
}

async function clearDriveConnection() {
  await GoogleAuth.signOut();
  // "driveToken" is the pre-getAuthToken storage key; drop any leftover.
  await chrome.storage.local.remove(["driveToken", "driveFileId"]);
  await setLocalMeta({ lastUploadHash: null });
}

async function isDriveConnected() {
  return GoogleAuth.isSignedIn();
}

// interactive=true is only ever called from an explicit "Connect" button —
// never from a background alarm — since it opens a visible consent window.
async function getValidToken(interactive) {
  return getAuthTokenP(interactive);
}

// Connecting also switches syncing on — one step, not two.
async function driveConnect() {
  await getAuthTokenP(true);
  await setSyncSettings({ enabled: true });
  return true;
}

async function driveDisconnect() {
  await clearDriveConnection();
  await setSyncSettings({ enabled: false });
}

// --- Drive file operations ---

async function findFileId(accessToken) {
  const { driveFileId } = await chrome.storage.local.get("driveFileId");
  if (driveFileId) return driveFileId;

  const q = encodeURIComponent(`name='${DRIVE_FILE_NAME}' and trashed=false`);
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&spaces=drive&orderBy=modifiedTime%20desc&fields=files(id,name)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error(`drive-list-${res.status}`);
  const data = await res.json();
  if (data.files && data.files.length > 0) {
    await chrome.storage.local.set({ driveFileId: data.files[0].id });
    return data.files[0].id;
  }
  return null;
}

async function createDriveFile(accessToken, bodyJson) {
  const metadata = { name: DRIVE_FILE_NAME, mimeType: "application/json" };
  const boundary = "focuslockboundary";
  const body =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json\r\n\r\n${bodyJson}\r\n--${boundary}--`;

  const res = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": `multipart/related; boundary=${boundary}`
    },
    body
  });
  if (!res.ok) throw new Error(`drive-create-${res.status}`);
  const data = await res.json();
  await chrome.storage.local.set({ driveFileId: data.id });
  return data.id;
}

// Returns the parsed file, or null if it no longer exists.
async function downloadDriveFile(accessToken, fileId) {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  if (res.status === 404) {
    await chrome.storage.local.remove("driveFileId");
    return null;
  }
  if (!res.ok) throw new Error(`drive-download-${res.status}`);
  try {
    return await res.json();
  } catch (e) {
    throw new Error("drive-bad-json");
  }
}

async function uploadDriveFile(accessToken, fileId, bodyJson) {
  const res = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${fileId}?uploadType=media`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}`, "Content-Type": "application/json" },
    body: bodyJson
  });
  if (!res.ok) throw new Error(`drive-upload-${res.status}`);
  return res.json();
}

// --- Payload build / merge ---

async function buildLocalPayload() {
  const [state, subjects, studyLog, sessions, meta, goal] = await Promise.all([
    getState(), getSubjects(), getStudyLog(), getSessions(), getLocalMeta(), getDailyGoalMinutes()
  ]);
  const sg = await chrome.storage.local.get(["shadowData", "shadowUpdatedAt", "shadowBridge", "shadowIncoming"]);
  let shadow = null;
  let shadowUpdatedAt = sg.shadowUpdatedAt || 0;
  if (sg.shadowData && sg.shadowUpdatedAt > 0) {
    try {
      const br = sg.shadowBridge || {};
      const data = JSON.parse(sg.shadowData);
      if (data && data.player && typeof data.player === "object" && !Array.isArray(data.player)) {
        shadow = { data, updatedAt: sg.shadowUpdatedAt, bridge: { since: br.since || 0, ids: br.ids || [] } };
      } else {
        // Corrupt local data is not a deletion. Do not let it erase a good Drive copy.
        shadowUpdatedAt = 0;
      }
    } catch (e) {
      shadow = null;
      shadowUpdatedAt = 0;
    }
  }
  // A newer document that arrived but hasn't been applied yet must not be overwritten by our older copy.
  const inc = sg.shadowIncoming;
  if (inc && inc.data && (!shadow || inc.updatedAt > shadow.updatedAt)) {
    shadow = { data: inc.data, updatedAt: inc.updatedAt, bridge: inc.bridge || { since: 0, ids: [] } };
    shadowUpdatedAt = Math.max(shadowUpdatedAt, inc.updatedAt || 0);
  } else if (inc && inc.deleted === true && inc.updatedAt > shadowUpdatedAt) {
    // Keep a pending reset as a top-level tombstone so a Drive round-trip cannot
    // bring back an older Shadow document.
    shadow = null;
    shadowUpdatedAt = inc.updatedAt;
  }
  return {
    shadow,
    shadowUpdatedAt,
    allowlist: state.allowlist,
    enabled: state.enabled,
    minutesSavedPerBlock: state.minutesSavedPerBlock,
    dailyGoalMinutes: goal,
    subjects,
    deletedSubjects: meta.deletedSubjects || {},
    studyLog,
    sessions,
    // 0 means "this device never changed its settings", so it can never
    // outrank (and overwrite) settings another device really did change.
    updatedAt: meta.prefsUpdatedAt || 0
  };
}

function mergeDayEntries(a, b) {
  const x = normalizeDayEntry(a);
  const y = normalizeDayEntry(b);
  const bySubject = { ...x.bySubject };
  for (const [sid, ms] of Object.entries(y.bySubject)) bySubject[sid] = Math.max(bySubject[sid] || 0, ms);
  return { total: Object.values(bySubject).reduce((s, v) => s + v, 0), bySubject };
}

function sameDayEntry(a, b) {
  const x = normalizeDayEntry(a);
  const y = normalizeDayEntry(b);
  const keys = new Set([...Object.keys(x.bySubject), ...Object.keys(y.bySubject)]);
  for (const k of keys) if ((x.bySubject[k] || 0) !== (y.bySubject[k] || 0)) return false;
  return true;
}

// Merge an (untrusted) export into this device. Used for Drive pulls and for
// "Restore from File". Returns what changed.
async function mergeRemoteIntoLocal(remoteRaw, opts = {}) {
  const remote = sanitizePayload(remoteRaw);

  return withLock(async () => {
    let changedPrefs = false;
    let changedLog = false;
    let queuedAdds = 0;
    let keptLocked = false;

    const [local, meta, localSubjects] = await Promise.all([getState(), getLocalMeta(), getSubjects()]);

    // ---- Subjects: union + deletion markers ------------------------------
    const tombs = { ...(meta.deletedSubjects || {}) };
    for (const [id, ts] of Object.entries(remote.deletedSubjects)) tombs[id] = Math.max(tombs[id] || 0, ts);

    // Same-named subjects created independently on two devices are the same
    // subject: map the incoming id onto the local one instead of duplicating.
    const idMap = {};
    const mergedSubjects = localSubjects.filter((s) => !tombs[s.id]);
    // Do not map a remote subject onto a locally deleted same-name subject.
    // Such a match would silently discard the remote subject and retain a dead id.
    const byName = new Map(mergedSubjects.map((s) => [s.name.toLowerCase(), s]));
    for (const rs of remote.subjects || []) {
      if (tombs[rs.id]) continue;
      const twin = byName.get(rs.name.toLowerCase());
      if (twin && twin.id !== rs.id) { idMap[rs.id] = twin.id; continue; }
      if (!twin) {
        mergedSubjects.push({ ...rs, color: rs.color || SUBJECT_COLORS[mergedSubjects.length % SUBJECT_COLORS.length] });
        byName.set(rs.name.toLowerCase(), rs);
      }
    }
    const subjectsChanged =
      mergedSubjects.length !== localSubjects.length ||
      mergedSubjects.some((s, i) => !localSubjects[i] || localSubjects[i].id !== s.id);
    if (subjectsChanged) {
      await chrome.storage.local.set({ subjects: mergedSubjects });
      changedPrefs = true;
    }
    const deletedChanged = Object.keys(tombs).some((id) => !(id in (meta.deletedSubjects || {})));
    if (deletedChanged) await _writeMeta({ deletedSubjects: tombs });

    // ---- Allowed sites / lock / goal: newest change wins, never weakening --
    if (remote.updatedAt > (meta.prefsUpdatedAt || 0) && remote.allowlist) {
      let allowlist;
      let enabled;
      let pendingAdds = local.pendingAdds;

      if (local.enabled) {
        keptLocked = remote.enabled === false;
        enabled = true;
        allowlist = local.allowlist.filter((d) => remote.allowlist.includes(d));
        const now = Date.now();
        for (const d of remote.allowlist) {
          if (local.allowlist.includes(d) || pendingAdds.some((r) => r.domain === d)) continue;
          pendingAdds = [...pendingAdds, { id: crypto.randomUUID(), domain: d, requestedAt: now, readyAt: now + UNLOCK_DELAY_MS }];
          queuedAdds++;
        }
      } else {
        enabled = remote.enabled === null ? local.enabled : remote.enabled;
        allowlist = remote.allowlist;
      }

      const next = {
        enabled, allowlist, pendingAdds,
        minutesSavedPerBlock: remote.minutesSavedPerBlock ?? local.minutesSavedPerBlock
      };
      const differs = enabled !== local.enabled ||
        allowlist.length !== local.allowlist.length || allowlist.some((d, i) => d !== local.allowlist[i]) ||
        pendingAdds.length !== local.pendingAdds.length ||
        next.minutesSavedPerBlock !== local.minutesSavedPerBlock;
      if (differs) {
        await _writeState(next, { silent: true });
        changedPrefs = true;
      }
      if (remote.dailyGoalMinutes) await chrome.storage.local.set({ dailyGoalMinutes: remote.dailyGoalMinutes });
      // Adopt the remote timestamp so this pull doesn't masquerade as a newer local edit.
      await _writeMeta({ prefsUpdatedAt: remote.updatedAt });
    }

    // ---- Study log: per day, per subject, keep the larger value -----------
    const localLog = await getStudyLog();
    const mergedLog = { ...localLog };
    for (const [date, entry] of Object.entries(remote.studyLog)) {
      const remapped = { total: 0, bySubject: {} };
      for (const [sid, ms] of Object.entries(entry.bySubject)) {
        const target = idMap[sid] || sid;
        if (tombs[target]) continue;
        remapped.bySubject[target] = (remapped.bySubject[target] || 0) + ms;
      }
      remapped.total = Object.values(remapped.bySubject).reduce((s, v) => s + v, 0);
      if (!remapped.total) continue;
      if (!mergedLog[date] || !sameDayEntry(mergedLog[date], mergeDayEntries(mergedLog[date], remapped))) {
        mergedLog[date] = mergeDayEntries(mergedLog[date], remapped);
        changedLog = true;
      }
    }
    if (changedLog) await chrome.storage.local.set({ studyLog: mergedLog });

    // ---- Sessions: union by id -------------------------------------------
    const localSessions = await getSessions();
    const byId = new Map(localSessions.map((s) => [s.id, s]));
    let sessionsChanged = false;
    for (const s of remote.sessions) {
      if (byId.has(s.id)) continue;
      byId.set(s.id, { ...s, subjectId: idMap[s.subjectId] || s.subjectId });
      sessionsChanged = true;
    }
    if (sessionsChanged) {
      const merged = [...byId.values()].sort((a, b) => b.start - a.start).slice(0, MAX_SESSIONS);
      await chrome.storage.local.set({ sessions: merged });
    }

    // ---- Shadow System document: newest whole document wins -------------------
    // Written to "shadowIncoming"; the Shadow page applies it (it owns that data) the moment it is open.
    let changedShadow = false;
    if (remote.shadow) {
      const g = await chrome.storage.local.get(["shadowUpdatedAt", "shadowIncoming"]);
      const best = Math.max(g.shadowUpdatedAt || 0, (g.shadowIncoming && g.shadowIncoming.updatedAt) || 0);
      if (opts.forceShadow || remote.shadow.updatedAt > best) {
        await chrome.storage.local.set({ shadowIncoming: { ...remote.shadow, force: !!opts.forceShadow } });
        changedShadow = true;
      }
    } else if (remote.shadowUpdatedAt > 0) {
      const g = await chrome.storage.local.get(["shadowUpdatedAt", "shadowIncoming"]);
      const best = Math.max(g.shadowUpdatedAt || 0, (g.shadowIncoming && g.shadowIncoming.updatedAt) || 0);
      if (opts.forceShadow || remote.shadowUpdatedAt > best) {
        await chrome.storage.local.set({ shadowIncoming: { deleted: true, updatedAt: remote.shadowUpdatedAt, force: !!opts.forceShadow } });
        changedShadow = true;
      }
    }

    return { changedPrefs, changedLog: changedLog || sessionsChanged, changedShadow, queuedAdds, keptLocked };
  });
}

// --- Sync driver ---

function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36) + ":" + str.length;
}

async function syncWithToken(token, force) {
  let fileId = await findFileId(token);
  let remote = fileId ? await downloadDriveFile(token, fileId) : null;
  if (fileId && remote === null) fileId = null; // file was deleted in Drive — recreate it below

  let mergeResult = { changedPrefs: false, changedLog: false, changedShadow: false };
  if (remote) mergeResult = await mergeRemoteIntoLocal(remote);

  const bodyJson = JSON.stringify(await buildLocalPayload());
  const hash = hashString(bodyJson);
  const meta = await getLocalMeta();

  if (!fileId) {
    await createDriveFile(token, bodyJson);
  } else if (force || hash !== meta.lastUploadHash) {
    await uploadDriveFile(token, fileId, bodyJson); // skip the upload when nothing changed
  }
  await setLocalMeta({ lastSyncedAt: Date.now(), lastUploadHash: hash });
  return mergeResult;
}

async function runSync({ interactive, force }) {
  let token;
  try {
    token = await getValidToken(interactive);
  } catch (err) {
    return { error: "auth", detail: String(err.message || err) };
  }
  try {
    return await syncWithToken(token, force);
  } catch (err) {
    // A revoked/expired token still cached by Chrome: drop it and retry once.
    if (/-401$/.test(String(err.message))) {
      await removeCachedToken(token);
      try {
        return await syncWithToken(await getValidToken(interactive), force);
      } catch (retryErr) {
        return { error: /-401$/.test(String(retryErr.message)) ? "auth" : "drive", detail: String(retryErr.message || retryErr) };
      }
    }
    return { error: "drive", detail: String(err.message || err) };
  }
}

// interactive=true only from an explicit user action (a button click).
// Background/automatic calls pass interactive=false and fail quietly if the
// session isn't valid — local data keeps working regardless.
// minIntervalMs lets frequent triggers (popup opens) skip a sync that just ran.
// Only one sync runs at a time across the popup, options page and background
// worker; overlapping requests are skipped instead of creating duplicate files.
async function driveSyncNow({ interactive = false, force = false, minIntervalMs = 0 } = {}) {
  const settings = await getSyncSettings();
  if (!settings.enabled) return { skipped: true };

  if (minIntervalMs > 0) {
    const meta = await getLocalMeta();
    if (meta.lastSyncedAt && Date.now() - meta.lastSyncedAt < minIntervalMs) return { skipped: true, recent: true };
  }

  if (typeof navigator !== "undefined" && navigator.locks) {
    return navigator.locks.request("focus-lock-sync", { ifAvailable: true }, async (lock) => {
      if (!lock) return { skipped: true, busy: true };
      return runSync({ interactive, force });
    });
  }
  return runSync({ interactive, force });
}
