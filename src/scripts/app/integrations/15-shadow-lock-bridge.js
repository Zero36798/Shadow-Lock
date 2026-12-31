/* ===== Focus page controller (v3) — the Shadow side of Focus Lock =====
   The timer lives in the extension (chrome.storage + background worker), so the toolbar popup, the stopwatch on every
   website and this page are one clock. This file:
     • paints the Focus page from ONE snapshot (storage.js: loadSnapshot / snapshotStats) — same numbers as the popup
     • turns every saved session into a Study Log entry exactly once (by session id), with the right subject + XP
     • runs the floating pill when Shadow itself is the open page                                                   */
(function(){
'use strict';
const KEY='ss_focus_v3',BKEY='shadowBridge',$=id=>document.getElementById(id),now=()=>Date.now();
const EXT=!!(window.chrome&&chrome.runtime&&chrome.runtime.id&&chrome.storage);
const DEF={top:'',pill:true,pos:null,compact:false,sub:'',plan:null,mode:'focus',fMin:25,sMin:5,lMin:15,auto:false,snd:true,cycleLen:3,handoff:true,presets:[]};
let S=(()=>{try{return Object.assign({},DEF,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){return Object.assign({},DEF)}})();
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
let snap=null,ready=false,pill=null,marking=false,topicHint=null,lastKey='',beatN=0,range='day';

const two=n=>String(n).padStart(2,'0');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function clock(ms,short){const s=Math.floor(Math.max(0,ms)/1000),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return(short&&!h)?two(m)+':'+two(x):two(h)+':'+two(m)+':'+two(x)}
function hm(ms){const m=Math.floor(Math.max(0,ms)/60000);if(m<60)return m+'m';const a=Math.floor(m/60),b=m%60;return a+'h'+(b?' '+b+'m':'')}
const hmH=h=>hm(h*3600000);
const op=(name,...args)=>EXT?chrome.runtime.sendMessage({type:'fl-op',name,args}).then(r=>{if(!r)throw new Error('no-response');if(r.error)throw new Error(r.error);return r.result}):Promise.reject(new Error('not-in-extension'));
const T=()=>snap?snap.timer:null,running=()=>!!(T()&&T().running);
/* elapsed on the stopwatch = earlier saved runs of this session + the current run (same rule as the extension) */
function elapsed(){const t=T();if(!t)return 0;return(t.sessionMs||0)+(t.running&&t.startedAt?Math.max(0,settleTimer(t,now()).end-t.startedAt):0)}
const stats=()=>snap?snapshotStats(snap):{todayMs:0,goalMs:4*3600000,pct:0,streak:0,last7:[],weekMs:0};
const subjName=()=>{const t=T();const s=t&&SubjectHub.byId(t.subjectId);return s?s.name:(S.sub&&SubjectHub.has(S.sub)?S.sub:SubjectHub.names()[0])};

function chime(){try{const C=window.AudioContext||window.webkitAudioContext,a=new C();[660,880].forEach((f,i)=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=f;o.connect(g);g.connect(a.destination);const t=a.currentTime+i*.16;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.15,t+.02);g.gain.exponentialRampToValueAtTime(.0001,t+.3);o.start(t);o.stop(t+.32)});setTimeout(()=>a.close(),900)}catch(e){}}
function fail(e){const m=String((e&&e.message)||e);window.toast?.('Timer unavailable',m==='not-in-extension'?'Open Shadow from the Shadow Lock extension to use the timer.':m,'blue')}

/* ---------- actions (everything goes through the extension, so every screen sees it at once) ---------- */
async function subjectId(){const n=S.sub&&SubjectHub.has(S.sub)?S.sub:subjName();const s=await SubjectHub.add(n);return s&&s.id}
/* actions read the timer straight from storage, never from a cached copy that may be a frame behind */
async function fresh(){if(!EXT||!snap)return;try{const g=await chrome.storage.local.get('timer');snap.timer=Object.assign({},DEFAULT_TIMER,g.timer||{})}catch(e){}}
async function toggle(){
  await fresh();
  try{
    if(running()){topicHint={t:now(),v:topicNow()};await op('pauseTimer')}
    else if(elapsed()>0)await op('startTimer',await subjectId());           /* resume a paused block unchanged */
    else{
      const mode=S.mode||'focus',min=modeMin(mode),tk=planTask();
      await op('startTimer',await subjectId(),{mode,targetMs:min?min*60000:null,taskId:(mode==='focus'||mode==='free')&&tk?tk.id:null,taskTitle:tk?tk.title:null})
    }
  }catch(e){fail(e)}
}
/* ---------- plans, modes and block lengths ---------- */
const clampMin=(v,d)=>{v=Math.round(Number(v));return v>=1&&v<=180?v:d};
const cyc=()=>{const c=Math.round(Number(S.cycleLen));return c>=2&&c<=12?c:3};
const modeMin=m=>m==='short'?clampMin(S.sMin,5):m==='long'?clampMin(S.lMin,15):m==='free'?0:clampMin(S.fMin,25);
const MODE_LABEL={focus:'Focus',short:'Short break',long:'Long break',free:'Free timer'};
const isBrk=m=>m==='short'||m==='long';
function allPlans(){try{return(A.data.nx&&Array.isArray(A.data.nx.tasks)?A.data.nx.tasks:[]).filter(t=>t&&t.id)}catch(e){return[]}}
function planById(id){return id?allPlans().find(t=>t.id===id)||null:null}
function planTask(){const t=planById(S.plan);return t&&t.status!=='Done'&&t.status!=='Skipped'?t:null}
function setPlan(id){
  setTimeout(mirrorPrefs,0);
  const t=planById(id);S.plan=t?t.id:null;
  if(t){S.top=t.title;const ti=$('fz-top');if(ti)ti.value=t.title;if(t.subject&&SubjectHub.has(t.subject)){S.sub=t.subject}}
  persist();renderPlan();renderSubjects();lastKey='';paint(true)
}
async function startPlan(id){
  await fresh();
  if(running()||elapsed()>0){setPlan(id);window.toast?.('A timer is already open','Finish or save it first, then start this plan.','blue');window.nav('focus');return}
  S.mode='focus';setPlan(id);window.nav('focus');await toggle()
}
function setMode(m){if(!MODE_LABEL[m])return;if(running()||elapsed()>0)return;S.mode=m;persist();mirrorPrefs();lastKey='';renderModes();paint(true)}
function info(){
  const t=snap&&snap.timer;if(!t)return null;
  const busy=!!(t.running||t.sessionMs>0);
  return{t,cycle:t.cycle||0,run:!!t.running,busy,el:elapsed(),mode:busy?t.mode:(S.mode||'focus'),prefs:{mode:S.mode||'focus',fMin:clampMin(S.fMin,25),sMin:clampMin(S.sMin,5),lMin:clampMin(S.lMin,15),cycleLen:cyc(),handoff:S.handoff!==false},plan:planById(busy?t.taskId:S.plan),info:blockInfo(t)}
}
function setLen(k,v){if(k==='cycleLen'){const c=Math.round(Number(v));S.cycleLen=c>=2&&c<=12?c:3}else S[k]=clampMin(v,{fMin:25,sMin:5,lMin:15}[k]);persist();mirrorPrefs();renderModes();lastKey='';paint(true)}
async function choose(a){
  await fresh();const t=snap&&snap.timer;if(!t)return;
  try{
    if(a==='break'){const kind=(t.cycle+1)>=cyc()?'long':'short';await op('beginBlock',{mode:kind,targetMs:modeMin(kind)*60000,expectSeg:t.segmentStart})}
    else if(a==='break-short'||a==='break-long'){const kind=a.slice(6);await op('beginBlock',{mode:kind,targetMs:modeMin(kind)*60000,expectSeg:t.segmentStart})}
    else if(a==='more')await op('extendTimer',0);
    else if(a==='ext5')await op('extendTimer',5*60000);
    else if(a==='focus')await op('beginBlock',{mode:'focus',targetMs:modeMin('focus')*60000,expectSeg:t.segmentStart});
    else if(a==='finish')await stop()
  }catch(e){fail(e)}
}
async function pickSubject(name){
  S.sub=name;persist();
  if(running())return;
  try{const s=await SubjectHub.add(name);if(s)await op('setTimerSubject',s.id)}catch(e){fail(e)}
}
async function addSubjectPrompt(){
  const box=$('fz-newsub');if(!box)return;const name=box.value.trim();if(!name)return;
  try{const s=await SubjectHub.add(name);box.value='';if(s){S.sub=s.name;persist();if(!running())await op('setTimerSubject',s.id)}renderSubjects()}catch(e){fail(e)}
}
async function removeSubject(id){
  const s=SubjectHub.byId(id);if(!s)return;
  if(!confirm('Remove subject “'+s.name+'”? Past study entries keep their name and hours.'))return;
  try{await SubjectHub.remove(id)}catch(e){fail(e)}
}
function topicNow(){return(($('fz-top')&&$('fz-top').value)||S.top||'').trim()}
async function discard(){
  await fresh();
  if(!elapsed()&&!running())return;if(!confirm('Discard this session without saving?'))return;
  try{await op('discardTimer');window.toast?.('Discarded','The session was not saved.','blue')}catch(e){fail(e)}
}
async function stop(){
  await fresh();
  const ms=elapsed();if(!ms)return;
  const wasBreak=isBrk(snap.timer.mode),hadPlan=!!snap.timer.taskId;
  try{
    if(wasBreak){await op('stopTimer');return}
    if(ms<30000){window.toast?.('Too short','Sessions under 30 seconds are not saved.','blue');await op('discardTimer');return}
    topicHint={t:now(),v:topicNow()};await op('stopTimer')
  }catch(e){return fail(e)}
  if(hadPlan||S.plan){S.plan=null;setTimeout(mirrorPrefs,0)}
  if($('fz-top')){$('fz-top').value='';S.top=''}
  persist();renderPlan()
}
async function setTarget(m){try{await op('setTimerTarget',m?m*60000:null)}catch(e){fail(e)}}
async function lockNow(){try{await op('lockNow');window.toast?.('Lock Mode on','Everything outside your allowlist is now blocked.','green')}catch(e){fail(e)}}

/* ---------- session -> Study Log (each extension session is imported exactly once, by id) ---------- */
const dayKey=ms=>dk(new Date(ms));
function importSessions(){
  if(!EXT||!ready)return Promise.resolve(0);
  const run=async()=>{
    const got=await chrome.storage.local.get([BKEY,'sessions','subjects','lockLog','state']);
    let br=got[BKEY];
    if(!br||typeof br!=='object'||!Number.isFinite(br.since)){br={since:now(),ids:[]};await chrome.storage.local.set({[BKEY]:br});return null}
    const seen=new Set(br.ids||[]),subs=Array.isArray(got.subjects)?got.subjects:[];
    const fresh=(Array.isArray(got.sessions)?got.sessions:[]).filter(s=>s&&s.id&&!seen.has(s.id)&&+s.end>=br.since).sort((a,b)=>a.end-b.end);
    if(!fresh.length)return null;
    let total=0,xp=0,n=0,lastSub='';
    for(const s of fresh){
      seen.add(s.id);if(!(s.ms>=30000))continue;
      const reg=subs.find(x=>x.id===s.subjectId);
      const sub=reg?reg.name:(S.sub&&SubjectHub.has(S.sub)?S.sub:SubjectHub.names()[0]||'Focus');
      const hint=topicHint&&Math.abs(s.end-topicHint.t)<20000?topicHint.v:'';
      const tk=s.taskId?planById(s.taskId):null;
      const top=hint||(tk&&tk.title)||'Focus session',start=s.start,end=s.end,ms=s.ms,parts=[];
      if(dayKey(start)!==dayKey(end)){const mid=new Date(start);mid.setHours(24,0,0,0);const first=Math.min(ms,mid.getTime()-start);parts.push([dayKey(start),first]);if(ms-first>0)parts.push([dayKey(end),ms-first])}
      else parts.push([dayKey(end),ms]);
      const L=!!(window.ShadowGame&&ShadowGame.wasLocked(got.lockLog||[],s.start,s.end,!!(got.state&&got.state.enabled)));
      parts.forEach(([date,pm],i)=>{
        const hrs=Math.round(pm/36000)/100;if(hrs<=0)return;total+=hrs;
        const e={id:uid(),date,subject:sub,topic:top,hours:hrs,from:start,to:end,src:'focus',extSid:s.id+(parts.length>1?':'+i:'')};
        if(L)e.locked=true;
        if(tk){e.taskId=tk.id;if(tk.status==='Planned'){tk.status='In progress';tk.updatedAt=Date.now()}}
        A.data.study.push(e);A.data.player.sh+=hrs;
        e.xp=earnXP(Math.round(hrs*25*(L?1.5:1)),'Focus \u00b7 '+sub+(L?' \u00b7 locked-in +50%':''));xp+=e.xp||0;
        if(L){ShadowGame.unlock('lk3');if(s.ms>=3600000)ShadowGame.unlock('lk4')}
      });
      n++;lastSub=sub
    }
    br.ids=[...seen].slice(-3000);await chrome.storage.local.set({[BKEY]:br});
    if(!n)return null;
    save();try{renderStudy();updateDaily();updateQP()}catch(e){}
    try{document.dispatchEvent(new Event('shadow:journey-refresh'))}catch(e){}
    if(todayS()>=targetH())window.toast?.('Target reached!',hmH(todayS())+' focused today','green');
    else if(n===1)window.toast?.('Session saved','+'+xp+' XP \u00b7 '+hmH(total)+' '+lastSub,'blue');
    else window.toast?.(n+' focus sessions saved','+'+xp+' XP \u00b7 '+hmH(total)+' total','blue');
    return n
  };
  const p=navigator.locks?navigator.locks.request('shadow-import',run):run();
  return p.catch(e=>{console.warn('[shadow-lock] import failed',e);return 0})
}
const targetH=()=>Math.max(.25,Number(A.data.settings?.target)||2);

/* ---------- painting ---------- */
const RING=2*Math.PI*104;
function put(id,v){const e=$(id);if(e&&e.textContent!==v)e.textContent=v}
function paint(force){
  if(!snap)return;
  const t=snap.timer,ms=elapsed(),run=!!t.running,tgt=t.targetMs||0,hit=!!t.targetHit,tm=tgt?Math.round(tgt/60000):0;
  if(run&&tgt&&!hit&&ms>=tgt&&!marking){marking=true;op('markTargetHit').catch(()=>{}).finally(()=>{marking=false})}
  const act=(run||ms>0)?t.mode:(S.mode||'focus'),brk=isBrk(act),idle=!run&&!ms;
  const big=!tgt?clock(ms):idle?clock(tgt):ms<tgt?clock(tgt-ms):'+'+clock(ms-tgt),sm=clock(ms,true),key=big+run+hit+tgt+(ready?1:0)+act+(S.plan||'')+S.fMin+S.sMin+S.lMin;
  if(!force&&key===lastKey)return;lastKey=key;
  put('fz-clock',big);put('fz-pt',sm);put('fz-dclock',sm);
  const st=$('fz-state');if(st){st.textContent=hit&&run?(brk?'BREAK OVER':'BLOCK DONE'):run?(brk?'ON BREAK':act==='free'?'TIMING':'FOCUSING'):ms?'PAUSED':'READY';st.className='fz-chip-state'+(hit?' hit':run?' run':'')}
  const hero=$('fz-hero');if(hero){hero.classList.toggle('run',run);hero.classList.toggle('hit',hit&&run)}
  const ring=$('fz-ringfg');if(ring){const p=tgt?Math.min(1,ms/tgt):(ms%3600000)/3600000;ring.style.strokeDashoffset=(RING*(1-p)).toFixed(1)}
  const lbl=MODE_LABEL[act]||'Focus';
  put('fz-tmeta',tgt?(ms>=tgt?lbl+' \u00b7 '+tm+' min complete'+(run?' \u00b7 no rush':''):lbl+' \u00b7 '+clock(tgt-ms,true)+' left of '+tm+' min'):(idle&&brk?lbl+' \u00b7 '+modeMin(act)+' min':lbl+' \u00b7 no limit'));
  const goLbl=brk?'Start break':act==='free'?'Start timer':'Start focus';
  const go=$('fz-go');if(go)go.innerHTML=run?'<i>\u275a\u275a</i> Pause':ms?'<i>\u25b6</i> Resume':'<i>\u25b6</i> '+goLbl;
  const dg=$('fz-dgo');if(dg)dg.textContent=run?'Pause':ms?'Resume':goLbl;
  const stb=$('fz-stop');if(stb)stb.innerHTML=brk?'End break':'Stop &amp; save';
  renderChoice(t,run,hit,act);renderModes();
  const gp=$('fz-pgo');if(gp)gp.textContent=run?'\u275a\u275a':'\u25b6';
  const sp=$('fz-stop');if(sp)sp.disabled=!ms;const dp=$('fz-drop');if(dp)dp.disabled=!ms;
  const nb=$('nb-fz');if(nb){nb.style.display=run?'':'none';nb.textContent=run?sm:''}
  if(pill)pill.firstElementChild.classList.toggle('run',run);
  document.querySelectorAll('#fz-chips .fz-chip').forEach(b=>b.classList.toggle('on',+b.dataset.m===tm));
  paintToday()
}
function paintToday(){
  if(!snap||!ready)return;
  const s=stats(),goal=s.goalMs,p=Math.min(1,s.todayMs/goal);
  put('fz-dtoday',hm(s.todayMs));put('fz-dgoal',hm(goal));
  const db=$('fz-dbar');if(db)db.style.width=(p*100)+'%';
  put('fz-t-day',hm(s.todayMs));put('fz-t-week',hm(s.weekMs));put('fz-t-goal',hm(goal));
  {const tk=flTodayKey(),tt=snap.timer;let bm=(snap.breaks&&snap.breaks[tk])||0;if(tt.running&&isBrk(tt.mode)&&tt.startedAt)bm+=Math.max(0,now()-tt.startedAt);put('fz-t-break',hm(bm))}
  const r=$('fz-rfg');if(r)r.style.strokeDashoffset=(213.63*(1-p)).toFixed(2);
  const rg=$('fz-goalring');if(rg)rg.classList.toggle('done',p>=1);
  put('fz-rpct',Math.round(p*100)+'%');
  put('fz-streak',s.streak?'\uD83D\uDD25 '+s.streak+'-day streak':'No streak yet');
  const mv=motivation(s,running());const lf=$('fz-left');if(lf){lf.dataset.tone=mv.tone;put('fz-left',mv.icon+'  '+mv.text)}
  const hh=hunterInfo(snap);if(hh){put('fz-lvl-t','LV '+hh.lv+' \u00b7 RANK '+hh.rank);put('fz-lvl-n',(hh.need-hh.xp)+' XP to Level '+(hh.lv+1));const lf2=$('fz-lvl-f');if(lf2)lf2.style.width=hh.pct.toFixed(1)+'%'}
  const hr0=new Date().getHours(),gr=hr0<5?'Burning the midnight oil':hr0<12?'Good morning':hr0<18?'Good afternoon':'Good evening',nm=(snap.digest&&snap.digest.name)||'Hunter';
  put('fz-greet',gr+', '+nm+(s.streak>1?' \u00b7 '+s.streak+'-day streak':''));
  const hr=$('fz-hero');if(hr)hr.classList.toggle('near',p>=.75&&p<1)
}
function renderSubjects(){
  const box=$('fz-subs');if(!box||!snap)return;
  const cur=subjName(),run=running();
  box.innerHTML=SubjectHub.list().map(s=>`<button type="button" class="fz-sub${s.name===cur?' on':''}" data-name="${esc(s.name)}" ${run&&s.name!==cur?'disabled':''} style="--c:${esc(s.color)}"><i></i>${esc(s.name)}</button>`).join('');
  const mg=$('fz-manage');if(mg)mg.innerHTML=SubjectHub.list().map(s=>`<span class="fz-mchip" style="--c:${esc(s.color)}"><i></i>${esc(s.name)}<button type="button" data-rm="${esc(s.id)}" title="Remove subject" aria-label="Remove ${esc(s.name)}">\u00d7</button></span>`).join('')
}
function renderWeek(){
  const box=$('fz-week');if(!box||!snap)return;
  const s=stats(),max=Math.max(s.goalMs,...s.last7.map(d=>d.ms),1);
  const names=['Su','Mo','Tu','We','Th','Fr','Sa'];
  box.innerHTML=s.last7.map((d,i)=>{const dt=new Date(d.date+'T12:00:00'),h=Math.max(d.ms?4:0,Math.round(d.ms/max*100)),today=i===6,hit=d.ms>=s.goalMs;
    return `<div class="fz-day${today?' today':''}${hit?' hit':''}" title="${esc(d.date)} \u00b7 ${hm(d.ms)}"><span class="v">${d.ms?hm(d.ms):''}</span><div class="bar"><i style="height:${h}%"></i></div><span class="n">${names[dt.getDay()]}</span></div>`}).join('');
  const goalLine=$('fz-goalline');if(goalLine)goalLine.style.bottom=Math.min(100,s.goalMs/max*100)+'%'
}
function renderSplit(){
  const sp=$('fz-split');if(!sp||!ready)return;
  const st=(A.data.study||[]).filter(e=>e&&e.date&&Number.isFinite(+e.hours)),t=dk(),mo=t.slice(0,7);
  const d=new Date(),w0=dk(new Date(d.getFullYear(),d.getMonth(),d.getDate()-((d.getDay()+6)%7)));
  const inR={day:e=>e.date===t,week:e=>e.date>=w0&&e.date<=t,month:e=>e.date.slice(0,7)===mo};
  const by={};st.filter(inR[range]).forEach(e=>by[e.subject||'Other']=(by[e.subject||'Other']||0)+ +e.hours);
  const live=snap?segmentLiveMs(snap.timer)/3600000:0;if(live&&running())by[subjName()]=(by[subjName()]||0)+live;
  const rows=Object.entries(by).sort((a,b)=>b[1]-a[1]),tot=rows.reduce((a,x)=>a+x[1],0);
  put('fz-rt',range==='day'?'Today by subject':range==='week'?'This week by subject':'This month by subject');
  sp.innerHTML=rows.length?rows.map(([n,h])=>`<div class="fz-sp"><span><i style="background:${esc(SubjectHub.color(n))}"></i>${esc(n)}</span><div class="fz-bar"><i style="width:${(h/tot*100).toFixed(1)}%;background:${esc(SubjectHub.color(n))}"></i></div><span>${hmH(h)}</span></div>`).join(''):'<div class="fz-empty">No focus in this range yet \u2014 start the timer.</div>';
  const month=st.filter(inR.month).reduce((a,e)=>a+ +e.hours,0);put('fz-t-month',hmH(month))
}
function renderSessions(){
  const se=$('fz-sess');if(!se||!ready)return;
  const list=(A.data.study||[]).filter(e=>e&&e.src==='focus').sort((a,b)=>(b.to||0)-(a.to||0)).slice(0,8),hh=ms=>{const x=new Date(ms);return two(x.getHours())+':'+two(x.getMinutes())};
  se.innerHTML=list.length?list.map(e=>`<div class="fz-row"><span class="dot" style="background:${esc(SubjectHub.color(e.subject))}"></span><div class="m"><b>${esc(e.topic||'Focus session')}</b><small>${esc(e.subject)} \u00b7 ${esc(e.date.slice(5))}${e.from&&e.to?' \u00b7 '+hh(e.from)+'\u2013'+hh(e.to):''}</small></div>${e.locked?'<span class="tag">\uD83D\uDD12 +50%</span>':''}<span class="d">${hmH(+e.hours)}</span></div>`).join(''):'<div class="fz-empty">Sessions you save from the stopwatch appear here, with the subject and XP.</div>'
}
function renderLock(){
  if(!snap)return;
  const st=snap.state,on=!!st.enabled,sx=snap.stats;
  const pill=$('fl-state');if(pill){pill.textContent=on?'LOCKED':'OPEN';pill.className='fz-chip-state'+(on?' run':'')}
  put('fl-blocks',String(sx.count||0));put('fl-saved',hm((sx.minutesSaved||0)*60000));put('fl-sites',String(st.allowlist.length)+(st.pendingAdds.length?' +'+st.pendingAdds.length:''));
  put('fl-note',on?'Every site outside your allowlist is blocked. Focus finished now earns +50% XP.':st.allowlist.length?'Lock is off. Turn it on to block everything outside your allowlist \u2014 and earn +50% XP on focus.':'Add the sites you still need (docs, school portal\u2026) in Blocking, then lock.');
  const b=$('fl-lock');if(b){b.disabled=on||!st.allowlist.length;b.textContent=on?'\uD83D\uDD12 Lock is on':'Lock now'}
  const hero=$('fz-lockbadge');if(hero){hero.hidden=!on}
  const pt=$('fz-pilltoggle');if(pt)pt.checked=snap.widgetEnabled
}
function initTimerUI(){
  const md=$('fz-modes');if(md)md.addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b&&!b.disabled)setMode(b.dataset.mode)});
  document.addEventListener('change',e=>{const w=e.target.closest&&e.target.closest('.fz-lens');if(!w)return;const i=e.target.closest('[data-len]');if(i)setLen(i.dataset.len,i.value);const a=e.target.closest('[data-opt]');if(a){S[a.dataset.opt]=a.checked;persist();mirrorPrefs()}});
  document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.fz-lens [data-pre]');if(!b)return;const k=b.dataset.pre;
    if(k==='apply')applyPreset(b.dataset.id);else if(k==='del')deletePreset(b.dataset.id);else if(k==='save'){const w=b.closest('.fz-lens'),n=w&&w.querySelector('.fz-pname');savePreset(n?n.value:'')}});
  
  document.addEventListener('change',e=>{const sel=e.target.closest&&e.target.closest('.fz-plansel');if(sel)setPlan(sel.value)});
  renderModes();renderPlan()
}
/* ---------- Pomodoro presets: built-ins plus the person's own, saved on this device ---------- */
const BUILTIN_PRESETS=[
  {id:'b-classic',name:'Classic',f:25,s:5,l:15,c:3,builtin:true},
  {id:'b-deep',name:'Deep work',f:50,s:10,l:20,c:3,builtin:true},
  {id:'b-marathon',name:'Marathon',f:60,s:15,l:30,c:3,builtin:true}];
