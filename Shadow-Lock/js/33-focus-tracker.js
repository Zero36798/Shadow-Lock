/* Focus & Analytics — the Focus Timer page rebuilt (mode tabs, goals, streak, subject health, activity map, study analysis).
   The real timer stays in the extension (FZ.*); this file only paints on top of it and reads the Study Log. */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>n<10?'0'+n:''+n;
const dkey=d=>d.getFullYear()+'-'+p2(d.getMonth()+1)+'-'+p2(d.getDate());
const addDays=(d,n)=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);return x};
const parse=s=>{const a=String(s).split('-');return new Date(+a[0],+a[1]-1,+a[2])};
const hm=h=>{h=+h||0;const m=Math.round(h*60);if(m<=0)return '0m';const a=Math.floor(m/60),b=m%60;return a?(a+'h'+(b?' '+b+'m':'')):(b+'m')};
const hm2=h=>{const m=Math.round((+h||0)*60);return Math.floor(m/60)+'h '+(m%60)+'m'};
const MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const DAYN=['S','M','T','W','T','F','S'];
const GK='ft_goals_v1';
let G=(()=>{try{return Object.assign({weekly:0,streakMin:60},JSON.parse(localStorage.getItem(GK))||{})}catch(e){return{weekly:0,streakMin:60}}})();
const saveG=()=>{try{localStorage.setItem(GK,JSON.stringify(G))}catch(e){}};
const V={mode:'focus',range:'weekly',off:0,sel:null,type:'Questions',brk:null,sound:false};
const D=()=>{try{return A&&A.data&&A.data.study?A.data:null}catch(e){return null}};
const dailyH=()=>{const d=D();return Math.max(.25,Number(d&&d.settings&&d.settings.target)||2)};
const weeklyH=()=>G.weekly>0?G.weekly:dailyH()*7;
const txt=id=>($(id)?.textContent||'').trim();
const subs=()=>{try{return SubjectHub.list()}catch(e){return[]}};
const scol=n=>{try{return SubjectHub.color(n)}catch(e){return '#7c5cdb'}};

/* ---------- data ---------- */
function entries(){const d=D();return d?d.study.filter(e=>e&&e.date&&Number.isFinite(+e.hours)&&+e.hours>0):[]}
function byDate(list){const m={};list.forEach(e=>{(m[e.date]=m[e.date]||{h:0,n:0}).h+=+e.hours;m[e.date].n++});return m}
function range(){
  const t=new Date(),now=new Date(t.getFullYear(),t.getMonth(),t.getDate());let a,b,label,sub;
  if(V.range==='daily'){a=b=V.sel?parse(V.sel):addDays(now,V.off);label=a.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}).toUpperCase().replace(',','');sub=''}
  else if(V.range==='weekly'){const mon=addDays(now,-((now.getDay()+6)%7)+V.off*7);a=addDays(mon,-1);if(now.getDay()===0&&V.off===0){}a=addDays(now,-now.getDay()+V.off*7);b=addDays(a,6);label=MON[a.getMonth()].toUpperCase()+' '+a.getDate()+' – '+MON[b.getMonth()].toUpperCase()+' '+b.getDate()}
  else if(V.range==='monthly'){const m=new Date(now.getFullYear(),now.getMonth()+V.off,1);a=m;b=new Date(m.getFullYear(),m.getMonth()+1,0);label=MON[m.getMonth()].toUpperCase()+' '+m.getFullYear()}
  else{const y=now.getFullYear()+V.off;a=new Date(y,0,1);b=new Date(y,11,31);label=String(y)}
  return{a,b,ka:dkey(a),kb:dkey(b),label}
}
const lvl=h=>h<=0?0:h<2?1:h<4?2:h<6?3:4;

/* ---------- derived stats ---------- */
function stats(){
  const L=entries(),bd=byDate(L),now=new Date(),today=dkey(now);
  const w0=dkey(addDays(now,-((now.getDay()+6)%7)));let weekH=0,weekN=0,todayH=(bd[today]||{h:0}).h;
  L.forEach(e=>{if(e.date>=w0&&e.date<=today){weekH+=+e.hours;weekN++}});
  const need=Math.max(1,G.streakMin)/60;let streak=0,c=new Date(now);
  if(!((bd[dkey(c)]||{h:0}).h>=need))c=addDays(c,-1);
  while((bd[dkey(c)]||{h:0}).h>=need){streak++;c=addDays(c,-1)}
  const last={};L.forEach(e=>{const s=e.subject||'Other';if(!last[s]||e.date>last[s])last[s]=e.date});
  const hrs=new Array(24).fill(0);L.forEach(e=>{if(e.from&&e.to&&e.to>e.from){let t=e.from;while(t<e.to){const dt=new Date(t),nx=Math.min(e.to,new Date(dt.getFullYear(),dt.getMonth(),dt.getDate(),dt.getHours()+1).getTime());hrs[dt.getHours()]+=(nx-t)/3600000;t=nx}}});
  return{L,bd,today,weekH,weekN,todayH,streak,last,hrs,total:L.reduce((a,e)=>a+ +e.hours,0)}
}

