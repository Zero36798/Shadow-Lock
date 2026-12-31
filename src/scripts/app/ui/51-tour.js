/* Shadow Lock — guided tour of the main app. Uses TourKit (tourkit.js): a spotlight and an arrow point at the
   real control being explained. The popup and the flow dock on websites have their own short tours. */
(function () {
  'use strict';
  var DONE = 'shadowTourDone';
  function go(p) { try { window.nav(p); } catch (e) {} }
  var NAV = function (p) { return '.ni[data-page="' + p + '"]'; };

  var STEPS = [
    { t: 'Welcome to Shadow Lock', d: 'A walk through the real screens, including the toolbar popup and the flow dock that follows you onto websites. Use the arrow keys or the buttons, and leave any time.', page: 'dashboard' },
    // ---- dashboard
    { page: 'dashboard', sel: '#pbanner', t: 'Your profile', d: 'Level, rank, streak, hours and tasks live here. XP from everything you do fills the bar and raises your level.' },
    { page: 'dashboard', sel: '.study-journey', t: 'Your study rhythm', d: 'The core loop. <b>Plan</b> one small step, <b>Focus</b> on it, then <b>Reflect</b> with a note. Each step opens the right tool.' },
    { page: 'dashboard', sel: '#wf-card', t: 'Today’s plans', d: 'The plans you made for today. <b>Start focus</b> runs the timer on one, <b>Mark done</b> closes it.' },
    { page: 'dashboard', sel: '#shadow-flow-dock-host >>> .dock', t: 'The flow dock', d: 'This pill floats over every page and website. Press <b>Start flow</b>, pick a subject and length, and your timer starts without opening the app. Drag it anywhere. It is also what you will see on other sites.' },
    { page: 'dashboard', sel: '.study-action', t: 'Log a session', d: 'Forgot to start the timer? Add a past study session here and it still counts for your streak and missions.' },
    { page: 'dashboard', sel: '.habit-action', t: 'Add a habit', d: 'Create a daily habit with its own XP and a category. Keep the list short and honest.' },
    { page: 'dashboard', sel: '#ap-quick-open', t: 'Search and quick jump', d: 'Press <b>Ctrl+K</b> (or <b>/</b>) anywhere to jump to a page or run an action. Press <b>?</b> to see every shortcut.' },
    // ---- pages
    { page: 'habits', sel: '#hlist > *', ring: NAV('habits'), t: 'Habits', d: 'Your daily checklist. Tick the circle on a row to earn its XP and extend your streak. The pencil edits it, the box archives it.' },
    { page: 'quests', sel: '#qlist .qcard', ring: NAV('quests'), t: 'System Missions', d: 'Each card is a goal with a progress bar and an XP reward. Most fill by themselves from what you do: habits, study sessions and board tasks.' },
    { page: 'quests', sel: '#page-quests button::custom mission', ring: NAV('quests'), t: 'Make your own mission', d: 'Set a title, a target and a reward. Pick a <b>category</b> and it fills automatically from that category’s habits, tasks and study sessions.' },
    { page: 'board', sel: '#qb-host >>> [data-v="new"]', ring: NAV('board'), t: 'Quest Board: New', d: 'Create a task with a difficulty, due date and category. <b>Complete</b> raises that category’s score and pays XP. <b>Fail</b> lowers it, so tasks carry weight.' },
    { page: 'cats', sel: '#page-cats .ct-card', ring: NAV('cats'), t: 'Categories', d: 'Study, Physics, Fitness and your own. Every habit, task and study session feeds one, and each has a score and level. Use <b>Edit</b> to rename it or link a study subject.' },
    { page: 'focus', sel: '#ft-subs', ring: NAV('focus'), t: 'Focus Timer: subject', d: 'Pick what you are studying first. The session is saved under this subject in your Study Log and feeds its category.' },
    { page: 'focus', sel: '#ft-main button::start', ring: NAV('focus'), t: 'Focus Timer: start', d: 'Press <b>Start</b>. When the block ends it is saved and the timer <b>switches itself to your break</b>. Press Start again, and after the break it returns to focus. After your third block you get a long break.' },
    { page: 'focus', sel: '#ft-main .ft-lens-d summary', ring: NAV('focus'), t: 'Make your own Pomodoro', d: 'Open this to set focus, short break and long break lengths, and how many blocks come before a long break. Save any setup as a <b>preset</b> and it stays on this device. The Short and Long tabs have their own quick lengths too.' },
    { page: 'blocking', sel: '#lock-hero', ring: NAV('blocking'), t: 'Lock Mode', d: 'Turn this on and <b>every site is blocked except the ones you allow</b>. It is the strongest way to protect a study block. Resisting a blocked site earns a little XP.' },
    { page: 'blocking', sel: '#new-site', ring: NAV('blocking'), t: 'Allowed sites', d: 'Add the sites you still need while locked, like your notes, a lecture channel or a reference page. Everything else stays shut.' },
    { page: 'study', sel: '^^#sl-top', ring: NAV('study'), t: 'Study Log: add a session', d: 'Choose a subject, write the topic and hours, then <b>Log</b>. Use it for sessions you did without the timer.' },
    { page: 'prep', sel: '^.pp-tab', ring: NAV('prep'), t: 'Exam Prep', d: 'Four tabs: your <b>Syllabus</b> chapters with a status each, <b>Mock tests</b>, a <b>Mistake notebook</b> and a <b>Weekly review</b>.' },
    { page: 'prep', sel: '#page-prep input.fi', ring: NAV('prep'), t: 'Add your chapters', d: 'Type a chapter name under a subject and press <b>Add</b>. Then mark how far along each one is.' },
    { page: 'calendar', sel: '#cal-grid', ring: NAV('calendar'), t: 'Calendar and study plans', d: 'Click a day to see or add its plans. Switch tabs for the Study plans list and a Board to move plans from Planned to Done.' },
    { page: 'revise', sel: '#page-revise .rv-add', ring: NAV('revise'), t: 'Revision', d: 'Add each chapter the day you finish it. It then schedules reviews at 1, 3, 7, 14 and 30 days so it stays in memory.' },
    { page: 'analytics', sel: '#an-study', ring: NAV('analytics'), t: 'Analytics', d: 'Where your time goes by subject, habit and day. A weekly look here tells you what to change.' },
    { page: 'rewards', sel: '#rlist > *', ring: NAV('rewards'), t: 'Rewards', d: 'Spend XP on treats you define: a game slot, a snack, a day off. Use <b>+ Create reward</b> to add your own.' },
    { page: 'achievements', sel: '#ach-list > *', ring: NAV('achievements'), t: 'Achievements', d: 'Permanent milestones for streaks, hours, levels and categories. Locked ones show how close you are.' },
    { page: 'settings', sel: '#bk-x', ring: NAV('settings'), run: function () { if (window.ShadowSettings) window.ShadowSettings.open('backup'); }, t: 'Settings and backup', d: 'Settings is now a list of categories with a search box. <b>Backup &amp; sync</b> exports a file or saves copies to your own Notion, automatically. Export a backup regularly: your data lives in this browser.' },
    // ---- the parts outside this page
    { page: 'dashboard', t: 'The toolbar popup', d: 'Click the Shadow Lock icon in Chrome’s toolbar (pin it from the puzzle-piece menu). The popup has <b>Lock now</b>, today’s blocked count, a subject picker and a timer, without opening this app. It gives you its own short tour the first time you open it, and a <b>?</b> button to replay it.' },
    { page: 'dashboard', t: 'On websites', d: 'On any site you will see the <b>flow dock</b>. With Lock Mode on, blocked sites show a Shadow Lock page instead: a short pause, today’s blocked count, a <b>Go Back</b> button and a breathing prompt. Need a site for study? There is a request-access link.' },
    { page: 'dashboard', t: 'Keyboard shortcuts', d: '<b>Alt+Shift+S</b> starts or pauses the focus timer from anywhere. <b>Alt+Shift+O</b> opens Shadow Lock. Inside the app: <b>Ctrl+K</b> search, <b>G</b> then a letter to jump, <b>?</b> for the full list.' },
    { page: 'dashboard', t: 'You’re ready', d: 'Start with one thing: plan a single task for today. Replay this tour or open the Guide any time from the sidebar.' }
  ];

  var kit = TourKit.create({
    steps: STEPS, label: 'Guided tour',
    before: function (st) {
      var cur = document.querySelector('.page.on'), moved = false;
      if (st.page && (!cur || cur.id !== 'page-' + st.page)) { go(st.page); moved = true; }
      return new Promise(function (r) { setTimeout(function () { if (st.run) { try { st.run(); } catch (e) {} } r(moved); }, moved ? 280 : 0); });
    },
    primary: { text: 'Plan my first task', run: function () { try { window.ShadowNotion.newTask(window.dk()); } catch (e) { go('calendar'); } } },
    onEnd: function (finished) { try { localStorage.setItem(DONE, finished ? 'done' : 'skipped'); } catch (e) {} go('dashboard'); }
  });

  function welcome() {
    if (document.getElementById('tr-welcome')) return;
    var w = document.createElement('div'); w.className = 'tr-tip center'; w.id = 'tr-welcome'; w.style.width = '400px'; w.style.zIndex = 2147483002;
    var bd = document.createElement('div'); bd.className = 'tr-mask'; bd.style.background = 'rgba(4,7,15,.78)';
    w.innerHTML = '<h3 style="font-size:20px">Welcome to Shadow Lock</h3><p>Plan your study, focus with a real site blocker, and build streaks that last. Want a guided tour of the screen, the popup and the flow dock? It takes about three minutes.</p>' +
      '<div class="tr-act"><button class="tr-btn ghost" data-w="later">Not now</button><span class="sp"></span><button class="tr-btn" data-w="guide">Read the guide</button><button class="tr-btn pri" data-w="tour">Show me around</button></div>';
    document.body.appendChild(bd); document.body.appendChild(w);
    function close() { bd.remove(); w.remove(); }
    w.addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (!b) return; var a = b.getAttribute('data-w'); close(); if (a === 'tour') kit.start(); else if (a === 'guide') go('guide'); });
    var f = w.querySelector('.tr-btn.pri'); if (f) f.focus();
  }
  window.ShadowTour = { start: function () { kit.start(); }, end: function () { kit.end(false); }, welcome: welcome, steps: STEPS.length };
})();