const presetsAll=()=>BUILTIN_PRESETS.concat(Array.isArray(S.presets)?S.presets.filter(p=>p&&p.id&&!p.builtin):[]);
function refreshLens(){lastKey='';['ft-lens','fz-lens'].forEach(id=>{const e=$(id);if(e)e.dataset.struct=''});try{document.activeElement&&document.activeElement.blur&&document.activeElement.blur()}catch(e){}renderModes();paint(true)}
function applyPreset(id){
  const p=presetsAll().find(x=>x.id===id);if(!p)return;
  if(running()||elapsed()>0){window.toast?.('Block in progress','Lengths lock while a block is running.','blue');return}
  S.fMin=clampMin(p.f,25);S.sMin=clampMin(p.s,5);S.lMin=clampMin(p.l,15);S.cycleLen=Math.min(12,Math.max(2,Math.round(+p.c)||3));S.mode='focus';
  persist();mirrorPrefs();refreshLens();window.toast?.('Preset applied',p.name+' · '+p.f+' / '+p.s+' / '+p.l+' min','green')
}
function savePreset(name){
  const nm=String(name||'').trim().slice(0,24)||(S.fMin+'·'+S.sMin+'·'+S.lMin);
  const list=(Array.isArray(S.presets)?S.presets:[]).filter(p=>p&&!p.builtin);
  const item={id:'u-'+Date.now().toString(36),name:nm,f:clampMin(S.fMin,25),s:clampMin(S.sMin,5),l:clampMin(S.lMin,15),c:cyc()};
  const i=list.findIndex(p=>p.name.toLowerCase()===nm.toLowerCase());if(i>-1){item.id=list[i].id;list[i]=item}else{if(list.length>=12)list.shift();list.push(item)}
  S.presets=list;persist();refreshLens();window.toast?.('Preset saved',nm+' · '+item.f+' / '+item.s+' / '+item.l+' min','green')
}
function deletePreset(id){S.presets=(Array.isArray(S.presets)?S.presets:[]).filter(p=>p&&p.id!==id);persist();refreshLens()}
function lensMarkup(busy){
  const f=(k,l,min,max)=>`<label class="fz-len"><span>${l}</span><input type="number" inputmode="numeric" min="${min}" max="${max}" step="1" data-len="${k}" value="${k==='cycleLen'?cyc():S[k]}"${busy?' disabled':''}><em>${k==='cycleLen'?'blocks':'min'}</em></label>`;
  const cur=presetsAll().find(p=>p.f===S.fMin&&p.s===S.sMin&&p.l===S.lMin&&p.c===cyc());
  const chips=presetsAll().map(p=>`<span class="fz-pchip${cur&&cur.id===p.id?' on':''}"><button type="button" data-pre="apply" data-id="${p.id}" title="${p.f} focus · ${p.s} short · ${p.l} long · long break after ${p.c}">${p.name.replace(/[<>&"]/g,'')} <em>${p.f}/${p.s}/${p.l}</em></button>${p.builtin?'':`<button type="button" class="x" data-pre="del" data-id="${p.id}" aria-label="Delete preset">×</button>`}</span>`).join('');
  return `<div class="fz-lenrow">${f('fMin','Focus',1,180)}${f('sMin','Short break',1,180)}${f('lMin','Long break',1,180)}${f('cycleLen','Long break after',2,12)}</div>`+
    `<div class="fz-pres"><div class="fz-pl">PRESETS <small>tap to apply</small></div><div class="fz-pchips">${chips}</div>`+
    `<div class="fz-psave"><input type="text" class="fz-pname" maxlength="24" placeholder="Name this setup, e.g. Night revision" autocomplete="off"><button type="button" data-pre="save">Save current</button></div></div>`+
    `<label class="fz-opt"><input type="checkbox" data-opt="handoff"${S.handoff!==false?' checked':''}> When a block ends, switch to the next one automatically <small>(you still press Start)</small></label>`+
    `<label class="fz-opt"><input type="checkbox" data-opt="auto"${S.auto?' checked':''}> Also start the next block by itself <small>(off by default)</small></label>`+
    `<label class="fz-opt"><input type="checkbox" data-opt="snd"${S.snd!==false?' checked':''}> Soft chime when a block ends</label>`
}
/* update the options panel IN PLACE: rebuilding it while someone is moving between fields swallowed their next edit */
function syncLens(el,busy){
  if(!el)return;
  const struct=busy+'|'+presetsAll().map(p=>p.id+p.name).join();
  if(el.dataset.struct!==struct&&(!el.dataset.struct||!el.contains(document.activeElement))){el.dataset.struct=struct;el.innerHTML=lensMarkup(busy)}
  const act=document.activeElement;
  el.querySelectorAll('[data-len]').forEach(i=>{const v=String(i.dataset.len==='cycleLen'?cyc():S[i.dataset.len]);if(i.value!==v&&i!==act)i.value=v;if(i.disabled!==!!busy)i.disabled=!!busy});
  el.querySelectorAll('[data-opt]').forEach(c=>{const k=c.dataset.opt,on=k==='snd'?S.snd!==false:k==='handoff'?S.handoff!==false:!!S[k];if(c.checked!==on)c.checked=on});
  const cur=presetsAll().find(p=>p.f===S.fMin&&p.s===S.sMin&&p.l===S.lMin&&p.c===cyc());
  el.querySelectorAll('.fz-pchip').forEach(c=>{const b=c.querySelector('[data-pre=apply]'),on=!!(cur&&b&&b.dataset.id===cur.id);if(c.classList.contains('on')!==on)c.classList.toggle('on',on)})
}
function renderModes(){
  const md=$('fz-modes'),ln=$('fz-lens');if(!md||!ln)return;
  const t=snap&&snap.timer,busy=!!(t&&(t.running||(t.sessionMs>0))),act=busy?t.mode:(S.mode||'focus'),sig=act+busy;
  syncLens($('ft-lens'),busy);syncLens(ln,busy);
  if(md.dataset.sig===sig)return;md.dataset.sig=sig;
  md.innerHTML=Object.keys(MODE_LABEL).map(m=>`<button type="button" class="fz-chip${m===act?' on':''}" data-mode="${m}" aria-pressed="${m===act}"${busy&&m!==act?' disabled title="Finish or save this block to change mode"':''}>${MODE_LABEL[m]}</button>`).join('')
}
function renderPlan(){
  if(!ready)return;
  const t=snap&&snap.timer,busy=!!(t&&(t.running||t.sessionMs>0)),cur=busy?t.taskId:S.plan,list=allPlans().filter(x=>x.status!=='Done'&&x.status!=='Skipped'||x.id===cur).sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const missing=cur&&!planById(cur);
  const esc2=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const html=`<label class="fz-l">Working on <span class="ft-mut">(optional)</span><select class="fs fz-plansel"${busy?' disabled':''}><option value="">No plan, just focus</option>${list.map(x=>`<option value="${esc2(x.id)}"${x.id===cur?' selected':''}>${esc2(x.title)} \u00b7 ${esc2(x.subject||'General')}</option>`).join('')}${missing?'<option value="" selected>(plan no longer exists)</option>':''}</select></label>`;
  ['fz-plan','ft-plan'].forEach(id=>{const el=$(id);if(!el)return;const sel=el.querySelector('select');if(sel&&document.activeElement===sel)return;if(el.dataset.html!==html){el.dataset.html=html;el.innerHTML=html}})
}
function renderChoice(t,run,hit,act){
  const brk=isBrk(act),show=run&&hit,nextBrk=(t.cycle+1)>=cyc()?'long':'short';
  const html=!show?'':brk
    ?`<p><b>Break time is up</b> whenever you are ready. There is no rush.</p><div class="fz-choice-acts"><button type="button" class="fz-btn primary" data-choice="focus">Start focus</button><button type="button" class="fz-btn" data-choice="ext5">+5 min break</button><button type="button" class="fz-btn ghost" data-choice="finish">End break</button></div>`
    :`<p><b>Focus block complete.</b> Choose what feels right.</p><div class="fz-choice-acts"><button type="button" class="fz-btn primary" data-choice="break">Take a ${nextBrk} break</button><button type="button" class="fz-btn" data-choice="more">Keep going</button><button type="button" class="fz-btn ghost" data-choice="finish">Finish &amp; save</button></div>`;
  ['fz-choice','ft-choice'].forEach(id=>{const el=$(id);if(!el)return;el.hidden=!show;if(el.dataset.html!==html){el.dataset.html=html;el.innerHTML=html}})
}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-choice]');if(b)choose(b.dataset.choice)});
function renderAll(){renderPlan();renderModes();renderSubjects();renderWeek();renderSplit();renderSessions();renderLock();paint(true)}

