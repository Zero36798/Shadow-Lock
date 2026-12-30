/* Shows the person's own identity statement at the moment of temptation (same-origin localStorage). */
(function () {
  try {
    var d = JSON.parse(localStorage.getItem('ss_v3') || 'null'), id = d && d.mom && d.mom.identity, el = document.getElementById('mom-reminder');
    if (!el) return;
    var ks = (d && d.mom && d.mom.keys && d.mom.keys[new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10)]) || [];
    var txt = id ? 'You are becoming <b>' + id.replace(/[&<>"']/g, '') + '</b>. Would that person open this site right now?' : 'Pause for ten seconds. What would your future self do instead?';
    if (ks.length) txt += '<br><span style="opacity:.7;font-size:12.5px">Your keystones for today are waiting. Start with one.</span>';
    el.innerHTML = txt; el.hidden = false;
  } catch (e) {}
})();
