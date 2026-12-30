/* Revision — spaced-repetition planner. Pick a chapter, pick a method, and it tells you which day to revise it.
   Data lives in A.data.revision (saved/backed up with the rest of Shadow). */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>n<10?'0'+n:''+n;
const key=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const parse=s=>{const a=String(s).split('-');return new Date(+a[0],+a[1]-1,+a[2])};
const addD=(s,n)=>{const d=parse(s);d.setDate(d.getDate()+n);return key(d)};
const diff=(a,b)=>Math.round((parse(a)-parse(b))/864e5);
const today=()=>key(new Date());
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const fdate=s=>{const d=parse(s);return DOW[d.getDay()]+', '+MON[d.getMonth()]+' '+d.getDate()};
const D=()=>{try{return A&&A.data?A.data:null}catch(e){return null}};
const subs=()=>{try{return SubjectHub.list()}catch(e){return[]}};
const scol=n=>{try{return SubjectHub.color(n)}catch(e){return '#7c5cdb'}};
const toast=(a,b,c)=>{try{window.toast&&window.toast(a,b,c||'blue')}catch(e){}};
const uid=()=>{try{return window.uid()}catch(e){return Math.random().toString(36).slice(2,10)}};

/* ---------- methods ---------- */
const CLASSIC=[1,3,7,14,30,60,90];
const METHODS={
  steady:{n:'Steady Climb',ic:'🏔️',c:'#f5a524',f:'n²',d:'Gentle gaps that grow slowly. Best with months before the exam.',iv:(n)=>n*n},
  fast:{n:'Fast Track',ic:'⚡',c:'#34d399',f:'2ⁿ⁻¹',d:'Gaps double each time. Best for short prep windows.',iv:(n)=>Math.pow(2,n-1)},
  classic:{n:'Classic',ic:'📚',c:'#38bdf8',f:'1·3·7·14·30',d:'The well-known forgetting-curve schedule.',iv:(n)=>CLASSIC[Math.min(n,CLASSIC.length)-1]},
  smart:{n:'Smart Adapt',ic:'🧠',c:'#8b8cff',f:'SM-2',d:'You rate recall 1–5 after each revision; hard chapters come back sooner.',iv:(n)=>n===1?1:n===2?6:null},
  custom:{n:'Custom',ic:'✏️',c:'#f472b6',f:'your gaps',d:'Type your own gaps in days, e.g. 1, 2, 5, 10, 20.',iv:null}
};
function gap(it,n){ // days until revision n (1-based) after the previous one
  if(it.method==='custom'){const a=it.custom&&it.custom.length?it.custom:[1,3,7];return a[Math.min(n,a.length)-1]}
  if(it.method==='smart')return n===1?1:(it.iv||6);
  return METHODS[it.method].iv(n);
}
function lastDate(it){return it.hist.length?it.hist[it.hist.length-1].d:it.start}
function plan(it){ // when the next revision is due, honouring the exam date
  if(it.pin)return it.pin;
  let nx=addD(lastDate(it),gap(it,it.n+1));
  if(it.exam){const lim=addD(it.exam,-1);if(nx>lim)nx=lim<lastDate(it)?lastDate(it):lim}
  return nx
}
function ladder(it,count){ // projected dates for preview
  const out=[];let d=it.start,prev=6;
  for(let n=1;n<=count;n++){let g;
    if(it.method==='smart'){g=n===1?1:n===2?6:Math.round(prev*2.5);prev=g}else g=gap({method:it.method,custom:it.custom},n);
    d=addD(d,g);if(it.exam&&d>=it.exam)break;out.push({d,g})}
  return out
}
const ended=it=>!!(it.exam&&today()>it.exam);
function items(){const d=D();if(!d)return[];if(!Array.isArray(d.revision))d.revision=[];return d.revision}
const persist=()=>{try{save()}catch(e){}};

/* ---------- state ---------- */
const V={tab:'today',edit:null,q:'',sub:'',anim:true};
let snackT=null;