/* ---------- skeleton ---------- */
function mount(){
  const pg=$('page-focus');if(!pg)return null;let r=$('ft-root');if(r)return r;
  r=document.createElement('div');r.id='ft-root';r.className='ft';
  r.innerHTML=`<div class="ft-head"><div><div class="ft-h1">Focus &amp; Analytics</div><div class="ft-clock"><b id="ft-time">--:--</b><span id="ft-date"></span></div></div><span class="ft-badge" id="ft-lockb" hidden>🔒 Lock Mode on · +50% XP</span></div>
  <section class="ft-card ft-main" id="ft-main"></section>
  <div id="ft-stats" class="ft-stats"></div>
  <div id="ft-goals" class="ft-row3"></div>
  <section class="ft-card" id="ft-today"></section>
  <div class="ft-two"><section class="ft-card" id="ft-map"></section><section class="ft-card" id="ft-ana"></section></div>
  <div class="ft-two"><section class="ft-card" id="ft-ins"></section><section class="ft-card" id="ft-rec"></section></div>`;
  const first=pg.firstElementChild;pg.insertBefore(r,first);
  r.addEventListener('click',onClick);r.addEventListener('input',onInput);r.addEventListener('change',onInput);
  return r;
}

/* ---------- main timer card ---------- */
const PRE={focus:[25,45,60],short:[5,10,15],long:[15,20,30]},LENKEY={focus:'fMin',short:'sMin',long:'lMin'};
const TO_FZ={focus:'focus',stopwatch:'free',short:'short',long:'long'},FROM_FZ={focus:'focus',free:'stopwatch',short:'short',long:'long'};
function syncMode(){const i=window.FZ&&FZ.info&&FZ.info();if(!i)return;const want=FROM_FZ[i.mode]||'focus';if(V.mode!==want){V.mode=want;renderMain(true)}}
function mainHTML(){
  const sl=subs();
  const tabs=[['focus','Focus'],['stopwatch','Stopwatch'],['short','Short'],['long','Long']];
  const chips=(PRE[V.mode]||PRE.focus).map(m=>`<button class="ft-pre" data-ft="pre" data-m="${m}">${m}</button>`).join('')+`<button class="ft-pre" data-ft="pre" data-m="custom" id="ft-custom">Custom</button>`;
  const subj=sl.map(s=>`<button class="ft-sub" data-ft="sub" data-n="${esc(s.name)}" style="--c:${esc(s.color)}"><i></i>${esc(s.name)}</button>`).join('')||'<span class="ft-mut">Add a subject below</span>';
  const isBrk=V.mode==='short'||V.mode==='long',isSW=V.mode==='stopwatch';
  return `<div class="ft-bar"><div class="ft-tabs">${tabs.map(t=>`<button data-ft="mode" data-m="${t[0]}" class="${V.mode===t[0]?'on':''}">${t[1]}</button>`).join('')}</div>
    <div class="ft-acts"><button class="ft-a amber" data-ft="reports">◷ REPORTS</button><button class="ft-a blue" data-ft="share">⤴ SHARE</button><button class="ft-a green" data-ft="log">＋ LOG</button>
    <button class="ft-i" id="ft-snd" data-ft="sound" title="Music">🎧</button><button class="ft-i" data-ft="full" title="Full-screen focus mode">⤢</button><button class="ft-i" data-ft="lock" title="Distraction lock">🔒</button><button class="ft-i" data-ft="set" title="Goals &amp; settings">⚙</button></div></div>
  <div class="ft-body ${isSW?'sw':''}">
    <div class="ft-time"><div class="ft-big" id="ft-big">25<small>m</small></div>
      <div class="ft-pres" id="ft-pres" ${isSW?'hidden':''}>${chips}<button type="button" class="ft-pre ft-setup" data-ft="setup" title="Set focus, short and long break lengths, and save presets">\u2699 Pomodoro setup</button></div>
      <div class="ft-cyc" id="ft-cyc" ${isSW?'hidden':''}></div>
      <div class="ft-pill" id="ft-tag" ${isSW?'':'hidden'}>∞ COUNTS UP, NO LIMIT</div>
      <div class="ft-meta" id="ft-meta" aria-live="polite"></div></div>
    <div class="ft-mid">
      ${isBrk?`<div class="ft-l">TAKE A BREAK</div><div class="ft-mut">Rest your eyes, stretch, drink water. The break clock is separate and is never saved to your Study Log.</div>`:`
      <div class="ft-l">SELECT SUBJECT</div><div class="ft-subs" id="ft-subs">${subj}</div>
      <div class="ft-planbox" id="ft-plan"></div>
      ${isSW?`<div class="ft-l">SESSION TYPE</div><div class="ft-seg"><button data-ft="type" data-t="Questions" class="q ${V.type==='Questions'?'on':''}">📝 QUESTIONS</button><button data-ft="type" data-t="Theory" class="${V.type==='Theory'?'on':''}">📖 THEORY</button></div>
      <div class="ft-l">CHAPTER <b class="req">*</b></div><input class="ft-in" id="ft-top" maxlength="100" placeholder="Chapter / topic you are working on" autocomplete="off"/>
      <div class="ft-warn" id="ft-warn">⚠ <b>Strict policy:</b> the stopwatch counts up with no limit. Press <u>Save</u> to log it — use Focus mode for sessions that survive a closed tab.</div>`
      :`<div class="ft-l">TOPIC <span class="ft-mut">(optional)</span></div><input class="ft-in" id="ft-top" maxlength="100" placeholder="What are you working on?" autocomplete="off"/>`}`}
    </div>
    <div class="ft-go"><button class="ft-start" id="ft-start" data-ft="start"><span id="ft-sic">▶</span><em id="ft-slb">START</em></button>
      <div class="ft-mini" id="ft-mini" hidden><button data-ft="save">■ Save</button><button data-ft="drop">↺ Discard</button></div></div>
  </div>
  <div class="fz-choice ft-choice" id="ft-choice" role="status" aria-live="polite" hidden></div>
  <details class="ft-lens-d"><summary>Pomodoro setup &amp; saved presets</summary><div class="fz-lens" id="ft-lens"></div></details>`;
}
let lastMainSig='';
function renderMain(force){
  const m=$('ft-main');if(!m)return;
  const sig=V.mode+V.type+subs().map(s=>s.name).join();if(!force&&sig===lastMainSig&&m.firstChild)return;lastMainSig=sig;
  const keep=$('ft-top')?$('ft-top').value:($('fz-top')?$('fz-top').value:'');
  const wasOpen=!!(m.querySelector('.ft-lens-d')&&m.querySelector('.ft-lens-d').open);m.innerHTML=mainHTML();if(wasOpen){const dd=m.querySelector('.ft-lens-d');if(dd)dd.open=true}const t=$('ft-top');if(t){t.value=keep}
  paintTimer(true);try{FZ.render()}catch(e){}
}
function secs(c){const a=c.split(':').map(Number);return a.length===3?a[0]*3600+a[1]*60+a[2]:a[0]*60+a[1]}
const clk=s=>{s=Math.max(0,Math.floor(s));const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?h+':'+p2(m)+':'+p2(x):p2(m)+':'+p2(x)};
let brkTick=null;
function paintTimer(){
  const big=$('ft-big');if(!big)return;
  const I=window.FZ&&FZ.info&&FZ.info();if(!I)return;
  syncMode();
  const t=I.t,bi=I.info,run=I.run,has=I.busy,brk=V.mode==='short'||V.mode==='long',pm=I.prefs;
  const tgtMin=brk?(V.mode==='short'?pm.sMin:pm.lMin):V.mode==='focus'?pm.fMin:0;
  let main,btn=brk?'START BREAK':'START',ic='▶';
  if(has){main=bi.clock.replace(/^(\d+):(\d\d):(\d\d)$/,(m,h,mi,se)=>+h?(+h)+':'+mi+':'+se:mi+':'+se);btn=run?'PAUSE':'RESUME';ic=run?'❚❚':'▶'}
  else main=tgtMin?tgtMin+'<small>m</small>':'00:00';
  if(big.innerHTML!==main)big.innerHTML=main;
  big.classList.toggle('run',run);
  const s=$('ft-slb');if(s&&s.textContent!==btn)s.textContent=btn;const i=$('ft-sic');if(i&&i.textContent!==ic)i.textContent=ic;
  const mn=$('ft-mini');if(mn){if(mn.hidden===has)mn.hidden=!has;const sv=mn.querySelector('[data-ft="save"]');if(sv){const w=brk?'■ End break':'■ Save';if(sv.textContent!==w)sv.textContent=w}}
  const sb=$('ft-start');if(sb)sb.classList.toggle('run',run);
  const lab=V.mode==='stopwatch'?'Stopwatch':bi.label;
  const meta=has?(lab+' \u00b7 '+(bi.hit?(brk?'break over, no rush':'block complete'):run?(brk?'on break':'in progress'):'paused')+(bi.task&&!brk?' \u00b7 '+bi.task:'')):(lab+(tgtMin?' \u00b7 '+tgtMin+' min':' \u00b7 no limit')+(brk?' \u00b7 never counted as study time':''));
  const me=$('ft-meta');if(me&&me.textContent!==meta)me.textContent=meta;
  const pk=LENKEY[V.mode]||'fMin',tm=pm[pk],pl=PRE[V.mode]||PRE.focus;
  document.querySelectorAll('#ft-pres .ft-pre:not(.ft-setup)').forEach(b=>{const m=b.dataset.m;b.classList.toggle('on',m==='custom'?!pl.includes(tm):+m===tm);if(m==='custom'){const w=!pl.includes(tm)?tm+' min':'Custom';if(b.textContent!==w)b.textContent=w}});
  const cy=$('ft-cyc');if(cy&&V.mode!=='stopwatch'){const cl=pm.cycleLen||3,done=Math.min(cl,I.cycle||0);let d='';for(let k=0;k<cl;k++)d+='<i class="'+(k<done?'done':(k===done&&V.mode==='focus'?'cur':''))+'"></i>';
    const nx=V.mode==='focus'?(done+1>=cl?'long break next':'short break next'):V.mode==='short'?'back to focus next':'a new round starts next';
    const tx=(V.mode==='focus'?'Block '+Math.min(done+1,cl)+' of '+cl:V.mode==='short'?done+' of '+cl+' blocks done':'Round complete')+' \u00b7 '+nx;
    const h='<span class="ft-dots">'+d+'</span><span>'+tx+'</span>';if(cy.innerHTML!==h)cy.innerHTML=h}
  const cur=txt('fz-state');document.querySelectorAll('#ft-subs .ft-sub').forEach(b=>{const on=document.querySelector('#fz-subs .fz-sub.on');b.classList.toggle('on',!!on&&on.dataset.name===b.dataset.n);b.disabled=run&&!b.classList.contains('on')});
  const lb=$('ft-lockb');if(lb){const hv=$('fz-lockbadge')?$('fz-lockbadge').hidden:true;if(lb.hidden!==hv)lb.hidden=hv}
  const sn=$('ft-snd');if(sn)sn.classList.toggle('on',!!(window.ShadowMusic&&ShadowMusic.playing()));
}
function toast(a,b,c){try{window.toast&&window.toast(a,b,c||'blue')}catch(e){}}

