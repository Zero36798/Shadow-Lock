# Shadow Lock audit (v1.17)

## Removed / hidden as low value
- Google sign-in UI: hidden by default (Settings → Flow & interface to enable). Needs Google verification for real public use.
- Five overlapping game pages grouped under "Game & rewards" (collapsed). Not deleted.
- ~200 lines of duplicated, stale changelog removed from README.

## Still weak (not changed, needs your decision)
- Content scripts + `<all_urls>` run 5 scripts on every site. Needed for the blocker, but heavy; a lazy-injected blocker would be lighter and easier to get approved by the Chrome Web Store.
- About 40 stacked CSS/JS patch layers (v6..v12, polish, turbo, lite, ultra). They fight each other; a consolidation pass would cut size and bugs.
- Fonts bundled as a 124 KB CSS file.

## Added for students
- Exam Prep: syllabus tracker, mock-test log with trend, mistake notebook.
- Flow sessions that log to the Study Log, zen mode, shortcuts.

## Added in v1.18
- Habit, revision and daily-goal reminders; exam-date daily plan; weekly review; CSV export.

## Still missing (suggested next)
- PDF export, reminders that work while the browser is closed (needs a server/phone app), spaced-repetition for mistakes.
