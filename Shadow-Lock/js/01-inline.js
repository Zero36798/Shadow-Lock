
'use strict';
/* ── State ── */
const A={data:null,charts:{},activeNote:null,calView:'month',calDate:new Date(),dragSrc:null,_nfilt:'all',_nst:null};
const RANKS=[{r:'E',m:1},{r:'D',m:8},{r:'C',m:15},{r:'B',m:25},{r:'A',m:40},{r:'S',m:60},{r:'SS',m:85},{r:'SSS',m:120}];
const PMETA={focus:{t:'Focus Timer',s:'Stopwatch · sessions · daily focus'},blocking:{t:'Blocking',s:'Lock mode · allowed sites'},reports:{t:'Study Reports',s:'Time, streaks and consistency'},subjects:{t:'Subjects',s:'Tag and track what you study'},backup:{t:'Backup & Sync',s:'One file, every device'},levels:{t:'Hunter Progression',s:'Ascension roadmap, ranks and XP ledger'},board:{t:'Quest Board',s:'Risk and reward'},dashboard:{t:'Dashboard',s:'Plan · Focus · Reflect'},habits:{t:'Habits',s:'Build your discipline'},study:{t:'Study Log',s:'Track sessions'},quests:{t:'Quests',s:'Complete missions'},achievements:{t:'Achievements',s:'Your records'},analytics:{t:'Analytics',s:'Performance insights'},calendar:{t:'Calendar',s:'Timeline view'},rewards:{t:'Rewards',s:'Spend your XP'},settings:{t:'Settings',s:'Configure system'}};

/* ── Fresh data ── */
function fresh(){
  const t=dk(),tm=(()=>{const d=new Date();d.setDate(d.getDate()+1);return dk(d)})();
  return {v:4,player:{name:'Scholar',lv:1,xp:0,txp:0,avatar:'assets/default-avatar.webp',banner:'assets/default-banner.webp',streak:0,lastDate:t,rank:'E',tasks:0,sh:0},
    settings:{acc:'#4f8ef7',sec:'#7c5cdb',fc:'#F8FBFF',fc2:'#B8C5DC',bg:'assets/default-bg.webp',target:2,mult:1,fontScale:110,sbAlpha:49,sbBlur:16,cardAlpha:52,cardBlur:15,sfx:{on:true,vol:0.5}},
    habits:dHabits(),log:{},notes:[],study:[],quests:dQuests(),qp:{},ach:dAch(),rewards:dRewards(),purchased:[],xph:[{date:t,xp:0}],lvh:[{date:t,lv:1}],xplog:[],rpg:null,questBoard:{tasks:[]},
    cats:[{id:'study',name:'Study',icon:'📚',color:'#4f8ef7',subjects:[]},{id:'mind',name:'Mind',icon:'🧠',color:'#7c5cdb',subjects:[]},{id:'fitness',name:'Fitness',icon:'💪',color:'#22c55e',subjects:[]},{id:'health',name:'Health',icon:'🌙',color:'#f5a524',subjects:[]}],catStat:{},
    nx:{notes:{},cele:[],spark:{},tasks:[
      {id:'plan-start-1',title:'Pick one chapter and read it once',subject:'General',date:t,minutes:30,priority:'High',status:'Planned',notes:'Starter plan. Edit or delete it, then press Focus to start a timer on it.'},
      {id:'plan-start-2',title:'Solve 10 questions from that chapter',subject:'General',date:t,minutes:45,priority:'Normal',status:'Planned',notes:''},
      {id:'plan-start-3',title:'Review your mistakes from yesterday',subject:'General',date:tm,minutes:20,priority:'Normal',status:'Planned',notes:''}]}};
}

function dHabits(){return[
  {id:uid(),icon:'💧',name:'Drink water',desc:'Take a few water breaks today',xp:15,cat:'health',arch:false,order:0},
  {id:uid(),icon:'🚶',name:'Move for 10 minutes',desc:'A short walk or stretch counts',xp:20,cat:'fitness',arch:false,order:1},
  {id:uid(),icon:'📚',name:'Complete one study block',desc:'Start with 25 focused minutes',xp:30,cat:'study',arch:false,order:2},
  {id:uid(),icon:'📝',name:'Review one class note',desc:'Recall the key idea in your own words',xp:20,cat:'mind',arch:false,order:3},
  {id:uid(),icon:'🗓',name:'Choose tomorrow’s first task',desc:'Make the next start easier',xp:15,cat:'mind',arch:false,order:4},
  {id:uid(),icon:'🌙',name:'Make space for rest',desc:'Take a short screen-free wind-down',xp:15,cat:'health',arch:false,order:5},
];}

function dQuests(){return[
  {id:'q1',type:'daily',title:'Scholar',desc:'Log 2 study hours today',reward:100,target:2,icon:'📚',active:true},
  {id:'q2',type:'daily',title:'A Steady Day',desc:'Complete your starter habits today',reward:100,target:6,icon:'⚡',active:true},
  {id:'q3',type:'daily',title:'First Study Session',desc:'Log one study session today',reward:50,target:1,icon:'📖',active:true},
  {id:'q4',type:'daily',title:'One Small Win',desc:'Complete any one active habit today',reward:60,target:1,icon:'✦',active:true},
  {id:'q5',type:'weekly',title:'Consistent',desc:'Maintain a 7-day streak',reward:300,target:7,icon:'🔥',active:true},
  {id:'q6',type:'weekly',title:'Study Marathon',desc:'Log 20 study hours this week',reward:400,target:20,icon:'🧠',active:true},
  {id:'q7',type:'special',title:'Eclipse Warden',desc:'Reach level 30',reward:999,target:30,icon:'👑',active:true},
];}

function dAch(){return[
  {id:'a1',icon:'🌟',name:'First Step',desc:'Complete 25 habits',c:'tasks>=25',xp:50,u:false,ud:null},
  {id:'a2',icon:'🔥',name:'14-Day Streak',desc:'14 consecutive active days',c:'streak>=14',xp:150,u:false,ud:null},
  {id:'a3',icon:'💎',name:'60-Day Streak',desc:'60 consecutive active days',c:'streak>=60',xp:500,u:false,ud:null},
  {id:'a4',icon:'📚',name:'Study Warrior',desc:'150+ total study hours',c:'sh>=150',xp:200,u:false,ud:null},
  {id:'a5',icon:'🧠',name:'Scholar',desc:'500+ total study hours',c:'sh>=500',xp:500,u:false,ud:null},
  {id:'a6',icon:'🌱',name:'Steady Practice',desc:'Be active on 21 different days',c:'ad>=21',xp:300,u:false,ud:null},
  {id:'a7',icon:'🏆',name:'Phantom Vanguard',desc:'Reach Level 15',c:'lv>=15',xp:250,u:false,ud:null},
  {id:'a8',icon:'👑',name:'Wraith Emperor',desc:'Reach Level 50',c:'lv>=50',xp:1000,u:false,ud:null},
  {id:'a10',icon:'⭐',name:'XP Hoarder',desc:'Earn 5,000 total XP',c:'txp>=5000',xp:100,u:false,ud:null},
  {id:'a11',icon:'🌌',name:'Unstoppable',desc:'Earn 50,000 total XP',c:'txp>=50000',xp:500,u:false,ud:null},
  {id:'a12',icon:'✨',name:'Three Good Days',desc:'Show up on 3 different days',c:'ad>=3',xp:100,u:false,ud:null},
];}

function dRewards(){return[
  {id:uid(),icon:'🎮',name:'1 Hour Gaming',desc:'Guilt-free gaming session',cost:200,bought:0},
  {id:uid(),icon:'🍪',name:'Favorite snack',desc:'Enjoy a snack you like',cost:300,bought:0},
  {id:uid(),icon:'📺',name:'Movie Night',desc:'Watch a full movie',cost:250,bought:0},
  {id:uid(),icon:'😴',name:'Sleep In',desc:'Skip morning alarm once',cost:150,bought:0},
  {id:uid(),icon:'🛒',name:'Small Purchase',desc:'Buy something under ₹500',cost:500,bought:0},
  {id:uid(),icon:'🎵',name:'Music Session',desc:'2 hours of music',cost:100,bought:0},
];}

/* ── Utils ── */
function uid(){return Math.random().toString(36).slice(2,11);}
function dk(d=new Date()){const x=new Date(d.getTime()-d.getTimezoneOffset()*60000);return x.toISOString().slice(0,10);}
function fd(s){if(!s)return'';const d=new Date(s+'T00:00:00');return d.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'});}
function el(id){return document.getElementById(id);}
function tx(id,t){const e=el(id);if(e)e.textContent=t;}
function sw(id,p){const e=el(id);if(e)e.style.width=p+'%';}
function clamp(v,a,b){return Math.min(b,Math.max(a,v));}
function stripH(h){const d=document.createElement('div');d.innerHTML=h;return d.textContent||'';}
function c2(m){return window.confirm(m);}
function toB64(f,cb){if(!f)return;const r=new FileReader();r.onload=e=>cb(e.target.result);r.readAsDataURL(f);}

function toast(title,body,type='blue'){
  const c=el('toasts');if(!c)return;
  const t=document.createElement('div');t.className='toast';
  const kind=type==='green'?'green':type==='red'?'red':type==='gold'?'gold':'blue';
  const dot=document.createElement('div');dot.className='tdot '+kind;
  const content=document.createElement('div');
  const heading=document.createElement('div');heading.className='ttitle';heading.textContent=String(title??'');
  content.appendChild(heading);
  if(body!==undefined&&body!==null&&String(body)!==''){
    const detail=document.createElement('div');detail.className='tbody';detail.textContent=String(body);content.appendChild(detail);
  }
  t.append(dot,content);c.appendChild(t);
  setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),250);},3200);
}
function openM(id){el(id)?.classList.add('open');}
function closeM(id){el(id)?.classList.remove('open');}
document.addEventListener('click',e=>{if(e.target.classList.contains('moverlay'))e.target.classList.remove('open');});