/* ---------- stats / goals ---------- */
function renderStats(S){
  const pct=Math.min(100,Math.round(S.weekH/weeklyH()*100)),dp=Math.min(100,Math.round(S.todayH/dailyH()*100)),left=Math.max(0,dailyH()-S.todayH);
  $('ft-stats').innerHTML=`<div class="ft-stat big"><div class="ft-sh"><span class="ico">◷</span><small>WEEKLY TOTAL</small></div><b>${hm2(S.weekH)}</b><span>FOCUS TIME</span></div>
   <div class="ft-stat"><div class="ft-sh"><span class="ico b">▤</span><small>COMPLETED</small></div><b>${S.weekN}</b><span>SESSIONS THIS WEEK</span></div>
   <div class="ft-stat"><div class="ft-sh"><span class="ico o">🔥</span><small>MIN ${G.streakMin>=60?(G.streakMin/60).toFixed(G.streakMin%60?1:0)+'H':G.streakMin+'M'} DAILY</small></div><b>${S.streak} Day${S.streak===1?'':'s'}</b><span>CURRENT STREAK</span></div>
   <div class="ft-stat"><div class="ft-sh"><span class="ico g">◎</span><small>TODAY</small></div><b>${hm2(S.todayH)}</b><span>${dp}% OF ${hm(dailyH())} DAILY GOAL</span></div>`;
  const sub=subs(),now=new Date(),peak=S.hrs,pt=peak.reduce((a,b)=>a+b,0);let bi=0;peak.forEach((v,i)=>{if(v>peak[bi])bi=i});
  const tag=h=>{const a=h%12||12;return a+(h<12?' AM':' PM')};
  const health=sub.map(s=>{const l=S.last[s.name];let d=null,t='NEVER',c='red';if(l){d=Math.round((new Date(now.getFullYear(),now.getMonth(),now.getDate())-parse(l))/864e5);t=d===0?'TODAY':d+'d AGO';c=d<=1?'green':d<=4?'amber':'red'}return `<div class="ft-sh2"><i style="background:${esc(s.color)}"></i><span>${esc(s.name)}</span><em class="${c}">${t}</em></div>`}).join('')||'<div class="ft-mut">No subjects yet</div>';
  const ww=Math.min(100,pct);
  $('ft-goals').innerHTML=`<div class="ft-card ft-peak"><div class="ft-ct">☀ Peak Productivity</div><div class="ft-pk"><div class="ft-pkc">${pt>0?'⏰':'⏰'}</div><div><b>${pt>0?tag(bi)+' – '+tag((bi+1)%24):'No Data'}</b><span>${pt>0?Math.round(peak[bi]/pt*100)+'% OF YOUR FOCUS':'0% OF FOCUS'}</span></div></div></div>
   <div class="ft-card"><div class="ft-ct">〜 Subject Health</div><div class="ft-shl">${health}</div></div>
   <div class="ft-card ft-wk"><div class="ft-ct">◎ WEEKLY GOAL: ${hm(weeklyH()).toUpperCase()}</div><div class="ft-pc">${pct}%<small>COMPLETE</small></div><div class="ft-pbar"><i style="width:${ww}%"></i></div>
     <div class="ft-wf"><span class="ft-chip">${hm2(S.weekH).toUpperCase()} THIS WEEK</span><button data-ft="set" class="ft-i sm" title="Edit goals">✎</button></div></div>`;
}

