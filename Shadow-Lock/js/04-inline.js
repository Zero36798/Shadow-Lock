
/* SHADOW: ASCENSION PROTOCOL — reliability pass v5 */
(function(){
  'use strict';
  const UNDO_KEY='shadow-ascension-protocol.undo.v1';
  const UNDO_FIELDS=['player','log','habitXP','study','quests','qp','xph','lvh','xplog','rpg','questBoard','ach','purchased','rewards'];
  let undoSnapshot=null;
  const byId=id=>document.getElementById(id);
  const cleanText=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));
  const dateKey=d=>{const x=new Date(d.getTime()-d.getTimezoneOffset()*60000);return x.toISOString().slice(0,10)};
  const stateBefore=()=>{const state={};for(const k of UNDO_FIELDS)state[k]=clone(A.data[k]);return state;};
  function readSnapshot(){
    try{
      let s=undoSnapshot;
      if(!s){const raw=localStorage.getItem(UNDO_KEY);if(!raw)return null;s=JSON.parse(raw);}
      if(!s||s.v!==1||!s.state||!Number.isFinite(s.time)||Date.now()-s.time>2*60*60*1000){localStorage.removeItem(UNDO_KEY);undoSnapshot=null;return null;}
      undoSnapshot=s;return s;
    }catch(_){return null;}
  }
  function clearUndo(){undoSnapshot=null;try{localStorage.removeItem(UNDO_KEY)}catch(_){}refreshUndoButton();}
  window.__apClearUndo=clearUndo;
  function refreshUndoButton(){
    const b=byId('ap-undo-open');if(!b)return;
    const s=readSnapshot();b.disabled=!s;b.textContent='↶ Undo';
    b.title=s?`Undo ${s.label} · recorded ${new Date(s.time).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})}. Available for two hours.`:'No recent progress action to undo.';
    b.setAttribute('aria-label',s?`Undo ${s.label}`:'Undo unavailable');
  }
  function captureUndo(label){
    if(!A?.data)return;
    const snap={v:1,time:Date.now(),label:String(label||'Progress change'),state:stateBefore()};
    undoSnapshot=snap;
    try{localStorage.setItem(UNDO_KEY,JSON.stringify(snap));}
    catch(err){console.warn('Undo snapshot could not be stored:',err);}
    refreshUndoButton();
  }
  function wrapBefore(name,labelFn,shouldCapture=()=>true){
    const original=window[name];if(typeof original!=='function'||original.__undoWrapped)return;
    const wrapped=function(...args){
      try{if(shouldCapture.apply(this,args))captureUndo(typeof labelFn==='function'?labelFn.apply(this,args):labelFn);}catch(err){console.warn('Undo snapshot skipped:',err)}
      return original.apply(this,args);
    };
    wrapped.__undoWrapped=true;wrapped.__original=original;window[name]=wrapped;
  }
  function rerenderCurrentPage(){
    try{bootUI();}catch(err){console.warn('Main UI refresh failed:',err)}
    try{if(window.RPG?.reload)window.RPG.reload();}catch(err){console.warn('RPG refresh failed:',err)}
    try{if(window.QB?.reload)window.QB.reload();}catch(err){console.warn('Quest Board refresh failed:',err)}
    try{applyFont();}catch(_){}
    try{renderLevels();}catch(_){}
    try{if(window.renderCommandCenter)window.renderCommandCenter();}catch(_){}
    try{if(window.renderUnifiedMissions)window.renderUnifiedMissions();}catch(_){}
    const current=document.querySelector('.page.on')?.id?.replace(/^page-/,'');
    try{if(current==='focus')window.FZ?.render?.();if(current==='board')window.QB?.render?.();if(current==='levels')renderLevels();if(current==='analytics')renderAnalytics();if(current==='quests')renderQuests();}catch(err){console.warn('Current page refresh failed:',err)}
    try{updateProfile();updateDaily();}catch(_){}
  }
  window.undoLastProgress=function(){
    const s=readSnapshot();if(!s){refreshUndoButton();toast('Nothing to undo','Complete a habit, log study, or change a mission first.','blue');return false;}
    if(Date.now()-s.time>2*60*60*1000){try{localStorage.removeItem(UNDO_KEY)}catch(_){}undoSnapshot=null;refreshUndoButton();toast('Undo expired','Progress actions are undoable for two hours.','gold');return false;}
    if(!window.confirm(`Undo “${s.label}”? This restores the progress data from immediately before that action.`))return false;
    try{
      UNDO_FIELDS.forEach(k=>{A.data[k]=clone(s.state[k]);});
      try{localStorage.removeItem(UNDO_KEY)}catch(_){}
      undoSnapshot=null;
      save();rerenderCurrentPage();save();refreshUndoButton();
      toast('Action undone',s.label+' was reversed.','green');
      return true;
    }catch(err){console.error('Undo failed:',err);toast('Undo failed','The previous state could not be restored. Export a backup before trying again.','red');return false;}
  };
  window.downloadWeeklyReview=function(){
    const report=buildWeeklyReport();
    const content=[`SHADOW: ASCENSION PROTOCOL — WEEKLY REVIEW`,`Period: ${report.start} to ${report.end}`,``, `Study hours: ${report.hours.toFixed(1)}`,`Habit completion: ${report.habitRate}%`,`Board missions completed: ${report.done}`,`Board missions failed: ${report.failed}`,`Net XP: ${report.netXp>0?'+':''}${report.netXp}`,``, `Study by subject:`,...Object.entries(report.subjects).map(([k,v])=>`- ${k}: ${v.toFixed(1)} h`),``,`Daily breakdown:`,...report.days.map(d=>`- ${d.date}: ${d.habitsDone}/${d.habitsTotal} habits (${d.rate}%), ${d.hours.toFixed(1)} study hours`)].join('\n');
    try{const blob=new Blob([content],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`shadow-weekly-review-${report.end}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);toast('Weekly review exported','Your last seven days were saved as a text report.','green');}catch(e){console.error(e);toast('Export failed','Unable to create the weekly report in this browser.','red');}
  };
  function buildWeeklyReport(){
    const end=dateKey(new Date()),endDate=new Date(end+'T12:00:00'),dates=[];
    for(let i=6;i>=0;i--){const d=new Date(endDate);d.setDate(d.getDate()-i);dates.push(dateKey(d));}
    const start=dates[0],habits=typeof activeH==='function'?activeH():[],study=(Array.isArray(A.data.study)?A.data.study:[]).filter(s=>s&&s.date>=start&&s.date<=end&&Number.isFinite(Number(s.hours))&&Number(s.hours)>0);
    const subjects={};SubjectHub.names().forEach(n=>subjects[n]=0);subjects.Other=0;
    study.forEach(s=>{const k=Object.prototype.hasOwnProperty.call(subjects,String(s.subject))?String(s.subject):'Other';subjects[k]+=Number(s.hours)||0;});
    const days=dates.map(date=>{const log=A.data.log?.[date]||{},habitsDone=habits.filter(h=>!!log[h.id]).length,habitsTotal=habits.length;return{date,habitsDone,habitsTotal,rate:habitsTotal?Math.round(habitsDone/habitsTotal*100):0,hours:study.filter(s=>s.date===date).reduce((n,s)=>n+(Number(s.hours)||0),0)};});
    const tasks=(()=>{try{return window.QB?.tasks?.()||A.data.questBoard?.tasks||[]}catch(_){return A.data.questBoard?.tasks||[]}})();
    const inRange=t=>Number(t?.closed)>0&&dateKey(new Date(Number(t.closed)))>=start&&dateKey(new Date(Number(t.closed)))<=end;
    const xp=(Array.isArray(A.data.xplog)?A.data.xplog:[]).filter(x=>x&&x.date>=start&&x.date<=end).reduce((n,x)=>n+(Number(x.amount)||0),0);
    const totalSlots=days.reduce((n,d)=>n+d.habitsTotal,0),doneSlots=days.reduce((n,d)=>n+d.habitsDone,0);
    return{start,end,days,hours:study.reduce((n,s)=>n+(Number(s.hours)||0),0),subjects,done:tasks.filter(t=>t.status==='done'&&inRange(t)).length,failed:tasks.filter(t=>t.status==='failed'&&inRange(t)).length,netXp:Math.round(xp),habitRate:totalSlots?Math.round(doneSlots/totalSlots*100):0};
  }
  window.renderWeeklyReview=function(){
    const analytics=byId('page-analytics');if(!analytics||!A?.data)return;
    let host=byId('ap-weekly-review');
    if(!host){host=document.createElement('section');host.id='ap-weekly-review';host.className='ap-weekly-review ccard';const hm=analytics.querySelector('.hmout');if(hm)hm.insertAdjacentElement('afterend',host);else analytics.appendChild(host);}
    const r=buildWeeklyReport(),dayRows=r.days.map(d=>`<div class="ap-week-day"><div class="ap-week-day-label"><b>${cleanText(new Date(d.date+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'}))}</b><small>${cleanText(d.date.slice(5))}</small></div><div class="ap-week-bar"><i style="width:${d.rate}%"></i></div><b class="ap-week-rate">${d.habitsTotal?d.rate+'%':'—'}</b><span class="ap-week-hours">${d.hours.toFixed(1)}h</span></div>`).join('');
    const subjects=Object.entries(r.subjects).filter(([k,v])=>v>0).sort((a,b)=>b[1]-a[1]);
    host.innerHTML=`<div class="ap-week-head"><div><div class="ap-eyebrow">LAST SEVEN DAYS</div><h3>WEEKLY REVIEW</h3><p>${cleanText(r.start)} — ${cleanText(r.end)} · factual summary, no arbitrary score</p></div><button class="ap-text-btn" data-on-click="downloadWeeklyReview()">Export report ↗</button></div><div class="ap-week-kpis"><div><small>STUDY HOURS</small><b>${r.hours.toFixed(1)}h</b></div><div><small>HABIT COMPLETION</small><b>${r.habitRate}%</b></div><div><small>MISSIONS CLOSED</small><b>${r.done}<span> done</span></b></div><div><small>NET XP</small><b class="${r.netXp<0?'ap-negative':'ap-positive'}">${r.netXp>0?'+':''}${r.netXp}</b></div></div><div class="ap-week-columns"><div><div class="ap-week-subtitle">DAILY ACTIVITY</div>${dayRows}</div><div><div class="ap-week-subtitle">STUDY DISTRIBUTION</div>${subjects.length?subjects.map(([name,h])=>`<div class="ap-week-subject"><div><span>${cleanText(name)}</span><b>${h.toFixed(1)}h</b></div><div class="ap-week-bar"><i style="width:${r.hours?Math.max(0,Math.min(100,h/r.hours*100)):0}%"></i></div></div>`).join(''):'<p class="ap-week-empty">No study sessions logged in this period.</p>'}<div class="ap-week-mission-summary"><span>Completed missions</span><b>${r.done}</b><span>Failed missions</span><b>${r.failed}</b></div></div></div>`;
  };
  function installStyles(){
    if(byId('ap-reliability-style'))return;
    const st=document.createElement('style');st.id='ap-reliability-style';st.textContent=`
      .ap-undo-open:disabled{opacity:.42;cursor:not-allowed;filter:saturate(.45)}
      .ap-undo-open:not(:disabled):hover{border-color:var(--blue);color:var(--t1)}
      .ap-weekly-review{margin:14px 0;padding:16px;min-width:0}
      .ap-week-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:15px}
      .ap-week-head h3{font:600 calc(16px * var(--font-scale, 1)) var(--fm);letter-spacing:1.2px;color:var(--t1);margin:5px 0}
      .ap-week-head p{font-size:calc(11px * var(--font-scale, 1));color:var(--t2);margin:0;line-height:1.5}
      .ap-week-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:17px}
      .ap-week-kpis>div{min-width:0;padding:12px;border:1px solid var(--b1);background:var(--bg2);border-radius:10px}
      .ap-week-kpis small{display:block;font:600 calc(9px * var(--font-scale, 1)) var(--fm);letter-spacing:.7px;color:var(--t2)}
      .ap-week-kpis b{display:block;margin-top:6px;font:600 calc(23px * var(--font-scale, 1)) var(--fm);color:var(--t1);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
      .ap-week-kpis b span{font:calc(10px * var(--font-scale, 1)) var(--fs);color:var(--t2)}
      .ap-week-columns{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,.9fr);gap:20px}
      .ap-week-subtitle{font:600 calc(10px * var(--font-scale, 1)) var(--fm);letter-spacing:1.1px;color:var(--t1);margin-bottom:8px}
      .ap-week-day{display:grid;grid-template-columns:42px minmax(0,1fr) 38px 33px;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid var(--b1)}
      .ap-week-day:last-child{border-bottom:0}
      .ap-week-day-label b,.ap-week-day-label small{display:block}
      .ap-week-day-label b{font-size:calc(11px * var(--font-scale, 1));color:var(--t1)}.ap-week-day-label small{font:calc(9px * var(--font-scale, 1)) var(--fm);color:var(--t3);margin-top:2px}
      .ap-week-bar{height:6px;border-radius:8px;overflow:hidden;background:var(--b1);min-width:0}
      .ap-week-bar i{display:block;height:100%;max-width:100%;background:linear-gradient(90deg,var(--blue),var(--purple));border-radius:8px}
      .ap-week-rate,.ap-week-hours{font:calc(10px * var(--font-scale, 1)) var(--fm);text-align:right;color:var(--t2);white-space:nowrap}
      .ap-week-hours{color:var(--t1)}
      .ap-week-subject{margin:12px 0}
      .ap-week-subject>div:first-child{display:flex;justify-content:space-between;gap:10px;margin-bottom:6px;font-size:calc(11px * var(--font-scale, 1));color:var(--t2)}
      .ap-week-subject b{font:600 calc(10px * var(--font-scale, 1)) var(--fm);color:var(--t1)}
      .ap-week-empty{padding:18px 12px;border:1px dashed var(--b1);border-radius:9px;text-align:center;color:var(--t2);font-size:calc(11px * var(--font-scale, 1));line-height:1.5}
      .ap-week-mission-summary{display:grid;grid-template-columns:1fr auto;gap:9px 14px;padding-top:13px;margin-top:13px;border-top:1px solid var(--b1);font-size:calc(11px * var(--font-scale, 1));color:var(--t2)}
      .ap-week-mission-summary b{font:600 calc(11px * var(--font-scale, 1)) var(--fm);color:var(--t1);text-align:right}
      @media(max-width:950px){.ap-week-columns{grid-template-columns:minmax(0,1fr)}.ap-week-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}}
      @media(max-width:520px){.ap-weekly-review{padding:12px}.ap-week-day{grid-template-columns:37px minmax(0,1fr) 32px 30px;gap:6px}.ap-week-kpis b{font-size:calc(20px * var(--font-scale, 1))}.ap-week-head .ap-text-btn{width:100%}.ap-undo-open{font-size:0!important;min-width:34px;padding:8px!important}.ap-undo-open::before{content:'↶';font-size:calc(16px * var(--font-scale, 1))}}
    `;document.head.appendChild(st);
  }
  function installUndoButton(){
    const top=document.querySelector('.topbar .tr');if(!top||byId('ap-undo-open'))return;
    const b=document.createElement('button');b.id='ap-undo-open';b.className='tbb ap-undo-open';b.type='button';b.textContent='↶ Undo';b.onclick=window.undoLastProgress;b.title='Undo the most recent progression action';top.insertBefore(b,top.firstChild);refreshUndoButton();
  }
  function actionLabelFromNode(node,rootId){
    if(!node||!rootId)return'';
    try{if(node.getRootNode()?.host?.id!==rootId)return'';}catch(_){return'';}
    const a=node.dataset?.a||'';
    if(rootId==='qb-host'){
      const map={done:'Quest completed',fail:'Quest failed',reopen:'Quest reopened',del:'Mission deleted',reset:'Quest Board reset'};
      if(map[a])return map[a];if(node.id==='create')return'Quest created or edited';
    }
    if(rootId==='rpg-host'){
      const map={step:'Attribute adjusted',cust:'Attribute adjusted',log:'Attribute improvement logged',rst:'RPG attributes reset'};
      if(map[a])return map[a];
    }
    return'';
  }
  function init(){
    if(!A?.data)return;
    installStyles();installUndoButton();
    wrapBefore('toggleHabit',args=>{const h=A.data.habits.find(x=>x.id===args),was=!!(A.data.log?.[typeof dk==='function'?dk():dateKey(new Date())]?.[args]);return h?`${was?'Habit unchecked':'Habit completed'}: ${h.name}`:'Habit progress changed';});
    wrapBefore('addStudy','Study session added',()=>{const h=Number.parseFloat(byId('sl-hrs')?.value);return !!byId('sl-top')?.value.trim()&&Number.isFinite(h)&&h>0&&h<=24;});
    wrapBefore('quickLog','Study session added',()=>{const h=Number.parseFloat(byId('qs-hrs')?.value);return !!byId('qs-top')?.value.trim()&&Number.isFinite(h)&&h>0&&h<=24;});
    wrapBefore('completeCustomQuest',args=>{const q=A.data.quests?.find(x=>x.id===args);return q?`System quest completed: ${q.title}`:'System quest completed';},args=>{const q=A.data.quests?.find(x=>x.id===args);const p=A.data.qp?.[args];return !!q&&!!q.custom&&q.active&&!(p&&p.count>=q.target);});
    wrapBefore('buyReward',args=>{const r=A.data.rewards?.find(x=>x.id===args);return r?`Reward claimed: ${r.name}`:'Reward claimed';},args=>{const r=A.data.rewards?.find(x=>x.id===args);return !!r&&Number(A.data.player.xp)>=Number(r.cost);});
    wrapBefore('delStudy',args=>{const s=A.data.study?.find(x=>x.id===args);return s?`Study session deleted: ${s.topic}`:'Study session deleted';},args=>!!A.data.study?.some(x=>x.id===args));
    if(window.QB?.quickComplete&&!window.QB.quickComplete.__undoWrapped){const old=window.QB.quickComplete;window.QB.quickComplete=function(id){const t=window.QB.tasks().find(x=>String(x.id)===String(id)&&x.status==='active');if(t)captureUndo('Quest completed: '+t.name);return old.call(this,id)};window.QB.quickComplete.__undoWrapped=true;}
    // Shadow-DOM actions are visible through composedPath during the capture phase.
    document.addEventListener('click',e=>{
      const path=typeof e.composedPath==='function'?e.composedPath():[e.target];
      for(const n of path){if(!n||!n.dataset)continue;const q=actionLabelFromNode(n,'qb-host');if(q){captureUndo(q);return;}const r=actionLabelFromNode(n,'rpg-host');if(r){captureUndo(r);return;}}
    },true);
    document.addEventListener('keydown',e=>{
      const target=e.target,typing=target&&(/INPUT|TEXTAREA|SELECT/.test(target.tagName)||target.isContentEditable);
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!typing&&!e.altKey){if(readSnapshot()){e.preventDefault();window.undoLastProgress();}}
    });
    if(typeof window.resetAll==='function'&&!window.resetAll.__undoResetWrapped){const oldReset=window.resetAll;const resetWrapped=function(){const before=A.data;const result=oldReset.apply(this,arguments);if(A.data!==before&&A.data?.player?.lv===1&&A.data?.player?.txp===0&&!(A.data?.questBoard?.tasks||[]).length)clearUndo();return result;};resetWrapped.__undoResetWrapped=true;window.resetAll=resetWrapped;}
    const renderAnalyticsBase=window.renderAnalytics;
    if(typeof renderAnalyticsBase==='function'&&!renderAnalyticsBase.__weeklyWrapped){
      const wrapped=function(){const result=renderAnalyticsBase.apply(this,arguments);try{window.renderWeeklyReview();}catch(e){console.warn('Weekly review render failed:',e)}return result;};wrapped.__weeklyWrapped=true;window.renderAnalytics=wrapped;
    }
    // Fix an omitted class selector in the dashboard's mission-row CSS.
    const style=document.getElementById('ap-enhancement-styles');
    if(style&&style.textContent.includes('}ap-mission-row{'))style.textContent=style.textContent.replace('}ap-mission-row{','}.ap-mission-row{');
    refreshUndoButton();
  }
  document.addEventListener('DOMContentLoaded',init,{once:true});
  if(document.readyState==='interactive'||document.readyState==='complete')setTimeout(init,0);
})();