/* ---------- live updates from the extension ---------- */
let prevTimer=null;
const PREF_KEYS=['mode','fMin','sMin','lMin','cycleLen','handoff','auto','snd'];
let mirroring=false,mirrorPending=0; /* edits not yet written to the extension: ignore its echo so a number you just typed is never overwritten */
function mirrorPrefs(){
  if(!EXT)return;const tk=planById(S.plan);
  const p={mode:S.mode,fMin:S.fMin,sMin:S.sMin,lMin:S.lMin,cycleLen:cyc(),handoff:S.handoff!==false,auto:!!S.auto,snd:S.snd!==false,plan:tk?tk.id:null,planTitle:tk?tk.title:null};
  mirrorPending++;op('setBlockPrefs',p).catch(()=>{}).then(()=>{mirrorPending=Math.max(0,mirrorPending-1)})
}
function adoptPrefs(p){
  if(!p||mirrorPending>0)return;let ch=false;
  PREF_KEYS.forEach(k=>{if(p[k]!==undefined&&S[k]!==p[k]){S[k]=p[k];ch=true}});
  if(p.plan!==undefined&&(p.plan||null)!==(S.plan||null)&&(!p.plan||planById(p.plan))){S.plan=p.plan||null;ch=true}
  if(ch){persist();lastKey='';renderModes();renderPlan();if(ready)paint(true)}
}
function onSnapshot(next,ch){
  const o=prevTimer||{},n=next.timer;prevTimer=n;snap=next;if(ch&&ch.blockPrefs)adoptPrefs(next.prefs);
  if(ch&&ch.timer){
    if(n.running&&n.targetHit&&!o.targetHit){
      if(S.snd!==false)chime();
      if(S.auto){/* the background advances the block, so no page is needed */}
      else window.toast?.(isBrk(n.mode)?'Break time is up':'Focus block complete',isBrk(n.mode)?'Start again whenever you are ready.':'Take a break, keep going, or finish. Your call.','green')
    }
    if(n.handoff&&(!o.handoff||o.handoff.at!==n.handoff.at)&&Date.now()-n.handoff.at<20000){
      if(S.snd!==false)chime();
      const to=n.handoff.to,lbl=to==='long'?'Long break':to==='short'?'Short break':'Focus';
      window.toast?.(to==='focus'?'Break over':'Focus block saved',lbl+' is ready. Press Start when you are.','green')
    }
    if(n.notice&&n.notice.type==='away'&&(!o.notice||o.notice.at!==n.notice.at))window.toast?.('Timer paused','Your computer was asleep or the browser was closed. Time up to then was kept.','blue');
    if(o.subjectId!==n.subjectId){const s=SubjectHub.byId(n.subjectId);if(s){S.sub=s.name;persist()}}
  }
  if(ch&&ch.sessions)importSessions().then(()=>{renderSplit();renderSessions();renderWeek()});
  renderSubjects();renderLock();renderWeek();paint(true)
}
setInterval(()=>{
  if(!snap||document.hidden)return;
  if(running()&&!document.hidden&&++beatN%120===0)op('beat').catch(()=>{});
  paint(false)
},250);
document.addEventListener('visibilitychange',async()=>{
  if(document.hidden||!EXT)return;
  try{snap=await loadSnapshot()}catch(e){}importSessions().then(()=>renderAll())
});