/* ---------- mount ---------- */
function mount(){
  if($('page-revise'))return;const cal=$('page-calendar');if(!cal)return;
  const pg=document.createElement('div');pg.className='page rv';pg.id='page-revise';
  pg.innerHTML=`<div class="rv-ttl"><span class="rv-eb">SHADOW · REVISION PROTOCOL</span><h2>Memory <em>Forge</em></h2><p>Revise each chapter on the day your memory is about to fade.</p></div><div class="rv-top"><div class="rv-tabs" id="rv-tabs"></div><button class="rv-add" data-rv="add">＋ Add chapter</button></div><div id="rv-body"></div>`;
  cal.after(pg);pg.addEventListener('click',onClick);
  const nb=document.querySelector('[data-page="calendar"]');
  if(nb&&!$('ni-revise')){const b=document.createElement('button');b.className='ni';b.id='ni-revise';b.dataset.page='revise';b.innerHTML='<span class="ni-ic">↻</span>Revision<span class="nb" id="nb-rv"></span>';b.addEventListener('click',()=>window.nav('revise'));nb.after(b)}
  try{PMETA.revise={t:'Revision',s:'Spaced repetition — what to revise, and when'}}catch(e){}
}

/* ---------- render ---------- */
function stat(){
  const t=today(),L=items().filter(i=>!ended(i));
  const due=L.filter(i=>plan(i)<=t),over=L.filter(i=>plan(i)<t),soon=L.filter(i=>{const n=plan(i);return n>t&&n<=addD(t,7)});
  const done=items().reduce((a,i)=>a+i.hist.length,0);
  return{L,due,over,soon,done}
}

/* ---------- v5.3 helpers ---------- */
const doneToday=it=>it.hist.length&&it.hist[it.hist.length-1].d===today();
/* one-tap "Revised": plain methods log it as done; Smart Adapt logs it as "Good" (4) so the 1-5 rating stays optional */
const quickQ=it=>it.method==='smart'?4:0;
const CHK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
function mastery(it){const good=it.hist.filter(h=>!h.reset&&(h.q===0||h.q>=3)).length;return Math.max(0,Math.min(100,Math.round((good-(it.weak||0)*.5)/6*100)))}
function streak(){
  const days=new Set();items().forEach(i=>i.hist.forEach(h=>days.add(h.d)));
  let n=0,d=today();if(!days.has(d))d=addD(d,-1);
  while(days.has(d)){n++;d=addD(d,-1)}return n
}
function doneCountToday(){return items().filter(doneToday).length}
function match(it){
  if(V.sub&&it.subject!==V.sub)return false;
  const q=V.q.trim().toLowerCase();
  return !q||(it.chapter+' '+it.subject+' '+(it.note||'')).toLowerCase().includes(q)
}
function snack(msg,undo){
  document.querySelectorAll('.rv-snack').forEach(x=>x.remove());clearTimeout(snackT);
  const el=document.createElement('div');el.className='rv-snack';
  el.innerHTML=`<span>${esc(msg)}</span>${undo?'<button>Undo</button>':''}`;
  document.body.appendChild(el);
  if(undo)el.querySelector('button').onclick=()=>{undo();el.remove()};
  snackT=setTimeout(()=>el.classList.add('out'),5200);setTimeout(()=>{if(snackT)el.remove()},5600)
}
function ring(pct,label,sub){
  const R=44,C=2*Math.PI*R,off=C*(1-Math.max(0,Math.min(1,pct)));
  return `<div class="rv-ring"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="${R}" class="bg"/><circle cx="50" cy="50" r="${R}" class="fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${off.toFixed(1)}"/></svg><div><b>${label}</b><small>${sub}</small></div></div>`
}
function heroMsg(S,dn){
  if(!items().length)return['Build your memory plan','Add what you studied. Shadow picks the day to revise it.'];
  if(S.due.length===0&&dn>0)return['Today is clear','You finished '+dn+' revision'+(dn>1?'s':'')+'. Come back tomorrow.'];
  if(S.due.length===0)return['Nothing due today','Your next revision is coming up soon.'];
  if(S.over.length)return[S.due.length+' to revise today',S.over.length+' overdue. Do those first while they are still fresh enough to rescue.'];
  return[S.due.length+' to revise today','Short, active recall beats re-reading. Try answering before you look.']
}

