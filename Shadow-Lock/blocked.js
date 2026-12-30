(function () {
  const params = new URLSearchParams(location.search);
  const site = params.get("site") || "this site";
  const count = parseInt(params.get("count") || "0", 10) || 0;
  const saved = parseInt(params.get("saved") || "0", 10) || 0;
  const originalUrl = params.get("url") || "";

  // Your Shadow profile, so the block feels like part of the game (data mirrored by the app into chrome.storage).
  chrome.storage.local.get("shadowHunter").then((g) => {
    try {
      const p = g.shadowHunter;
      if (!p) return;
      const rawLv = Number(p.lv), rawXp = Number(p.xp);
      const lv = Number.isFinite(rawLv) ? Math.max(1, Math.floor(rawLv)) : 1;
      const xp = Number.isFinite(rawXp) ? Math.max(0, rawXp) : 0;
      const rank = escapeHtml(String(p.rank || "E").slice(0, 12));
      // Keep the displayed level accurate, while bounding the exponent so
      // corrupted imports cannot overflow the progress calculation.
      const need = Math.floor(160 * Math.pow(1.42, Math.min(lv - 1, 2000))), pct = Math.max(0, Math.min(100, (xp / need) * 100));
      const box = document.getElementById("hunter");
      box.innerHTML = '<span><b>LV ' + lv + '</b> \u00b7 RANK ' + rank + '</span>' +
        '<span class="hbar"><i style="width:' + pct.toFixed(0) + '%"></i></span>' +
        '<span>' + Math.round(xp) + ' / ' + need + ' XP \u00b7 giving in costs XP</span>';
      box.hidden = false;
    } catch (e) {}
  });
  // "Instead": today's focus progress and the habits still open — the same numbers the app and popup show.
  loadSnapshot().then((snap) => {
    const st = snapshotStats(snap), hb = snap.digest && snap.digest.habits, box = document.getElementById("instead");
    if (!snap.digest && !st.todayMs) return;
    const pct = Math.min(100, Math.round((st.todayMs / st.goalMs) * 100));
    const mv = motivation(st, false);
    let html = '<div class="in-t">Instead, right now</div><div class="in-mv" data-tone="' + mv.tone + '">' + mv.icon + ' ' + mv.text.replace(/</g, '') + '</div><div class="in-row"><span>Focus today</span><b>' + formatDuration(st.todayMs) + ' / ' + formatDuration(st.goalMs) + '</b></div><div class="in-bar"><i style="width:' + pct + '%"></i></div>';
    if (hb && hb.total) {
      html += '<div class="in-row"><span>Habits</span><b>' + hb.done + '/' + hb.total + '</b></div>';
      if ((hb.next || []).length) html += '<div class="in-chips">' + hb.next.map((n) => '<span></span>').join("") + '</div>';
    }
    box.innerHTML = html;
    box.querySelectorAll(".in-chips span").forEach((s, i) => { s.textContent = typeof hb.next[i] === 'string' ? hb.next[i] : hb.next[i].name; });
    box.hidden = false;
  }).catch(() => {});
  document.title = site + " \u2014 blocked";
  document.getElementById("site-name").textContent = site;
  document.getElementById("stat-count").textContent = count;
  const h = Math.floor(saved / 60);
  const m = saved % 60;
  document.getElementById("stat-time").textContent = h > 0 ? `${h}h ${m}m` : `${m}m`;

  const q = getRandomQuote();
  document.getElementById("quote-text").textContent = `\u201c${q.text}\u201d`;
  document.getElementById("quote-author").textContent = `\u2014 ${q.author}`;

  // Go back: return to the previous page. The history can contain the blocked
  // site's own entry (which bounces straight back here), so remember that we
  // were heading back and keep stepping back (a few times at most) until we
  // reach a page that isn't blocked. If there is nowhere to go, close this
  // tab — or, if it's the only one, replace it with a new-tab page.
  async function leave() {
    try {
      const tabs = await chrome.tabs.query({ currentWindow: true });
      const current = await chrome.tabs.getCurrent();
      if (tabs.length > 1 && current) chrome.tabs.remove(current.id);
      else chrome.tabs.update({ url: "chrome://newtab/" });
    } catch (e) { window.close(); }
  }
  function goBack(attempt) {
    if (history.length <= 1 || attempt > 3) { sessionStorage.removeItem("flBack"); leave(); return; }
    sessionStorage.setItem("flBack", JSON.stringify({ at: Date.now(), attempt }));
    let navigated = false;
    const markNavigated = () => { navigated = true; };
    window.addEventListener("pagehide", markNavigated, { once: true });
    window.addEventListener("popstate", markNavigated, { once: true });
    history.back();
    setTimeout(() => { sessionStorage.removeItem("flBack"); }, 4000); // still here => nowhere to go
    setTimeout(() => { if (!navigated && document.visibilityState !== "hidden") leave(); }, 1500);
  }
  try {
    const flag = JSON.parse(sessionStorage.getItem("flBack") || "null");
    if (flag && Date.now() - flag.at < 3000) goBack(flag.attempt + 1);
  } catch (e) {}
  document.getElementById("go-back").addEventListener("click", () => goBack(0));

  document.getElementById("open-settings").addEventListener("click", () => chrome.runtime.sendMessage({ type: "open-options-blocking" }));

  // Jump to Settings with the site pre-filled (still subject to the delay while locked).
  document.getElementById("request-access").addEventListener("click", (e) => {
    e.preventDefault();
    chrome.runtime.sendMessage({ type: "open-options-blocking", add: site });
  });

  // "Try again" only appears once the site is actually allowed.
  if (/^https?:\/\//i.test(originalUrl)) {
    const refreshRetry = async () => {
      const state = await getState();
      const ok = !state.enabled || isHostnameAllowed(site, state.allowlist);
      document.getElementById("retry-wrap").hidden = !ok;
    };
    document.getElementById("retry-link").addEventListener("click", (e) => { e.preventDefault(); location.href = originalUrl; });
    refreshRetry();
    chrome.storage.onChanged.addListener((c, area) => { if (area === "local" && c.state) refreshRetry(); });
  }

  // Guided breathing: 4s in, 4s out, three rounds (~24s), then a gentle nudge back to work.
  const breath = document.getElementById("breath"), orb = document.getElementById("breath-orb");
  const bText = document.getElementById("breath-text"), bSub = document.getElementById("breath-sub");
  let breathTimers = [];
  function stopBreath() { breathTimers.forEach(clearTimeout); breathTimers = []; breath.hidden = true; orb.classList.remove("in"); }
  document.getElementById("breathe-btn").addEventListener("click", () => {
    breath.hidden = false; bSub.textContent = "The urge usually passes in about 30 seconds.";
    let round = 0;
    const cycle = () => {
      if (round >= 3) { bText.textContent = "Nice. Ready to get back to it?"; bSub.textContent = "You just outlasted the urge."; orb.classList.remove("in"); return; }
      bText.textContent = "Breathe in\u2026"; orb.classList.add("in");
      breathTimers.push(setTimeout(() => { bText.textContent = "Breathe out\u2026"; orb.classList.remove("in"); }, 4000));
      breathTimers.push(setTimeout(() => { round++; cycle(); }, 8000));
    };
    breathTimers.push(setTimeout(cycle, 600));
  });
  document.getElementById("breath-close").addEventListener("click", stopBreath);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !breath.hidden) stopBreath(); });
})();