/* ---------- the floating stopwatch pill (only shown when Shadow itself is the open page and Focus isn't) ---------- */
const MARGIN=12,SNAP=28;
let px=0,py=0,drag=null,raf=0;
const vw=()=>document.documentElement.clientWidth||innerWidth,vh=()=>document.documentElement.clientHeight||innerHeight;
function size(){const r=pill.getBoundingClientRect();return{w:r.width,h:r.height}}
function clampXY(x,y,s){return{x:Math.max(4,Math.min(Math.max(4,vw()-s.w-4),x)),y:Math.max(4,Math.min(Math.max(4,vh()-s.h-4),y))}}
function applyPos(){pill.style.transform='translate3d('+px+'px,'+py+'px,0)'}
function placeFromSaved(){const s=size();let c;const hasSaved=S.pos&&Number.isFinite(S.pos.fx)&&Number.isFinite(S.pos.fy);if(hasSaved){const sx=S.pos.fx*Math.max(1,vw()-s.w),sy=S.pos.fy*Math.max(1,vh()-s.h);if(sy<118){c=clampXY(vw()-s.w-18,vh()-s.h-22,s);S.pos=null;}else c=clampXY(sx,sy,s);}else c=clampXY(vw()-s.w-18,vh()-s.h-22,s);px=c.x;py=c.y;applyPos();if(!S.pos)savePos()}
function savePos(){const s=size(),fx=px/Math.max(1,vw()-s.w),fy=py/Math.max(1,vh()-s.h);S.pos={fx:Math.min(1,Math.max(0,fx)),fy:Math.min(1,Math.max(0,fy))};persist()}
function snapped(x,y,s){if(x<SNAP)x=MARGIN;else if(vw()-s.w-x<SNAP)x=vw()-s.w-MARGIN;if(y<SNAP)y=MARGIN;else if(vh()-s.h-y<SNAP)y=vh()-s.h-MARGIN;return clampXY(x,y,s)}
function hostEl(){const fs=document.fullscreenElement;return fs&&!/^(VIDEO|IMG|IFRAME|CANVAS|OBJECT|EMBED)$/.test(fs.tagName)?fs:document.body}
function showPill(on){if(!pill)return;const onPage=$('page-focus')?.classList.contains('on'),want=on&&!onPage;pill.style.display=want?'':'none';if(want){const h=hostEl();if(pill.parentNode!==h)h.appendChild(pill);placeFromSaved()}}
function buildPill(){
  pill=document.createElement('div');pill.id='fz-pill';pill.style.display='none';pill.setAttribute('role','group');pill.setAttribute('aria-label','Floating stopwatch');
  pill.innerHTML='<div class="fz-p'+(S.compact?' compact':'')+'"><span class="fz-dot"></span><span class="fz-pt" id="fz-pt">00:00</span><button class="fz-pb" data-a="go" id="fz-pgo" title="Start / pause">\u25b6</button><button class="fz-pb" data-a="stop" title="Stop &amp; save">\u25a0</button><button class="fz-pb" data-a="open" title="Open Focus">\u2197</button></div>';
  document.body.appendChild(pill);
  pill.addEventListener('click',e=>{const b=e.target.closest('.fz-pb');if(!b)return;const a=b.dataset.a;if(a==='go')toggle();else if(a==='stop')stop();else if(a==='open')nav('focus')});
  pill.addEventListener('dblclick',e=>{if(e.target.closest('.fz-pb'))return;S.compact=!S.compact;pill.firstElementChild.classList.toggle('compact',S.compact);persist();requestAnimationFrame(()=>{const c=clampXY(px,py,size());px=c.x;py=c.y;applyPos();savePos()})});
  pill.addEventListener('pointerdown',e=>{if(e.button!==0||e.target.closest('.fz-pb'))return;const r=pill.getBoundingClientRect();drag={id:e.pointerId,sx:e.clientX,sy:e.clientY,ox:r.left,oy:r.top,s:{w:r.width,h:r.height},moved:false,x:r.left,y:r.top};px=r.left;py=r.top;try{pill.setPointerCapture(e.pointerId)}catch(_){}});
  pill.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id)return;const dx=e.clientX-drag.sx,dy=e.clientY-drag.sy;if(!drag.moved){if(dx*dx+dy*dy<16)return;drag.moved=true;pill.classList.add('drag');pill.style.transition='none';pill.style.willChange='transform'}const c=clampXY(drag.ox+dx,drag.oy+dy,drag.s);drag.x=c.x;drag.y=c.y;if(!raf)raf=requestAnimationFrame(()=>{raf=0;if(drag){px=drag.x;py=drag.y;applyPos()}})});
  const end=()=>{if(!drag)return;const d=drag;drag=null;if(raf){cancelAnimationFrame(raf);raf=0}pill.classList.remove('drag');if(d.moved){const t=snapped(d.x,d.y,d.s);px=t.x;py=t.y;pill.style.transition='transform .2s cubic-bezier(.2,.8,.2,1)';applyPos();savePos();setTimeout(()=>{pill.style.transition='';pill.style.willChange=''},230)}};
  pill.addEventListener('pointerup',end);pill.addEventListener('pointercancel',end);pill.addEventListener('lostpointercapture',end);
  addEventListener('resize',()=>{if(pill&&!drag)placeFromSaved()});
  document.addEventListener('fullscreenchange',()=>{showPill(S.pill);requestAnimationFrame(()=>{if(!drag)placeFromSaved()})});
}

