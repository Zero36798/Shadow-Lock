
/* ===== v11: truthful achievements, streaks that follow the real rules, pace forecast ===== */
(function(){
'use strict';
const {dayScore,addD}=window.__mg;
/* 1. Achievements actually pay the XP they advertise (once, unscaled by difficulty) */
const raw=(n,why)=>{window.__rawXP=true;try{return earnXP(n,why)}finally{window.__rawXP=false}};
const _ca=window.checkAch;let busy=false;
window.checkAch=function(){
 if(busy)return;busy=true;
 try{for(let g=0;g<6;g++){
  const had=new Set(A.data.ach.filter(a=>a.u).map(a=>a.id));_ca.apply(this,arguments);
  const fresh=A.data.ach.filter(a=>a.u&&!had.has(a.id));if(!fresh.length)break;
  fresh.forEach(a=>{if(!a.paid){a.paid=true;raw(a.xp,'Achievement: '+a.name)}});
 }}finally{busy=false}
};
/* 2. A streak day is a *secured* day (same rule as the penalties); recovery days keep the streak alive */
const restSet=()=>new Set(A.data.restDays||[]);
window.maintainStreak=function(){
 const p=A.data.player,t=dk(),r=restSet();if(p.lastDate===t)return;
 let q=addD(t,-1);while(r.has(q))q=addD(q,-1);
 if(dayScore(t).ok){p.streak=(p.lastDate===q||p.lastDate===addD(t,-1)?p.streak:0)+1;p.lastDate=t}
 else if(p.lastDate<q)p.streak=0;
};
const gapAllRest=l0=>{const r=restSet(),y=addD(dk(),-1);if(!l0||l0>=y)return false;for(let k=addD(l0,1);k<=y;k=addD(k,1))if(!r.has(k))return false;return true};
const _dm=window.dailyMaint;
/* date-based (the base check used hours since noon, so a missed day didn't break the streak before ~noon) */
window.dailyMaint=function(){const p=A.data.player,s0=p.streak,l0=p.lastDate;const r=_dm.apply(this,arguments);
 if(l0&&l0<addD(dk(),-1))p.streak=gapAllRest(l0)?s0:0;return r};
['addStudy','quickLog'].forEach(n=>{const o=window[n];if(typeof o!=='function')return;window[n]=function(){const r=o.apply(this,arguments);try{maintainStreak();checkAch();updateProfile();save()}catch(e){}return r}});
/* 3. Pace forecast on the Levels page */
const _rl=window.renderLevels;
window.renderLevels=function(){
 const r=_rl.apply(this,arguments);
 try{
  const host=document.getElementById('level-content'),hero=host&&host.querySelector('.ap-hero');if(!hero)return r;
  const old=host.querySelector('.mg-eta');if(old)old.remove();
  const p=A.data.player,days7=Array.from({length:7},(_,i)=>addD(dk(),-i)),
  pace=Math.max(0,days7.reduce((a,k)=>a+((A.data.xph||[]).find(h=>h.date===k)||{}).xp||0,0)/7),
  toNext=xpNeed(p.lv)-p.xp,nr=RANKS.find(x=>x.m>p.lv),toRank=nr?levelStartXP(nr.m)-(levelStartXP(p.lv)+p.xp):0,
  fmt=x=>pace<=0?'—':(d=>d>730?(d/365).toFixed(1)+' years':d>90?Math.round(d/30)+' months':d+' day'+(d===1?'':'s'))(Math.max(1,Math.ceil(x/pace)));
  hero.insertAdjacentHTML('afterend',`<section class="mg-eta"><b>PACE FORECAST</b><span>7-day average <strong>${pace.toFixed(0)} XP/day</strong></span><span>Next level in <strong>${fmt(toNext)}</strong></span><span>${nr?`${nr.r}-rank in <strong>${fmt(toRank)}</strong>`:'<strong>Max rank reached</strong>'}</span></section>`);
 }catch(e){console.error('forecast',e)}
 return r;
};
/* 4. Task counter: unchecking removes the count (no toggle-farming), and achievements are evaluated after it updates */
const _th=window.toggleHabit;
window.toggleHabit=function(id){
 const t=dk(),was=!!(A.data.log[t]||{})[id],r=_th.apply(this,arguments);
 try{checkAch();updateProfile();save()}catch(e){console.error('toggle',e)}   /* task-counter rollback now lives in the base toggleHabit (6.0.1 fix) */
 return r;
};
})();