/* ---------- today's activity ---------- */
function renderToday(S){
  const t=S.today,L=S.L.filter(e=>e.date===t),b=new Array(24).fill(0);
  L.forEach(e=>{if(e.from&&e.to&&e.to>e.from){let x=e.from;while(x<e.to){const d=new Date(x),nx=Math.min(e.to,new Date(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours()+1).getTime());if(dkey(d)===t)b[d.getHours()]+=(nx-x)/3600000;x=nx}}});
  const mx=Math.max(.25,...b),tot=L.reduce((a,e)=>a+ +e.hours,0);
  const bars=b.map((v,i)=>`<div class="ft-hb" title="${i}:00 · ${hm(v)}"><i style="height:${Math.max(v?6:0,v/mx*100)}%"></i><span>${i%3===0?(i%12||12)+(i<12?'a':'p'):''}</span></div>`).join('');
  $('ft-today').innerHTML=`<div class="ft-chd"><span class="ft-ct">〜 TODAY'S FOCUS ACTIVITY</span><span class="ft-ct">24H DISTRIBUTION</span></div>
   <div class="ft-chd"><b>Daily Activity</b><span class="ft-chip">◷ Today: ${hm2(tot)}</span></div>
   ${L.length?`<div class="ft-hours">${bars}</div>`:`<div class="ft-empty"><div class="ic">✦</div><b>No sessions logged yet today</b><span>Start your first focus session to see your progress here! 🚀</span></div>`}`;
}

