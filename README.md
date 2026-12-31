<div align="center">

<img src="icons/icon128.png" width="96" alt="Shadow Lock icon" />

# Shadow Lock: Ascension Protocol

### Plan it. Lock in. See what you really did.

A study planner, focus timer and website blocker in one browser extension.

![Version](https://img.shields.io/badge/version-1.32-ef476f?style=flat-square)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-4285F4?style=flat-square)
![No build step](https://img.shields.io/badge/build_step-none-2ea44f?style=flat-square)

[How it works](#-a-study-day-with-shadow-lock) · [Features](#-features) · [Screenshots](#-screenshots) · [Install](#-install) · [Privacy](#-privacy-and-permissions) · [Status](#-project-status) · [Version history](#️-version-history)

<img src="docs/images/dashboard.png" alt="Shadow Lock dashboard with demonstration data" width="100%" />

</div>

## 💡 The idea

Studying often means juggling a planner, a timer, a blocker and a tracker. Shadow Lock puts them in one place, so the plan you write is the thing you time, and the time you spend is what you review.

**Plan → Focus → Reflect**

## 🔁 A study day with Shadow Lock

| Step | What you do |
|---|---|
| **1. Plan** | Set habits, missions and study plans |
| **2. Lock** | Allow only the sites you need |
| **3. Focus** | Time each session by subject |
| **4. Track** | Check the study log, calendar and analytics |
| **5. Revise** | Review chapters when they come due |
| **6. Reward** | Spend earned XP on rewards you define |

## 🔒 A lock that makes you think twice

Most blockers can be switched off on impulse. Shadow Lock adds deliberate friction:

- Turning Lock Mode off asks for a typed phrase and a 10-second hold, and costs XP.
- Adding a new allowed site while locked takes a 10-minute wait.
- Finishing a focus session with Lock Mode on earns bonus XP.

If you prefer no friction, **No anti-cheat** mode removes the phrase, the waits and the XP penalties.

| Blocked page | Turning the lock off |
|---|---|
| ![Site blocked page](docs/images/blocked-page.jpg) | ![Confirmation before turning Lock Mode off](docs/images/unlock-confirm.jpg) |

## ✨ Features

### Focus and distraction control
- Website blocking through Lock Mode, with an allowlist for sites required during work.
- A shared timer available from the main app, toolbar popup and floating website widget.
- Focus, Stopwatch, Short Break, Long Break and Free Timer modes.
- Configurable Pomodoro lengths, saved presets and optional automatic cycling.
- Study sessions linked to plans and saved in the Study Log.
- XP bonuses for eligible focus sessions completed while Lock Mode is active.

### Study planning and exam preparation
- Study plans with subject, topic, due date, estimated minutes, priority, status and notes.
- Calendar and board views for organising plans.
- Syllabus progress tracking by subject.
- Mock-test logging and score trends.
- A mistake notebook with a review queue.
- Weekly review summaries and daily planning support.

### Revision and memory tracking
- Create a revision queue for subjects and chapters.
- Choose built-in revision methods or configure custom review intervals.
- Review chapters by due status and record recall quality.
- Bring overdue material back into the active review queue.

### Habits and progression
- Custom daily habits and study goals.
- Daily and weekly missions, custom quests and achievements.
- XP, levels, rank milestones and progress tracking.
- Shared categories for organising habits, missions and study activity.
- Optional reminders and configurable accountability settings.

### Calendar and analytics
- Review sessions and activity by date.
- Explore study time, subjects, habits and consistency.
- Search, filter, sort and export supported records.
- Review selected-day activity, habit check-ins, sessions and notes.

### Personalisation
- Themes, accent colours, wallpapers and profile visuals.
- Adjustable interface scale, card opacity and blur.
- Performance settings and reduced-motion support.
- Command palette and keyboard shortcuts.

### Backup and integrations
- Local backup export and import.
- Import support for data from the older standalone Shadow app.
- Optional Google Drive backup and sync.
- Optional Notion backups.
- Optional Google Calendar integration for sending study plans and viewing upcoming events.

## 📸 Screenshots

Values shown are demonstration data.

| Focus timer | Analytics |
|---|---|
| ![Focus timer](docs/images/focus-timer.png) | ![Analytics](docs/images/analytics.png) |
| **Website blocking** | **Habits and missions** |
| ![Website blocking](docs/images/website-blocking.png) | ![Habits](docs/images/habits.png) |
| **Calendar and Study Log** | |
| ![Calendar](docs/images/calendar-study-log.png) | |

### Quests, progress and revision

| Quest Board | Hunter progression |
|---|---|
| ![Quest Board with custom tasks](docs/images/quest-board.jpg) | ![Levels and ranks](docs/images/levels.jpg) |
| **Achievements** | **Memory Forge revision** |
| ![Achievements](docs/images/achievements.jpg) | ![Revision queue](docs/images/revision.jpg) |
| **Reward vault** | |
| ![Rewards bought with XP](docs/images/rewards.jpg) | |

## 🚀 Install

No build step is needed.

1. Download this repository (**Code → Download ZIP**) and extract it, or clone it.
2. Open `chrome://extensions` or `edge://extensions`.
3. Turn on **Developer mode**.
4. Click **Load unpacked** and choose the folder that contains `manifest.json`.
5. Open Shadow Lock from the toolbar.

Keep the folder in a permanent location.

> **Updating from an older copy?** Export a backup first. Replace the files in the same folder, then click reload on the extensions page.

## 🌱 Your first session

1. On the Dashboard, add a study plan with a topic and time estimate.
2. Open **Focus** and start a timer.
3. In **Blocking**, review the allowed sites, then turn on Lock Mode.
4. Save the session to the Study Log.
5. Write a short reflection and check Analytics later.

## ⌨️ Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Alt+Shift+O` | Open Shadow Lock |
| `Alt+Shift+S` | Start or pause the focus timer |
| `Ctrl+Shift+F` | Start or pause Flow |
| `Ctrl/Cmd+K` | Command palette |
| `Ctrl+,` | Settings |
| `Z` | Zen mode |
| `?` | Shortcut help |

## 🔌 Optional integrations

Everything core works without these.

- **Google Calendar and Drive:** need your own Google OAuth setup. Set the client IDs in [`src/scripts/shared/config.js`](src/scripts/shared/config.js) and `manifest.json`. Google sign-in is hidden by default; enable it under **Settings → Flow & interface**.
- **Notion:** connect an integration and a shared page under **Settings → Backup & sync**.

## 🔐 Privacy and permissions

Your data is kept in the browser's extension storage. Data leaves it through the integrations you choose to set up.

| Permission | Used for |
|---|---|
| All websites, `tabs`, `webNavigation` | Website blocking and the floating timer |
| `storage`, `unlimitedStorage` | Your study data and settings |
| `alarms`, `notifications` | Timers and reminders |
| `identity` | Optional Google sign-in |

Never post tokens, backups or private study records in an issue.

## 🛠️ Troubleshooting

| Problem | Try this |
|---|---|
| Extension won't load | Select the folder that directly contains `manifest.json` |
| Floating timer missing | Check its setting, then reload the tab |
| Site not blocked | Confirm Lock Mode is on and the site isn't allowed |
| Integration fails | Check OAuth details, then run **Settings → Diagnostics** |

## 🧭 Project status

This is a personal project that is still being improved.

- Lock Mode is a focus aid, not a security tool. You can turn it off or remove the extension.
- XP and ranks are for motivation. They don't measure how well you've learned something.
- Google and Notion features need your own setup.
- `tests/check.py` only checks that referenced files exist and scripts parse. It doesn't test features, so try changes in the browser.

Found a bug? Open an issue with the steps to repeat it.

## 📁 Project structure

```
├── manifest.json        Extension configuration
├── shadow.html          Main app
├── popup.html           Toolbar popup
├── blocked.html         Blocked-site screen
├── src/
│   ├── scripts/         app, background, content, pages, shared
│   └── styles/          features, layout, pages, performance, themes
├── assets/  icons/      Artwork and icons
├── presets/             Ready-made setups
├── tests/               Repository checks
└── docs/                Screenshots and notes
```

## 🤝 Contributing

See [CONTRIBUTING.md](.github/CONTRIBUTING.md). The full [version history](#️-version-history) is at the end of this page.

## 📄 License

No license file is included yet, so reuse and redistribution rights are not granted by default.

## ✅ Checks

Run `python3 tests/check.py` to confirm referenced files exist and scripts parse (needs Python 3 and Node.js).

## 🕰️ Version history

The original development log, kept as written. File paths in older entries refer to the earlier folder layout.

## Earlier history
Versions 3.8 – 5.6 of the standalone predecessor were folded into v1.0 below. Their per-version notes were duplicated and stale, so they were removed.

## v1.0 — first stable release
- Smoother native scrolling, lighter shadows, hover frozen while scrolling.
- Revision works like a to-do list: tick, undo, revise early, one-tap ✓ for Smart chapters.
- Top bar no longer overflows on small windows; Enter submits forms.
- Credits plate removed; version numbering restarted at 1.0.


### Version 1.1 — Notion layer
- **Calendar** now has tabs: *Calendar · Table · Board · Gallery*. **Analytics** has *Overview · Subjects · Habits · Sessions* tables.
  Sort by clicking headers, search, filter by status, range, group by week/status, export CSV. Click any row to open the day panel
  (toggle habits, read sessions, write a note).
- **Ctrl/⌘+K** command palette jumps anywhere.
- **Streak + Daily Spark** (top-right): 3 mini-goals a day, celebrations and milestones (3/7/14/30/60/100…),
  supportive return prompts on the Dashboard, smoother page/row/card animations (respects reduced-motion).

## v1.2 — Study planning workflow
- Calendar now has a study plan database with subject, due date, estimated minutes, priority, status and notes. Plans can be added, edited, deleted, searched, filtered, sorted and exported.
- The Board groups plans by Planned, In progress, Done and Skipped. Each plan can open Focus Timer with its topic and subject filled in.
- Plans appear in the month calendar and selected-day agenda, and the same records are available in Analytics beside subjects, habits and sessions.
- The product flow is **Plan → Focus → Reflect**. Existing study and habit records remain in the same local data and backup system.
- Install: unzip the download, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select the extracted folder containing `manifest.json`.

## v1.3 — Motion and tile polish
- Calendar, Focus, Analytics, habits, rewards, progression and planner tiles now share cleaner spacing, corners, borders and hover feedback.
- Page changes animate the cards themselves with a short stagger. The page container stays still, so fixed controls keep their position and glass surfaces do not flicker while navigating.
- Repeated tiles stay crisp; adjustable backdrop blur is limited to large hero surfaces when a wallpaper is set. The zero-blur setting remains respected.
- Popup status tiles use the same softer entrance and hover motion. Reduced-motion preferences disable the new animations.
- Fixed an undeclared variable that interrupted the delayed Analytics render.

## v1.4 — Tile redesign and bug follow-up
- Replaced the subtle styling pass with a visible tile redesign: deeper surface contrast, clearer borders, more deliberate spacing and stronger visual hierarchy across every section.
- Dashboard hero and status cards, Analytics KPIs and charts, Calendar days and stats, Focus panels, Habits rows, Rewards, revision and planner cards now have section-aware styling.
- Calendar selection and completed habit states stand out more clearly. Hover motion is smaller and consistent, and reduced-motion settings are respected.
- Nested tiles never use backdrop blur, preventing the hazy tile effect. Large hero and app chrome surfaces remain separate from repeated data cards.
- Reviewed all 47 JavaScript modules with Node's syntax checker; no syntax errors were found. Browser visual verification could not run because the preview browser blocks local file URLs.

## v1.5 — A clearer study journey
- Added a live **Plan → Focus → Reflect** path to the Dashboard. It reads today’s planned sessions, study log and saved daily note, marks completed steps, and opens the matching action when selected.
- New profiles start with six manageable, student-friendly habits and a two-hour study target. The starter mission targets now match those defaults. Existing profiles keep their current goals and habits.
- Removed the misleading four-hour minimum message; the setting now explains that the target should fit the user’s routine. A missing target uses the same two-hour default across Dashboard, Focus and progression calculations.
- Renamed the starter profile to Scholar and made the sample reward label more neutral.

## v1.6 — Quest and progress reliability
- Repaired daily quests that depended on habit names that many profiles did not have. Study quests now track real study sessions, and habit quests track active habits.
- The built-in study-goal quest follows the goal selected in Settings. The all-habits quest adjusts to the profile’s active habit count and ignores archived habit check-ins.
- Corrected weekly study mission totals to use the current Monday-to-Sunday week and exclude future-dated sessions.
- Habit completion rings and perfect-day achievements now count active habits only, so archived or deleted habit logs cannot inflate progress.
- Study sessions now count toward the consistency streak, including a first session on a new profile’s first day.

## v1.7 — Supportive behavior design
- Replaced streak-loss and perfect-day pressure messages with gentle, optional prompts focused on one small next step or a fresh start.
- Prompts now have a **Not now** option that hides them for the day. Choosing the suggested action also stops that prompt from repeating that day.
- Missed-day XP penalties are off by default and can be enabled in Settings. A previously saved penalty choice is respected; recovery days remain excluded.
- Made startup and scheduled reviews explicitly call the enhanced policy so the chosen penalty setting is consistently applied.
- Progression guidance now explains the current penalty setting instead of implying that XP loss is automatic.
- Reframed two achievements around showing up on different days rather than completing perfect days. Existing unlocked achievements stay as earned.

## v1.8 — More control, steadier progress data
- Added a persistent Settings switch for gentle Dashboard prompts, alongside the per-prompt **Not now** choice.
- Study totals now safely convert imported hour values before adding them, and streak resets compare local calendar dates to avoid daylight-saving boundary errors.

## v1.9 — Dashboard study flow at the top
- Moved Plan → Focus → Reflect to the first Dashboard position, before profile and summary cards, so the main study journey is visible immediately.


## v1.10 — Clear header, study flow second
- Moved the Plan → Focus → Reflect card directly below the profile card on Dashboard.
- Made Study and Habit header actions compact icon buttons on narrow layouts, with accessible labels and tooltips.
- Increased top bar opacity to stop the page underneath from bleeding through and making controls look doubled.


### v1.11 — daily study workflow
- Dashboard order: profile card, Study Rhythm, then a Today card (plan a task → Start focus → optional note).
- Topbar: the streak chip now sits inside the bar instead of floating over the buttons; controls collapse in stages on narrow windows.
- Analytics → Sessions: add, edit and delete sessions, with a note field and search across date, subject, topic and note. Plans (Calendar / Analytics) link to Focus.
- Blur: glass is applied only to app chrome and hero panels when a wallpaper is set; nested tiles never blur.
- Reflection prompts are optional and can be skipped. Google Calendar is not implemented yet.


### v1.12 — timer modes and reliable plan↔session link
- The timer stores `mode`, `taskId` and `cycle` itself. The task ID is written onto the session when it is recorded; nothing guesses by timing.
- Focus / Short break / Long break / Free timer, adjustable lengths, optional automatic cycling (off by default), calm end-of-block choice.
- Break time is stored separately (`breakLog`) and never counts as study time.
- XP is never taken away. The unlock wait and hold remain as optional friction you can switch off (No anti-cheat).


### v1.13 — one timer everywhere, background auto-cycle, plan totals
- `storage.js` now holds shared block preferences (`blockPrefs`) and `blockInfo()`; the Focus page, popup and on-page timer all show mode, task and time from the same data and start the same block.
- Automatic cycling (opt-in) runs in the background worker: a one-shot `block-end` alarm plus the existing 1-minute alarm. `beginBlock` is guarded by the block's start time, so a block advances once and one session is saved once.
- Analytics → Plans shows study time per plan from the linked sessions (single source of truth).
- CSS conflicts found: a blanket `html:not(.perf-lite) *{backdrop-filter:none}` rule (smooth-lite.css) cancelled the blur setting; `.nx-chip` was `position:fixed` over the topbar; `.mg-hero` siblings were reordered by `38-quotes.js`. Fixes live in `workflow.css`; the ~25 older stylesheets are not yet consolidated.


### v1.14 — real Focus page wiring, dashboard order fix, Google Calendar (optional)
- The visible Focus page (33-focus-tracker.js) now drives the real persistent timer: Focus / Stopwatch / Short / Long are real timer modes, breaks survive reloads, the plan picker and end-of-block choice are on the page.
- Dashboard order bug fixed (Exam countdown row used to sit between the profile card and Study Rhythm).
- Google Calendar (Calendar page → card at the top). Free setup: Google Cloud project → enable Google Calendar API (and Drive API for backup sync) → OAuth consent screen (External, Testing, add yourself as test user) → OAuth client ID type *Chrome Extension* with Item ID = this extension's ID (shown in the card) → put the Client ID in manifest.json under `oauth2.client_id`. Chrome signs in with `chrome.identity.getAuthToken` (no redirect URI, no secret). Edge/Brave/other browsers: also create a *Web application* client whose redirect URI is the address shown in the card and set `GOOGLE_WEB_CLIENT_ID` in config.js; the extension then falls back to `launchWebAuthFlow` automatically. Scopes: calendar.events, drive.file. Manual buttons only: send plans (one-way, no duplicates) and bring in the next 30 days of events (read-only).

### Flow layer (js/45-flow.js, flow.css)
- Flow dock (bottom centre): start a 15/25/50/90 min session with an intent, pause, +5, finish; offers a break after; tracks today's minutes and day streak. Ctrl+Shift+F starts or pauses.
- Zen mode (Z), shortcuts (?), G then D/H/F/S/C/A/Q/B jumps between pages, N adds a habit.
- Google sign-in (Calendar card and Drive auto-sync) is hidden by default. Turn it on in Settings → Flow & interface → Show Google sign-in.
- Flow sessions now save to the Study Log (same path as "Log a session": hours, subject, XP, streak) unless you untick the box in the start popover. The dock hides on the Focus Timer page unless a flow session is running.


### v1.17 — Exam Prep
- New **Exam Prep** page: syllabus tracker (per-subject progress), mock-test log with trend chart, mistake notebook with review queue. Stored in `A.data.prep`, so it is included in backups and sync.
- Overlapping game pages (System Missions, Quest Board, Levels, Achievements, Rewards) moved into one collapsed **Game & rewards** group. Nothing was deleted.

### v1.18 — Reminders, daily plan, weekly review
- **Reminders** (Settings → Reminders): habit check-in, revision due, daily study goal. One notification per day each, at the time you set, while the browser is open. Needs the new `notifications` permission. The Shadow page publishes a small daily summary (`shadowSummary`) that the background worker reads, so open Shadow at least once a day for accurate counts.
- **Today's plan** (Exam Prep → Syllabus): uses your nearest exam date and remaining chapters to set a daily chapter target and keeps up to 7 days free for revision.
- **Weekly review** tab: study hours vs last week, habit completion, chapters finished, mock average, mistakes, plus rule-based advice.
- **CSV export** for mock tests and mistakes.

### v1.19 — Diagnostics
- **Settings → Diagnostics**: records page and background errors (last 30), shows version and browser, **Copy report** for sharing, and a **Run health check** (sign-in API, notifications, storage, alarms).
- Background worker errors are now captured too. An automated run of every page and button found no code errors in this build, so any error you still see in your browser is worth copying from here.

### v1.20 — Bug fixes
- **Sidebar highlight stuck on Dashboard:** the flow layer put a `data-page` attribute on `<body>`, and `nav()` highlights the first element matching `[data-page="..."]`, so it lit up the body instead of the menu item. Renamed to `data-flow-page`.
- **Constant "refreshing" (flicker, high CPU):** the nav-pill code re-added its `ready` class every frame, which re-triggered its own observer in an endless loop (about 300 DOM changes per second on every page). It now only writes when needed.
- **Focus page:** the repaint tick rewrote hidden flags and the Custom button 4 times a second even when nothing changed. Writes are now guarded.
- **Start flow popover:** now has a close button, closes on outside click, Esc, or pressing Start again.

### v1.21 — Flow dock everywhere
- The old round timer pill in the bottom-right of the Shadow app is removed.
- **Flow dock** (`flowdock.js`) is now shared by the Shadow app and every website: a small **Start flow** pill, **draggable** (position is remembered; default bottom centre; Settings → Reset Flow position). Pick a length and subject and press Begin: it starts the real Focus timer (so time is saved to the Study Log as usual).
- On websites the familiar floating timer appears once a session is running and stays hidden while idle; the "focus" mode label on it is gone. Inside the Shadow app the dock itself turns into a timer pill (pause, stop and save, open Focus page) and hides on the Focus page.
- Honors the existing "floating timer on websites" setting.
- Calendar: tiles no longer replay their entrance animation on every Month/Week/Day switch (it looked like a double refresh).
- Removed the separate in-page flow timer/streak code from v1.15; sessions now live in the real Focus timer.

### v1.22
- Importing a save now refreshes the page afterwards, so the exam countdown, Exam Prep and other panels show the imported data immediately (they used to stay stale until a manual reload).

### v1.23 — Appearance sliders fixed (`appearance.css`)
- **Sidebar opacity / Sidebar blur:** the values were stored but no CSS ever read them (and a fixed sidebar gradient was forced on top). Sidebar and top bar now follow both sliders.
- **Card opacity:** `experience.css` painted every panel with an opaque gradient (`--ux-panel-fill`, !important), hiding the slider. It now uses the slider's alpha.
- **Card blur:** was capped at 14px and applied to only a few hero panels. It now uses the full 0-40px range on every top-level panel.
- Blur needs a wallpaper to be visible (nothing to blur otherwise). Performance mode still switches blur off.

### v1.24 — Card blur actually applies
- A blanket `html:not(.perf-lite) * { backdrop-filter: none !important }` rule from the old performance pass was switching blur off on every card, so only the sidebar and top bar (which had explicit exceptions) were ever blurred. Card blur now overrides it on every top-level panel (13 of 13 on Settings, 16 of 16 on Dashboard in testing). Panels nested inside other panels stay unblurred. Performance mode still turns blur off.

### v1.25 — Sidebar blur is independent from Card blur
- `workflow.css` blurred the sidebar and top bar with the CARD blur value (!important, higher specificity), so the Sidebar blur slider did nothing and Card blur also moved the sidebar. The sidebar/top bar rule in `appearance.css` now wins and uses only the Sidebar blur value; cards use only the Card blur value. Tested with four different slider combinations (e.g. sidebar 0px with cards 30px, and the reverse).

### v1.26 — Card opacity and calendar range fixes
- Lite mode no longer forces card opacity to 100%; the opacity slider remains active while Lite mode still disables blur and motion effects.
- Opening Calendar → Past days now switches the stored range from “This month” to “Last 30 days,” so the selected label matches the dates shown. Returning to Study plans or Board restores “This month.”
- The duplicate Ctrl/Cmd+K palette remains removed; the app-wide quick search is the single shortcut owner.

### v1.27 — Long all-time ranges
- Fixed the 800-day cutoff that could truncate older all-time views before reaching recent records. All-time tables now use actual recorded dates instead of generating rows for empty days; all-time habit completion still uses the full date span. Malformed dates are ignored.

### v1.28 — Navigation, domain, sync and plan-range fixes
- The blocked-page Back button now leaves the tab alone after browser history successfully navigates away; the close/new-tab fallback only runs when navigation did not happen.
- Allowed hosts normalize a trailing dot, so `example.com.` matches an allowlist entry for `example.com`.
- Drive sync no longer maps a new remote subject onto a deleted same-name local subject.
- “All plans” now spans the actual oldest and newest saved plan dates instead of an arbitrary five-year window.

### v1.29 — Block-page profile rendering
- Escaped the saved hunter rank before rendering it on the blocked page and normalize its numeric profile values, preventing malformed imported profile data from breaking the page or injecting markup.


### v1.30 — deeper sync and surface coverage
- Shadow sync now compares profiles against startup defaults, so customized data is not mistaken for a fresh install and discarded without a recovery copy.
- Reset now syncs a monotonic deletion marker, including when the current device had no local mirror. Drive backup and restore carry the marker so older Shadow data cannot return after a reset.
- Corrupt local Shadow data is no longer exported as a deletion marker.
- Card opacity and blur now cover the Rewards hero, Lock report hero, Calendar spark panel, music panel and Settings vibe cards. Calendar group headings remain plain headings, and Lite mode preserves card blur while reducing other effects.

## v1.31 — Categories
- New Categories page. Habits, Quest Board tasks and study-log subjects feed shared categories (add, rename, recolour, delete your own).
- Missions can be tied to a category (or several) and fill automatically; no manual "Mark complete" for them.
- Quest Board tasks take a category instead of Strength/Discipline picks. Clearing raises the category score by difficulty; failing lowers it. A category alone now counts as the task's reward.
- Achievements accept category conditions (`cat_<id>>=N` actions, `catpts_<id>>=N` score, `catfail_<id>>=N` failures) and locked cards show progress.

## v1.31 — fixes and first-run experience
- Fixed: the dashboard "Plan" and "Reflect" buttons (and the daily workflow card) did nothing because `window.ShadowNotion` never loaded: its setup referenced two missing functions (`openPal`, `setTab`).
- New profiles open with a finished look (default background, banner and avatar, glass settings), starter study plans, and default categories.
- New Guide page (sidebar → Guide): an on-screen introduction to the daily loop and every feature. Opens once for a brand-new profile.

## v1.31 — guided tour
- Guide → "Take the guided tour" (and a welcome prompt on a brand-new profile) starts a 22-step on-screen tour: a spotlight and an arrow point at the real dashboard cards, top-bar buttons and each page. Arrow keys or buttons to move, Esc to skip.

## v1.31 — tour covers every surface
- Main tour is now 30 steps that spotlight the actual controls (first habit row, a mission card, the Quest Board "New" tab, the Start button, the allowed-sites box, the Add chapter button and so on), and it explains the toolbar popup, the flow dock, the blocked page and the shortcuts.
- Toolbar popup: its own 10-step tour on first open, with a "?" button in the header to replay it.
- Flow dock on websites: a one-time arrow tip the first time it appears.
- Fixed: the Categories page layout was broken by a class-name clash with an existing style.
- Fixed wording: Lock Mode blocks every site except the ones on your allowed list.
- New shared engine: tourkit.js (supports shadow DOM targets, parent and text selectors).

## v1.31 — Pomodoro cycle
- Break presets: Short break 5 / 10 / 15 min, Long break 15 / 20 / 30 min, each with Custom. Focus keeps 25 / 45 / 60.
- When a block reaches its target it is saved and the timer switches itself to the next one, ready to start: focus -> short break -> focus -> ... -> long break after your 3rd focus block (changeable), then a new round. You press Start each time; an option starts the next block by itself.
- "Pomodoro setup & saved presets" panel: edit focus / short / long lengths and blocks before a long break, save named presets (kept on this device), and apply built-in ones (Classic, Deep work, Marathon). Custom now opens this panel instead of a prompt.
- Fixed: edits in the old "Timer lengths & options" panel were never saved, and a rebuild of the panel could swallow the next edit.

## v1.31 — glass and refresh fixes
- Quest Board: its glass stylesheet is built into the board when it is created, instead of being added about a quarter second later, so the blur is there from the first paint.
- Calendar tabs (Study plans, Board, Past days) and the Analytics tabs redraw only when their content changed, and no longer replay the fade-in on every click. This was the "refreshes twice" flash.
- glass-fix.css: Habits summary, Revision empty state, Exam Prep tabs, Categories, Guide, dashboard empty states, the board's status bar and search box, and the Analytics tab cards now follow the Card opacity and Card blur sliders.

## v1.31 — blur from the first frame
- Cause of late or missing blur: animations that fade (opacity / clip-path) or keep an end state (fill "both") turn the animated element into a backdrop root, so blurred cards inside it stop blurring. Page, calendar tab, Quest Board and calendar grid animations are now slide-only and release when they end (glass-fix.css, calendar.css, 02-inline.js, 28-calendar.js).
- Focus timer "Working on" picker restyled to match the Topic field (no dark band, glass-friendly fill, proper arrow).

## v1.31 — habit and study-goal notifications
- Each habit can have its own reminder time and an optional repeat (every 15 / 30 / 60 / 120 min) that stops when the habit is ticked, or after 10:30 pm. Set it in the habit form or in Settings > Reminders.
- Daily study goal: reminders several times a day (default 4: 10:00, 13:00, 16:00, 19:00) while under today's target. Choose 1 to 8 a day and edit each time. They stop once the goal is met.
- Many habits can be due at once: each gets its own notification showing the habit's icon and name. Notifications have a Snooze 30 min button (habits) or Start focus (goal).
- Enable, disable, edit and delete every reminder from Settings > Reminders. Deleting a reminder keeps the habit.
- Scheduling logic is in reminders-core.js (23 automated checks); background.js shows the notifications. Reminders run while the browser is open.

## v1.31 — visibility fixes
- Music control: workflow.css hid the top-bar music pill on any window under 1500 px wide. It now always shows (full pill on wide screens, buttons only on medium, play button on small).
- Focus timer: a visible "Pomodoro setup" button beside the presets, and the setup panel header is now a proper button.

## v1.31 — calendar week view and overflow audit
- Calendar Week view: day cards keep their content inside narrow columns (habit count, rings, plan titles and status badges no longer spill over or hide).
- An automatic overflow audit at 1280px found two more cases (Analytics donut, week summary bars); both fixed.

## v1.31 — Notion backup
- Settings > Notion backup: connect with a Notion internal-integration secret and a page you shared with it. Shadow Lock creates a "Shadow Lock Backups" database in that page and saves one page per backup (full data as JSON, plus Level / Streak / Study hours / Habits columns you can read in Notion).
- Automatic backups every 15 min to 12 h (default 30 min), only when something changed, from the background worker (works with the app tab closed). Back up now, keep the last 10 / 30 / 60 / 100 backups, restore any backup with one click, disconnect any time.
- Large pictures (background, avatar, banner) stay on the device and are kept on restore. The secret is stored only in chrome.storage.local and is never inside a backup.
- notionSync.js (24 automated checks against a limit-enforcing fake Notion), js/53-notion.js (screen). Uses the same buildLocalPayload / mergeRemoteIntoLocal as Google Drive sync.

## v1.31 — Settings redesign and a stylesheet fix
- Settings is now two panes like Notion's preferences: a searchable list of categories (Profile, Appearance, Study & goals, Flow & interface, Notifications, Backup & sync, Data & safety) and one category's settings at a time. Search matches words across every section. Same controls as before, just re-homed. Narrow windows get the list on top.
- Fixed: adding the Notion backup screen accidentally replaced the original notion.css, which broke the calendar's Study plans / Board / Past days tabs, the Analytics tabs and the streak chip. The original is restored and the backup screen now uses notion-backup.css.

## v1.31 — Settings popup and Black theme
- Settings is now a popup dialog (like the preferences window in modern apps) that opens over the current page: search box and categories on the left, one category's settings on the right, close with X, Esc or a click outside. The old Settings page is gone; every control moved into the popup unchanged.
- New Black theme (Settings > Appearance > Theme): pure black, flat solid surfaces, no background picture, glow or glass, neutral greys, blue accent.

- Settings popup, second pass: expandable groups with sub-pages and an accent bar on the active one, breadcrumb + large title + description, a "Changed: N" counter, each setting as an icon / title / description / control row with real on-off switches, and a status bar with Save settings.

## v1.32 — Settings fixes
- Theme page no longer overlaps: vibe cards, colour presets and sound controls use the full width.
- Name and study target save as soon as you change them (the Save button is gone).
- Opening Settings reloads the current values; slider fill and Ctrl+S work again.
- Clicking sidebar sections now works every time: two scripts were moving the Performance card back and forth in a loop, which kept rebuilding the sidebar.
- Search shows only the matching fields and also matches page and group names. Ctrl+, opens or closes Settings.