function render(){
  if(!$('page-revise'))return;const S=stat(),dn=doneCountToday();
  const tabs=[['today','Today',S.due.length],['upcoming','Upcoming',S.soon.length],['all','All chapters',items().length]];
  $('rv-tabs').innerHTML=tabs.map(t=>`<button data-rv="tab" data-t="${t[0]}" class="${V.tab===t[0]?'on':''}">${t[1]}${t[2]?`<em>${t[2]}</em>`:''}</button>`).join('');
  const nb=$('nb-rv');if(nb){nb.textContent=S.due.length||'';nb.style.display=S.due.length?'':'none'}
  try{if(window.__rvDue!==S.due.length){window.__rvDue=S.due.length;chrome.storage.local.set({shadowRevDue:S.due.length})}}catch(e){}
  const tot=S.due.length+dn,pct=tot?dn/tot:(items().length?1:0),hm=heroMsg(S,dn),st=streak();
  const avg=S.L.length?Math.round(S.L.reduce((a,i)=>a+mastery(i),0)/S.L.length):0;
  const head=`<div class="rv-hero">${ring(pct,tot?dn+'/'+tot:'—','today')}<div class="rv-hm"><h3>${esc(hm[0])}</h3><p>${esc(hm[1])}</p></div>
    <div class="rv-hs"><div><b>${st}</b><small>DAY STREAK</small></div><div><b>${avg}%</b><small>AVG MASTERY</small></div><div><b>${S.soon.length}</b><small>NEXT 7 DAYS</small></div><div><b>${S.done}</b><small>ALL-TIME</small></div></div></div>${forecast(S)}`;
  const subs2=[...new Set(items().map(i=>i.subject))];
  const bar=items().length>1?`<div class="rv-fil"><input type="search" id="rv-q" placeholder="Search chapters…" value="${esc(V.q)}" aria-label="Search chapters"/>${subs2.length>1?`<div class="rv-chips"><button data-rv="sub" data-s="" class="${V.sub?'':'on'}">All</button>${subs2.map(x=>`<button data-rv="sub" data-s="${esc(x)}" class="${V.sub===x?'on':''}" style="--c:${esc(scol(x))}"><i></i>${esc(x)}</button>`).join('')}</div>`:''}</div>`:'';
  let body='';
  if(V.tab==='today')body=todayHTML(S);else if(V.tab==='upcoming')body=upcomingHTML(S);else body=allHTML();
  const keep=document.activeElement&&document.activeElement.id==='rv-q';
  const bd=$('rv-body');bd.className=V.anim?'anim':'';V.anim=false;bd.innerHTML=head+bar+body;
  if(keep){const q=$('rv-q');q.focus();q.setSelectionRange(q.value.length,q.value.length)}
}
function forecast(S){
  const t=today(),days=[];for(let i=0;i<14;i++){const d=addD(t,i);days.push({d,n:S.L.filter(it=>{const x=plan(it);return i===0?x<=t:x===d}).length,o:i===0?S.over.length:0})}
  const mx=Math.max(1,...days.map(x=>x.n));
  return `<div class="rv-fc"><div class="rv-fch"><span>Next 14 days</span><small>revisions per day</small></div><div class="rv-fcb">${days.map((x,i)=>`<div class="${i===0?'t':''}${x.o?' o':''}" title="${fdate(x.d)} · ${x.n} to revise"><i style="height:${Math.max(x.n?10:3,x.n/mx*100)}%"></i><em>${x.n||''}</em><span>${i===0?'Today':parse(x.d).getDate()}</span></div>`).join('')}</div></div>`
}
function urgency(it){const t=today(),nx=plan(it),late=diff(t,nx);return late>0?'late':late===0?'now':'ok'}
function card(it,mode){
  const m=METHODS[it.method],t=today(),nx=plan(it),late=diff(t,nx),sc=scol(it.subject),rn=it.n+1,ms=mastery(it),dn=doneToday(it);
  let when='';
  if(mode==='due')when=late>0?`<b class="red">${late}d overdue</b>`:'<b class="green">Due today</b>';
  else if(dn&&mode==='done')when=`<b class="green">✓ Done</b> · next ${nx===addD(t,1)?'tomorrow':fdate(nx)}`;
  else when=`<b>${nx===addD(t,1)?'Tomorrow':fdate(nx)}</b>`;
  const exd=it.exam?Math.max(0,diff(it.exam,t)):null;
  const exChip=it.exam?`<span class="rv-ex ${exd<=7?'hot':exd<=21?'warm':''}">🎯 ${exd}d to exam</span>`:'';
  const id=it.id,isEnd=!!(it.exam&&ended(it));
  const btnRow=`<div class="rv-act"><button class="ok" data-rv="done" data-id="${id}">✓ Revised</button><button data-rv="hard" data-id="${id}" title="Didn't go well — see it again tomorrow">Struggled</button><button data-rv="snooze" data-id="${id}" title="Push to tomorrow">Later</button></div>`;
  const rateRow=it.method==='smart'?`<div class="rv-rate"><small>Or rate how well you recalled it</small><div>${[['1','Forgot'],['2','Hard'],['3','OK'],['4','Good'],['5','Easy']].map(r=>`<button data-rv="rate" data-id="${id}" data-q="${r[0]}" class="q${r[0]}"><b>${r[0]}</b><span>${r[1]}</span></button>`).join('')}</div></div>`:'';
  let act='';
  if(mode==='due')act=rateRow?`<div class="rv-actw">${btnRow}${rateRow}</div>`:btnRow;
  else if(dn&&(mode==='done'||mode==='up'))act=`<div class="rv-act"><button data-rv="undo" data-id="${id}" title="Not actually done? Put it back on the list">↩ Undo</button></div>`;
  else if(mode==='up')act=`<div class="rv-act"><button class="ok" data-rv="early" data-id="${id}" title="Already revised it? Log it now">✓ Revised early</button></div>`;
  const chk=isEnd?'':`<button type="button" class="rv-chk${dn?' on':''}" data-rv="chk" data-id="${id}" role="checkbox" aria-checked="${dn?'true':'false'}" aria-label="${dn?'Revised today — click to undo':'Mark as revised'}" title="${dn?'Revised today — click to undo':mode==='due'?'Mark as revised':'Already revised it? Tick to log it now'}">${CHK}</button>`;
  const tl=ladder(it,6);
  const note=it.note?`<div class="rv-note">📝 ${esc(it.note)}</div>`:'';
  return `<div class="rv-card u-${urgency(it)}${dn&&mode==='done'?' fin':''}${dn?' chk-on':''}" style="--c:${esc(sc)}">${chk}<div class="rv-av" aria-hidden="true">${esc((it.subject||'?').trim().charAt(0).toUpperCase())}</div><div class="rv-cm"><div class="rv-ct"><i></i><span class="rv-sub">${esc(it.subject)}</span><span class="rv-mt" style="--m:${m.c}">${m.ic} ${m.n}</span>${exChip}</div>
    <div class="rv-ch">${esc(it.chapter)}</div>${note}<div class="rv-meta">Revision <b>#${rn}</b> · ${when}${it.hist.length?` · last ${diff(t,lastDate(it))}d ago`:' · first revision'}</div>
    <div class="rv-msw"><div class="rv-ms" title="Mastery ${ms}%"><i style="width:${ms}%"></i></div><small>${ms}% mastery</small></div></div>${act}
    ${mode==='all'?`<div class="rv-dots">${it.hist.map(h=>`<span class="d done${h.reset?' reset':''}" title="${fdate(h.d)}${h.q?' · rated '+h.q:''}"></span>`).join('')}<span class="d now" title="Next: ${fdate(nx)}"></span>${tl.slice(0,4).map(x=>`<span class="d" title="${fdate(x.d)}"></span>`).join('')}<div class="rv-rm">${isEnd?'':dn?`<button data-rv="undo" data-id="${it.id}">↩ Undo</button>`:`<button class="ok" data-rv="early" data-id="${it.id}">✓ Revised</button>`}<button data-rv="edit" data-id="${it.id}">Edit</button><button data-rv="del" data-id="${it.id}" class="x">Remove</button></div></div>`:''}</div>`
}
function nomatch(){return empty('🔍','No chapters match','Try a different search or subject filter.','')}
function todayHTML(S){
  if(!items().length)return empty('📖','Nothing to revise yet','Add the chapters you have studied. Pick a method and Shadow will schedule every revision for you.','Add your first chapter');
  const due=S.due.filter(match).sort((a,b)=>plan(a)<plan(b)?-1:1),fin=items().filter(i=>doneToday(i)&&match(i));
  let h='';
  if(!S.due.length){const n=S.L.map(i=>plan(i)).sort()[0];h=empty('🎉','All caught up for today',n?'Your next revision is on '+fdate(n)+'.':'All chapters are finished.','')}
  else if(!due.length)h=nomatch();
  else h=`<div class="rv-list">${due.map(i=>card(i,'due')).join('')}</div>`;
  if(fin.length)h+=`<div class="rv-dh rv-dd"><b>Done today</b><small>${fin.length} chapter${fin.length>1?'s':''}</small></div><div class="rv-list">${fin.map(i=>card(i,'done')).join('')}</div>`;
  return h
}
function upcomingHTML(S){
  const t=today(),L=S.L.filter(i=>plan(i)>t&&match(i)).sort((a,b)=>plan(a)<plan(b)?-1:1);
  if(!L.length)return items().length&&(V.q||V.sub)?nomatch():empty('🗓️','Nothing scheduled ahead','Chapters you add appear here on the day they come due.','');
  const g={};L.forEach(i=>(g[plan(i)]=g[plan(i)]||[]).push(i));
  return Object.keys(g).map(d=>`<div class="rv-day"><div class="rv-dh"><b>${d===addD(t,1)?'Tomorrow':fdate(d)}</b><small>${diff(d,t)} day${diff(d,t)===1?'':'s'} away · ${g[d].length} chapter${g[d].length>1?'s':''}</small></div><div class="rv-list">${g[d].map(i=>card(i,'up')).join('')}</div></div>`).join('')
}
function allHTML(){
  const all=items();if(!all.length)return empty('📖','No chapters yet','Add a chapter to start building your revision schedule.','Add chapter');
  const L=all.filter(match).sort((a,b)=>(ended(a)-ended(b))||(plan(a)<plan(b)?-1:1));
  if(!L.length)return nomatch();
  return `<div class="rv-list">${L.map(i=>ended(i)?card(i,'all').replace('rv-card ','rv-card end '):card(i,'all')).join('')}</div><div class="rv-io"><button data-rv="export">⬇ Export plan</button><button data-rv="import">⬆ Import plan</button></div><div class="rv-hint">Dots: filled = done · ring = next revision · faint = projected.</div>`
}
function empty(ic,t,s,btn){return `<div class="rv-empty"><div class="ic">${ic}</div><b>${t}</b><span>${s}</span>${btn?`<button class="rv-add" data-rv="add">＋ ${btn}</button>`:''}</div>`}