/* ── Nav ── */
function nav(p){
  document.querySelectorAll('.page').forEach(x=>x.classList.remove('on'));
  document.querySelectorAll('.ni').forEach(x=>x.classList.remove('on'));
  el('page-'+p)?.classList.add('on');
  document.querySelector(`[data-page="${p}"]`)?.classList.add('on');
  const m=PMETA[p]||{t:p,s:''};tx('pg-t',m.t);tx('pg-s',m.s);
  if(p==='analytics')renderAnalytics();
  if(p==='calendar')renderCal();
  if(p==='quests')renderQuests();
  if(p==='achievements')renderAch();
  if(p==='focus'&&window.FZ)FZ.render();
  if(p==='levels')renderLevels();
  if(p==='board'&&window.QB)QB.render();
  if(p==='rewards')renderRewards();
  if(window.innerWidth<=900)el('sidebar').classList.remove('open');
}

/* ── Theme ── */
function hexA(hex,a){hex=hex.replace('#','');if(hex.length===3)hex=hex.split('').map(c=>c+c).join('');const r=parseInt(hex.slice(0,2),16),g=parseInt(hex.slice(2,4),16),b=parseInt(hex.slice(4,6),16);return`rgba(${r},${g},${b},${a})`;}
function applyTheme(){
  const s=A.data.settings;
  const root=document.documentElement;
  root.style.setProperty('--blue',s.acc||'#4f8ef7');
  root.style.setProperty('--bd',hexA(s.acc||'#4f8ef7',.12));
  root.style.setProperty('--bg',hexA(s.acc||'#4f8ef7',.22));
  root.style.setProperty('--ba',hexA(s.acc||'#4f8ef7',.18));
  root.style.setProperty('--purple',s.sec||'#7c5cdb');
  if(s.bg){document.body.style.backgroundImage=`linear-gradient(rgba(8,13,24,.28),rgba(8,13,24,.40)),url("${s.bg}")`;document.body.style.backgroundSize='cover';document.body.style.backgroundPosition='center';document.body.style.backgroundAttachment='fixed';}
  else{document.body.style.backgroundImage='';}
  applyAppearance();
}
function applyAppearance(){try{applyFont()}catch(e){}
  const s=A.data.settings,root=document.documentElement;
  // Scale authored font sizes only. Avoid document-level zoom, which can disrupt nested scrolling.
  root.style.setProperty('--font-scale',String(clamp(Number(s.fontScale??110),90,140)/100));
  root.style.setProperty('--sb-alpha',String((s.sbAlpha??55)/100));
  root.style.setProperty('--sb-blur',(s.sbBlur??20)+'px');
  root.style.setProperty('--card-alpha',String((s.cardAlpha??86)/100));
  root.style.setProperty('--card-blur',(s.cardBlur??18)+'px');
}
let _appSaveT=null;
function liveTextScale(){
  const s=A.data.settings;
  s.fontScale=clamp(parseInt(el('st-fontscale')?.value,10)||110,90,140);
  tx('fontscale-val',s.fontScale+'%');
  applyAppearance();
  clearTimeout(_appSaveT);
  _appSaveT=setTimeout(save,250);
}
function liveAppearance(){
  const s=A.data.settings;
  s.sbAlpha=parseInt(el('st-sbalpha').value);
  s.sbBlur=parseInt(el('st-sbblur').value);
  s.cardAlpha=parseInt(el('st-cardalpha').value);
  s.cardBlur=parseInt(el('st-cardblur').value);
  applyAppearance();
  tx('sbalpha-val',s.sbAlpha+'%');
  tx('sbblur-val',s.sbBlur+'px');
  tx('cardalpha-val',s.cardAlpha+'%');
  tx('cardblur-val',s.cardBlur+'px');
  clearTimeout(_appSaveT);
  _appSaveT=setTimeout(save,250);
}
let _themePersistTimer=null;
function liveTheme(){
  const acc=el('st-acc')?.value||A.data.settings.acc||'#4f8ef7';
  const sec=el('st-sec')?.value||A.data.settings.sec||'#7c5cdb';
  tx('acc-hex',acc);tx('sec-hex',sec);
  A.data.settings.acc=acc;A.data.settings.sec=sec;applyTheme();
  clearTimeout(_themePersistTimer);_themePersistTimer=setTimeout(()=>save(),180);
}
function setTheme(a,s){A.data.settings.acc=a;A.data.settings.sec=s;el('st-acc').value=a;el('st-sec').value=s;el('acc-hex').textContent=a;el('sec-hex').textContent=s;applyTheme();save();}

/* ── XP & Level ── */
function xpNeed(lv){return Math.floor(160*Math.pow(1.42,lv-1));}
function rankFor(lv){let r=RANKS[0];for(const R of RANKS){if(lv>=R.m)r=R;}return r.r;}
function earnXP(n,reason='XP earned'){
  const p=A.data.player,amt=hardXP(n);
  p.xp+=amt;p.txp+=amt;
  const t=dk(),e=A.data.xph.find(h=>h.date===t);
  if(e)e.xp+=amt;else A.data.xph.push({date:t,xp:amt});
  logXP(amt,reason);
  /* capped at level 1000 so a corrupt or legacy save can't spin this loop for minutes; one popup per award, not one per level */
  let ups=0;while(p.lv<1000&&p.xp>=xpNeed(p.lv)){p.xp-=xpNeed(p.lv);p.lv++;ups++;A.data.lvh.push({date:t,lv:p.lv});}
  if(ups){p.rank=rankFor(p.lv);showLU(p.lv);}
  xpFloat(amt);checkAch();save();updateProfile();
  if(el('page-levels')?.classList.contains('on'))renderLevels();
  return amt;
}
function showLU(lv){tx('lu-num',lv);tx('lu-rank','RANK '+rankFor(lv)+' REACHED');el('lvlup').classList.add('show');toast('Level up!','You are now Level '+lv,'blue');}
function xpFloat(n){const d=document.createElement('div');d.className='xpf';d.textContent='+'+n+' XP';d.style.cssText='left:'+(20+Math.random()*60)+'%;top:'+(30+Math.random()*40)+'%';document.body.appendChild(d);setTimeout(()=>d.remove(),1400);}

