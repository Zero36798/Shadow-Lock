(async function () {
  // Focus Lock logic, running inside the Shadow app (pages: Blocking, Study Reports, Subjects, Backup & Sync).
  const LOCK_PAGES = ["blocking", "backup"];
  const showPage = (name) => { if (typeof window.nav === "function") window.nav(name); };

  const toastEl = document.getElementById("app-toast");
  const toastText = document.getElementById("app-toast-text");
  const toastAction = document.getElementById("app-toast-action");
  let toastTimer = null;
  // showToast(message, tone, { label, onClick }?) — the optional action renders as a button (e.g. Undo).
  function showToast(message, tone = "success", action = null, ms = 3200) {
    toastText.textContent = message;
    toastEl.dataset.tone = tone;
    toastAction.hidden = !action;
    toastAction.onclick = null;
    if (action) {
      toastAction.textContent = action.label;
      toastAction.onclick = async () => { toastEl.classList.remove("show"); await action.onClick(); };
      ms = Math.max(ms, 7000);
    }
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms);
  }

  // Deep links: shadow.html#blocking, #reports, ... (toolbar popup, block page, shortcuts all use these)
  function goHash() {
    let h = location.hash.replace("#", "");
    if (h === "reports" || h === "study-time") h = "analytics"; // Focus Lock's old report screens live in Analytics / Study Log now
    if (h === "subjects") h = "study";
    if (h && document.getElementById("page-" + h)) showPage(h);
  }
  window.addEventListener("hashchange", goHash);
  const afterBoot = () => setTimeout(goHash, 120);
  if (document.readyState === "complete") afterBoot(); else window.addEventListener("load", afterBoot);

  // ---------------------------------------------------------------------
  // Blocking: Lock Mode, Allowed Sites, Pending Requests, Stats
  // ---------------------------------------------------------------------
  const lockToggle = document.getElementById("lock-toggle");
  const lockStatusText = document.getElementById("lock-status-text");
  const newSiteInput = document.getElementById("new-site");
  const addSiteBtn = document.getElementById("add-site-btn");
  const allowlistEl = document.getElementById("allowlist");
  const pendingSection = document.getElementById("pending-section");
  const pendingListEl = document.getElementById("pending-list");
  const addFrictionHint = document.getElementById("add-friction-hint");
  const statCount = document.getElementById("stat-count");
  const statTime = document.getElementById("stat-time");

  const disableModal = document.getElementById("disable-modal");
  const phraseTarget = document.getElementById("phrase-target");
  const phraseInput = document.getElementById("phrase-input");
  const holdBtn = document.getElementById("hold-btn");
  const holdFill = document.getElementById("hold-fill");
  const holdBtnLabel = document.getElementById("hold-btn-label");
  const cancelDisableBtn = document.getElementById("cancel-disable");

  const PHRASES = [
    "I am choosing distraction over my goal",
    "I am breaking my own commitment",
    "I will regret this in an hour",
    "This is an impulse, not a decision"
  ];

  // "No anti-cheat" mode: no unlock phrase/hold, no 10-minute wait for new sites, no XP penalties.
  let NAC = false;
  const nacToggle = document.getElementById("nac-toggle");
  function applyNac(on) {
    NAC = !!on; window.__NAC = NAC;
    document.documentElement.classList.toggle("nac", NAC);
    if (nacToggle) nacToggle.checked = NAC;
    if (NAC) flushPending();
  }
  async function flushPending() {
    const s = await getState();
    if (!s.pendingAdds.length) return;
    await setState({ allowlist: [...new Set([...s.allowlist, ...s.pendingAdds.map((r) => r.domain)])], pendingAdds: [] });
    refresh();
  }
  chrome.storage.local.get("noAntiCheat").then((g) => applyNac(g.noAntiCheat)).catch(() => {});
  chrome.storage.onChanged.addListener((ch, area) => { if (area === "local" && ch.noAntiCheat) applyNac(ch.noAntiCheat.newValue); });
  if (nacToggle) nacToggle.addEventListener("change", async () => {
    await chrome.storage.local.set({ noAntiCheat: nacToggle.checked });
    showToast(nacToggle.checked ? "No anti-cheat is on: unlock instantly, no waits, no XP penalties." : "Anti-cheat is back on.");
  });

  let currentPhrase = "";
  let holdTimer = null;
  let holdStart = null;
  let pendingTickInterval = null;

  // Incognito: extensions don't run there unless the user allows it.
  const incognitoNotice = document.getElementById("incognito-notice");
  chrome.extension.isAllowedIncognitoAccess((allowed) => {
    incognitoNotice.style.display = allowed ? "none" : "flex";
  });
  document.getElementById("incognito-fix").addEventListener("click", () => {
    chrome.tabs.create({ url: "chrome://extensions/?id=" + chrome.runtime.id });
  });

  function renderPendingTimers(state) {
    // Update countdown text and button state in place — rebuilding the list
    // every second used to swallow clicks and cause flicker.
    pendingListEl.querySelectorAll("li[data-id]").forEach((li) => {
      const req = state.pendingAdds.find((r) => r.id === li.dataset.id);
      if (!req) return;
      const remaining = Math.max(0, req.readyAt - Date.now());
      const ready = remaining <= 0;
      li.querySelector(".pending-left").textContent = ready
        ? "ready"
        : `${Math.floor(remaining / 60000)}m ${String(Math.floor((remaining % 60000) / 1000)).padStart(2, "0")}s left`;
      li.querySelector("button.btn").disabled = !ready;
    });
  }

  let renderedKey = "";
  async function refresh() {
    const [state, stats] = await Promise.all([getState(), getStats()]);

    lockToggle.checked = state.enabled;
    const nbLk = document.getElementById("nb-lk"), lkBadge = document.getElementById("lk-block-badge");
    if (nbLk) nbLk.textContent = state.enabled ? "ON" : "";
    if (lkBadge) { lkBadge.textContent = state.enabled ? "LOCKED" : "OPEN"; lkBadge.classList.toggle("run", state.enabled); }
    lockStatusText.textContent = state.enabled
      ? "Currently ON — only allowed sites can open."
      : "Currently off — no sites are being blocked.";
    addFrictionHint.style.display = state.enabled ? "block" : "none";

    statCount.textContent = stats.count;
    statTime.textContent = formatDuration(stats.minutesSaved * 60000);

    // Only rebuild the lists when their contents actually changed.
    const key = JSON.stringify([state.allowlist, state.pendingAdds.map((r) => r.id)]);
    if (key !== renderedKey) {
      renderedKey = key;

      allowlistEl.innerHTML = "";
      if (state.allowlist.length === 0) {
        allowlistEl.innerHTML = `<li><span class="meta">No sites added yet.</span></li>`;
      }
      state.allowlist.forEach((domain) => {
        const li = document.createElement("li");
        const label = document.createElement("span");
        label.className = "domain";
        label.textContent = domain;
        const removeBtn = document.createElement("button");
        removeBtn.className = "remove-btn";
        removeBtn.textContent = "Remove";
        removeBtn.addEventListener("click", async () => {
          const s = await getState();
          await setState({ allowlist: s.allowlist.filter((d) => d !== domain) });
          await refresh();
          // Re-adding while locked would cost a 10-minute wait, so a misclick
          // gets an instant undo (it only restores what was already allowed).
          showToast(`${domain} removed.`, "success", {
            label: "Undo",
            onClick: async () => {
              const cur = await getState();
              if (!cur.allowlist.includes(domain)) await setState({ allowlist: [...cur.allowlist, domain] });
              await refresh();
            }
          });
        });
        li.appendChild(label);
        li.appendChild(removeBtn);
        allowlistEl.appendChild(li);
      });

      pendingSection.style.display = state.pendingAdds.length > 0 ? "block" : "none";
      pendingListEl.innerHTML = "";
      state.pendingAdds.forEach((req) => {
        const li = document.createElement("li");
        li.dataset.id = req.id;
        const label = document.createElement("span");
        label.className = "domain";
        label.textContent = req.domain;
        const left = document.createElement("span");
        left.className = "meta pending-left";

        const btnWrap = document.createElement("div");
        btnWrap.style.display = "flex";
        btnWrap.style.gap = "6px";
        btnWrap.style.alignItems = "center";

        const confirmBtn = document.createElement("button");
        confirmBtn.className = "btn btn-p btn-sm";
        confirmBtn.textContent = "Confirm & Add";
        confirmBtn.addEventListener("click", async () => {
          const s = await getState();
          const current = s.pendingAdds.find((r) => r.id === req.id);
          if (!current || (!NAC && current.readyAt > Date.now())) return; // enforce the delay, not just the disabled button
          await setState({
            allowlist: [...new Set([...s.allowlist, current.domain])],
            pendingAdds: s.pendingAdds.filter((r) => r.id !== req.id)
          });
          if (s.enabled && window.ShadowGame) window.ShadowGame.loosened(current.domain);
          showToast(`${current.domain} added to allowed sites.`);
          refresh();
        });

        const cancelBtn = document.createElement("button");
        cancelBtn.className = "remove-btn";
        cancelBtn.textContent = "Cancel";
        cancelBtn.addEventListener("click", async () => {
          const s = await getState();
          await setState({ pendingAdds: s.pendingAdds.filter((r) => r.id !== req.id) });
          refresh();
        });

        btnWrap.appendChild(left);
        btnWrap.appendChild(confirmBtn);
        btnWrap.appendChild(cancelBtn);
        li.appendChild(label);
        li.appendChild(btnWrap);
        pendingListEl.appendChild(li);
      });
    }
    renderPendingTimers(state);

    if (!pendingTickInterval && state.pendingAdds.length > 0) {
      pendingTickInterval = setInterval(async () => { if (!document.hidden) renderPendingTimers(await getState()); }, 1000);
    } else if (pendingTickInterval && state.pendingAdds.length === 0) {
      clearInterval(pendingTickInterval);
      pendingTickInterval = null;
    }
  }

  async function handleAddSite() {
    const raw = newSiteInput.value;
    const domain = normalizeDomain(raw);
    if (!domain) {
      newSiteInput.focus();
      showToast(raw.trim() ? "That doesn't look like a website. Try something like github.com." : "Type a website first, e.g. github.com.", "error");
      return;
    }
    const state = await getState();
    const covering = coveringEntry(domain, state.allowlist);
    if (covering) {
      newSiteInput.value = "";
      showToast(covering === domain ? `${domain} is already allowed.` : `${domain} is already allowed through ${covering}.`, "error");
      return;
    }
    if (!state.enabled || NAC) {
      await setState({ allowlist: [...state.allowlist, domain] });
      showToast(`${domain} added to allowed sites.`);
    } else if (state.pendingAdds.some((r) => r.domain === domain)) {
      showToast(`${domain} is already waiting in Pending Requests.`, "error");
    } else {
      const req = { id: crypto.randomUUID(), domain, requestedAt: Date.now(), readyAt: Date.now() + UNLOCK_DELAY_MS };
      await setState({ pendingAdds: [...state.pendingAdds, req] });
      showToast(`${domain} will be ready to confirm in 10 minutes.`);
    }
    newSiteInput.value = "";
    refresh();
  }
  addSiteBtn.addEventListener("click", handleAddSite);
  newSiteInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleAddSite();
  });

  // Coming from the block page's "Request access": pre-fill the site.
  const prefill = new URLSearchParams(location.search).get("add");
  if (prefill) {
    newSiteInput.value = prefill;
    showPage("blocking");
    newSiteInput.focus();
    newSiteInput.select();
  }

  lockToggle.addEventListener("change", async (e) => {
    const wantsOn = e.target.checked;
    if (wantsOn) {
      const state = await getState();
      if (state.allowlist.length === 0) {
        // With nothing allowed, every site would be blocked — and adding one
        // afterwards costs a 10-minute wait. Make that a conscious choice.
        lockToggle.checked = false;
        showToast("Add at least one allowed site first, or you'd be locked out of everything.", "error");
        newSiteInput.focus();
        return;
      }
      await setState({ enabled: true });
      await refresh();
      showToast("Lock Mode is on. Open tabs on other sites are being blocked.");
      return;
    }
    if (NAC) {
      await setState({ enabled: false });
      await refresh();
      showToast("Lock Mode is off.");
      return;
    }
    lockToggle.checked = true;
    openDisableModal();
  });

  function openDisableModal() {
    currentPhrase = PHRASES[Math.floor(Math.random() * PHRASES.length)];
    phraseTarget.textContent = currentPhrase;
    phraseInput.value = "";
    holdBtn.disabled = true;
    holdBtnLabel.textContent = "Hold to disable (10s)";
    holdFill.style.width = "0%";
    disableModal.style.display = "flex";
    phraseInput.focus();
  }
  function closeDisableModal() {
    disableModal.style.display = "none";
    cancelHold();
    lockToggle.focus();
  }
  phraseInput.addEventListener("input", () => {
    holdBtn.disabled = phraseInput.value.trim() !== currentPhrase;
  });
  // The point is to type it, not paste it.
  ["paste", "drop"].forEach((evt) => phraseInput.addEventListener(evt, (e) => e.preventDefault()));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && disableModal.style.display !== "none") closeDisableModal();
  });

  function startHold(e) {
    e?.preventDefault?.();
    if (holdBtn.disabled || holdTimer) return;
    holdStart = Date.now();
    holdBtnLabel.textContent = "Keep holding\u2026";
    holdTimer = setInterval(async () => {
      const elapsed = Date.now() - holdStart;
      holdFill.style.width = Math.min(100, (elapsed / DISABLE_HOLD_MS) * 100) + "%";
      if (elapsed >= DISABLE_HOLD_MS) {
        clearInterval(holdTimer);
        holdTimer = null;
        await setState({ enabled: false });
        if (window.ShadowGame) window.ShadowGame.lockOff();
        closeDisableModal();
        refresh();
        showToast("Lock Mode is off.");
      }
    }, 50);
  }
  function cancelHold() {
    if (holdTimer) {
      clearInterval(holdTimer);
      holdTimer = null;
    }
    holdFill.style.width = "0%";
    holdBtnLabel.textContent = "Hold to disable (10s)";
  }
  holdBtn.addEventListener("pointerdown", startHold);
  ["pointerup", "pointerleave", "pointercancel", "blur"].forEach((evt) => holdBtn.addEventListener(evt, cancelHold));
  // Keyboard users can hold Space / Enter.
  holdBtn.addEventListener("keydown", (e) => { if ((e.key === " " || e.key === "Enter") && !e.repeat) startHold(e); });
  holdBtn.addEventListener("keyup", (e) => { if (e.key === " " || e.key === "Enter") cancelHold(); });
  cancelDisableBtn.addEventListener("click", closeDisableModal);

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && (changes.state || changes.stats)) refresh();
  });

  // ---------------------------------------------------------------------
  // Backup & Restore
  // ---------------------------------------------------------------------
  const downloadBackupBtn = document.getElementById("download-backup-btn");
  const restoreBackupBtn = document.getElementById("restore-backup-btn");
  const restoreFileInput = document.getElementById("restore-file-input");
  const backupStatusText = document.getElementById("backup-status-text");

  downloadBackupBtn.addEventListener("click", async () => {
    try { await window.ShadowSync?.flush(); } catch (e) {}
    const payload = await buildLocalPayload();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const dateStr = flTodayKey();
    const a = document.createElement("a");
    a.href = url;
    a.download = `shadow-lock-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    backupStatusText.textContent = "Downloaded. Save that file anywhere you like \u2014 Drive, email, a USB stick.";
  });

  restoreBackupBtn.addEventListener("click", () => restoreFileInput.click());

  restoreFileInput.addEventListener("change", async () => {
    const file = restoreFileInput.files[0];
    restoreFileInput.value = "";
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      let forceShadow = false;
      if (parsed && parsed.shadow && parsed.shadow.data) {
        let localRaw = null;
        try { localRaw = localStorage.getItem("ss_v3"); } catch (e) {}
        const same = localRaw === JSON.stringify(parsed.shadow.data);
        forceShadow = same || !localRaw || confirm("This backup also contains your Shadow data (habits, XP, missions, notes).\n\nReplace the Shadow data on this device with the backup's version? A safety copy of the current data is kept.");
      }
      const result = await mergeRemoteIntoLocal(parsed, { forceShadow });
      await refresh();
      let msg = result.changedPrefs || result.changedLog || result.changedShadow
        ? "Restored \u2014 your data has been merged in (larger values kept, nothing overwritten with older data)."
        : "That backup didn't have anything newer than what's already here \u2014 nothing changed.";
      if (result.queuedAdds) msg += ` Lock Mode is on, so ${result.queuedAdds} site${result.queuedAdds === 1 ? " was" : "s were"} added as delayed requests instead of being allowed instantly.`;
      if (result.keptLocked) msg += " Lock Mode stays on \u2014 a restore can't switch it off.";
      if (result.changedShadow) msg += " Shadow data is being restored — the app will reload in a moment.";
      backupStatusText.textContent = msg;
      showToast("Backup restored.");
    } catch (err) {
      backupStatusText.textContent = "Couldn't read that file \u2014 make sure it's a backup downloaded from this extension.";
    }
  });

  // ---------------------------------------------------------------------
  // Google Drive Auto-Sync
  // ---------------------------------------------------------------------
  const syncToggle = document.getElementById("sync-toggle");
  const syncStatusText = document.getElementById("sync-status-text");
  const syncNowBtn = document.getElementById("sync-now-btn");
  const driveConnectBtn = document.getElementById("drive-connect-btn");
  const driveDisconnectBtn = document.getElementById("drive-disconnect-btn");
  const driveNotConnectedEl = document.getElementById("drive-not-connected");
  const driveConnectedEl = document.getElementById("drive-connected");
  const driveErrorEl = document.getElementById("drive-error-text");

  function showDriveError(text) {
    driveErrorEl.textContent = text;
    driveErrorEl.style.display = text ? "block" : "none";
  }

  async function refreshSyncPanel() {
    const settings = await getSyncSettings();
    syncToggle.checked = settings.enabled;

    if (!GOOGLE_DRIVE_CLIENT_ID) {
      syncStatusText.textContent = "Not set up yet — add oauth2.client_id to manifest.json (see README.md).";
      driveConnectBtn.disabled = true;
      syncToggle.disabled = true;
      return;
    }

    const connected = await isDriveConnected();
    driveNotConnectedEl.style.display = connected ? "none" : "block";
    driveConnectedEl.style.display = connected ? "block" : "none";

    if (!settings.enabled) {
      syncStatusText.textContent = "Off — your data stays on this device only.";
      return;
    }
    if (!connected) {
      syncStatusText.textContent = "Not connected yet.";
      return;
    }
    const meta = await getLocalMeta();
    syncStatusText.textContent = meta.lastSyncedAt
      ? `Connected \u2014 last synced ${new Date(meta.lastSyncedAt).toLocaleString(undefined, { hour: "numeric", minute: "2-digit", month: "short", day: "numeric" })}`
      : "Connected \u2014 syncing\u2026";
  }

  syncToggle.addEventListener("change", async (e) => {
    if (e.target.checked && !(await isDriveConnected())) {
      e.target.checked = false;
      showToast("Connect Google Drive first.", "error");
      return;
    }
    await setSyncSettings({ enabled: e.target.checked });
    refreshSyncPanel();
    if (e.target.checked) runSync(false);
  });

  async function afterSyncApplied(result) {
    if (result && (result.changedPrefs || result.changedLog)) {
      await refresh();
    }
  }

  driveConnectBtn.addEventListener("click", async () => {
    showDriveError("");
    driveConnectBtn.disabled = true;
    driveConnectBtn.textContent = "Connecting\u2026";
    try {
      await driveConnect();
      const result = await driveSyncNow({ interactive: false, force: true });
      if (result?.error) throw new Error(result.detail || result.error);
      await afterSyncApplied(result);
      showToast("Google Drive connected and synced.");
    } catch (err) {
      showDriveError(
        String(err.message || err).includes("no-client-id")
          ? "No Google client ID in manifest.json (oauth2.client_id) \u2014 see README.md."
          : String(err.message || err).includes("no-web-client-id")
          ? "This browser can\u2019t use Chrome sign-in. Set GOOGLE_WEB_CLIENT_ID in src/scripts/shared/config.js (see README.md)."
          : "Couldn't connect. Check that the OAuth client's Item ID matches this extension's ID and that you are a test user (see README.md), then try again."
      );
    }
    driveConnectBtn.disabled = false;
    driveConnectBtn.textContent = "Connect Google Drive";
    await refreshSyncPanel();
  });

  driveDisconnectBtn.addEventListener("click", async () => {
    await driveDisconnect();
    showDriveError("");
    showToast("Disconnected from Google Drive.");
    await refreshSyncPanel();
  });

  async function runSync(interactive) {
    showDriveError("");
    try { await window.ShadowSync?.flush(); } catch (e) {}
    syncNowBtn.disabled = true;
    syncNowBtn.textContent = "Syncing\u2026";
    const result = await driveSyncNow({ interactive, force: interactive });
    syncNowBtn.disabled = false;
    syncNowBtn.textContent = "Sync now";
    if (result?.error === "auth") {
      showDriveError("Your Google session expired \u2014 click Connect again.");
    } else if (result?.error) {
      showDriveError("Sync failed \u2014 will retry automatically. (" + result.detail + ")");
    }
    await refreshSyncPanel();
    await afterSyncApplied(result);
    if (result && result.queuedAdds) showToast(`${result.queuedAdds} synced site(s) are waiting in Pending Requests.`);
  }
  syncNowBtn.addEventListener("click", async () => { await runSync(false); showToast("Sync finished."); });

  refreshSyncPanel();
  isDriveConnected().then((connected) => {
    if (connected) runSync(false);
  });

  refresh();
})();