/* ---------- boot ---------- */
async function init(){
  if(typeof A==='undefined'||!A.data||!A.data.player||!A.data.study)return setTimeout(init,300);
  ready=true;
  initTimerUI();
  const subs=$('fz-subs');if(subs)subs.addEventListener('click',e=>{const b=e.target.closest('.fz-sub');if(b&&!b.disabled)pickSubject(b.dataset.name).then(()=>renderSubjects())});
  const mg=$('fz-manage');if(mg)mg.addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(b)removeSubject(b.dataset.rm)});
  const ns=$('fz-newsub');if(ns)ns.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();addSubjectPrompt()}});
  const top2=$('fz-top');if(top2){top2.value=S.top||'';top2.addEventListener('input',()=>{S.top=top2.value;persist()})}
  const pt=$('fz-pilltoggle');if(pt)pt.checked=!!S.pill;
  SubjectHub.onChange(()=>{renderSubjects();renderSplit();renderSessions()});
  buildPill();showPill(S.pill);
  if(!EXT){snap=buildSnapshot({});renderAll();return}
  snap=await loadSnapshot();prevTimer=snap.timer;
  mirrorPrefs();
  const cur=SubjectHub.byId(snap.timer.subjectId);if(cur){S.sub=cur.name;persist()}
  S.pill=S.pill!==false&&snap.widgetEnabled;
  watchSnapshot(onSnapshot);
  await importSessions();
  renderAll();syncGoal()
}
/* Shadow's daily target is the master; the extension follows immediately (the mirror also writes it with every save) */
let lastGoal=null;
function syncGoal(){if(!EXT||!ready)return;const m=Math.max(5,Math.min(1440,Math.round(targetH()*60)));if(m!==lastGoal){lastGoal=m;chrome.storage.local.set({dailyGoalMinutes:m})}}
function onNav(p){if(p==='focus'){renderAll();importSessions()}showPill(S.pill)}
const _nav=window.nav;window.nav=function(p){const r=_nav.apply(this,arguments);try{onNav(p)}catch(e){console.warn(e)}return r};
setInterval(()=>{if(ready&&!document.hidden&&!(window.ShadowScroll&&window.ShadowScroll.busy())){syncGoal();if(snap){renderWeek();renderSplit();paintToday()}}},20000);
const ext=f=>{try{return f()}catch(e){}};
window.FZ={toggle,stop,discard,target:setTarget,setPlan,startPlan,setMode,setLen,info,choose,presets:presetsAll,applyPreset,savePreset,deletePreset,
  range(r){range=r;document.querySelectorAll('#page-focus .vt').forEach(b=>b.classList.toggle('on',b.dataset.r===r));renderSplit()},
  render(){renderAll()},addSubject:addSubjectPrompt,
  pill(on){S.pill=!!on;persist();showPill(S.pill);if(EXT)ext(()=>chrome.storage.local.get('timerSettings').then(g=>chrome.storage.local.set({timerSettings:Object.assign({widgetEnabled:true},g.timerSettings,{widgetEnabled:!!on})})))},
  resetPos(){S.pos=null;persist();showPill(false);showPill(S.pill);if(EXT)ext(()=>chrome.storage.local.set({widgetPos:{x:null,y:null}}));window.toast?.('Position reset','The floating stopwatch is back at the top right.','blue')},
  lockNow,blocking(){window.nav('blocking')},reports(){window.nav('analytics')},importNow:importSessions};
window.addEventListener('load',()=>setTimeout(init,400));
})();