/* ---------- activity map + analysis ---------- */
function cell(d,bd,extra){const k=dkey(d),h=(bd[k]||{h:0}).h;return `<div class="ft-c l${lvl(h)} ${k===dkey(new Date())?'today':''} ${extra||''}" title="${k} · ${hm(h)}" data-day="${k}"><span>${d.getDate()}</span></div>`}
function renderMap(S){
  const R=range(),bd=S.bd,tot=S.L.filter(e=>e.date>=R.ka&&e.date<=R.kb).reduce((a,e)=>a+ +e.hours,0);
  const tabs=['daily','weekly','monthly','yearly'].map(r=>`<button data-ft="range" data-r="${r}" class="${V.range===r?'on':''}">${r.toUpperCase()}</button>`).join('');
  let grid='';
  if(V.range==='weekly'){grid='<div class="ft-wkg">'+Array.from({length:7},(_,i)=>{const d=addDays(R.a,i),k=dkey(d),h=(bd[k]||{h:0}).h;return `<div class="ft-c wk l${lvl(h)} ${k===dkey(new Date())?'today':''}" title="${k}" data-day="${k}"><small>${DAYN[d.getDay()]}</small><b>${d.getDate()}</b><em>${h?hm(h):'—'}</em></div>`}).join('')+'</div>'}
  else if(V.range==='monthly'){const first=R.a,pad=first.getDay();grid='<div class="ft-mg">'+DAYN.map(x=>`<small>${x}</small>`).join('')+Array.from({length:pad},()=>'<div></div>').join('')+Array.from({length:R.b.getDate()},(_,i)=>cell(addDays(first,i),bd)).join('')+'</div>'}
  else if(V.range==='yearly'){const y=R.a.getFullYear(),s=new Date(y,0,1),offs=s.getDay(),days=Math.round((new Date(y,11,31)-s)/864e5)+1,cols=Math.ceil((days+offs)/7);let h='<div class="ft-yg" style="grid-template-columns:repeat('+cols+',1fr)">';for(let c=0;c<cols;c++)for(let r=0;r<7;r++){const n=c*7+r-offs;if(n<0||n>=days){h+='<i class="e"></i>';continue}const d=addDays(s,n),k=dkey(d),v=(bd[k]||{h:0}).h;h+=`<i class="l${lvl(v)}" title="${k} · ${hm(v)}" data-day="${k}"></i>`}grid=h+'</div>'}
  else{const L=S.L.filter(e=>e.date===R.ka).sort((a,b)=>(a.from||0)-(b.from||0));grid=`<div class="ft-led"><div class="ft-ledh"><div><b>Session Ledger</b><small>${L.length} TOTAL SESSIONS</small></div><div class="ft-lt"><b>${hm(tot)}</b><small>TOTAL FOCUS</small></div></div>`+(L.length?L.map(e=>`<div class="ft-ls"><i style="background:${esc(scol(e.subject))}"></i><span><b>${esc(e.topic||'Focus session')}</b><small>${esc(e.subject||'')}${e.from?' · '+new Date(e.from).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):''}</small></span><em>${hm(e.hours)}</em></div>`).join(''):'<div class="ft-mut c">No focus sessions logged this day</div>')+'</div>'}
  $('ft-map').innerHTML=`<div class="ft-chd"><span class="ft-ct">▦ Activity Map</span><div class="ft-tabs sm">${tabs}</div></div>
   <div class="ft-chd"><div><div class="ft-hrs">${hm2(tot)}</div><small class="ft-mut">${esc(R.label)}</small></div><div class="ft-nav">${V.range==='daily'?`<input type="date" class="ft-date" id="ft-pick" value="${R.ka}" max="${dkey(new Date())}"/><button data-ft="today" class="tx">Today</button>`:''}<button data-ft="prev">‹</button><button data-ft="next" ${(V.range==='daily'?R.ka>=dkey(new Date()):V.off>=0)?'disabled':''}>›</button></div></div>
   ${grid}<div class="ft-leg"><span><i class="l1"></i>LOW</span><span><i class="l2"></i>2H</span><span><i class="l3"></i>4H</span><span><i class="l4"></i>6H+</span></div>`;
}
function renderAna(S){
  const R=range(),L=S.L.filter(e=>e.date>=R.ka&&e.date<=R.kb),tot=L.reduce((a,e)=>a+ +e.hours,0),by={};
  L.forEach(e=>{const s=e.subject||'Other';by[s]=(by[s]||0)+ +e.hours});const rows=Object.entries(by).sort((a,b)=>b[1]-a[1]);
  let acc=0;const conic=rows.length?'conic-gradient('+rows.map(([n,h])=>{const a=acc/tot*360;acc+=h;return scol(n)+' '+a+'deg '+(acc/tot*360)+'deg'}).join(',')+')':'';
  let bars=[],keys=[];
  if(V.range==='daily'){for(let i=0;i<12;i++)bars.push({l:i*2%12||12,v:0});L.forEach(e=>{if(e.from&&e.to){let x=e.from;while(x<e.to){const d=new Date(x),nx=Math.min(e.to,new Date(d.getFullYear(),d.getMonth(),d.getDate(),d.getHours()+1).getTime());bars[Math.floor(d.getHours()/2)].v+=(nx-x)/3600000;x=nx}}});bars=bars.map((b,i)=>({l:(i*2)+'h',v:b.v}))}
  else if(V.range==='weekly'){bars=Array.from({length:7},(_,i)=>{const d=addDays(R.a,i);return{l:['SUN','MON','TUE','WED','THU','FRI','SAT'][d.getDay()],v:(S.bd[dkey(d)]||{h:0}).h}})}
  else if(V.range==='monthly'){const n=Math.ceil(R.b.getDate()/7);bars=Array.from({length:n},(_,i)=>({l:'WK '+(i+1),v:0}));L.forEach(e=>{const d=parse(e.date).getDate();bars[Math.min(n-1,Math.floor((d-1)/7))].v+=+e.hours})}
  else{bars=MON.map(m=>({l:m.toUpperCase(),v:0}));L.forEach(e=>{bars[parse(e.date).getMonth()].v+=+e.hours})}
  const mx=Math.max(.1,...bars.map(b=>b.v));
  $('ft-ana').innerHTML=`<div class="ft-chd"><div class="ft-an"><span class="ico">📖</span><div><b>Study Analysis</b><small>Tag Breakdown</small></div></div><span class="ft-chip">${esc(R.label)}</span></div>
   ${V.range==='daily'?(()=>{const g=dailyH(),p=Math.round(tot/g*100);return `<div class="ft-dg"><div class="ft-pbar2"><i style="width:${Math.min(100,p)}%"></i></div><small>${p}% of your ${hm(g)} daily goal${tot>=g?' · goal hit ✓':tot>0?' · '+hm(g-tot)+' short':''}</small></div>`})():''}<div class="ft-k3"><div><small>HOURS</small><b>${hm(tot)}</b></div><div><small>SESSIONS</small><b>${L.length}</b></div><div><small>AVG SESSION</small><b>${L.length?hm(tot/L.length):'0m'}</b></div></div>
   <div class="ft-anr"><div class="ft-donut" style="${conic?'background:'+conic:''}"><div>${rows.length?'<b>'+hm(tot)+'</b>':'<small>NO DATA</small>'}</div></div>
   <div class="ft-bars">${bars.map(b=>`<div class="ft-bar1" title="${esc(b.l)} · ${hm(b.v)}"><i style="height:${Math.max(b.v?5:0,b.v/mx*100)}%"></i><span>${esc(b.l)}</span></div>`).join('')}</div></div>
   ${rows.length?'<div class="ft-legs">'+rows.map(([n,h])=>`<span><i style="background:${esc(scol(n))}"></i>${esc(n)} <b>${hm(h)}</b> · ${Math.round(h/tot*100)}%</span>`).join('')+'</div>':'<div class="ft-mut c">NO SESSIONS</div>'}`;
}