/* ---------- actions ---------- */
function find(id){return items().find(i=>i.id===id)}
function complete(it,q){
  const t=today(),prev=Object.assign({},it);delete prev.undo;const snap=JSON.stringify(prev);
  delete it.pin;it.hist.push({d:t,q:q||0});it.n++;
  if(it.method==='smart'){
    it.ef=it.ef||2.5;
    if(q<3){it.n=0;it.iv=1;it.hist[it.hist.length-1].reset=true}
    else{it.ef=Math.max(1.3,it.ef+(.1-(5-q)*(.08+(5-q)*.02)));it.iv=it.n===1?6:Math.round((it.iv||6)*it.ef)}
  }
  it.undo=snap;                         /* lets the card's Undo button restore the exact previous state, any time today */
  const nx=plan(it),first=it.xpDay!==t;  /* XP once per chapter per day: ticking / un-ticking can't be farmed */
  if(first){try{if(typeof earnXP==='function')earnXP(10,'Revision · '+it.chapter)}catch(e){}it.xpDay=t}
  persist();render();
  snack('Revised · next '+fdate(nx)+(first?' · +10 XP':''),()=>restore(it,snap))
}
function restore(it,snap){const xd=it.xpDay;Object.keys(it).forEach(k=>delete it[k]);Object.assign(it,JSON.parse(snap));if(xd)it.xpDay=xd;persist();render()}
function uncomplete(it){
  if(!doneToday(it))return;
  if(it.undo){try{restore(it,it.undo);snack('Back on your list.');return}catch(e){}}
  it.hist.pop();it.n=Math.max(0,(it.n||1)-1);delete it.pin;delete it.undo;persist();render();snack('Back on your list.')
}
function onClick(e){
  const b=e.target.closest('[data-rv]');if(!b)return;const a=b.dataset.rv,it=b.dataset.id?find(b.dataset.id):null;
  const run=fn=>{const c=b.closest('.rv-card');if(c&&!c.classList.contains('leave')&&!matchMedia('(prefers-reduced-motion:reduce)').matches){c.classList.add('leave');setTimeout(fn,200)}else fn()};
  if(a==='tab'){V.tab=b.dataset.t;V.anim=true;render()}
  else if(a==='add')openForm(null);
  else if(a==='edit'&&it)openForm(it);
  else if(a==='done'&&it)run(()=>complete(it,quickQ(it)));
  else if(a==='chk'&&it){const go=()=>doneToday(it)?uncomplete(it):complete(it,quickQ(it));V.tab==='today'?run(go):go()}
  else if(a==='early'&&it)complete(it,quickQ(it));
  else if(a==='undo'&&it){V.tab==='today'?run(()=>uncomplete(it)):uncomplete(it)}
  else if(a==='rate'&&it)run(()=>complete(it,+b.dataset.q));
  else if(a==='sub'){V.sub=b.dataset.s;render()}
  else if(a==='export'){const bl=new Blob([JSON.stringify({shadowRevision:1,items:items()},(k,v)=>k==='undo'?undefined:v,2)],{type:'application/json'}),u=URL.createObjectURL(bl),l=document.createElement('a');l.href=u;l.download='shadow-revision-'+today()+'.json';l.click();setTimeout(()=>URL.revokeObjectURL(u),2000)}
  else if(a==='import'){const f=document.createElement('input');f.type='file';f.accept='application/json,.json';f.onchange=async()=>{try{const j=JSON.parse(await f.files[0].text()),arr=Array.isArray(j)?j:j.items;if(!Array.isArray(arr))throw 0;let n=0;const have=new Set(items().map(i=>i.id));arr.forEach(x=>{if(x&&x.chapter&&x.subject&&x.start&&METHODS[x.method]&&!have.has(x.id)){items().push({id:x.id||uid(),subject:String(x.subject),chapter:String(x.chapter).slice(0,80),method:x.method,custom:Array.isArray(x.custom)?x.custom:[],start:x.start,exam:x.exam||'',note:x.note?String(x.note).slice(0,140):'',n:+x.n||0,ef:+x.ef||2.5,iv:+x.iv||0,hist:Array.isArray(x.hist)?x.hist:[],added:x.added||today()});n++}});persist();render();snack(n?'Imported '+n+' chapter'+(n>1?'s':''):'Nothing new to import.')}catch(e){snack('That file is not a revision plan.')}};f.click()}
  else if(a==='hard'&&it)run(()=>{const o=it.pin;it.pin=addD(today(),1);it.weak=(it.weak||0)+1;persist();render();snack('Noted — it comes back tomorrow.',()=>{it.weak=Math.max(0,(it.weak||1)-1);if(o)it.pin=o;else delete it.pin;persist();render()})});
  else if(a==='snooze'&&it)run(()=>{const o=it.pin;it.pin=addD(today(),1);persist();render();snack('Pushed to tomorrow.',()=>{if(o)it.pin=o;else delete it.pin;persist();render()})});
  else if(a==='del'&&it){if(confirm('Remove “'+it.chapter+'” from your revision plan?')){const L=items();L.splice(L.indexOf(it),1);persist();render()}}
}
/* ---------- form ---------- */
function openForm(it){
  const o=document.createElement('div');o.className='rv-modal';const t=today();
  const sl=subs().slice();if(it&&it.subject&&!sl.some(x=>x.name===it.subject))sl.push({name:it.subject});const topics=D()?[...new Set(D().study.map(e=>e.topic).filter(x=>x&&x!=='Focus session'&&x!=='Manual log'))].slice(-60):[];
  const st={subject:it?it.subject:(sl[0]&&sl[0].name)||'',chapter:it?it.chapter:'',method:it?it.method:'steady',start:it?it.start:t,exam:it?it.exam||'':'',custom:it?(it.custom||[]).join(', '):'1, 3, 7, 14'};
  o.innerHTML=`<div class="rv-md"><div class="rv-mh"><b>${it?'Edit chapter':'Add chapter to revise'}</b><button data-x>✕</button></div>
   <div class="rv-g2"><label>Subject<select id="rvf-s">${sl.map(s=>`<option ${s.name===st.subject?'selected':''}>${esc(s.name)}</option>`).join('')||'<option value="">No subjects — add one in Focus</option>'}</select></label>
   <label>Chapter<input id="rvf-c" list="rvf-dl" maxlength="80" placeholder="e.g. Rotational Motion" value="${esc(st.chapter)}"/><datalist id="rvf-dl">${topics.map(x=>`<option value="${esc(x)}">`).join('')}</datalist></label></div>
   <div class="rv-g2"><label>I studied it on<input type="date" id="rvf-d" value="${st.start}" max="${t}"/></label><label>Exam date <small>(optional)</small><input type="date" id="rvf-e" value="${st.exam}" min="${t}"/></label></div>
   <label>Note <small>(optional — pages, weak spots)</small><input id="rvf-n" maxlength="140" placeholder="e.g. ex. 7.3, torque problems" value="${esc(it&&it.note||'')}"/></label>
   <div class="rv-l">Revision method</div><div class="rv-meths" id="rvf-m">${Object.entries(METHODS).map(([k,m])=>`<button type="button" data-k="${k}" class="${k===st.method?'on':''}" style="--m:${m.c}"><span>${m.ic}</span><div><b>${m.n}</b><small>${m.f}</small></div></button>`).join('')}</div>
   <div class="rv-md-d" id="rvf-desc"></div><label id="rvf-cw" hidden>Your gaps in days, comma separated<input id="rvf-cu" value="${esc(st.custom)}"/></label>
   <div class="rv-l">Your schedule</div><div class="rv-prev" id="rvf-p"></div>
   <div class="rv-mf"><button data-x>Cancel</button><button class="p" id="rvf-ok">${it?'Save changes':'Add to revision'}</button></div></div>`;
  document.body.appendChild(o);
  const close=()=>o.remove(),q=s=>o.querySelector(s);
  const read=()=>{const cu=q('#rvf-cu').value.split(/[ ,;]+/).map(Number).filter(n=>n>=1&&n<=365);return{subject:q('#rvf-s').value,chapter:q('#rvf-c').value.trim(),method:st.method,start:q('#rvf-d').value||t,exam:q('#rvf-e').value,custom:cu,note:q('#rvf-n').value.trim()}};
  const paint=()=>{const m=METHODS[st.method];q('#rvf-desc').innerHTML=m.ic+' '+m.d;q('#rvf-cw').hidden=st.method!=='custom';
    q('#rvf-m').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.k===st.method));
    const d=read(),tmp={method:d.method,custom:d.custom,start:d.start,exam:d.exam,hist:[],n:0,iv:0,ef:2.5},L=ladder(tmp,7);
    q('#rvf-p').innerHTML=L.length?L.map((x,i)=>`<div><small>REV ${i+1}</small><b>${fdate(x.d)}</b><em>${st.method==='smart'&&i>1?'≈ ':''}+${x.g}d</em></div>`).join('')+(st.method==='smart'?'<p>Smart Adapt shows the starting path — after each revision your 1–5 rating moves the next date.</p>':''):'<p>The exam date is too close for another revision.</p>'};
  o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))close();const k=e.target.closest('[data-k]');if(k){st.method=k.dataset.k;paint()}});
  o.addEventListener('input',paint);o.addEventListener('change',paint);paint();q('#rvf-c').focus();
  q('#rvf-ok').addEventListener('click',()=>{
    const d=read();if(!d.subject){toast('Pick a subject','Add a subject in Focus first.','red');return}
    if(!d.chapter){toast('Name the chapter','Type what you want to revise.','red');q('#rvf-c').focus();return}
    if(d.exam&&d.exam<=d.start){toast('Check dates','The exam must be after the day you studied it.','red');return}
    if(it){Object.assign(it,d);delete it.pin;it.iv=it.method==='smart'?(it.iv||6):0}
    else items().push({id:uid(),subject:d.subject,chapter:d.chapter,method:d.method,custom:d.custom,start:d.start,exam:d.exam,note:d.note,n:0,ef:2.5,iv:0,hist:[],added:t});
    persist();close();V.tab='today';render();toast(it?'Saved':'Added','Scheduled with '+METHODS[d.method].n+'.','green')});
}

