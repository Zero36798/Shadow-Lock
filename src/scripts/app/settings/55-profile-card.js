/* Live profile card at the top of Settings > Profile. Reads A.data.player; uses the existing file inputs. */
(function () {
  function mk(tag, cls, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (parent) parent.appendChild(e); return e; }
  function init() {
    var name = document.getElementById('st-name'), page = name && name.closest('.ssec');
    if (!page || page.querySelector('.pc')) return;
    var card = mk('div', 'pc'), banner = mk('button', 'pc-banner', card), av = mk('button', 'pc-av', card);
    var who = mk('div', 'pc-who', card), title = mk('div', 'pc-name', who), sub = mk('div', 'pc-sub', who);
    var bar = mk('div', 'pc-bar', card), fill = mk('i', '', bar);
    var stats = mk('div', 'pc-stats', card), nums = ['Total XP', 'Day streak', 'Habits done', 'Study hours'].map(function (label) {
      var box = mk('div', '', stats), n = mk('b', '', box); mk('span', '', box).textContent = label; return n;
    });
    [[banner, 'bn-up2', 'Change banner'], [av, 'av-up2', 'Change avatar']].forEach(function (x) {
      x[0].type = 'button'; x[0].setAttribute('aria-label', x[2]); mk('span', '', x[0]).textContent = x[2];
      x[0].addEventListener('click', function () { document.getElementById(x[1]).click(); });
    });
    page.insertBefore(card, page.querySelector('.fg'));
    var last = '';
    function paint() {
      if (typeof A === 'undefined' || !A.data) return;
      var p = A.data.player, need = xpNeed(p.lv), typed = name.value.trim() || p.name;
      var sig = [typed, p.lv, p.xp, p.txp, p.streak, p.tasks, p.sh, p.rank, p.avatar, p.banner].join('|');
      if (sig === last) return;
      last = sig;
      title.textContent = typed;
      sub.textContent = 'Level ' + p.lv + ', Rank ' + p.rank + ', ' + p.xp + ' of ' + need + ' XP to next level';
      fill.style.width = Math.min(100, p.xp / need * 100) + '%';
      [p.txp, p.streak, p.tasks, Math.round((p.sh || 0) * 10) / 10].forEach(function (v, i) { nums[i].textContent = Number(v || 0).toLocaleString(); });
      banner.style.backgroundImage = p.banner ? 'url(' + JSON.stringify(p.banner) + ')' : '';
      av.style.backgroundImage = p.avatar ? 'url(' + JSON.stringify(p.avatar) + ')' : '';
    }
    paint(); name.addEventListener('input', paint);
    setInterval(function () { if (card.offsetParent) paint(); }, 600);
  }
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
})();