/* ---------- insights + recent ---------- */
function renderIns(S){
  const now=new Date(),t0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  const wk=(o)=>{const a=dkey(addDays(t0,-((t0.getDay()+6)%7)-o*7)),b=dkey(addDays(t0,-((t0.getDay()+6)%7)-o*7+6));return S.L.filter(e=>e.date>=a&&e.date<=b).reduce((x,e)=>x+ +e.hours,0)};
  const tw=wk(0),lw=wk(1),ch=lw>0?Math.round((tw-lw)/lw*100):null;
  let act=0,hit=0;const dow=new Array(7).fill(0);for(let i=0;i<30;i++){const d=addDays(t0,-i),h=(S.bd[dkey(d)]||{h:0}).h;if(h>0)act++;if(h>=dailyH())hit++;dow[d.getDay()]+=h}
  const bd=dow.indexOf(Math.max(...dow)),names=['Sundays','Mondays','Tuesdays','Wednesdays','Thursdays','Fridays','Saturdays'];
  const m30=S.L.filter(e=>e.date>=dkey(addDays(t0,-29)));const by={};m30.forEach(e=>by[e.subject||'Other']=(by[e.subject||'Other']||0)+ +e.hours);
  const top=Object.entries(by).sort((a,b)=>b[1]-a[1])[0],tot30=m30.reduce((a,e)=>a+ +e.hours,0);
  const need=Math.max(0,weeklyH()-tw),dleft=Math.max(1,7-((t0.getDay()+6)%7));
  const cards=[
   ['This week vs last',ch===null?(tw?'First tracked week — keep going':'No data yet'):(ch>=0?'▲ ':'▼ ')+Math.abs(ch)+'%',ch===null?'':(ch>=0?'green':'red'),hm(tw)+' vs '+hm(lw)],
   ['Consistency (30d)',act+'/30 days',act>=20?'green':act>=10?'amber':'red',hit+' days hit your daily goal'],
   ['Best day',tot30>0?names[bd]:'—','blue',tot30>0?'You study most on '+names[bd].toLowerCase():'Log sessions to see'],
   ['Top subject',top?esc(top[0]):'—','blue',top?hm(top[1])+' · '+Math.round(top[1]/tot30*100)+'% of 30 days':'No data'],
   ['To hit weekly goal',need>0?hm(need):'Done ✓',need>0?'amber':'green',need>0?'≈ '+hm(need/dleft)+' per remaining day':'Goal complete — nice work'],
   ['Avg / active day',act?hm(tot30/act):'—','blue','last 30 days']];
  $('ft-ins').innerHTML=`<div class="ft-chd"><span class="ft-ct">✦ Analysis &amp; Insights</span></div><div class="ft-insg">${cards.map(c=>`<div class="ft-ins"><small>${c[0]}</small><b class="${c[2]}">${c[1]}</b><span>${c[3]}</span></div>`).join('')}</div>`;
}
function renderRec(S){
  const L=S.L.slice().sort((a,b)=>(b.to||0)-(a.to||0)||(b.date>a.date?1:-1)).slice(0,7);
  $('ft-rec').innerHTML=`<div class="ft-chd"><span class="ft-ct">◷ Recent sessions</span><button class="ft-link" data-ft="reports">Full reports ›</button></div>`+(L.length?L.map(e=>`<div class="ft-ls"><i style="background:${esc(scol(e.subject))}"></i><span><b>${esc(e.topic||'Study session')}</b><small>${esc(e.subject||'')} · ${esc(e.date)}</small></span><em>${hm(e.hours)}</em></div>`).join(''):'<div class="ft-empty"><div class="ic">✦</div><b>Nothing logged yet</b><span>Start a session or press ＋ LOG to add one.</span></div>');
}
let lastSig='';
function renderAll(force){
  if(!D()||!$('ft-root'))return;const S=stats(),sig=[S.L.length,S.total.toFixed(3),V.range,V.off,V.sel,G.weekly,G.streakMin,dailyH(),subs().length,S.today].join('|');
  if(!force&&sig===lastSig)return;lastSig=sig;
  renderStats(S);renderToday(S);renderMap(S);renderAna(S);renderIns(S);renderRec(S);
}