/* ── Storage ── */
function save(){try{localStorage.setItem('ss_v3',JSON.stringify(A.data));if(typeof window.__apSaveStatus==='function')window.__apSaveStatus('saved');return true;}catch(e){console.warn('Shadow System save failed:',e);if(typeof window.__apSaveStatus==='function')window.__apSaveStatus('error');return false;}}
function load(){try{const r=localStorage.getItem('ss_v3');const d=r?JSON.parse(r):null;/* a corrupted or hand-edited level (e.g. 999999) would freeze startup */if(d&&d.player&&typeof d.player==='object'){const lv=Math.floor(Number(d.player.lv));if(Number.isFinite(lv)&&lv>1000)d.player.lv=1000;}return cleanData(d);}catch(e){return null;}}
/* Repairs damaged saves/imports: drops null or non-object entries and fills in missing ids/fields so no page crashes on partial data */
function cleanData(d){
  if(!d||typeof d!=='object'||Array.isArray(d))return d;
  const obj=x=>x&&typeof x==='object'&&!Array.isArray(x);
  ['habits','notes','study','quests','rewards','xph','lvh','xplog'].forEach(k=>{if(Array.isArray(d[k]))d[k]=d[k].filter(obj)});
  const sid=()=>Math.random().toString(36).slice(2,11),num=(v,def,min)=>{v=Number(v);return Number.isFinite(v)&&v>=min?v:def};
  (d.habits||[]).forEach(h=>{if(!h.id)h.id=sid();h.name=String(h.name==null?'Untitled habit':h.name);h.icon=h.icon||'•';h.desc=h.desc==null?'':String(h.desc);h.xp=num(h.xp,10,0);h.cat=h.cat||'health';});
  (d.notes||[]).forEach(n=>{if(!n.id)n.id=sid();});
  /* Notes page was removed: drop the notes-only mission/achievement (data in d.notes is kept for backups) */
  if(Array.isArray(d.quests))d.quests=d.quests.filter(q=>q.id!=='q8');
  if(Array.isArray(d.ach))d.ach=d.ach.filter(a=>a.id!=='a9'||a.u);
  (d.study||[]).forEach(e=>{if(!e.id)e.id=sid();if(!e.date)e.date=dk();e.hours=num(e.hours,0,0);});
  (d.rewards||[]).forEach(r=>{if(!r.id)r.id=sid();r.cost=num(r.cost,0,0);r.name=String(r.name==null?'Reward':r.name);});
  (d.quests||[]).forEach(q=>{if(!q.id)q.id=sid();q.title=String(q.title==null?'Quest':q.title);q.type=q.type||'daily';q.target=num(q.target,1,1);q.reward=num(q.reward,0,0);});
  return d;
}
function exportData(){
  if(!A.data)return;
  save();
  const b=new Blob([JSON.stringify(A.data,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');
  a.href=u;a.download='shadow-ascension-protocol-'+dk()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
  toast('Full system exported','Habits, missions, Quest Board, RPG stats, levels and settings are in one save.','green');
}
function importData(f){
  if(!f)return;
  const r=new FileReader();
  r.onload=e=>{try{
    const raw=JSON.parse(e.target.result);let incoming=raw,legacyRpg=null,legacyBoard=null;
    if(raw&&typeof raw==='object'&&!Array.isArray(raw)&&('ss_v3' in raw||'yuvraj.rpg.v1' in raw||'quest-board-v2' in raw)&&!('player' in raw)){
      incoming=raw.ss_v3?JSON.parse(raw.ss_v3):{};
      if(raw['yuvraj.rpg.v1'])try{legacyRpg=JSON.parse(raw['yuvraj.rpg.v1'])}catch(_){}
      if(raw['quest-board-v2'])try{legacyBoard=JSON.parse(raw['quest-board-v2'])}catch(_){}
    }
    if(!incoming||typeof incoming!=='object'||Array.isArray(incoming))throw new Error('Invalid save');
    const known=['player','settings','habits','log','notes','study','quests','qp','ach','rewards','purchased','xph','lvh','xplog','rpg','questBoard'];
    const recognized=known.some(k=>Object.prototype.hasOwnProperty.call(incoming,k));
    if(!recognized&&!legacyRpg&&!legacyBoard)throw new Error('Unrecognized save schema');
    if(incoming.player!=null&&(typeof incoming.player!=='object'||Array.isArray(incoming.player)))throw new Error('Invalid player data');
    if(incoming.settings!=null&&(typeof incoming.settings!=='object'||Array.isArray(incoming.settings)))throw new Error('Invalid settings data');
    if(incoming.habits!=null&&!Array.isArray(incoming.habits))throw new Error('Invalid habits data');
    if(incoming.study!=null&&!Array.isArray(incoming.study))throw new Error('Invalid study data');
    if(incoming.questBoard!=null&&(!incoming.questBoard||!Array.isArray(incoming.questBoard.tasks)))throw new Error('Invalid Quest Board data');
    try{localStorage.setItem('ss_v3.pre-import-backup',JSON.stringify(A.data));}catch(backupError){console.warn('Could not create pre-import backup:',backupError)}
    const base=fresh();
    A.data={...base,...incoming,player:{...base.player,...(incoming.player||{})},settings:{...base.settings,...(incoming.settings||{})}};window.__apClearUndo?.();cleanData(A.data);
    if(!A.data.rpg&&legacyRpg)A.data.rpg=legacyRpg;
    if((!A.data.questBoard||!Array.isArray(A.data.questBoard.tasks)||!A.data.questBoard.tasks.length)&&legacyBoard)A.data.questBoard=legacyBoard;
    if(!Array.isArray(A.data.xplog))A.data.xplog=[];
    if(!A.data.questBoard||!Array.isArray(A.data.questBoard.tasks))A.data.questBoard={tasks:[]};
    A._loadedIntegrated={rpg:!!A.data.rpg,questBoard:!!A.data.questBoard};
    if(window.RPG?.reload)window.RPG.reload();if(window.QB?.reload)window.QB.reload();
    save();bootUI();applyFont();renderLevels();if(window.QB?.render)window.QB.render();if(window.RPG?.render)window.RPG.render();
    toast('System save imported','Refreshing so every page shows the new data.','green');
    setTimeout(()=>{try{location.reload()}catch(_){}},1300);
  }catch(err){console.error('Import failed',err);toast('Import failed','The file is invalid or uses an unsupported format.','red');}}
  ;r.readAsText(f);
}

/* ── Profile UI ── */
function updateProfile(){
  const p=A.data.player,need=xpNeed(p.lv),pct=clamp(Math.round(p.xp/need*100),0,100);
  tx('sb-nm',p.name);tx('sb-rk','RANK '+p.rank);tx('sb-lv','Lv.'+p.lv);sw('sb-xf',pct);
  tx('prof-nm',p.name);tx('prof-role',p.rank+'-RANK HUNTER');
  tx('p-lv',p.lv);tx('p-str',p.streak);tx('p-tasks',p.tasks);tx('p-hrs',Math.floor(p.sh));
  tx('p-xp',p.xp+'/'+need+' XP');tx('p-xp-pct',pct+'%');sw('p-xp-fill',pct);
  const rc=el('prof-rk');if(rc){rc.className='rkc r'+p.rank;rc.textContent='RANK '+p.rank;}
  document.querySelectorAll('.av-el').forEach(av=>{av.innerHTML=p.avatar?`<img src="${p.avatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%"/>`:'⚔';});
  const bn=el('pbanner');if(bn&&p.banner)bn.innerHTML=`<img src="${p.banner}" style="width:100%;height:100%;object-fit:cover;opacity:.45"/>`;
  tx('tb-xp',p.txp.toLocaleString()+' XP');
}

/* ── Daily ── */
function updateDaily(){
  const t=dk(),active=activeH(),log=A.data.log[t]||{};
  const done=active.filter(h=>!!log[h.id]).length,total=active.length;
  const pct=total>0?Math.round(done/total*100):0;
  const sH=todayS(),target=A.data.settings.target||2;
  const txp=(A.data.xph.find(h=>h.date===t)||{}).xp||0;
  tx('day-pct',pct+'%');tx('day-done',done+'/'+total);tx('day-xp',(txp>=0?'+':'')+txp);
  tx('day-str',A.data.player.streak+' days');
  tx('today-lbl',new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}).toUpperCase());
  const ds=el('day-study');if(ds){ds.textContent=sH.toFixed(1)+'h';ds.className='dval '+(sH>=target?'g':sH>=target*.6?'a':'r');}
  const ring=el('day-ring');if(ring){const c=2*Math.PI*42;ring.style.strokeDashoffset=c*(1-pct/100);}
  el('day-warn')?.classList.toggle('hidden',sH>=target);
  tx('nb-h',done+'/'+total);
}
function todayS(){return (Array.isArray(A.data.study)?A.data.study:[]).filter(s=>s&&s.date===dk()).reduce((s,e)=>s+(Number(e.hours)||0),0);}

/* ── Streak ── */
function maintainStreak(){
  const p=A.data.player,t=dk(),yd=new Date();yd.setDate(yd.getDate()-1);const y=dk(yd);
  const log=A.data.log[t]||{},activeToday=activeH().some(h=>!!log[h.id])||todayS()>0;
  if(p.lastDate===t){if(!p.streak&&activeToday)p.streak=1;return;}
  if(activeToday){if(p.lastDate===y)p.streak++;else p.streak=1;p.lastDate=t;}
  else if(p.lastDate<y){p.streak=0;}
}

/* ── Habits ── */
function activeH(){return A.data.habits.filter(h=>!h.arch).sort((a,b)=>a.order-b.order);}
function toggleHabit(id){
  const t=dk();if(!A.data.log[t])A.data.log[t]={};
  const was=!!A.data.log[t][id];A.data.log[t][id]=!was;
  if(!was){const h=A.data.habits.find(h=>h.id===id);if(h){const awarded=earnXP(h.xp,'Habit completed: '+h.name);A.data.habitXP=A.data.habitXP||{};A.data.habitXP[t]=A.data.habitXP[t]||{};A.data.habitXP[t][id]=awarded;A.data.player.tasks++;}maintainStreak();updateQP();}
  else{const h=A.data.habits.find(h=>h.id===id);if(h){const earned=A.data.habitXP?.[t]?.[id];const lostXP=penalXP(Number.isFinite(earned)?earned:h.xp,'Habit unchecked: '+h.name);A.data.player.txp=Math.max(0,(A.data.player.txp||0)-lostXP);A.data.player.tasks=Math.max(0,(A.data.player.tasks||0)-1);if(A.data.habitXP?.[t])delete A.data.habitXP[t][id];}}updateQP();
  save();renderH();renderDashH();updateDaily();updateProfile();refreshQuestViews();
}
function hStreak(id){let s=0,t=new Date();for(let i=0;i<365;i++){const d=new Date(t);d.setDate(d.getDate()-i);const l=A.data.log[dk(d)]||{};if(l[id])s++;else break;}return s;}

function renderH(filter='all'){
  const c=el('hlist');if(!c)return;
  const log=A.data.log[dk()]||{};
  let hs=activeH();
  if(filter==='completed')hs=hs.filter(h=>log[h.id]);
  else if(filter==='pending')hs=hs.filter(h=>!log[h.id]);
  else if(!['all','completed','pending','archived'].includes(filter))hs=hs.filter(h=>h.cat===filter);
  else if(filter==='archived')hs=A.data.habits.filter(h=>h.arch);
  if(!hs.length){c.innerHTML='<div class="empty"><span class="ei">◈</span><div class="et">No habits here</div><div class="ed">Add one to get started</div></div>';return;}
  c.innerHTML=hs.map(h=>{const done=!!log[h.id],str=hStreak(h.id);
    return`<div class="hr${done?' done':''}" data-id="${h.id}" data-on-click="toggleHabit('${h.id}')">
      <span class="dh" data-on-click="event.stopPropagation()">⋮⋮</span>
      <div class="hck">${done?'✓':''}</div>
      <span class="hic">${h.icon}</span>
      <div class="hinfo"><div class="hn">${h.name}</div>${h.desc?`<div class="hdesc">${h.desc}</div>`:''}</div>
      ${str>1?`<span class="hstr">${str}🔥</span>`:''}
      <span class="hxp">+${h.xp}</span>
      <div class="racts" data-on-click="event.stopPropagation()">
        <button class="icb" data-on-click="editH('${h.id}')" title="Edit">✏</button>
        <button class="icb a" data-on-click="archH('${h.id}')" title="Archive">📦</button>
        <button class="icb r" data-on-click="delH('${h.id}')" title="Delete">✕</button>
      </div>
    </div>`;
  }).join('');
  setupDnD();
}
function filterH(f,btn){document.querySelectorAll('#hfbar .chip').forEach(c=>c.classList.remove('on'));btn.classList.add('on');renderH(f);}
function openAddHabit(){el('mh-title').textContent='Add Habit';el('hf-id').value='';el('hf-name').value='';el('hf-icon').value='';el('hf-desc').value='';el('hf-xp').value='30';el('hf-cat').value='health';openM('m-habit');}
function editH(id){const h=A.data.habits.find(h=>h.id===id);if(!h)return;el('mh-title').textContent='Edit Habit';el('hf-id').value=h.id;el('hf-name').value=h.name;el('hf-icon').value=h.icon;el('hf-desc').value=h.desc;el('hf-xp').value=h.xp;el('hf-cat').value=h.cat;openM('m-habit');}
function saveHabit(){
  const id=el('hf-id').value,name=el('hf-name').value.trim();
  if(!name){toast('Required','Enter habit name','red');return;}
  const d={icon:el('hf-icon').value.trim()||'◉',name,desc:el('hf-desc').value.trim(),xp:parseInt(el('hf-xp').value)||30,cat:el('hf-cat').value,arch:false};
  if(id){const i=A.data.habits.findIndex(h=>h.id===id);if(i>-1)A.data.habits[i]={...A.data.habits[i],...d};}
  else A.data.habits.push({id:uid(),order:A.data.habits.length,...d});
  save();renderH();renderDashH();updateDaily();refreshQuestViews();closeM('m-habit');toast(id?'Habit updated':'Habit added',name,'green');
}
function delH(id){if(!c2('Delete this habit?'))return;A.data.habits=A.data.habits.filter(h=>h.id!==id);save();renderH();renderDashH();updateDaily();refreshQuestViews();toast('Deleted','','blue');}
function archH(id){const h=A.data.habits.find(h=>h.id===id);if(!h)return;h.arch=!h.arch;save();renderH();renderDashH();updateDaily();refreshQuestViews();toast(h.arch?'Archived':'Restored',h.name,'blue');}
function setupDnD(){
  document.querySelectorAll('.hr').forEach(row=>{
    const hnd=row.querySelector('.dh');
    if(!hnd)return;
    hnd.addEventListener('mousedown',()=>row.draggable=true);
    row.addEventListener('dragend',()=>{row.classList.remove('dragging');row.draggable=false;});
    row.addEventListener('dragstart',()=>{A.dragSrc=row.dataset.id;row.classList.add('dragging');});
    row.addEventListener('dragover',e=>{e.preventDefault();row.classList.add('dover');});
    row.addEventListener('dragleave',()=>row.classList.remove('dover'));
    row.addEventListener('drop',e=>{e.preventDefault();row.classList.remove('dover');
      if(A.dragSrc&&A.dragSrc!==row.dataset.id){
        const si=A.data.habits.findIndex(h=>h.id===A.dragSrc),di=A.data.habits.findIndex(h=>h.id===row.dataset.id);
        if(si>-1&&di>-1){const[m]=A.data.habits.splice(si,1);A.data.habits.splice(di,0,m);A.data.habits.forEach((h,i)=>h.order=i);save();renderH();}
      }
    });
  });
}
function renderDashH(){
  const c=el('dash-habits');if(!c)return;
  const log=A.data.log[dk()]||{},hs=activeH().slice(0,7);
  if(!hs.length){c.innerHTML='<div class="empty" style="padding:12px 0"><span class="ei" style="font-size:calc(22px * var(--font-scale, 1))">◈</span><div class="et">No habits yet</div></div>';return;}
  c.innerHTML=hs.map(h=>{const done=!!log[h.id];
    return`<div class="hr${done?' done':''}" data-on-click="toggleHabit('${h.id}')">
      <div class="hck">${done?'✓':''}</div><span class="hic">${h.icon}</span>
      <div class="hinfo"><div class="hn">${h.name}</div></div>
      <span class="hxp">+${h.xp}</span>
    </div>`;
  }).join('');
}

/* ── Notes ── */
function renderNL(q='',cf=null){
  const c=el('nlist');if(!c)return;
  const f=cf||A._nfilt||'all';
  let ns=[...A.data.notes];
  if(f!=='all')ns=ns.filter(n=>(n.tags||[]).includes(f)||n.cat===f);
  if(q){const lq=q.toLowerCase();ns=ns.filter(n=>n.title.toLowerCase().includes(lq)||(n.content||'').toLowerCase().includes(lq));}
  ns.sort((a,b)=>{if(a.pin&&!b.pin)return-1;if(!a.pin&&b.pin)return 1;return new Date(b.upd)-new Date(a.upd);});
  if(!ns.length){c.innerHTML='<div class="empty" style="padding:14px"><span class="ei" style="font-size:calc(22px * var(--font-scale, 1))">▤</span><div class="et">No notes</div></div>';return;}
  c.innerHTML=ns.map(n=>{
    const prev=stripH(n.content||'').slice(0,52);
    const tags=(n.tags||[]).map(t=>`<span class="ntag t${t}">${t}</span>`).join('');
    return`<div class="ni2${n.id===A.activeNote?' on':''}" data-on-click="openNote('${n.id}')">
      <div class="nit">${n.pin?'📌 ':''}${n.title||'Untitled'}</div>
      ${prev?`<div class="nip">${prev}</div>`:''}
      <div class="nim">${tags}<span style="font-size:calc(8px * var(--font-scale, 1));color:var(--t4);margin-left:auto">${fd(n.upd?.split('T')[0])}</span></div>
    </div>`;
  }).join('');
}
function filterN(cat,btn){document.querySelectorAll('.nchip').forEach(c=>c.classList.remove('on'));btn.classList.add('on');A._nfilt=cat;renderNL(el('ns-inp')?.value||'');}
function openNote(id){
  const n=A.data.notes.find(n=>n.id===id);if(!n)return;
  A.activeNote=id;el('ed-title').value=n.title||'';el('ed-body').innerHTML=n.content||'';
  el('ed-meta').textContent=(n.cat||'general')+' · '+fd(n.upd?.split('T')[0]);
  el('ed-tags').innerHTML=(n.tags||[]).map(t=>`<span class="ntag t${t}" data-on-click="removeTag('${t}')" style="cursor:pointer">${t} ×</span>`).join('');
  el('pin-btn').textContent=n.pin?'Unpin':'Pin';
  renderNL(el('ns-inp')?.value||'');
}
function newNote(cat='general'){
  const n={id:uid(),title:'',content:'',cat,tags:cat!=='general'?[cat]:[],pin:false,createdAt:new Date().toISOString(),upd:new Date().toISOString()};
  A.data.notes.unshift(n);save();openNote(n.id);renderNL();updateQP();
  setTimeout(()=>el('ed-title')?.focus(),80);
}
function saveNote(){
  if(!A.activeNote)return;const n=A.data.notes.find(n=>n.id===A.activeNote);if(!n)return;
  n.title=el('ed-title').value;n.content=el('ed-body').innerHTML;n.upd=new Date().toISOString();
  save();renderNL();
}
function deleteNote(){
  if(!A.activeNote)return;if(!c2('Delete this note?'))return;
  A.data.notes=A.data.notes.filter(n=>n.id!==A.activeNote);A.activeNote=null;
  el('ed-title').value='';el('ed-body').innerHTML='';el('ed-meta').textContent='No note selected';
  save();renderNL();toast('Deleted','','blue');
}
function pinNote(){if(!A.activeNote)return;const n=A.data.notes.find(n=>n.id===A.activeNote);if(!n)return;n.pin=!n.pin;save();openNote(A.activeNote);}
function addTag(tag){if(!A.activeNote||!tag)return;const n=A.data.notes.find(n=>n.id===A.activeNote);if(!n)return;if(!n.tags.includes(tag))n.tags.push(tag);save();openNote(A.activeNote);}
function removeTag(tag){if(!A.activeNote)return;const n=A.data.notes.find(n=>n.id===A.activeNote);if(!n)return;n.tags=n.tags.filter(t=>t!==tag);save();openNote(A.activeNote);}
function fmt(cmd,val){el('ed-body').focus();document.execCommand(cmd,false,val||null);saveNote();}
function debSave(){clearTimeout(A._nst);A._nst=setTimeout(saveNote,700);}

/* ── Study ── */
function addStudy(){
  const sub=el('sl-sub').value,top=el('sl-top').value.trim(),hrs=Number.parseFloat(el('sl-hrs').value);
  if(!top){toast('Required','Enter a topic','red');return;}if(!Number.isFinite(hrs)||hrs<=0||hrs>24){toast('Invalid duration','Enter more than 0 and no more than 24 hours.','red');return;}
  A.data.study.push({id:uid(),date:dk(),subject:sub,topic:top,hours:hrs});A.data.player.sh+=hrs;
  A.data.study[A.data.study.length-1].xp=earnXP(Math.round(hrs*25));el('sl-top').value='';el('sl-hrs').value='';
  maintainStreak();save();renderStudy();updateDaily();updateQP();refreshQuestViews();
  const t=A.data.settings.target||2;if(todayS()>=t)toast('Target reached!',todayS().toFixed(1)+'h today','green');else toast('Session logged','+'+Math.round(hrs*25)+' XP','blue');
}
function quickLog(){
  const sub=el('qs-sub').value,top=el('qs-top').value.trim(),hrs=Number.parseFloat(el('qs-hrs').value);
  if(!top){toast('Topic required','Enter the topic you studied.','red');el('qs-top').focus();return;}
  if(!Number.isFinite(hrs)||hrs<=0||hrs>24){toast('Invalid duration','Enter a study duration greater than 0 and no more than 24 hours.','red');el('qs-hrs').focus();return;}
  A.data.study.push({id:uid(),date:dk(),subject:sub,topic:top,hours:hrs});A.data.player.sh+=hrs;
  A.data.study[A.data.study.length-1].xp=earnXP(Math.round(hrs*25));el('qs-top').value='';el('qs-hrs').value='';
  maintainStreak();save();renderStudy();updateDaily();updateQP();refreshQuestViews();toast('Logged',hrs+'h '+sub+' · study session recorded','blue');
}
function renderStudy(view='daily'){
  const c=el('sl-body');if(!c)return;
  let entries=(Array.isArray(A.data.study)?A.data.study:[]).filter(s=>s&&typeof s==='object');
  if(view==='daily')entries=entries.filter(s=>s.date===dk());
  else if(view==='weekly'){const w=dk(new Date(Date.now()-7*86400000));entries=entries.filter(s=>s.date>=w);}
  entries=[...entries].sort((a,b)=>new Date(b.date)-new Date(a.date));
  const total=entries.reduce((sum,e)=>sum+(Number(e?.hours)||0),0);tx('sl-total',total.toFixed(1)+'h');
  const col=new Proxy({},{get:(_,k)=>window.SubjectHub?SubjectHub.tint(String(k),.15):'rgba(79,142,247,.13)'});
  const tc=new Proxy({},{get:(_,k)=>window.SubjectHub?SubjectHub.color(String(k)):'var(--blue)'});
  if(!entries.length){c.innerHTML='<tr><td colspan="5" style="text-align:center;color:var(--t3);padding:18px">No sessions yet</td></tr>';return;}
  c.innerHTML=entries.filter(e=>e&&typeof e==='object').map(e=>{
    const clean=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const safeId=String(e.id??'').replace(/[^a-zA-Z0-9_-]/g,'');
    const subject=clean(e.subject),topic=clean(e.topic),hours=Number(e.hours)||0;
    return `<tr data-study-id="${clean(e.id)}">
    <td>${fd(e.date)}</td>
    <td><span class="sbadge" style="background:${col[e.subject]||'var(--b1)'};color:${tc[e.subject]||'var(--t2)'}">${subject}</span></td>
    <td>${topic}</td>
    <td><span class="fm2" style="color:var(--blue)">${hours}h</span></td>
    <td><button class="icb r" data-on-click="delStudy('${safeId}')" aria-label="Delete study session">✕</button></td>
  </tr>`}).join('');
  const warn=el('sw-bar'),target=A.data.settings.target||2,th=todayS();
  if(warn){warn.classList.toggle('hidden',th>=target);warn.textContent='⚠ Today: '+th.toFixed(1)+'h of '+target+'h target — '+(target-th).toFixed(1)+'h remaining';}
}
function delStudy(id){const e=A.data.study.find(s=>s.id===id);if(!e)return;if(!c2('Delete?'))return;A.data.player.sh=Math.max(0,A.data.player.sh-e.hours);A.data.study=A.data.study.filter(s=>s.id!==id);if(Number(e.xp)>0){const lost=penalXP(e.xp,'Study session deleted');A.data.player.txp=Math.max(0,(A.data.player.txp||0)-lost);}save();renderStudy();updateDaily();}
function switchSV(v,btn){document.querySelectorAll('#page-study .vt').forEach(t=>t.classList.remove('on'));btn.classList.add('on');renderStudy(v);}

/* ── Quests ── */
function updateQP(){
  const t=dk(),week=new Date(t+'T12:00:00');week.setDate(week.getDate()-((week.getDay()+6)%7));const weekKey=dk(week);
  A.data.quests.forEach(q=>{if(!q.active)return;
    const p=A.data.qp[q.id]||{count:0,done:null};
    const cycle=q.type==='daily'?t:q.type==='weekly'?weekKey:'ever';
    // Migrate legacy progress without re-awarding a quest already completed in this cycle.
    if(p.cycle==null){
      if(q.type==='daily'){
        p.cycle=t;if(p.done!==t){p.count=0;p.done=null;}
      }else if(q.type==='weekly'){
        const sameWeek=typeof p.done==='string'&&p.done>=weekKey&&p.done<=t;
        p.cycle=weekKey;if(sameWeek)p.done=weekKey;else{p.count=0;p.done=null;}
      }else{p.cycle='ever';if(p.done)p.done='ever';}
    }else if((q.type==='daily'||q.type==='weekly')&&p.cycle!==cycle){p.count=0;p.done=null;}
    p.cycle=cycle;
    // Keep the built-in daily quests tied to actions every profile can actually take.
    if(!q.custom&&q.id==='q1'){
      const goal=p.done===cycle&&Number(p.goalTarget)>0?Number(p.goalTarget):Math.max(1,Number(A.data.settings?.target)||2);
      q.title='Meet your study goal';q.target=goal;p.goalTarget=goal;
      q.desc=`Log ${goal} study hour${goal===1?'':'s'} today`;
    }
    if(!q.custom&&q.id==='q2'){
      q.title='A Steady Day';q.desc='Complete your active habits today';
      q.target=p.done===cycle&&Number(p.goalTarget)>0?Number(p.goalTarget):Math.max(1,activeH().length);
      if(p.done!==cycle)p.goalTarget=q.target;
    }
    if(!q.custom&&q.id==='q3'){q.title='First Study Session';q.desc='Log one study session today';q.icon='📖';q.target=1;}
    if(!q.custom&&q.id==='q4'){q.title='One Small Win';q.desc='Complete any one active habit today';q.icon='✦';q.target=1;}
    let nc=p.count;
    if(q.cat||q.cats){nc=window.Cats?window.Cats.count(q):p.count;}
    else if(q.id==='q1')nc=todayS();
    else if(q.id==='q2'){const log=A.data.log[t]||{};nc=activeH().filter(h=>!!log[h.id]).length;}
    else if(q.id==='q3')nc=A.data.study.filter(s=>s&&s.date===t).length;
    else if(q.id==='q4'){const log=A.data.log[t]||{};nc=activeH().some(h=>!!log[h.id])?1:0;}
    else if(q.id==='q5')nc=A.data.player.streak;
    else if(q.id==='q6')nc=A.data.study.filter(s=>s&&s.date>=weekKey&&s.date<=t).reduce((s,e)=>s+(Number(e.hours)||0),0);
    else if(q.id==='q7')nc=A.data.player.lv;
    else if(q.id==='q8')nc=A.data.notes.length;
    p.count=nc;
    // One reward per daily/weekly cycle; special quests are rewarded only once ever.
    if((!q.custom||q.cat||q.cats)&&p.count>=q.target&&p.done!==cycle){p.done=cycle;p.paid=earnXP(q.reward,'Quest completed: '+q.title);toast('Quest complete',q.title+' · +'+q.reward+' XP','gold');}
    /* FIX: un-ticking a habit / removing study time used to leave the quest reward behind (tick all → +XP → untick all = free XP). Revert it when the progress it was based on is undone. */
    else if((!q.custom||q.cat||q.cats)&&(q.type==='daily'||q.type==='weekly')&&(['q1','q2','q3','q4','q6'].includes(q.id)||q.cat||q.cats)&&p.done===cycle&&p.count<q.target&&p.paid>0){const back=p.paid;p.paid=0;p.done=null;{const lost=penalXP(back,'Quest reverted: '+q.title);A.data.player.txp=Math.max(0,(A.data.player.txp||0)-lost);}}
    A.data.qp[q.id]=p;
  });save();
}
function completeCustomQuest(id){
  const q=A.data.quests.find(x=>x.id===id&&x.custom&&x.active);if(!q)return;
  updateQP();const p=A.data.qp[q.id]||{count:0,done:null,cycle:'ever'};
  if(p.count>=q.target){toast('Already complete',q.title,'blue');return;}
  const cycle=q.type==='daily'?dk():q.type==='weekly'?(()=>{const d=new Date(dk()+'T12:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return dk(d)})():'ever';
  p.count=q.target;p.done=cycle;p.cycle=cycle;A.data.qp[q.id]=p;
  earnXP(q.reward,'Custom quest completed: '+q.title);save();renderQuests();renderDashQ();toast('Quest complete',q.title+' · +'+q.reward+' XP','gold');
}
function isHDone(partial){const log=A.data.log[dk()]||{},h=A.data.habits.find(h=>h.name.includes(partial));return h?!!log[h.id]:false;}
function renderQuests(filter='all'){
  const c=el('qlist');if(!c)return;updateQP();
  const safeText=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  const all=Array.isArray(A.data.quests)?A.data.quests:[];
  const qs=filter==='all'?all:all.filter(q=>q.type===filter);
  c.innerHTML=qs.map(q=>{
    const id=String(q.id??''),type=['daily','weekly','special'].includes(q.type)?q.type:'special';
    const target=Math.max(1,Number(q.target)||1),count=Math.max(0,Number(A.data.qp?.[id]?.count)||0),p=A.data.qp?.[id]||{};
    const cycle=type==='daily'?dk():type==='weekly'?(()=>{const d=new Date(dk()+'T12:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return dk(d)})():'ever';
    const done=p.done===cycle||count>=target;
    const pct=done?100:Math.max(0,Math.min(100,Math.round(count/target*100)));
    const tc=type==='daily'?'qd':type==='weekly'?'qw':'qs2';
    const reward=Math.max(0,Math.round(Number(q.reward)||0));
    return `<div class="qcard${done?' done':''}">
      <div class="qtype ${tc}">${safeText(type)}</div>
      <div class="qt">${safeText(q.icon||'◆')} ${safeText(q.title||'Untitled quest')}</div>
      <div class="qdesc">${safeText(q.desc||'')}</div>${window.Cats?window.Cats.tag(q):''}
      <div class="qbar"><div class="qbf" style="width:${pct}%"></div></div>
      <div class="qft"><span class="qrw">+${reward} XP</span>${q.custom&&!q.cat&&!q.cats&&!done?`<button type="button" class="btn btn-s btn-sm" data-complete-quest="${safeText(id)}">Mark complete</button>`:`<span class="qst${done?' done':''}">${done?'Complete':safeText(count+'/'+target)}</span>`}</div>
    </div>`;
  }).join('')||'<div class="empty"><span class="ei">◆</span><div class="et">No quests</div><div class="ed">Add a custom quest to track a goal.</div></div>';
}
if(!window.__apSafeQuestClickBound){
  window.__apSafeQuestClickBound=true;
  document.addEventListener('click',e=>{const b=e.target.closest('[data-complete-quest]');if(b)completeCustomQuest(b.dataset.completeQuest);});
}
function filterQ(f,btn){document.querySelectorAll('#qfbar .chip').forEach(c=>c.classList.remove('on'));btn.classList.add('on');renderQuests(f);}
function openAddQuest(){el('qf-title').value='';el('qf-desc').value='';el('qf-icon').value='';el('qf-xp').value='100';el('qf-type').value='daily';el('qf-tgt').value='1';openM('m-quest');}
function saveQuest(){
  const title=el('qf-title').value.trim();if(!title){toast('Required','Enter title','red');return;}
  A.data.quests.push({id:'qc_'+uid(),type:el('qf-type').value,title,desc:el('qf-desc').value.trim(),reward:parseInt(el('qf-xp').value)||100,target:parseInt(el('qf-tgt').value)||1,icon:el('qf-icon').value.trim()||'◆',active:true,custom:true});
  save();renderQuests();closeM('m-quest');toast('Quest added',title,'green');
}
function renderDashQ(){
  const c=el('dash-quests');if(!c)return;updateQP();
  const daily=A.data.quests.filter(q=>q.type==='daily').slice(0,4);
  const main=daily.map(q=>{
    const p=A.data.qp[q.id]||{count:0},target=Math.max(1,Number(q.target)||1),done=p.done===(q.type==='daily'?dk():q.type==='weekly'?(()=>{const d=new Date(dk()+'T12:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return dk(d)})():'ever')||p.count>=target,pct=done?100:Math.min(100,Math.round(p.count/target*100));
    return `<div style="padding:7px 0;border-bottom:1px solid var(--b2)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:8px">
        <span style="font-size:calc(12px * var(--font-scale, 1));color:${done?'var(--t3)':'var(--t1)'}">${q.icon} ${q.title}</span>
        <span class="fm2" style="font-size:calc(9px * var(--font-scale, 1));color:${done?'var(--green)':'var(--gold)'}">${done?'Done':p.count+'/'+target}</span>
      </div>
      <div style="height:2px;background:var(--b1);border-radius:1px;overflow:hidden">
        <div style="height:100%;width:${pct}%;background:${done?'var(--green)':'var(--blue)'};border-radius:1px;transition:width .4s"></div>
      </div>
    </div>`;
  }).join('');
  const board=A.data.questBoard?.tasks||[],active=board.filter(t=>t.status==='active').length,done=board.filter(t=>t.status==='done').length,failed=board.filter(t=>t.status==='failed').length;
  const original=`<button class="dash-board-link" data-on-click="nav('board')"><span class="dbl-icon">✦</span><span class="dbl-copy"><b>ORIGINAL QUEST BOARD</b><small>${active} active · ${done} cleared · ${failed} failed</small></span><span class="dbl-open">OPEN ↗</span></button>`;
  c.innerHTML=(main||'<div class="empty" style="padding:10px 0"><span class="ei" style="font-size:calc(20px * var(--font-scale, 1))">◆</span><div class="et">No daily system missions</div></div>')+original;
}
function refreshQuestViews(){
  if(!A?.data)return;
  renderDashQ();
  if(el('page-quests')?.classList.contains('on'))renderQuests();
}

/* ── Achievements ── */
function perfDays(){const hs=activeH();if(!hs.length)return 0;return Object.keys(A.data.log||{}).filter(k=>hs.every(h=>!!A.data.log[k]?.[h.id])).length;}
function activeDaysCount(){
  const days=new Set(),hs=activeH(),today=dk();
  Object.keys(A.data.log||{}).forEach(k=>{if(k<=today&&hs.some(h=>!!A.data.log[k]?.[h.id]))days.add(k);});
  (Array.isArray(A.data.study)?A.data.study:[]).forEach(s=>{if(s&&s.date&&s.date<=today&&(Number(s.hours)||0)>0)days.add(s.date);});
  return days.size;
}
function evalC(c,v){const m=c.match(/(\w+)(>=|<=|>|<|==)(\d+)/);if(!m)return false;const[,f,op,n]=[...m];const val=v[f]||0,num=parseFloat(n);if(op==='>=')return val>=num;if(op==='<=')return val<=num;if(op==='>')return val>num;if(op==='<')return val<num;if(op==='==')return val===num;return false;}
function achVars(){const p=A.data.player,v={tasks:p.tasks,streak:p.streak,sh:p.sh,lv:p.lv,txp:p.txp,notes:A.data.notes.length,pd:perfDays(),ad:activeDaysCount()};try{if(window.Cats)Object.assign(v,window.Cats.vars())}catch(e){}return v;}
function achProg(a,v){const m=String(a.c||'').match(/^(\w+)>=(\d+)$/);if(!m)return'';const n=parseFloat(m[2]),x=Math.min(n,Math.floor(Number(v[m[1]])||0));return `<div class="alk">LOCKED · ${x}/${n}</div><div style="height:3px;border-radius:2px;background:var(--b1);margin-top:5px;overflow:hidden"><div style="height:100%;width:${Math.round(x/n*100)}%;background:var(--blue)"></div></div>`;}
function checkAch(){
  const a6=A.data.ach.find(a=>a.id==='a6'),a12=A.data.ach.find(a=>a.id==='a12');
  if(a6&&!a6.u)Object.assign(a6,{icon:'🌱',name:'Steady Practice',desc:'Be active on 21 different days',c:'ad>=21'});
  if(a12&&!a12.u)Object.assign(a12,{icon:'✨',name:'Three Good Days',desc:'Show up on 3 different days',c:'ad>=3'});
  const v=achVars();
  A.data.ach.forEach(a=>{if(a.u)return;if(evalC(a.c,v)){a.u=true;a.ud=dk();toast('Achievement unlocked!',a.name,'gold');}});
}
function renderAch(){
  const c=el('ach-list');if(!c)return;
  const sorted=[...A.data.ach].sort((a,b)=>(b.u?1:0)-(a.u?1:0)),av=achVars();
  const unlocked=sorted.filter(a=>a.u).length;
  tx('ach-lbl',unlocked+' / '+sorted.length+' unlocked');
  c.innerHTML=sorted.map(a=>`<div class="acard${a.u?' u':' lk'}">
    ${a.u?'<div class="abadge">✓</div>':''}
    <span class="aicon">${a.icon}</span>
    <div class="aname">${a.name}</div>
    <div class="adesc">${a.desc}</div>
    ${a.u?`<div class="axp">+${a.xp} XP · ${fd(a.ud)}</div>`:(achProg(a,av)||'<div class="alk">LOCKED</div>')}
  </div>`).join('');
}

/* ── Rewards ── */
function renderRewards(){
  const c=el('rlist');if(!c)return;
  const avail=A.data.player.xp;tx('shop-xp',avail.toLocaleString()+' XP available');
  c.innerHTML=A.data.rewards.map(r=>{const can=avail>=r.cost;
    return`<div class="rcard${can?'':' dis'}" data-on-click="${can?`buyReward('${r.id}')`:''}" title="${can?'Click to purchase':'Insufficient XP'}">
      <span class="ric">${r.icon}</span><div class="rname">${r.name}</div>
      <div class="rdesc">${r.desc}</div><div class="rcost">+${r.cost} XP</div>
      ${r.bought>0?`<div class="rbought">Purchased ${r.bought}×</div>`:''}
    </div>`;
  }).join('');
  const hc=el('rhist');if(hc){
    const hist=[...A.data.purchased].reverse().slice(0,10);
    if(!hist.length){hc.innerHTML='<div style="text-align:center;color:var(--t3);padding:10px;font-size:calc(11px * var(--font-scale, 1))">No purchases yet</div>';return;}
    hc.innerHTML=hist.map(h=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--b2)">
      <span>${h.icon} ${h.name}</span>
      <span class="fm2" style="font-size:calc(9px * var(--font-scale, 1));color:var(--gold)">−${h.cost} XP · ${fd(h.date)}</span>
    </div>`).join('');
  }
}
function buyReward(id){
  const r=A.data.rewards.find(r=>r.id===id);if(!r)return;
  if(A.data.player.xp<r.cost){toast('Insufficient XP','Need '+r.cost+' XP','red');return;}
  if(!c2('Purchase "'+r.name+'" for '+r.cost+' XP?'))return;
  A.data.player.xp-=r.cost;r.bought++;
  A.data.purchased.push({id:r.id,icon:r.icon,name:r.name,cost:r.cost,date:dk()});
  save();renderRewards();updateProfile();toast('Reward claimed','Enjoy your '+r.name+'!','gold');
}
function openAddReward(){el('rf-id').value='';el('rf-name').value='';el('rf-icon').value='';el('rf-cost').value='100';el('rf-desc').value='';openM('m-reward');}
function saveReward(){
  const id=el('rf-id').value,name=el('rf-name').value.trim();if(!name){toast('Required','Enter name','red');return;}
  const d={icon:el('rf-icon').value.trim()||'🎁',name,desc:el('rf-desc').value.trim(),cost:parseInt(el('rf-cost').value)||100,bought:0};
  if(id){const i=A.data.rewards.findIndex(r=>r.id===id);if(i>-1)A.data.rewards[i]={...A.data.rewards[i],...d};}
  else A.data.rewards.push({id:uid(),...d});
  save();renderRewards();closeM('m-reward');toast(id?'Updated':'Created',name,'green');
}

/* ── Settings ── */
function loadSettings(){
  const s=A.data.settings,p=A.data.player;
  if(el('st-name'))el('st-name').value=p.name;
  if(el('st-acc')){el('st-acc').value=s.acc||'#4f8ef7';el('acc-hex').textContent=s.acc||'#4f8ef7';}
  if(el('st-sec')){el('st-sec').value=s.sec||'#7c5cdb';el('sec-hex').textContent=s.sec||'#7c5cdb';}
  if(el('st-target'))el('st-target').value=s.target||2;
  if(el('st-mult'))el('st-mult').value=s.mult||1;
  if(el('st-fontscale')){el('st-fontscale').value=s.fontScale??110;tx('fontscale-val',(s.fontScale??110)+'%');}
  if(el('st-sbalpha')){
    el('st-sbalpha').value=s.sbAlpha??55;tx('sbalpha-val',(s.sbAlpha??55)+'%');
    el('st-sbblur').value=s.sbBlur??20;tx('sbblur-val',(s.sbBlur??20)+'px');
    el('st-cardalpha').value=s.cardAlpha??86;tx('cardalpha-val',(s.cardAlpha??86)+'%');
    el('st-cardblur').value=s.cardBlur??18;tx('cardblur-val',(s.cardBlur??18)+'px');
  }
  if(el('fc1')){el('fc1').value=s.fc||'#F8FBFF';tx('fc1-hex',(s.fc||'#F8FBFF').toLowerCase());}
  if(el('fc2')){el('fc2').value=s.fc2||'#B8C5DC';tx('fc2-hex',(s.fc2||'#B8C5DC').toLowerCase());}
}
function saveSettings(){
  const p=A.data.player,s=A.data.settings;
  const name=el('st-name')?.value.trim();if(name)p.name=name;
  const target=parseFloat(el('st-target')?.value);if(!(target>=1)){toast('Invalid','Study target must be at least 1 hour','red');return;}
  s.target=target;s.mult=parseFloat(el('st-mult')?.value)||1;
  s.acc=el('st-acc')?.value||s.acc;s.sec=el('st-sec')?.value||s.sec;
  save();applyTheme();updateProfile();updateDaily();refreshQuestViews();toast('Saved','Settings updated','green');
}
function uploadAvatar(i){toB64(i.files[0],d=>{A.data.player.avatar=d;save();updateProfile();toast('Avatar updated','','green')});}
function uploadBanner(i){toB64(i.files[0],d=>{A.data.player.banner=d;save();updateProfile();toast('Banner updated','','green')});}
function uploadBg(i){toB64(i.files[0],d=>{A.data.settings.bg=d;save();applyTheme();toast('Background updated','','green')});}
function clearBg(){A.data.settings.bg=null;save();applyTheme();toast('Background removed','','blue');}
function resetAll(){if(!c2('Reset all SHADOW data? This clears habits, XP, missions, Quest Board tasks, RPG stats and history.'))return;try{['ss_v3','ss_v3.pre-import-backup','yuvraj.rpg.v1','yuvraj.rpg.v1.bak','quest-board-v2'].forEach(k=>localStorage.removeItem(k))}catch(_){}A.data=fresh();if(window.RPG?.reset)window.RPG.reset(false);if(window.QB?.reset)window.QB.reset(false);save();try{window.__shadowResetSync?.().catch(()=>{})}catch(_){}bootUI();applyFont();renderLevels();nav('dashboard');toast('Protocol reset','All modules are now reset together.','blue');}

/* ── Calendar ── */
function renderCal(){
  const v=A.calView,d=A.calDate;
  const months=['January','February','March','April','May','June','July','August','September','October','November','December'];
  tx('cal-title',months[d.getMonth()]+' '+d.getFullYear());
  if(v==='month')renderMonthCal();else if(v==='week')renderWeekCal();else renderDayCal();
}
function renderMonthCal(){
  const c=el('cal-grid');if(!c)return;
  const d=A.calDate,year=d.getFullYear(),month=d.getMonth();
  const first=new Date(year,month,1),totalDays=new Date(year,month+1,0).getDate(),startDay=first.getDay(),today=dk();
  let html=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(s=>`<div class="cdh">${s}</div>`).join('');
  const prev=new Date(year,month,0).getDate();
  for(let i=startDay-1;i>=0;i--)html+=`<div class="cd other">${prev-i}</div>`;
  for(let day=1;day<=totalDays;day++){
    const key=`${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
    const isT=key===today,log=A.data.log[key]||{};
    const done=Object.values(log).filter(Boolean).length,tot=activeH().length;
    const sh=A.data.study.filter(s=>s.date===key).reduce((a,e)=>a+e.hours,0);
    let cls='cd';if(isT)cls+=' today';
    if(done>0&&done>=tot&&tot>0)cls+=' fd hd';else if(done>0)cls+=' pd hd';else if(sh>0)cls+=' hd';
    html+=`<div class="${cls}" data-on-click="calDayClick('${key}')" title="${key}: ${done} habits, ${sh.toFixed(1)}h">${day}</div>`;
  }
  const cells=startDay+totalDays,fill=cells%7===0?0:7-(cells%7);
  for(let i=1;i<=fill;i++)html+=`<div class="cd other">${i}</div>`;
  c.innerHTML=html;
}
function renderWeekCal(){
  const c=el('cal-grid');if(!c)return;
  const d=A.calDate,ws=new Date(d);ws.setDate(d.getDate()-d.getDay());const today=dk();
  let html=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(s=>`<div class="cdh">${s}</div>`).join('');
  for(let i=0;i<7;i++){
    const day=new Date(ws);day.setDate(ws.getDate()+i);const key=dk(day),isT=key===today;
    const log=A.data.log[key]||{},done=Object.values(log).filter(Boolean).length,tot=activeH().length;
    let cls=`cd${isT?' today':''}`;if(done>=tot&&tot>0)cls+=' fd hd';else if(done>0)cls+=' pd hd';
    html+=`<div class="${cls}" style="min-height:65px;align-items:flex-start;padding:7px;flex-direction:column" data-on-click="calDayClick('${key}')">
      <span>${day.getDate()}</span>
      ${done>0?`<span style="font-size:calc(10px * var(--font-scale, 1));color:var(--blue);margin-top:3px">${done}/${tot} habits</span>`:''}
    </div>`;
  }
  c.innerHTML=html;
}
function renderDayCal(){
  const c=el('cal-grid');if(!c)return;
  const key=dk(A.calDate),log=A.data.log[key]||{},study=A.data.study.filter(s=>s.date===key);
  let html=`<div style="grid-column:span 7;padding:2px 0">`;
  html+=`<div class="fm2" style="font-size:calc(10px * var(--font-scale, 1));color:var(--blue);margin-bottom:12px">${fd(key)}</div>`;
  const hs=activeH();
  if(hs.length){
    html+=`<div class="fm2" style="font-size:calc(8px * var(--font-scale, 1));letter-spacing:2px;color:var(--t3);margin-bottom:7px">HABITS</div>`;
    hs.forEach(h=>{const done=!!log[h.id];html+=`<div style="display:flex;align-items:center;gap:9px;padding:7px 0;border-bottom:1px solid var(--b2)"><span style="color:${done?'var(--green)':'var(--t4)'};font-size:calc(11px * var(--font-scale, 1))">${done?'✓':'○'}</span><span style="font-size:calc(15px * var(--font-scale, 1))">${h.icon}</span><span style="font-size:calc(12px * var(--font-scale, 1));color:${done?'var(--t1)':'var(--t3)'}">${h.name}</span></div>`;});
  }
  if(study.length){
    html+=`<div class="fm2" style="font-size:calc(8px * var(--font-scale, 1));letter-spacing:2px;color:var(--t3);margin:13px 0 7px">STUDY</div>`;
    study.forEach(s=>{html+=`<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid var(--b2)"><span style="font-size:calc(12px * var(--font-scale, 1))">${s.subject} — ${s.topic}</span><span class="fm2" style="color:var(--blue)">${s.hours}h</span></div>`;});
  }
  html+=`</div>`;c.innerHTML=html;
}
function calDayClick(key){A.calDate=new Date(key+'T12:00:00');A.calView='day';document.querySelectorAll('[data-cv]').forEach(t=>t.classList.remove('on'));document.querySelector('[data-cv="day"]')?.classList.add('on');renderCal();}
function calNav(dir){const d=A.calDate;if(A.calView==='month')d.setMonth(d.getMonth()+dir);else if(A.calView==='week')d.setDate(d.getDate()+dir*7);else d.setDate(d.getDate()+dir);A.calDate=new Date(d);renderCal();}
function calToday(){A.calDate=new Date();renderCal();}
function setCV(v,btn){A.calView=v;document.querySelectorAll('[data-cv]').forEach(t=>t.classList.remove('on'));btn.classList.add('on');renderCal();}

/* ── Analytics ── */
const CD={responsive:true,maintainAspectRatio:false,animation:{duration:600},
  plugins:{legend:{labels:{color:'#4a5370',font:{family:"Inter,system-ui,sans-serif",size:11},boxWidth:10}},
    tooltip:{backgroundColor:'#10131e',borderColor:'rgba(255,255,255,.06)',borderWidth:1,titleColor:'#e2e6f0',bodyColor:'#8892a8',padding:9,cornerRadius:6,titleFont:{family:"'JetBrains Mono',monospace",size:9},bodyFont:{family:"Inter,system-ui,sans-serif",size:11}}},
  scales:{x:{grid:{color:'rgba(255,255,255,.025)'},ticks:{color:'#4a5370',font:{family:"Inter,system-ui,sans-serif",size:10}}},
    y:{grid:{color:'rgba(255,255,255,.025)'},ticks:{color:'#4a5370',font:{family:"Inter,system-ui,sans-serif",size:10}}}}};

function last30(){return Array.from({length:30},(_,i)=>{const d=new Date();d.setDate(d.getDate()-(29-i));return dk(d);});}
function mkG(canvas,color){const ctx=canvas.getContext('2d'),g=ctx.createLinearGradient(0,0,0,canvas.height);const h=color.replace('#','');const r=parseInt(h.slice(0,2),16),g2=parseInt(h.slice(2,4),16),b=parseInt(h.slice(4,6),16);g.addColorStop(0,`rgba(${r},${g2},${b},.16)`);g.addColorStop(1,`rgba(${r},${g2},${b},0)`);return g;}
function dCh(k){if(A.charts[k]){A.charts[k].destroy();delete A.charts[k];}}

function renderAnalytics(){
  if(typeof Chart==='undefined'){renderAStat();renderHeatmap();toast('Charts unavailable','Chart library could not load — check your internet','gold');return;}
  const days=last30();
  renderAStat();
  // Habit trend
  const hc=el('ch-habit');if(hc){dCh('h');const tot=activeH().length||1;
    A.charts.h=new Chart(hc,{type:'line',data:{labels:days.map(d=>new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})),datasets:[{label:'%',data:days.map(d=>{const l=A.data.log[d]||{};return Math.round(Object.values(l).filter(Boolean).length/tot*100);}),borderColor:'#4f8ef7',backgroundColor:mkG(hc,'4f8ef7'),borderWidth:1.5,pointRadius:2,pointHoverRadius:4,tension:.4,fill:true}]},options:{...CD,plugins:{...CD.plugins,legend:{display:false}},scales:{...CD.scales,y:{...CD.scales.y,min:0,max:100,ticks:{...CD.scales.y.ticks,callback:v=>v+'%'}}}}});}
  // Study bar
  const sc=el('ch-study');if(sc){dCh('s');const subjs=SubjectHub.namesWith(A.data.study),cols=new Proxy({},{get:(_,k)=>SubjectHub.tint(String(k),.65)}),bds=new Proxy({},{get:(_,k)=>SubjectHub.color(String(k))});
    A.charts.s=new Chart(sc,{type:'bar',data:{labels:days.map(d=>new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})),datasets:subjs.map(s=>({label:s,data:days.map(d=>A.data.study.filter(e=>e.date===d&&e.subject===s).reduce((a,e)=>a+e.hours,0)),backgroundColor:cols[s],borderColor:bds[s],borderWidth:1,borderRadius:3}))},options:{...CD,scales:{...CD.scales,x:{...CD.scales.x,stacked:true},y:{...CD.scales.y,stacked:true}}}});}
  // XP
  const xc=el('ch-xp');if(xc){dCh('x');let cum=0;const data=days.map(d=>{const e=A.data.xph.find(h=>h.date===d);cum+=(e?.xp||0);return cum;});
    A.charts.x=new Chart(xc,{type:'line',data:{labels:days.map(d=>new Date(d+'T00:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'})),datasets:[{label:'XP',data,borderColor:'#7c5cdb',backgroundColor:mkG(xc,'7c5cdb'),borderWidth:1.5,pointRadius:1,tension:.4,fill:true}]},options:{...CD,plugins:{...CD.plugins,legend:{display:false}}}});}
  // Subject doughnut
  const dc=el('ch-subj');if(dc){dCh('d');const subjs=SubjectHub.namesWith(A.data.study),tots=subjs.map(s=>A.data.study.filter(e=>e.subject===s).reduce((a,e)=>a+e.hours,0));
    if(tots.some(Boolean))A.charts.d=new Chart(dc,{type:'doughnut',data:{labels:subjs,datasets:[{data:tots,backgroundColor:subjs.map(n=>SubjectHub.tint(n,.7)),borderColor:subjs.map(n=>SubjectHub.color(n)),borderWidth:1.5,hoverOffset:5}]},options:{responsive:true,maintainAspectRatio:false,animation:{duration:600},plugins:{legend:CD.plugins.legend,tooltip:{...CD.plugins.tooltip,callbacks:{label:ctx=>ctx.label+': '+ctx.raw.toFixed(1)+'h'}}},cutout:'62%'}});
    else dc.parentElement.innerHTML='<div class="empty" style="padding:28px 0"><span class="ei" style="font-size:calc(22px * var(--font-scale, 1))">▲</span><div class="et">No study data yet</div></div>';}
  // Level
  const lc=el('ch-lvl');if(lc){dCh('l');const hist=A.data.lvh;if(hist.length)A.charts.l=new Chart(lc,{type:'line',data:{labels:hist.map(h=>fd(h.date)),datasets:[{label:'Level',data:hist.map(h=>h.lv),borderColor:'#dba94a',backgroundColor:mkG(lc,'dba94a'),borderWidth:1.5,pointRadius:3,tension:.1,fill:true,stepped:true}]},options:{...CD,plugins:{...CD.plugins,legend:{display:false}},scales:{...CD.scales,y:{...CD.scales.y,ticks:{...CD.scales.y.ticks,stepSize:1,callback:v=>'Lv.'+v}}}}});}
  // Heatmap
  renderHeatmap();
}
function renderAStat(){
  const p=A.data.player;
  const stats=[{v:bestStreak(),l:'Best streak',c:'var(--blue)'},{v:p.sh.toFixed(1)+'h',l:'Total study',c:'var(--green)'},{v:avgHPD(),l:'Avg habits/day',c:'var(--gold)'},{v:A.data.study.length,l:'Study sessions',c:'var(--purple)'},{v:perfDays(),l:'Perfect days',c:'#22c55e'},{v:p.txp.toLocaleString(),l:'Total XP',c:'var(--gold)'}];
  el('a-stats').innerHTML=stats.map(s=>`<div class="ast"><span class="astv" style="color:${s.c}">${s.v}</span><div class="astl">${s.l}</div></div>`).join('');
}
function bestStreak(){let best=0,cur=0,t=new Date();for(let i=0;i<365;i++){const d=new Date(t);d.setDate(t.getDate()-i);const l=A.data.log[dk(d)]||{};if(Object.values(l).filter(Boolean).length>0){cur++;best=Math.max(best,cur);}else cur=0;}return best;}
function avgHPD(){const days=Object.keys(A.data.log).filter(d=>Object.values(A.data.log[d]).some(Boolean));if(!days.length)return'0';const total=days.reduce((s,d)=>s+Object.values(A.data.log[d]).filter(Boolean).length,0);return(total/days.length).toFixed(1);}
function renderHeatmap(){
  const c=el('hm');if(!c)return;
  const tot=activeH().length||1,today=new Date(),cells=[];
  for(let i=364;i>=0;i--){
    const d=new Date(today);d.setDate(today.getDate()-i);const key=dk(d);
    const log=A.data.log[key]||{},done=Object.values(log).filter(Boolean).length;
    let lv=0;if(done>0)lv=1;if(done/tot>.25)lv=2;if(done/tot>.5)lv=3;if(done>=tot)lv=4;
    const sh=A.data.study.filter(s=>s.date===key).reduce((a,e)=>a+e.hours,0);
    cells.push(`<div class="hmd" data-l="${lv}" title="${key}: ${done} habits, ${sh.toFixed(1)}h" data-on-click="calDayClick('${key}')"></div>`);
  }
  c.innerHTML=cells.join('');
}

/* ── Daily maintenance ── */
function reviewDailyWork(){
  if(!A?.data?.player)return;
  const todayKey=dk();
  if(!A.data.dailyReviewDate){A.data.dailyReviewDate=todayKey;save();return;}
  let cursor=new Date(A.data.dailyReviewDate+'T12:00:00');
  const end=new Date(todayKey+'T12:00:00');
  // Review each elapsed date exactly once; the current day is never penalized.
  while(cursor<end){
    const day=dk(cursor),habits=activeH(),log=A.data.log[day]||{};
    if(habits.length){
      const done=habits.filter(h=>!!log[h.id]).length;
      if(done<habits.length)penalXP(50,`Missed daily work · ${day} (${done}/${habits.length} habits)`);
    }
    A.data.dailyReviewDate=day;save();
    cursor.setDate(cursor.getDate()+1);
  }
  A.data.dailyReviewDate=todayKey;save();
}
function dailyMaint(){
  const p=A.data.player,yd=new Date();yd.setDate(yd.getDate()-1);const y=dk(yd);
  if(p.lastDate&&p.lastDate<y)p.streak=0;
  try{(typeof window.reviewDailyWork==='function'?window.reviewDailyWork:reviewDailyWork)()}catch(e){console.error('Daily work review failed',e)}
  tx('today-lbl',new Date().toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}).toUpperCase());
}

/* ── Boot UI ── */
function bootUI(){
  applyTheme();updateProfile();updateDaily();
  renderH();renderDashH();renderDashQ();renderNL();renderStudy();renderAch();renderQuests();loadSettings();
}

/* ── INIT ── */
document.addEventListener('DOMContentLoaded',()=>{
  const saved=load(),base=fresh();
  A._loadedIntegrated={rpg:!!(saved&&saved.rpg&&typeof saved.rpg==='object'),questBoard:!!(saved&&saved.questBoard&&Array.isArray(saved.questBoard.tasks))};
  A.data=saved?{...base,...saved,player:{...base.player,...(saved.player||{})},settings:{...base.settings,...(saved.settings||{})}}:base;
  // Safety defaults for old saves
  if(!Array.isArray(A.data.habits))A.data.habits=dHabits();
  if(!A.data.log||typeof A.data.log!=='object'||Array.isArray(A.data.log))A.data.log={};
  if(!Array.isArray(A.data.notes))A.data.notes=[];
  if(!Array.isArray(A.data.study))A.data.study=[];
  if(!Array.isArray(A.data.quests))A.data.quests=dQuests();
  if(!A.data.qp||typeof A.data.qp!=='object')A.data.qp={};
  if(!Array.isArray(A.data.ach))A.data.ach=dAch();
  if(!Array.isArray(A.data.xplog))A.data.xplog=[];
  if(!A.data.questBoard||!Array.isArray(A.data.questBoard.tasks))A.data.questBoard={tasks:[]};
  if(!A.data.rpg||typeof A.data.rpg!=='object')A.data.rpg=null;
  if(!A.data.habitXP||typeof A.data.habitXP!=='object')A.data.habitXP={};
  A.data.player.lv=Math.max(1,Math.floor(Number(A.data.player.lv)||1));A.data.player.xp=Math.max(0,Number(A.data.player.xp)||0);A.data.player.txp=Math.max(0,Number(A.data.player.txp)||0);A.data.player.rank=rankFor(A.data.player.lv);
  // Safety defaults for old saves
  if(!A.data.rewards)A.data.rewards=dRewards();
  if(!A.data.purchased)A.data.purchased=[];
  if(!A.data.xph)A.data.xph=[];
  if(!A.data.lvh)A.data.lvh=[];
  if(!A.data.xplog)A.data.xplog=[];
  // Existing saves begin daily accountability from the day this upgraded version first opens.
  if(!A.data.dailyReviewDate)A.data.dailyReviewDate=dk();
  if(!A.data.quests)A.data.quests=dQuests();
  if(!A.data.qp)A.data.qp={};
  if(!A.data.ach)A.data.ach=dAch();
  if(!A.data.settings)A.data.settings={acc:'#4f8ef7',sec:'#7c5cdb',fc:'#F8FBFF',fc2:'#B8C5DC',bg:null,target:2,mult:1,fontScale:110,sbAlpha:55,sbBlur:20,cardAlpha:86,cardBlur:18};
  if(!A.data.settings.fc||A.data.settings.fc.toLowerCase()==='#e2e6f0')A.data.settings.fc='#F8FBFF';
  if(!A.data.settings.fc2||A.data.settings.fc2.toLowerCase()==='#8892a8')A.data.settings.fc2='#B8C5DC';
  if(A.data.settings.sbAlpha==null)A.data.settings.sbAlpha=55;
  if(A.data.settings.sbBlur==null)A.data.settings.sbBlur=20;
  if(A.data.settings.cardAlpha==null)A.data.settings.cardAlpha=86;
  if(A.data.settings.cardBlur==null)A.data.settings.cardBlur=18;
  if(A.data.settings.fontScale==null)A.data.settings.fontScale=110;
  // One-time recovery migration for untouched no-glass defaults from earlier builds.
  if(A.data.settings.appearanceGlassV2!==true){
    if(Number(A.data.settings.cardAlpha)===100&&Number(A.data.settings.cardBlur)===0){A.data.settings.cardAlpha=86;A.data.settings.cardBlur=18;}
    A.data.settings.appearanceGlassV2=true;save();
  }

  dailyMaint();bootUI();

  // Auto-save every 60s
  const minuteTick=()=>{if(document.hidden)return;if((window.ShadowScroll&&window.ShadowScroll.busy())){setTimeout(minuteTick,400);return}(typeof window.reviewDailyWork==='function'?window.reviewDailyWork:reviewDailyWork)();save();updateDaily();updateProfile();renderDashH();renderDashQ();};setInterval(minuteTick,60000);

  // Keyboard shortcuts
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key==='s'){e.preventDefault();saveNote();save();toast('Saved','','green');}
    if(e.key==='Escape'){document.querySelectorAll('.moverlay.open').forEach(m=>m.classList.remove('open'));el('lvlup').classList.remove('show');}
  });

  // Sidebar close on mobile outside click
  document.addEventListener('click',e=>{
    const sb=el('sidebar');
    if(sb.classList.contains('open')&&!sb.contains(e.target)&&!e.target.closest('.mob-toggle'))sb.classList.remove('open');
  });

  // Hide boot
  if(window.__releaseBoot)window.__releaseBoot();else requestAnimationFrame(()=>setTimeout(()=>{el('boot')?.classList.add('out');setTimeout(()=>el('boot')?.remove(),400);},Math.max(0,750-(performance.now()-(window.__bootT||0)))));
});
