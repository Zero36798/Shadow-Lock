/* Shadow Lock — Guide. An on-screen introduction (a normal page, not a slideshow) that explains what each
   part does and how they connect. Opens once for a brand-new profile; always available from the sidebar. */
(function () {
  'use strict';
  var SEEN = 'shadowGuideSeen'; // kept outside A.data so a new profile still looks untouched to sync
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function go(p) { try { window.nav(p); } catch (e) {} }
  function act(name) {
    if (name === 'plan') { try { window.ShadowNotion.newTask(window.dk()); return; } catch (e) {} go('calendar'); }
    else go(name);
  }

  var FEATURES = [
    { ic: '✓', c: '#22c55e', t: 'Habits', page: 'habits', d: 'A short daily checklist. Every tick earns XP and keeps your streak alive.', try: 'Tick one habit now, then edit the list so it matches your real day.' },
    { ic: '⚡', c: '#4f8ef7', t: 'System Missions', page: 'quests', d: 'Daily, weekly and one-time goals with progress bars. Most fill by themselves from what you actually do, and pay XP when complete.', try: 'Log a study session and watch “First Study Session” fill.' },
    { ic: '◈', c: '#f472b6', t: 'Quest Board', page: 'board', d: 'Your own tasks with a difficulty, a due date and a reward. Complete raises that category’s score; Fail lowers it, so tasks carry weight.', try: 'Add one task you have been avoiding and give it a category.' },
    { ic: '◈', c: '#7c5cdb', t: 'Categories', page: 'cats', d: 'Shared labels (Study, Physics, Fitness…) that connect habits, tasks and study sessions to missions and achievements. Add your own.', try: 'Create a category for your weakest subject and give it a mission.' },
    { ic: '◍', c: '#38bdf8', t: 'Focus Timer', page: 'focus', d: 'A full Pomodoro cycle. Pick a subject, start a focus block, and when it ends the timer saves it and switches to a short break, then back to focus, with a long break after your third block. Set your own lengths and save presets.', try: 'Run one 25-minute block, then take the 5-minute break it offers.' },
    { ic: '⛨', c: '#ef4444', t: 'Blocking', page: 'blocking', d: 'Turn on Lock Mode and every site is blocked except the ones on your allowed list. Resisting a blocked site earns a little XP.', try: 'Add the two or three sites you really need, like notes or a lecture channel, before your next session.' },
    { ic: '▣', c: '#fbbf24', t: 'Study Log', page: 'study', d: 'Every session by subject and day. Add a past session if you forgot to start the timer.', try: 'Check that your subjects match what you really study.' },
    { ic: '▦', c: '#a78bfa', t: 'Calendar and Study Plans', page: 'calendar', d: 'A month view plus Study plans: small, dated steps with a subject, time estimate and priority. Move them Planned → In progress → Done.', try: 'Plan tomorrow’s first task tonight.' },
    { ic: '◬', c: '#34d399', t: 'Exam Prep', page: 'prep', d: 'Your syllabus as a checklist of chapters with a status each, plus a place to log mock tests and a mistake notebook.', try: 'Mark every chapter honestly. A true picture beats an optimistic one.' },
    { ic: '↻', c: '#2dd4bf', t: 'Revision', page: 'revise', d: 'Spaced revision (1, 3, 7, 14 and 30 days) for chapters you have finished, so they stay in memory.', try: 'Add each chapter the day you finish it.' },
    { ic: '▲', c: '#60a5fa', t: 'Analytics', page: 'analytics', d: 'Where your time goes: subjects, sessions, habits and plans over any range, with CSV export.', try: 'Look at it once a week, on your reset day.' },
    { ic: '◈', c: '#f5a524', t: 'Rewards', page: 'rewards', d: 'Spend XP on real treats you define: a game slot, a snack, a day off. Effort turns into something you look forward to.', try: 'Add one reward you would genuinely work for.' },
    { ic: '▤', c: '#fb7185', t: 'Levels and Achievements', page: 'achievements', d: 'XP builds your level and rank. Achievements are permanent milestones, and locked ones show how close you are.', try: 'Open it after a week to see what you have built.' },
    { ic: '◎', c: '#94a3b8', t: 'Settings and Backup', page: 'settings', d: 'Colours, background, text size, daily goal and subjects. Export a backup any time from the Backup button.', try: 'Set your subjects and daily goal first.' }
  ];
  var KEYS = [
    ['Search or jump anywhere', '<kbd>Ctrl</kbd> <kbd>K</kbd> or <kbd>/</kbd>'], ['Start or pause the focus timer', '<kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>S</kbd>'],
    ['Open Shadow Lock', '<kbd>Alt</kbd> <kbd>Shift</kbd> <kbd>O</kbd>'], ['Jump to a page by order', '<kbd>Alt</kbd> <kbd>1</kbd>–<kbd>9</kbd>'],
    ['Go to a page by letter', '<kbd>G</kbd> then a letter'], ['See every shortcut', '<kbd>?</kbd>'], ['Close any dialog', '<kbd>Esc</kbd>']
  ];
  var FAQ = [
    ['Where is my data stored?', 'In your browser on this device. Use the Backup button to export a file, and import it on another device or after reinstalling.'],
    ['Do I have to use everything?', 'No. Plan, Focus and Reflect is the core loop. Everything else (missions, board, rewards, categories) is there to make that loop easier to repeat. Archive or hide what you don’t need.'],
    ['How do I stop XP from feeling like a chore?', 'Keep the habit list short and honest. Missions that fill automatically need no extra effort from you. If a goal is unrealistic this week, lower the target in Settings.'],
    ['Can I change the look?', 'Yes. Settings has accent colours, a background image, avatar, banner, text size and glass strength. Your own images replace the defaults.'],
    ['I want to start clean.', 'Habits, plans, missions, rewards and categories can all be edited or deleted. Nothing here is locked in.']
  ];

  function build() {
    if (document.getElementById('page-guide')) return;
    var content = document.querySelector('.content'); if (!content) return;
    var pg = h('div', 'page'); pg.id = 'page-guide';
    var g = h('div', 'gd'); pg.appendChild(g); content.appendChild(pg);

    g.innerHTML =
      '<section class="gd-hero"><span class="gd-kick">WELCOME</span><h1>Study with a plan, not willpower.</h1>' +
      '<p>Shadow Lock turns your study day into a simple loop: choose one small step, focus on it, then note what you learned. Habits, missions and rewards sit around that loop to keep you coming back, and the blocker keeps distractions out of the way.</p>' +
      '<div class="gd-cta"><button class="btn btn-p" data-gd="tour">Take the guided tour</button><button class="btn btn-s" data-gd="plan">Plan my first task</button><button class="btn btn-s" data-gd="dashboard">Go to my dashboard</button></div></section>' +
      '<h2>Your day in three moves</h2><p class="gd-sub">This is the whole idea. You can also start any step from the “Your study rhythm” panel on the dashboard.</p>' +
      '<div class="gd-flow">' +
      '<div class="gd-step"><span class="n">01</span><b>Plan</b><p>Pick one concrete thing for today, like “Kinematics, 15 questions”. Small and specific beats big and vague.</p><button class="btn btn-s btn-sm" data-gd="plan">Add a study plan</button></div>' +
      '<div class="gd-step"><span class="n">02</span><b>Focus</b><p>Start the timer on that plan, with the blocker on if you want it. Work in one block and don’t switch.</p><button class="btn btn-s btn-sm" data-gd="focus">Open the timer</button></div>' +
      '<div class="gd-step"><span class="n">03</span><b>Reflect</b><p>Leave yourself one line: what worked, what confused you, what is next. Wrong answers go in your mistake notebook.</p><button class="btn btn-s btn-sm" data-gd="reflect">Write today’s note</button></div>' +
      '</div>' +
      '<h2>How the pieces connect</h2><p class="gd-sub">You do things in one place, and the rest updates for you.</p>' +
      '<div class="gd-link"><span>Habits ticked</span><em>+</em><span>Tasks cleared</span><em>+</em><span>Study sessions</span><em>→</em><span>XP and category scores</span><em>→</em><span>Missions fill</span><em>→</em><span>Levels, achievements, rewards</span></div>' +
      '<h2>Where Shadow Lock lives</h2><p class="gd-sub">It is not only this page. Four places work together.</p>' +
      '<div class="gd-grid">' +
      '<div class="gd-card" style="--gc:#4f8ef7"><div class="t"><i>▣</i>This app</div><p>Planning, habits, missions, analytics and settings. Open it from the toolbar popup or with <b>Alt+Shift+O</b>.</p></div>' +
      '<div class="gd-card" style="--gc:#7c5cdb"><div class="t"><i>◧</i>Toolbar popup</div><p>Click the extension icon on any tab for <b>Lock now</b>, today’s blocked count, a subject picker and a timer. It has its own short tour, and a <b>?</b> button to replay it.</p></div>' +
      '<div class="gd-card" style="--gc:#38bdf8"><div class="t"><i>◍</i>Flow dock</div><p>A small <b>Start flow</b> pill that floats over websites (and this app). Start a focus session from anywhere and drag it where you like.</p></div>' +
      '<div class="gd-card" style="--gc:#ef4444"><div class="t"><i>⛨</i>Blocked page</div><p>With Lock Mode on, a blocked site shows a short pause, today’s count and a <b>Go Back</b> button instead of the site.</p></div>' +
      '</div>' +
      '<h2>What each part does</h2><p class="gd-sub">Open any of these to look around. Nothing here changes your data until you add something.</p>' +
      '<div class="gd-grid" id="gd-grid"></div>' +
      '<h2>Shortcuts</h2><div class="gd-keys" id="gd-keys"></div>' +
      '<h2>Good to know</h2><div id="gd-faq"></div>' +
      '<p class="gd-foot">You can reopen this guide any time from <b>Guide</b> in the sidebar.</p>';

    var grid = g.querySelector('#gd-grid');
    FEATURES.forEach(function (f) {
      var c = h('div', 'gd-card'); c.style.setProperty('--gc', f.c);
      c.innerHTML = '<div class="t"><i>' + f.ic + '</i>' + f.t + '</div><p>' + f.d + '</p><div class="try"><b>Try:</b> ' + f.try + '</div><button class="btn btn-s btn-sm" data-gd="' + f.page + '">Open ' + f.t.split(' and ')[0] + ' →</button>';
      grid.appendChild(c);
    });
    g.querySelector('#gd-keys').innerHTML = KEYS.map(function (k) { return '<div><span>' + k[0] + '</span><span>' + k[1] + '</span></div>'; }).join('');
    g.querySelector('#gd-faq').innerHTML = FAQ.map(function (q) { return '<details><summary>' + q[0] + '</summary><p>' + q[1] + '</p></details>'; }).join('');

    g.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gd]'); if (!b) return;
      var a = b.getAttribute('data-gd');
      if (a === 'tour') { if (window.ShadowTour) window.ShadowTour.start(); return; }
      if (a === 'reflect') { try { window.ShadowNotion.peek(window.dk()); return; } catch (x) {} go('dashboard'); }
      else act(a);
    });

    var anchor = document.querySelector('.ni[data-page="settings"]');
    if (anchor && anchor.parentNode && !document.querySelector('.ni[data-page="guide"]')) {
      var b = h('button', 'ni'); b.type = 'button'; b.setAttribute('data-page', 'guide');
      b.innerHTML = '<span class="ni-ic">?</span>Guide';
      b.addEventListener('click', function () { window.nav('guide'); });
      anchor.parentNode.insertBefore(b, anchor);
    }
    try { if (typeof PMETA === 'object') PMETA.guide = { t: 'Guide', s: 'How everything fits together' }; } catch (e) {}
  }

  /* open once, for a profile that has never been used; existing users just get the sidebar link */
  function firstRun() {
    try {
      if (localStorage.getItem(SEEN)) return;
      localStorage.setItem(SEEN, '1');
      var d = A.data, used = (d.study || []).length || Object.keys(d.log || {}).length ||
        ((d.nx && d.nx.tasks) || []).some(function (t) { return t && !/^plan-start-/.test(t.id); });
      if (!used) setTimeout(function () { if (window.ShadowTour) window.ShadowTour.welcome(); else go('guide'); }, 700);
    } catch (e) {}
  }
  function init() {
    try { build(); } catch (e) { console.error('Guide build failed', e); }
    var tries = 0, t = setInterval(function () { tries++; try { if (typeof A !== 'undefined' && A && A.data) { clearInterval(t); firstRun(); } } catch (e) {} if (tries > 40) clearInterval(t); }, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