/* ---------- actions ---------- */
const click=sel=>{const b=document.querySelector(sel);if(b)b.click()};
function ambient(on){
  try{if(!on){if(ambient.n){ambient.n.stop();ambient.n=null}return}
  const C=window.AudioContext||window.webkitAudioContext;ambient.c=ambient.c||new C();const c=ambient.c,len=c.sampleRate*4,buf=c.createBuffer(1,len,c.sampleRate),d=buf.getChannelData(0);let l=0;for(let i=0;i<len;i++){const w=Math.random()*2-1;l=(l+.02*w)/1.02;d[i]=l*3.5}
  const s=c.createBufferSource(),g=c.createGain();s.buffer=buf;s.loop=true;g.gain.value=.35;s.connect(g);g.connect(c.destination);s.start();ambient.n=s}catch(e){}
}
function modal(html,onOk){
  const o=document.createElement('div');o.className='ft-modal';o.innerHTML='<div class="ft-md">'+html+'</div>';document.body.appendChild(o);
  const close=()=>o.remove();o.addEventListener('click',e=>{if(e.target===o||e.target.closest('[data-x]'))close();else if(e.target.closest('[data-ok]')){if(onOk(o)!==false)close()}});
  document.addEventListener('keydown',function k(e){if(e.key==='Escape'){close();document.removeEventListener('keydown',k)}});
  const f=o.querySelector('input,select');if(f)f.focus();return o;
}
function logModal(){
  modal(`<h3>Log a session</h3><label>Subject<select id="ftl-s">${subs().map(s=>`<option>${esc(s.name)}</option>`).join('')}</select></label><label>Minutes<input id="ftl-m" type="number" min="1" max="720" value="30"/></label><label>Chapter / topic<input id="ftl-t" maxlength="100" placeholder="optional"/></label><div class="b"><button data-x>Cancel</button><button class="p" data-ok>Add to log</button></div>`,o=>{
    const m=Math.round(+o.querySelector('#ftl-m').value);if(!(m>0)){toast('Enter minutes','Use a number above zero.','red');return false}
    const d=D();if(!d)return;const hrs=Math.round(m/60*100)/100,sub=o.querySelector('#ftl-s').value,uid=window.uid||(()=>Math.random().toString(36).slice(2,10));
    d.study.push({id:uid(),date:dkey(new Date()),subject:sub,topic:o.querySelector('#ftl-t').value.trim()||'Manual log',hours:hrs,src:'manual'});
    try{d.player.sh+=hrs}catch(e){}try{save();renderStudy&&renderStudy()}catch(e){}
    toast('Session logged',hm(hrs)+' · '+sub,'green');renderAll(true)})
}
function setModal(){
  modal(`<h3>Goals &amp; streak</h3><label>Daily goal (hours)<input id="fts-d" type="number" min=".25" max="24" step=".25" value="${dailyH()}"/></label><label>Weekly goal (hours) <small>0 = daily × 7</small><input id="fts-w" type="number" min="0" max="168" step=".5" value="${G.weekly}"/></label><label>Minutes per day to keep the streak<input id="fts-s" type="number" min="5" max="1440" step="5" value="${G.streakMin}"/></label><div class="b"><button data-x>Cancel</button><button class="p" data-ok>Save goals</button></div>`,o=>{
    const dd=+o.querySelector('#fts-d').value,ww=+o.querySelector('#fts-w').value,ss=+o.querySelector('#fts-s').value;
    if(dd>=.25){try{A.data.settings=A.data.settings||{};A.data.settings.target=dd;save()}catch(e){}}
    G.weekly=ww>=0?ww:0;G.streakMin=ss>=5?ss:60;saveG();toast('Goals saved','Daily '+hm(dailyH())+' · Weekly '+hm(weeklyH()),'green');renderAll(true)})
}
function share(){
  const S=stats(),t=`📚 Focus report — ${new Date().toLocaleDateString('en-US',{month:'short',day:'numeric'})}\nToday: ${hm2(S.todayH)} (${Math.round(S.todayH/dailyH()*100)}% of goal)\nThis week: ${hm2(S.weekH)} · ${Math.round(S.weekH/weeklyH()*100)}% of ${hm(weeklyH())}\nStreak: ${S.streak} day${S.streak===1?'':'s'} · ${S.weekN} sessions`;
  (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>toast('Copied','Your focus report is on the clipboard.','green')).catch(()=>modal('<h3>Share</h3><textarea style="width:100%;height:120px">'+esc(t)+'</textarea><div class="b"><button class="p" data-x>Close</button></div>',()=>true))
}
function setTopic(){const t=$('ft-top'),f=$('fz-top');if(!t||!f)return;let v=t.value.trim();if(V.mode==='stopwatch'&&v)v='['+V.type+'] '+v;f.value=v;f.dispatchEvent(new Event('input',{bubbles:true}))}
function onInput(e){if(e.target.id==='ft-top')setTopic();if(e.target.id==='ft-pick'&&e.target.value){V.sel=e.target.value;renderAll(true)}}
function onClick(e){
  const dc=e.target.closest('[data-day]');if(dc&&!dc.closest('.ft-modal')){V.range='daily';V.sel=dc.dataset.day;renderAll(true);$('ft-map').scrollIntoView({behavior:'smooth',block:'nearest'});return}
  const b=e.target.closest('[data-ft]');if(!b)return;const a=b.dataset.ft,st=txt('fz-state'),run=st==='FOCUSING'||st==='TARGET HIT',has=txt('fz-clock')!=='00:00:00';
  switch(a){
   case 'mode':{const I=FZ.info&&FZ.info();if(!I||I.busy){toast('Block in progress','Save or end this block before switching mode.','blue');break}FZ.setMode(TO_FZ[b.dataset.m]);V.mode=b.dataset.m;renderMain(true);break}
   case 'setup':{const d=document.querySelector('.ft-lens-d');if(d){d.open=!d.open;if(d.open)setTimeout(()=>d.scrollIntoView({block:'nearest',behavior:'smooth'}),60)}break}
   case 'pre':{const I=FZ.info&&FZ.info();if(I&&I.busy){toast('Block in progress','Lengths lock while a block is running.','blue');break}const key=LENKEY[V.mode]||'fMin';let m=b.dataset.m;
     if(m==='custom'){const d=document.querySelector('.ft-lens-d');if(d){d.open=true;setTimeout(()=>{const inp=d.querySelector('[data-len="'+key+'"]');if(inp){inp.focus();inp.select&&inp.select()}d.scrollIntoView({block:'nearest',behavior:'smooth'})},60)}break}
     FZ.setLen(key,+m);setTimeout(()=>paintTimer(),80);break}
   case 'sub':{if(!b.disabled)click('#fz-subs .fz-sub[data-name="'+(window.CSS&&CSS.escape?CSS.escape(b.dataset.n):b.dataset.n)+'"]');setTimeout(paintTimer,120);break}
   case 'type':V.type=b.dataset.t;renderMain(true);setTopic();break;
   case 'start':{
    const I=FZ.info&&FZ.info(),brkM=V.mode==='short'||V.mode==='long';
    if(V.mode==='stopwatch'&&!(I&&I.busy)&&!($('ft-top')&&$('ft-top').value.trim())){const w=$('ft-warn');if(w){w.classList.remove('shake');void w.offsetWidth;w.classList.add('shake','bad')}$('ft-top')&&$('ft-top').focus();break}
    if(!brkM)setTopic();FZ.toggle();setTimeout(paintTimer,150);break}
   case 'save':FZ.stop();setTimeout(()=>{paintTimer();renderAll(true)},400);break;
   case 'drop':FZ.discard();setTimeout(paintTimer,200);break;
   case 'reports':window.FZ&&FZ.reports();break;
   case 'share':share();break;case 'log':logModal();break;case 'set':setModal();break;
   case 'full':click('#fzp-focusbtn');break;
   case 'lock':window.FZ&&FZ.blocking();break;
   case 'sound':window.ShadowMusic&&ShadowMusic.toggle();break;
   case 'range':V.range=b.dataset.r;V.off=0;V.sel=null;renderAll(true);break;
   case 'prev':if(V.range==='daily'){V.sel=dkey(addDays(V.sel?parse(V.sel):new Date(),-1))}else V.off--;renderAll(true);break;
   case 'next':if(V.range==='daily'){const t=dkey(new Date()),n=dkey(addDays(V.sel?parse(V.sel):new Date(),1));if(n<=t){V.sel=n;renderAll(true)}}else if(V.off<0){V.off++;renderAll(true)}break;
   case 'today':V.sel=null;V.off=0;renderAll(true);break;
  }
}