/* ---------- boot ---------- */
function boot(){
  if(!D()||!window.nav||!$('page-calendar'))return setTimeout(boot,400);
  items();mount();render();
  if(location.hash==='#revise'){try{window.nav('revise')}catch(e){}}
  window.addEventListener('hashchange',()=>{if(location.hash==='#revise'){try{window.nav('revise')}catch(e){}}});
  const _n=window.nav;window.nav=function(p){const r=_n.apply(this,arguments);if(p==='revise'){V.anim=true;render()}return r};
  $('page-revise').addEventListener('input',e=>{if(e.target.id==='rv-q'){V.q=e.target.value;render()}});
  document.addEventListener('keydown',e=>{
    const pg=$('page-revise');if(!pg||!pg.classList.contains('on'))return;
    const tag=(e.target.tagName||'').toLowerCase();if(tag==='input'||tag==='textarea'||tag==='select'||e.ctrlKey||e.metaKey||e.altKey)return;
    const m=document.querySelector('.rv-modal');
    if(e.key==='Escape'&&m){m.remove();return}
    if(m)return;
    if(e.key==='n'||e.key==='N'){e.preventDefault();openForm(null)}
    else if(e.key==='/'){const q=$('rv-q');if(q){e.preventDefault();q.focus()}}
    else if('123'.includes(e.key)&&e.key){V.tab=['today','upcoming','all'][+e.key-1];render()}
  });
  setInterval(()=>{if(!document.hidden&&!(window.ShadowScroll&&window.ShadowScroll.busy())&&!document.querySelector('.rv-modal')&&document.activeElement.id!=='rv-q')render()},60000);
}
window.addEventListener('load',()=>setTimeout(boot,1000));
})();
