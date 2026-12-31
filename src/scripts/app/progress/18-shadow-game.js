/* ===== Shadow Game: the blocker feeds the XP system =====
   + locked-in focus earns +50% XP (applied by the session importer in 15-shadow-lock-bridge.js)
   + each blocked attempt you walk away from: +2 XP, capped at 10 XP per day
   - (v1.12) turning Lock Mode off or allowing a site no longer costs XP
   + four achievements:  Held the Line · Iron Will · Locked In · Deep Work                     */
(function(){
'use strict';
const EXT=!!(window.chrome&&chrome.storage&&chrome.runtime&&chrome.runtime.id),BK='shadowBridge';
const ACH=[
 {id:'lk1',icon:'\u{1F6E1}\uFE0F',name:'Held the Line',desc:'Get stopped by the lock for the first time',c:'lockhits>=1',xp:30},
 {id:'lk2',icon:'\u{1F9F1}',name:'Iron Will',desc:'Walk away from 50 blocked sites',c:'lockhits>=50',xp:120},
 {id:'lk3',icon:'\u{1F510}',name:'Locked In',desc:'Finish a focus session while Lock Mode is on',c:'lockses>=1',xp:60},
 {id:'lk4',icon:'\u{1F9E0}',name:'Deep Work',desc:'One locked-in session of 60+ minutes',c:'lockdeep>=1',xp:150}
];
const ready=()=>typeof A!=='undefined'&&!!(A&&A.data&&A.data.player&&Array.isArray(A.data.ach));
const say=(a,b,c)=>window.toast&&window.toast(a,b||'',c||'blue');
function ensure(){if(!ready())return false;let add=false;ACH.forEach(a=>{if(!A.data.ach.some(x=>x.id===a.id)){A.data.ach.push(Object.assign({u:false,ud:null},a));add=true}});return true}
function unlock(id){
  if(!ensure())return;const a=A.data.ach.find(x=>x.id===id);if(!a||a.u)return;
  a.u=true;a.ud=dk();say('Achievement unlocked!',a.name,'gold');try{save()}catch(e){}
  try{if(document.getElementById('page-achievements').classList.contains('on'))renderAch()}catch(e){}
}
/* was Lock Mode continuously on during [start,end]?  log = [{t,on}] written by the background worker */
function wasLocked(log,start,end,currentlyOn){
  const ev=[...log].sort((a,b)=>a.t-b.t);let on=null;
  for(const e of ev){if(e.t<=start)on=e.on;else break}
  if(on===null)on=ev.length?!ev[0].on:currentlyOn;
  if(!on)return false;
  return !ev.some(e=>e.t>start&&e.t<end&&!e.on);
}
function lockOff(){if(window.__NAC)return;say('Lock Mode off','No XP is lost. Turn it back on whenever it helps.','blue')}
function loosened(domain){if(window.__NAC)return;say('Site allowed',(domain||'')+' was added to your allowlist. No XP is lost.','blue')}
async function scoreBlocks(){
  if(!EXT||!ready())return;
  const run=async()=>{
    const g=await chrome.storage.local.get([BK,'stats']),br=g[BK];
    if(!br||!Number.isFinite(br.since))return;           // bridge not initialised yet
    const today=dk(new Date()),sx=g.stats||{},cnt=sx.date===today?(+sx.count||0):0;
    if(br.blockDay!==today){br.blockDay=today;br.blockSeen=0;br.blockXp=0}
    const d=cnt-(br.blockSeen||0);if(d===0)return;
    br.blockSeen=cnt;let give=0;
    if(d>0){br.totalBlocks=(br.totalBlocks||0)+d;give=Math.min(d*2,Math.max(0,10-(br.blockXp||0)));br.blockXp=(br.blockXp||0)+give}
    await chrome.storage.local.set({[BK]:br});
    if(give>0)earnXP(give,'Resisted a blocked site');
    if((br.totalBlocks||0)>=1)unlock('lk1');if((br.totalBlocks||0)>=50)unlock('lk2');
  };
  return navigator.locks?navigator.locks.request('shadow-import',run):run();
}
window.ShadowGame={unlock,wasLocked,lockOff,loosened,scoreBlocks,ensure};
function boot(){
  if(!ready())return setTimeout(boot,400);
  ensure();
  if(EXT){
    setTimeout(scoreBlocks,2500);
    chrome.storage.onChanged.addListener((ch,area)=>{if(area==='local'&&ch.stats)scoreBlocks()});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(scoreBlocks,800)});
  }
}
window.addEventListener('load',()=>setTimeout(boot,900));
})();
