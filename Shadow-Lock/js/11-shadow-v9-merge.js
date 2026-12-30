
/* ===== SHADOW ASCENSION v9 — merge layer (loads last; builds on v8 + v4 progression rules) ===== */
(function(){
'use strict';
const CATS=[['🧠','Intelligence',['Focus','Memory','Problem-solving','Critical thinking','Learning speed','Decision-making','Creativity','Pattern recognition','Mental flexibility','Observation']],
['💪','Physical',['Strength','Endurance','Balance','Coordination','Flexibility','Reaction time','Agility','Speed','Precision','Body control']],
['👁','Awareness',['Spatial awareness','Situational awareness','Hand–eye coordination','Timing','Breathing control','Concentration under pressure']],
['🧩','Advanced',['Discipline','Consistency','Adaptability','Emotional regulation','Communication','Planning','Mental resilience','Attention switching']]];
const slug=s=>s.toLowerCase().replace(/[^a-z]/g,'');
const NAME={};CATS.forEach(c=>c[2].forEach(n=>NAME[slug(n)]=n));
const SR=[[90,'SSS'],[80,'SS'],[70,'S'],[55,'A'],[40,'B'],[25,'C'],[10,'D'],[0,'E']];
const DF={normal:{x:1,p:1,n:'Normal'},hard:{x:.75,p:1.5,n:'Hard'},hardcore:{x:.5,p:2,n:'Hardcore'}};
let ready=false;
const dfo=()=>DF[A.data?.settings?.diff]||DF.hard;
const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const addD=(k,n)=>{const d=new Date(k+'T12:00:00');d.setDate(d.getDate()+n);return dk(d)};
const sd=t=>new Date(t).toLocaleDateString('en-GB',{day:'2-digit',month:'short'}).toUpperCase();
const slv=v=>Math.min(20,Math.floor(v/5)+1);

/* ---------- progression: reachable-but-hard curve, difficulty modes, soft daily XP tiers ---------- */
const need=lv=>Math.round(70*Math.pow(Math.max(1,lv),1.55))+150;
window.xpNeed=need;
window.hardXP=function(n){
 n=Number(n)||0;if(n<=0)return 0;
 if(window.__rawXP)return Math.round(n);
 const e=(A.data.xph||[]).find(h=>h.date===dk()),d=e?e.xp:0,f=d>=500?.25:d>=250?.5:1;
 return Math.max(1,Math.round(n*.4*f*dfo().x));
};

/* ---------- daily accountability ---------- */
function dayScore(day){
 const d=A.data,hs=activeH(),L=d.log?.[day]||{},done=hs.filter(h=>L[h.id]).length,
 hrs=(d.study||[]).filter(e=>e.date===day).reduce((a,e)=>a+(Number(e.hours)||0),0),
 hf=hs.length?done/hs.length:1,sf=Math.min(1,hrs/(d.settings.target||2));
 return{hf,sf,done,total:hs.length,hrs:Math.round(hrs*10)/10,ok:hf>=.8&&sf>=1,sev:1-(.6*hf+.4*sf)};
}
function lossFor(sc,run){
 const B=Number(A.data.settings.dailyPenaltyXp),base=Number.isFinite(B)?B:50;
 return Math.min(600,Math.round(base*(1+Math.min(A.data.player.lv,40)/40)*(.4+.6*sc.sev)*Math.min(3,1+.5*run)*dfo().p));
}
const penOn=()=>{const s=A.data.settings;return s.dailyPenaltyEnabled!==false&&(Number(s.dailyPenaltyXp)||0)>0};
window.reviewDailyWork=function(){
 const d=A?.data;if(!d?.player||!ready)return;   /* wait until Quest Board + attribute modules have loaded their data */
 const s=d.settings;if(s.dailyPenaltyEnabled===undefined)s.dailyPenaltyEnabled=true;if(s.dailyPenaltyXp===undefined)s.dailyPenaltyXp=50;
 const today=dk();if(!d.dailyReviewDate){d.dailyReviewDate=today;save();return}
 let cur=new Date(d.dailyReviewDate+'T12:00:00');const end=new Date(today+'T12:00:00');
 if(!Number.isFinite(cur.getTime())){d.dailyReviewDate=today;save();return}
 const rest=new Set(Array.isArray(d.restDays)?d.restDays:[]),on=penOn(),lv0=d.player.lv,realToast=window.toast;
 let n=0,tot=0,days=0,failed=0;
 window.toast=()=>{};                                   /* batch: one summary instead of a toast storm */
 try{
  if(on&&window.QB?.failOverdue)failed=window.QB.failOverdue();
  while(cur<end&&n<90){
   const day=dk(cur);
   if(on&&!rest.has(day)){
    const sc=dayScore(day);
    if(sc.ok)d.missRun=0;
    else{
     d.missRun=(d.missRun||0)+1;
     const loss=lossFor(sc,d.missRun-1),v=Math.min(4,Math.max(1,Math.round((.4+.8*sc.sev)*Math.min(3,1+.5*(d.missRun-1))*dfo().p))),
     lines=['-'+v+' Discipline','-'+v+' Consistency','-'+Math.ceil(v/2)+' Mental resilience'];
     if(sc.sf<1)lines.push('-'+Math.ceil(v/2)+' Focus');
     try{window.RPG?.quest(lines,'Incomplete day '+day,1)}catch(e){}
     penalXP(loss,`Missed daily work · ${day} (${sc.done}/${sc.total} habits · ${sc.hrs}h study${d.missRun>1?' · '+d.missRun+' in a row':''})`);
     tot+=loss;days++;
    }
   }
   d.dailyReviewDate=day;cur.setDate(cur.getDate()+1);n++;
  }
 }finally{window.toast=realToast}
 d.dailyReviewDate=today;save();
 if(days||failed)toast(days?'Incomplete days':'Overdue quests',(days?`−${tot} XP over ${days} day${days>1?'s':''}`:'')+(failed?`${days?' · ':''}${failed} overdue quest${failed>1?'s':''} failed`:'')+(d.player.lv<lv0?` · Level ${lv0} → ${d.player.lv}`:''),'red');
 if(el('page-levels')?.classList.contains('on'))renderLevels();
 mg();
};
function risk(){
 const d=A.data,t=dk();
 if(!penOn())return{off:true};
 if((d.restDays||[]).includes(t))return{rest:true};
 const sc=dayScore(t);return sc.ok?{ok:true}:{loss:lossFor(sc,d.missRun||0)};
}

/* ---------- migration (v8 saves and v4 saves) ---------- */
function oldNeed(kind,lv){return kind==='v8'?Math.floor(160*Math.pow(1.42,lv-1)):Math.round(60*Math.pow(lv,1.6))+140}
function rebuild(total){
 const p=A.data.player;let t=Math.max(0,total),lv=1;
 while(t>=need(lv)&&lv<400){t-=need(lv);lv++}
 p.lv=lv;p.xp=Math.floor(t);p.rank=rankFor(lv);A.data.lvh=[{date:dk(),lv}];
}
function migrateTo9(){
 const d=A.data;if(!d||d.apv>=9)return;
 const p=d.player,mine=d.settled!==undefined&&Array.isArray(d.board),kind=mine?'v4':'v8';
 let total=p.xp||0;for(let i=1;i<p.lv;i++)total+=oldNeed(kind,i);
 if(mine){
  const st=d.stats||{};d.rpg={v:1,player:'Hunter',stats:{},history:[]};
  Object.keys(NAME).forEach(k=>d.rpg.stats[k]=Math.max(0,Math.min(100,Math.round(Number(st[k])||0))));
  d.rpg.history=(d.shist||[]).slice(0,2000).map(h=>({t:h.t,id:h.id,d:h.d,p:h.p,n:h.n,m:h.m||''}));
  d.questBoard={tasks:(d.board||[]).map(t=>({...t}))};
  d.xplog=[...(d.xplog||[]),...(d.pen||[]).map(e=>({date:e.k,time:e.t,amount:-e.loss,reason:'Missed daily work · '+e.k}))];
  d.habitXP=d.awd||{};d.dailyReviewDate=addD(d.settled,1);d.missRun=d.miss||0;
  const H={'Sleep 7–8 hours':[10,30],'Drink 2L water':[6,20],'Exercise 30 min':[14,40],'Study 4+ hours':[25,80],'Read 30 min':[8,25],'Journal':[6,20],'Plan tomorrow':[5,15],'No porn':[15,50],'Healthy meals':[8,25],'Social media < 90 min':[10,30]};
  (d.habits||[]).forEach(h=>{const m=H[h.name];if(m&&h.xp===m[0])h.xp=m[1]});
  const Q={q1:[30,100],q2:[50,150],q3:[15,50],q4:[20,60],q5:[120,300],q6:[150,400],q7:[600,999],q8:[80,200]};
  (d.quests||[]).forEach(q=>{const m=Q[q.id];if(m&&q.reward===m[0])q.reward=m[1]});
  const R={'1 Hour Gaming':[120,200],'Cheat Meal':[180,300],'Movie Night':[150,250],'Sleep In':[90,150],'Small Purchase':[300,500],'Music Session':[60,100]};
  (d.rewards||[]).forEach(r=>{const m=R[r.name];if(m&&r.cost===m[0])r.cost=m[1]});
  ['stats','shist','board','pen','lvlog','awd','sg','settled','miss','dayXP','v'].forEach(k=>delete d[k]);
  A._loadedIntegrated={rpg:true,questBoard:true};
  try{window.RPG?.reload?.();window.QB?.reload?.()}catch(e){}
 }
 rebuild(total);
 d.settings.diff=d.settings.diff||'hard';
 d.apv=9;save();
}
function migrate(){
 migrateTo9();const d=A.data;if(!d||d.apv>=10)return;
 (d.ach||[]).forEach(a=>{if(a.u)a.paid=true;if(a.id==='a2')a.name='14-Day Streak';if(a.id==='a3')a.name='60-Day Streak'});   /* names now match their real requirements */
 d.apv=10;save();
}

/* ---------- dashboard ---------- */
let mgT=null;function mg(){clearTimeout(mgT);mgT=setTimeout(mgNow,80)}
function mgNow(){
 const d=A?.data;if(!d||!el('hero-note'))return;
 const st=d.rpg?.stats||{},cats=CATS.map(c=>({c,pct:c[2].reduce((a,n)=>a+(Number(st[slug(n)])||0),0)/c[2].length})),
 rk=String(d.player?.rank||'E').replace(/-?RANK$/i,''),D=d.settings.diff||'hard',r=risk();
 tx('d-srk',rk);
 const xt=(d.xph||[]).find(h=>h.date===dk())?.xp||0;tx('day-xp',(xt<0?'−':'+')+Math.abs(xt));
 el('hero-note').innerHTML=(r.off?'<span class="mg-pill">Penalties off</span>':r.rest?'<span class="mg-pill ok">Recovery day — no penalty</span>':r.ok?'<span class="mg-pill ok">✓ Day secured — no penalty</span>':`<span class="mg-pill bad">⚠ Day incomplete · would cost ${r.loss} XP</span>`)+`<span class="mg-pill">${D.toUpperCase()} · ×${DF[D].x} XP · ×${DF[D].p} penalties</span>`;
 const act=(d.questBoard?.tasks||[]).filter(t=>t.status==='active').sort((a,b)=>(a.due||'~')<(b.due||'~')?-1:(a.due||'~')>(b.due||'~')?1:0).slice(0,5);
 el('dash-board').innerHTML=act.length?act.map(t=>`<div class="mg-q" data-d="${E(t.diff)}"><span>${t.diff==='hard'?'☠ ':''}${E(t.name)}</span><span class="fm2 tmuted">${t.due&&t.due<dk()?'OVERDUE':E(t.due||t.diff)}</span></div>`).join(''):'<div class="empty" style="padding:14px 0"><span class="ei" style="font-size:calc(22px * var(--font-scale, 1))">◆</span><div class="et">No active quests</div></div>';
 const it=[...(d.xplog||[]).slice(0,8).map(e=>({t:e.time,h:`${E(e.reason)} <b class="${e.amount<0?'tr2':'tg2'}">${e.amount>0?'+':'−'}${Math.abs(e.amount)} XP</b>`})),
  ...[].slice(0,6).map(e=>({t:e.t,h:`${E(NAME[e.id]||e.id)} <b class="${e.d>0?'tg2':'tr2'}">${e.d>0?'+':''}${e.d}</b>${e.m?' · '+E(e.m):''}`}))].sort((a,b)=>b.t-a.t).slice(0,8);
 el('dash-feed').innerHTML=it.length?it.map(e=>`<div class="drow"><span class="dlbl">${e.h}</span><span class="dval tmuted">${sd(e.t)}</span></div>`).join(''):'<div class="empty" style="padding:16px"><span class="ei" style="font-size:calc(22px * var(--font-scale, 1))">◈</span><div class="et">No activity yet</div></div>';
 const first=Object.keys(d.log||{}).sort()[0]||dk(),rs=new Set(d.restDays||[]),today=dk(),DOW=['S','M','T','W','T','F','S'];
 const wkEl=el('mg-week');if(wkEl)wkEl.innerHTML=Array.from({length:7},(_,i)=>addD(today,i-6)).map(k=>{const sc=dayScore(k),isT=k===today;
  const c=rs.has(k)?'rest':(k<first&&!isT)?'na':sc.ok?'ok':isT?'today':(sc.hf>0||sc.sf>0)?'part':'miss';
  return `<div class="mg-wd ${c}" title="${k} · ${sc.done}/${sc.total} habits · ${sc.hrs}h study"><i></i><span>${DOW[new Date(k+'T12:00:00').getDay()]}</span></div>`}).join('');
 const nx=activeH().find(h=>!(d.log?.[dk()]||{})[h.id]),ne=el('mg-next');
 if(ne)ne.innerHTML=nx?`<span class="tmuted">NEXT UP</span><br><b>${E(nx.icon||'')} ${E(nx.name)}</b> · +${hardXP(nx.xp)} XP`:'<span class="tmuted">ALL HABITS DONE</span><br><b>Strong day. Log study or rest.</b>';
 const pv=el('mg-diff-preview');if(pv){const B=Number(d.settings.dailyPenaltyXp)||50;pv.textContent=`A 100-point reward grants ${Math.max(1,Math.round(100*.4*DF[D].x))} XP. A fully missed day costs about ${Math.round(B*(1+Math.min(d.player.lv,40)/40)*DF[D].p)} XP at your level, rising up to ×3 on consecutive misses.`}
}

/* ---------- wiring ---------- */
const wrap=(name,fn)=>{const o=window[name];window[name]=function(){const r=o?o.apply(this,arguments):undefined;try{fn.apply(this,arguments)}catch(e){console.error(name,e)}return r}};
const _dm=window.dailyMaint;window.dailyMaint=function(){migrate();return _dm.apply(this,arguments)};
['updateProfile','updateDaily','renderDashQ','save'].forEach(n=>wrap(n,mg));
wrap('nav',p=>{if(p==='dashboard')mg()});
wrap('loadSettings',()=>{const s=el('st-diff');if(s)s.value=A.data.settings.diff||'hard'});
const _bu=window.bootUI;window.bootUI=function(){migrate();const r=_bu.apply(this,arguments);mg();return r};   /* also covers reset + import */
document.addEventListener('DOMContentLoaded',()=>{
 ready=true;reviewDailyWork();mg();
 const s=el('st-diff');if(s)s.addEventListener('change',()=>{A.data.settings.diff=s.value;save();toast('Difficulty',DF[s.value].n+' — ×'+DF[s.value].x+' XP, ×'+DF[s.value].p+' penalties','blue');mg();if(el('page-levels')?.classList.contains('on'))renderLevels()});
});
/* QB checks overdue tasks only through the review above; keep the date-rollover re-render honest */
let lastDay=dk();
setInterval(()=>{const t=dk();if(t!==lastDay){lastDay=t;reviewDailyWork();dailyMaint();renderH();renderDashH();renderDashQ();updateDaily();updateProfile();if(el('page-levels')?.classList.contains('on'))renderLevels();}},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&A?.data){reviewDailyWork();mg()}});
window.__mg={dayScore,addD,E,sd,penOn};
})();
