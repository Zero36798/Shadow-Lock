/* Habits page — today's tally strip above the filters, and the active filter survives re-renders.
   Rows themselves are rendered by renderH() in src/scripts/app/legacy/08-shadow-professional-v6-runtime.js; this only adds the tally
   and remembers which filter chip is selected (renderH() with no argument used to fall back to "All"
   while the chip still looked selected). */
(function(){'use strict';
const $=id=>document.getElementById(id);
let last='all';

function tally(){
  const page=$('page-habits'),bar=$('hfbar');
  if(!page||!bar||typeof A==='undefined'||!A.data||typeof activeH!=='function')return;
  let el=$('hp-sum');
  if(!el){el=document.createElement('section');el.id='hp-sum';el.className='hp-sum';el.setAttribute('aria-label',"Today's habits");bar.insertAdjacentElement('beforebegin',el)}
  const hs=activeH(),log=(A.data.log&&A.data.log[dk()])||{},total=hs.length;
  if(!total){el.hidden=true;return}
  el.hidden=false;
  const done=hs.filter(h=>log[h.id]).length,
    left=hs.filter(h=>!log[h.id]).reduce((s,h)=>s+Math.max(0,Math.round(Number(h.xp)||0)),0);
  let best=0;if(typeof hStreak==='function')hs.forEach(h=>{const s=hStreak(h.id);if(s>best)best=s});
  const all=done===total;
  el.classList.toggle('all-done',all);
  el.innerHTML=
    `<div class="hp-main"><b>${done} of ${total}</b><span>${all?'Every habit is done today':'habits done today'}</span></div>`+
    `<div class="hp-seg" role="img" aria-label="${done} of ${total} habits done">${hs.map(h=>`<i${log[h.id]?' class="on"':''}></i>`).join('')}</div>`+
    `<dl class="hp-facts"><div><dt>XP left today</dt><dd>${left}</dd></div><div><dt>Longest streak</dt><dd>${best} ${best===1?'day':'days'}</dd></div></dl>`;
}

function wrap(){
  const o=window.renderH;if(typeof o!=='function')return false;if(o.__hp)return true;
  const w=function(f){
    if(arguments.length&&f)last=f;
    const r=o.call(this,last);tally();return r};
  w.__hp=1;window.renderH=w;
  /* keep the chips in step with what is actually shown */
  document.addEventListener('click',e=>{
    const c=e.target.closest&&e.target.closest('#hfbar .chip');if(!c)return;
    const m=/filterH\('([a-z]+)'/.exec(c.getAttribute('data-on-click')||'');if(m)last=m[1]});
  try{w(last)}catch(e){}
  return true}

function boot(){if(!wrap())setTimeout(boot,300)}
window.addEventListener('load',()=>setTimeout(boot,400));
})();