/* ---------- boot ---------- */
function clockTick(){const t=$('ft-time');if(!t)return;const n=new Date(),s=n.toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit'});if(t.textContent!==s)t.textContent=s;const d=$('ft-date');if(d){const x=n.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'}).toUpperCase();if(d.textContent!==x)d.textContent=x}}
function boot(){
  if(!$('page-focus')||!D()||!window.FZ||!window.SubjectHub)return setTimeout(boot,400);
  mount();document.documentElement.classList.add('ft-on');renderMain(true);renderAll(true);clockTick();
  const focusOn=()=>!document.hidden&&$('page-focus')&&$('page-focus').classList.contains('on');
  setInterval(()=>{if(focusOn()){clockTick();paintTimer()}},250);
  document.addEventListener('visibilitychange',()=>{if(focusOn()){try{clockTick();paintTimer();renderMain(false)}catch(e){}}});
  setInterval(()=>{if(focusOn()&&!(window.ShadowScroll&&window.ShadowScroll.busy())){renderMain(false);renderAll(false)}},1500);
  const _r=window.FZ.render;window.FZ.render=function(){const r=_r.apply(this,arguments);try{renderMain(false);renderAll(true)}catch(e){}return r};
}
window.addEventListener('load',()=>setTimeout(boot,900));
})();
