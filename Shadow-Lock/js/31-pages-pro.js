/* Shadow Pro Pages — hero summaries + filters for Missions, Achievements, Rewards.
   Non-destructive: wraps nothing, only adds panels and watches the existing grids. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=v=>Math.max(0,Number(v)||0);
  const fmt=n=>num(n).toLocaleString();
  const D=()=>{try{return (typeof A!=='undefined'&&A&&A.data)?A.data:null}catch(e){return null}};
  const ring=(pct,label,sub)=>`<div class="sp-ring" style="--p:${pct}"><svg viewBox="0 0 120 120" aria-hidden="true"><circle class="t" cx="60" cy="60" r="52"/><circle class="f" cx="60" cy="60" r="52" pathLength="100" stroke-dasharray="${pct} 100"/></svg><div class="sp-ring-c"><b>${label}</b><small>${sub}</small></div></div>`;
  const stat=(ic,k,v,cls)=>`<div class="sp-stat ${cls||''}"><span class="sp-stat-ic">${ic}</span><div><small>${k}</small><b>${v}</b></div></div>`;

  function ensure(id,pageId,beforeSel){
    let h=$(id);if(h)return h;
    const page=$(pageId);if(!page)return null;
    h=document.createElement('section');h.id=id;h.className='sp-hero';
    const ref=beforeSel?page.querySelector(beforeSel):null;
    ref?page.insertBefore(h,ref):page.appendChild(h);return h;
  }

  /* ---------- MISSIONS ---------- */
  function missions(){
    const d=D();if(!d)return;const h=ensure('sp-m-hero','page-quests','#qfbar');if(!h)return;
    const qs=Array.isArray(d.quests)?d.quests:[];
    let done=0,xpOpen=0,xpEarned=0,daily=0,dailyDone=0,weekly=0,weeklyDone=0;
    qs.forEach(q=>{const t=Math.max(1,num(q.target)||1),c=num(d.qp?.[q.id]?.count),ok=c>=t,r=num(q.reward);
      if(ok){done++;xpEarned+=r}else xpOpen+=r;
      if(q.type==='daily'){daily++;if(ok)dailyDone++}if(q.type==='weekly'){weekly++;if(ok)weeklyDone++}});
    const total=qs.length,pct=total?Math.round(done/total*100):0;
    h.className='sp-hero sp-m';
    h.innerHTML=`<div class="sp-hero-main">${ring(pct,pct+'%',done+'/'+total)}
      <div class="sp-hero-txt"><span class="sp-eyebrow">SYSTEM · MISSION CONTROL</span><h2>${pct===100&&total?'All missions cleared':'Complete missions, claim XP'}</h2>
      <p>${total-done>0?`${total-done} mission${total-done===1?'':'s'} left · <b>+${fmt(xpOpen)} XP</b> waiting`:'Nothing left on the board. Add a custom mission to keep the streak going.'}</p>
      <div class="sp-meter"><i style="width:${pct}%"></i></div></div></div>
      <div class="sp-stats">${stat('◆','Daily',dailyDone+' / '+daily,'c-blue')}${stat('◈','Weekly',weeklyDone+' / '+weekly,'c-purple')}${stat('✦','XP earned',fmt(xpEarned),'c-gold')}${stat('⌛','XP available',fmt(xpOpen),'c-green')}</div>`;
  }

  /* ---------- ACHIEVEMENTS ---------- */
  function ach(){
    const d=D();if(!d)return;const h=ensure('sp-a-hero','page-achievements','#ach-list');if(!h)return;
    const list=Array.isArray(d.ach)?d.ach:[];const un=list.filter(a=>a.u);
    const total=list.length,pct=total?Math.round(un.length/total*100):0;
    const xp=un.reduce((s,a)=>s+num(a.xp),0);
    const last=[...un].sort((a,b)=>String(b.ud||'').localeCompare(String(a.ud||'')))[0];
    const nextXp=list.filter(a=>!a.u).reduce((s,a)=>s+num(a.xp),0);
    h.className='sp-hero sp-a';
    h.innerHTML=`<div class="sp-hero-main">${ring(pct,pct+'%',un.length+'/'+total)}
      <div class="sp-hero-txt"><span class="sp-eyebrow">HUNTER · TROPHY ROOM</span><h2>${un.length} achievement${un.length===1?'':'s'} unlocked</h2>
      <p>${last?`Latest: <b>${esc(last.icon||'◇')} ${esc(last.name)}</b>`:'Complete habits, study and missions to unlock your first.'}</p>
      <div class="sp-meter"><i style="width:${pct}%"></i></div></div></div>
      <div class="sp-stats">${stat('✓','Unlocked',un.length,'c-green')}${stat('🔒','Locked',total-un.length,'c-blue')}${stat('✦','XP earned',fmt(xp),'c-gold')}${stat('◈','XP to gain',fmt(nextXp),'c-purple')}</div>`;
    if(!$('sp-a-filter')){const f=document.createElement('div');f.id='sp-a-filter';f.className='sp-filter';
      f.innerHTML='<button class="on" data-f="all">All</button><button data-f="u">Unlocked</button><button data-f="lk">Locked</button>';
      f.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;f.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));$('ach-list').dataset.f=b.dataset.f});
      h.after(f);}
  }

  /* ---------- REWARDS ---------- */
  function rewards(){
    const d=D();if(!d)return;const h=ensure('sp-r-hero','page-rewards','#rlist');if(!h)return;
    const xp=num(d.player?.xp),rw=Array.isArray(d.rewards)?d.rewards:[],hist=Array.isArray(d.purchased)?d.purchased:[];
    const afford=rw.filter(r=>xp>=Math.max(1,num(r.cost)));
    const spent=hist.reduce((s,x)=>s+num(x.cost),0);
    const locked=rw.filter(r=>xp<Math.max(1,num(r.cost))).sort((a,b)=>num(a.cost)-num(b.cost))[0];
    const goalPct=locked?Math.min(100,Math.round(xp/Math.max(1,num(locked.cost))*100)):100;
    h.className='sp-hero sp-r';
    h.innerHTML=`<div class="sp-hero-main"><div class="sp-balance"><small>XP BALANCE</small><b>${fmt(xp)}</b><span>available to spend</span></div>
      <div class="sp-hero-txt"><span class="sp-eyebrow">SYSTEM · REWARD VAULT</span><h2>${locked?`Next goal: ${esc(locked.icon||'🎁')} ${esc(locked.name)}`:(rw.length?'You can afford everything':'Create your first reward')}</h2>
      <p>${locked?`${fmt(Math.max(0,num(locked.cost)-xp))} XP to go · ${fmt(locked.cost)} XP total`:'Treat yourself — you earned it.'}</p>
      <div class="sp-meter gold"><i style="width:${goalPct}%"></i></div></div></div>
      <div class="sp-stats">${stat('🎁','Rewards',rw.length,'c-blue')}${stat('✓','Affordable',afford.length,'c-green')}${stat('🛍','Purchases',hist.length,'c-purple')}${stat('✦','XP spent',fmt(spent),'c-gold')}</div>`;
    if(!$('sp-r-filter')){const f=document.createElement('div');f.id='sp-r-filter';f.className='sp-filter';
      f.innerHTML='<button class="on" data-f="all">All</button><button data-f="can">Affordable</button><button data-f="dis">Out of reach</button>';
      f.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;f.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));$('rlist').dataset.f=b.dataset.f});
      h.after(f);}
    const hh=document.querySelector('#page-rewards .sth:not(:first-child), #page-rewards > .sth');
  }

  let t=null;
  function refresh(){clearTimeout(t);t=setTimeout(()=>{try{missions();ach();rewards()}catch(e){console.warn('pages-pro',e)}},30)}
  function boot(){
    ['qlist','ach-list','rlist','rhist'].forEach(id=>{const n=$(id);if(n)new MutationObserver(refresh).observe(n,{childList:true})});
    document.addEventListener('click',()=>setTimeout(refresh,80),true);
    refresh();setTimeout(refresh,600);setTimeout(refresh,1800);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();

/* ---------- Calendar · Week Plate (fills the space under the week grid) ---------- */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad=n=>n<10?'0'+n:''+n;
  const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const fh=h=>{h=+h||0;if(h<=0)return '0h';if(h<1)return Math.round(h*60)+'m';return (Math.round(h*10)/10)+'h'};
  const DOW=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const PAL=['#4f8ef7','#a78bfa','#43d9a3','#ffd166','#ff7a90','#62d6ff','#ff9d4d'];
  const D=()=>{try{return A&&A.data?A.data:null}catch(e){return null}};
  const scol=(n,i)=>{try{const s=window.SubjectHub&&SubjectHub.byName&&SubjectHub.byName(n);if(s&&/^#[0-9a-f]{6}$/i.test(s.color||''))return s.color}catch(e){}return PAL[i%PAL.length]};

  function build(){
    const body=document.querySelector('#page-calendar .cal-body'),grid=$('cal-grid');if(!body||!grid)return;
    let plate=$('sp-week-plate');
    if(!plate){plate=document.createElement('section');plate.id='sp-week-plate';plate.className='card sp-plate';body.appendChild(plate)}
    const isWeek=grid.classList.contains('week');plate.hidden=!isWeek;if(!isWeek)return;
    const d=D();if(!d)return;
    const base=new Date(A.calDate.getTime());base.setDate(base.getDate()-base.getDay());
    const days=[...Array(7)].map((_,i)=>{const x=new Date(base.getTime());x.setDate(x.getDate()+i);return x});
    const habits=(d.habits||[]).filter(h=>!h.arch),today=key(new Date());
    const study={};(d.study||[]).forEach(s=>{if(s&&s.date)(study[s.date]=study[s.date]||[]).push(s)});
    const info=days.map(x=>{const k=key(x),log=(d.log||{})[k]||{};let done=0;habits.forEach(h=>{if(log[h.id])done++});
      const hrs=(study[k]||[]).reduce((s,e)=>s+(+e.hours||0),0);return{k,x,done,hrs}});
    const totH=info.reduce((s,i)=>s+i.hrs,0),totD=info.reduce((s,i)=>s+i.done,0),possible=habits.length*7;
    const best=[...info].sort((a,b)=>b.hrs-a.hrs)[0],maxH=Math.max(.01,...info.map(i=>i.hrs));
    const subj={};info.forEach(i=>(study[i.k]||[]).forEach(e=>{const n=e.subject||e.subj||'Other';subj[n]=(subj[n]||0)+(+e.hours||0)}));
    const subs=Object.entries(subj).sort((a,b)=>b[1]-a[1]).slice(0,6),maxS=Math.max(.01,...subs.map(s=>s[1]));
    const hpct=possible?Math.round(totD/possible*100):0;
    const range=MON[days[0].getMonth()]+' '+days[0].getDate()+' – '+MON[days[6].getMonth()]+' '+days[6].getDate();
    plate.innerHTML=`<div class="spp-head"><div><span class="sp-eyebrow">WEEK PLATE</span><h3>Week at a glance</h3></div><span class="spp-range">${range}</span></div>
    <div class="spp-kpis">
      <div><small>STUDY</small><b>${fh(totH)}</b><span>${fh(totH/7)} / day</span></div>
      <div><small>HABITS</small><b>${totD}<em>/${possible}</em></b><span>${hpct}% done</span></div>
      <div><small>BEST DAY</small><b>${best&&best.hrs>0?DOW[best.x.getDay()]:'—'}</b><span>${best&&best.hrs>0?fh(best.hrs):'no study yet'}</span></div>
      <div><small>FULL DAYS</small><b>${info.filter(i=>habits.length&&i.done===habits.length).length}</b><span>every habit done</span></div></div>
    <div class="spp-cols">
      <div class="spp-box"><div class="spp-t">STUDY PER DAY</div><div class="spp-bars">${info.map(i=>`<div class="spp-bar${i.k===today?' today':''}${i.hrs?'':' empty'}" title="${DOW[i.x.getDay()]} ${i.x.getDate()}: ${fh(i.hrs)}"><span class="v">${i.hrs?fh(i.hrs):''}</span><i style="height:${Math.max(4,i.hrs/maxH*100)}%"></i><em>${DOW[i.x.getDay()][0]}</em></div>`).join('')}</div></div>
      <div class="spp-box"><div class="spp-t">BY SUBJECT</div>${subs.length?subs.map((s,i)=>`<div class="spp-row"><span class="n">${esc(s[0])}</span><div class="tr"><i style="width:${s[1]/maxS*100}%;background:${scol(s[0],i)}"></i></div><b>${fh(s[1])}</b></div>`).join(''):'<div class="spp-empty">No study logged this week yet.<br>Start the timer — it lands here.</div>'}</div>
    </div>
    <div class="spp-habits"><div class="spp-t">HABIT COMPLETION</div><div class="spp-dots">${info.map(i=>{const p=habits.length?i.done/habits.length:0;return `<div class="${i.k===today?'today':''}"><div class="ring" style="--p:${Math.round(p*100)}"><b>${habits.length?Math.round(p*100):0}</b></div><em>${DOW[i.x.getDay()]}</em></div>`}).join('')}</div></div>`;
  }
  let t=null;const go=()=>{clearTimeout(t);t=setTimeout(()=>{try{build()}catch(e){console.warn('week plate',e)}},40)};
  function boot(){const g=$('cal-grid');if(g)new MutationObserver(go).observe(g,{childList:true,attributes:true,attributeFilter:['class']});
    document.addEventListener('click',e=>{if(e.target.closest('#page-calendar'))setTimeout(go,120)},true);go();setTimeout(go,800)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
