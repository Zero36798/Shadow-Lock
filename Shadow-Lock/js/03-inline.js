
/* SHADOW: ASCENSION PROTOCOL — usability and engagement layer */
(function(){
  'use strict';

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const todayKey = () => typeof dk === 'function' ? dk() : new Date().toISOString().slice(0,10);
  let apSaveState='saved',apSaveTime=null;
  window.__apSaveStatus=function(state){
    apSaveState=state;
    if(state==='saved')apSaveTime=new Date();
    const n=el('ap-save-status');if(!n)return;
    n.dataset.state=state;
    if(state==='error'){
      n.textContent='! SAVE FAILED';
      n.title='Browser storage could not save the latest change. Export a backup and check available storage.';
    }else{
      n.textContent='✓ SAVED LOCALLY';
      n.title='Saved in this browser'+(apSaveTime?' · '+apSaveTime.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit',second:'2-digit'}):'');
    }
  };

  /* Compact rank map: all levels remain available, but rank tiers are collapsible. */
  window.renderLevels = function renderLevelsEnhanced(){
    const host = el('level-content');
    if(!host || !A || !A.data || !A.data.player) return;
    const p=A.data.player, need=Math.max(1,Number(xpNeed(p.lv))||160);
    const xp=Math.max(0,Number(p.xp)||0), pct=Math.max(0,Math.min(100,xp/need*100));
    const total=levelStartXP(p.lv)+xp;
    const log=Array.isArray(A.data.xplog)?A.data.xplog:[];
    const penalties=Math.abs(log.filter(x=>Number(x.amount)<0).reduce((a,x)=>a+Number(x.amount||0),0));
    const levels=[1,8,15,25,40,60,85,120];
    const ranks=RANKS.map((r,i)=>({name:r.r,start:r.m,end:i<RANKS.length-1?RANKS[i+1].m-1:Math.max(120,p.lv+8)}));
    const tiers=ranks.map((t,i)=>{
      const active=p.lv>=t.start&&p.lv<=t.end;
      const cleared=p.lv>t.end;
      const unlocked=p.lv>=t.start;
      const reached=Math.max(0,Math.min(t.end,p.lv)-t.start+1);
      const totalLevels=t.end-t.start+1;
      const cells=[];
      for(let lv=t.start;lv<=t.end;lv++){
        const state=lv===p.lv?'current':lv<p.lv?'reached':'locked';
        const threshold=levelStartXP(lv);
        cells.push(`<div class="ap-level ${state}${levels.includes(lv)?' milestone':''}" title="Level ${lv} · ${esc(formatXP(threshold))} total XP threshold" aria-label="Level ${lv}, ${state}"><b>${String(lv).padStart(3,'0')}</b><small>${esc(formatXP(threshold))} XP</small>${levels.includes(lv)?'<i>RANK</i>':''}${state==='current'?'<span class="ap-you">YOU</span>':''}</div>`);
      }
      const status=active?`CURRENT · LV ${p.lv}`:cleared?'CLEARED':unlocked?'AVAILABLE':'LOCKED';
      return `<details class="ap-tier ${active?'is-active':''} ${cleared?'is-cleared':''}" ${active?'open':''}><summary><span class="ap-emblem">${esc(t.name)}</span><span class="ap-tier-info"><b>${esc(t.name)}-RANK</b><small>LEVEL ${t.start}–${t.end} · ${reached}/${totalLevels} REACHED</small></span><span class="ap-tier-status">${status}</span><span class="ap-tier-chevron">⌄</span></summary><div class="ap-tier-bar"><i style="width:${Math.max(0,Math.min(100,reached/Math.max(1,totalLevels)*100))}%"></i></div><div class="ap-level-grid">${cells.join('')}</div></details>`;
    }).join('');
    const showAll=!!window.__apShowFullLedger, visible=showAll?log:log.slice(0,8);
    host.innerHTML=`
      <header class="ap-head"><div><div class="ap-eyebrow">SHADOW · ASCENSION PROTOCOL</div><h1>HUNTER PROGRESSION</h1><p>A clear map of your progress, rank thresholds and XP history.</p></div><span class="ap-rank-pill">${esc(p.rank)}-RANK</span></header>
      <section class="ap-hero"><div class="ap-hero-main"><div class="ap-eyebrow">CURRENT STATUS</div><div class="ap-level-line"><strong>${Math.max(1,Number(p.lv)||1)}</strong><div><b>${esc(p.rank)}-RANK HUNTER</b><small>${esc(formatXP(Math.max(0,need-xp)))} XP TO NEXT LEVEL</small></div></div><div class="ap-progress"><i style="width:${pct}%"></i></div><div class="ap-progress-label"><span>${esc(formatXP(xp))} / ${esc(formatXP(need))} XP</span><b>${Math.floor(pct)}%</b></div></div><div class="ap-metrics"><div><small>LEVEL XP</small><b>${esc(formatXP(total))}</b><span>Current level threshold + progress</span></div><div><small>LIFETIME XP EARNED</small><b>${esc(formatXP(p.txp||0))}</b><span>Lifetime rewards</span></div><div><small>PAST XP CHANGES</small><b>${esc(formatXP(penalties))}</b><span>Recorded adjustments</span></div></div></section>
      <section class="ap-tip"><span class="ap-tip-icon">✦</span><div><b>PROGRESSION RULES</b><p>Habits, study sessions and missions earn XP. Your daily milestone uses 80% of active habits plus your study goal. ${A.data.settings?.dailyPenaltyEnabled===true?'Missed-day penalties are on and can reduce XP or stats; recovery days are excluded.':'Missed-day XP penalties are off by default. You can opt in under Settings if they help you.'} Missions with due dates can fail when overdue; you can review or edit them on the Quest Board.</p><small>LAST DAILY REVIEW · ${esc(A.data.dailyReviewDate||todayKey())}</small></div><button class="ap-text-btn" data-on-click="nav('settings')">Adjust rules ↗</button></section>
      <div class="ap-section-heading"><div><div class="ap-eyebrow">THE RANK LADDER</div><h2>ASCENSION MAP</h2><p>Open a rank to inspect each level and its XP threshold.</p></div><div class="ap-legend"><span><i class="reached"></i> CLEARED</span><span><i class="current"></i> CURRENT</span><span><i class="locked"></i> LOCKED</span></div></div>
      <div class="ap-tier-stack">${tiers}</div>
      <section class="ap-ledger"><div class="ap-section-heading"><div><div class="ap-eyebrow">SYSTEM RECORD</div><h2>XP TRANSACTIONS</h2></div><button class="ap-text-btn" data-on-click="window.__apShowFullLedger=!window.__apShowFullLedger;renderLevels()">${showAll?'Show recent':'View all'} · ${log.length}</button></div>${visible.length?visible.map(x=>`<div class="ap-ledger-row"><div><b>${esc(x.reason||'XP change')}</b><small>${esc(x.date||'')} · ${new Date(x.time||Date.now()).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small></div><strong class="${Number(x.amount)<0?'ap-negative':'ap-positive'}">${Number(x.amount)>0?'+':''}${esc(formatXP(Number(x.amount)||0))} XP</strong></div>`).join(''):'<div class="ap-ledger-empty">No XP transactions yet. Complete a habit, study session, or mission to begin your record.</div>'}</section>`;
  };

  /* Make original Quest Board tasks actionable from the Shadow dashboard. */
  const baseDashQ = window.renderDashQ;
  window.renderDashQ = function renderDashQEnhanced(){
    if(typeof baseDashQ==='function') baseDashQ();
    try{renderUnifiedMissions();}catch(e){console.warn('Unified missions render skipped',e)}
  };
  const baseDashH = window.renderDashH;
  window.renderDashH = function renderDashHEnhanced(){
    if(typeof baseDashH==='function') baseDashH();
    try{renderCommandCenter();}catch(e){}
  };
  const baseUpdateDaily = window.updateDaily;
  window.updateDaily = function updateDailyEnhanced(){
    if(typeof baseUpdateDaily==='function') baseUpdateDaily();
    try{renderCommandCenter();}catch(e){}
  };

  function renderUnifiedMissions(){
    renderCommandSnapshot();
    const host=el('unified-missions');if(!host||!A?.data)return;
    let tasks=[];
    try{tasks=(window.QB?.tasks?.()||[]).filter(t=>t.status==='active').sort((a,b)=>(a.due||'9999-99-99').localeCompare(b.due||'9999-99-99')||(Number(a.created)||0)-(Number(b.created)||0)).slice(0,4)}catch(e){}
    if(!tasks.length){host.innerHTML=`<div class="ap-empty"><span>◇</span><div><b>No active board missions</b><p>Create a mission for the next concrete action you want to finish.</p></div><button data-on-click="window.QB?.newTask?.()">+ Create mission</button></div>`;return;}
    host.innerHTML=tasks.map(t=>{
      const due=t.due?`<span class="ap-mission-due ${t.due<todayKey()?'late':''}">${t.due<todayKey()?'OVERDUE':'DUE'} ${esc(t.due)}</span>`:'<span class="ap-mission-due">NO DEADLINE</span>';
      const reward=(t.rewards||[]).slice(0,2).join(' · ');
      const id=Number(t.id)||0;
      return `<article class="ap-mission-row"><div class="ap-difficulty ${esc(t.diff)}"></div><div class="ap-mission-copy"><div class="ap-mission-title">${esc(t.name)}</div><div class="ap-mission-meta">${esc(String(t.diff||'normal').toUpperCase())} · ${esc(reward||'No stat reward set')}</div>${due}</div><button class="ap-complete-btn" data-on-click="window.QB?.quickComplete?.(${id})" aria-label="Complete ${esc(t.name)}">✓ Complete</button></article>`;
    }).join('')+`<div class="ap-mission-foot"><span>${tasks.length} shown</span><button data-on-click="nav('board')">Open full Quest Board ↗</button><button data-on-click="window.QB?.newTask?.()">+ New</button></div>`;
  }

  window.toggleRecoveryDay=function(){
    if(!A?.data)return;A.data.restDays=Array.isArray(A.data.restDays)?A.data.restDays:[];
    const t=todayKey(),i=A.data.restDays.indexOf(t);
    if(i>=0){A.data.restDays.splice(i,1);toast('Recovery day removed','Today is back on your normal plan.','blue')}
    else{A.data.restDays.push(t);toast('Recovery day set','No missed-day penalty will be applied for today. Rest is part of a sustainable plan.','green')}
    save();renderCommandCenter();
  };

  function renderCommandSnapshot(){
    if(!A?.data)return;
    let tasks=[];
    try{tasks=(window.QB?.tasks?.()||[])}catch(e){}
    const today=todayKey();
    const active=tasks.filter(t=>t.status==='active');
    const overdue=active.filter(t=>t.due&&t.due<today);
    const completed=tasks.filter(t=>t.status==='done'&&Number(t.closed)>0&&todayKeyFromDate(new Date(Number(t.closed)))===today);
    const net=(Array.isArray(A.data.xplog)?A.data.xplog:[]).filter(x=>x.date===today).reduce((sum,x)=>sum+(Number(x.amount)||0),0);
    const put=(id,value)=>{const n=el(id);if(n)n.textContent=value};
    put('snapshot-active',String(active.length));
    put('snapshot-overdue',String(overdue.length));
    const overdueCount=el('snapshot-overdue');if(overdueCount)overdueCount.classList.toggle('negative',overdue.length>0);
    put('snapshot-completed',String(completed.length));
    const completedCount=el('snapshot-completed');if(completedCount)completedCount.classList.toggle('positive',completed.length>0);
    put('snapshot-xp',(net>0?'+':'')+Math.round(net).toLocaleString()+' XP');
    const dated=active.filter(t=>t.due).sort((a,b)=>a.due.localeCompare(b.due)||(Number(a.created)||0)-(Number(b.created)||0));
    const next=dated[0];
    if(next){
      put('snapshot-next-title',(next.due<today?'OVERDUE · ':'')+String(next.name||'Untitled mission'));
      put('snapshot-next-date',(next.due<today?'Was due ':'Due ')+next.due);
      const title=el('snapshot-next-title');if(title)title.title=String(next.name||'Untitled mission');
    }else{
      put('snapshot-next-title',active.length?'No deadlines set':'No active missions');
      put('snapshot-next-date',active.length?'Add due dates to the missions that need them.':'Create a mission when there is a clear next action.');
      const title=el('snapshot-next-title');if(title)title.removeAttribute('title');
    }
    const xp=el('snapshot-xp');if(xp)xp.classList.toggle('negative',net<0);
  }

  function renderCommandCenter(){
    if(!A?.data)return;
    const date=el('command-date');if(date)date.textContent=new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'}).toUpperCase();
    const hs=typeof activeH==='function'?activeH():[],log=A.data.log?.[todayKey()]||{};
    const done=hs.filter(h=>!!log[h.id]).length,pct=hs.length?Math.round(done/hs.length*100):0;
    const hrs=typeof todayS==='function'?todayS():0,target=Number(A.data.settings?.target)||2;
    const title=el('command-next-title'),desc=el('command-next-desc'),progress=el('command-habit-progress'),lab=el('command-habit-count'),study=el('command-study-progress'),studyLab=el('command-study-count');
    const next=hs.find(h=>!log[h.id]);
    if(title)title.textContent=next?`Next action: ${next.name}`:hs.length?'All habits complete':'Set up your first habit';
    if(desc)desc.textContent=next?(next.desc||'Complete one concrete action to move the day forward.'):hs.length?'You have cleared your active habits. Log study or close a mission next.':'A small, clear habit makes the system easier to use.';
    if(progress)progress.style.width=pct+'%';if(lab)lab.textContent=`${done}/${hs.length} habits · ${pct}%`;
    if(study)study.style.width=Math.max(0,Math.min(100,hrs/target*100))+'%';if(studyLab)studyLab.textContent=`${hrs.toFixed(1)} / ${target.toFixed(1)} h`;
    const rest=Array.isArray(A.data.restDays)&&A.data.restDays.includes(todayKey());const restBtn=el('recovery-toggle');if(restBtn){restBtn.textContent=rest?'✓ Recovery day enabled':'Mark as recovery day';restBtn.classList.toggle('on',rest);}
    const check=el('command-checkmark');if(check)check.textContent=pct===100&&hs.length?'DAY PLAN CLEARED':'BUILD MOMENTUM';
    renderStudyJourney();
    renderCommandSnapshot();
  }

  function renderStudyJourney(){
    if(!A?.data)return;
    const day=todayKey(),plans=Array.isArray(A.data.nx?.tasks)?A.data.nx.tasks.filter(t=>t&&t.date===day&&t.status!=='Skipped'):[];
    const study=Array.isArray(A.data.study)?A.data.study.filter(s=>s&&s.date===day).reduce((sum,s)=>sum+(Number(s.hours)||0),0):0;
    const note=String(A.data.nx?.notes?.[day]||'').trim();
    const done=[plans.length>0,study>0,note.length>0],count=done.filter(Boolean).length;
    const countEl=el('journey-count');if(countEl)countEl.textContent=`${count} of 3 steps`;
    const copies={
      plan:plans.length?`${plans.length} session${plans.length===1?'':'s'} planned for today`:'Choose one topic for today',
      focus:study>0?`Today · ${study.toFixed(1)} hours recorded`:'Start a manageable session',
      reflect:note?'Today’s note is saved':'Capture one thing you learned'
    };
    ['plan','focus','reflect'].forEach((name,i)=>{
      const step=document.querySelector(`[data-journey-step="${name}"]`);if(!step)return;
      step.classList.toggle('done',done[i]);step.classList.toggle('current',!done[i]&&done.slice(0,i).every(Boolean));
      if(!done[i]&&done.slice(0,i).every(Boolean))step.setAttribute('aria-current','step');else step.removeAttribute('aria-current');
      const copy=el('journey-'+name+'-copy');if(copy)copy.textContent=copies[name];
    });
  }
  document.addEventListener('shadow:journey-refresh',renderStudyJourney);

  /* Keyboard-friendly command palette to make every core page/action reachable quickly. */
  const quickItems=[
    {label:'Dashboard',hint:'Open command center',kind:'page',value:'dashboard'},
    {label:'Habits',hint:'Review or add habits',kind:'page',value:'habits'},
    {label:'System Missions',hint:'View daily, weekly and special missions',kind:'page',value:'quests'},
    {label:'Quest Board',hint:'Create or complete stat-based missions',kind:'page',value:'board'},
    {label:'Focus Lock',hint:'Stopwatch, focus sessions and the floating timer',kind:'page',value:'focus'},
    {label:'Levels & XP',hint:'View ranks and XP transactions',kind:'page',value:'levels'},
    {label:'Study Log',hint:'Log and review study time',kind:'page',value:'study'},
    {label:'Calendar',hint:'Review dates and activity',kind:'page',value:'calendar'},
    {label:'Achievements',hint:'Review milestones',kind:'page',value:'achievements'},
    {label:'Analytics',hint:'Review trends',kind:'page',value:'analytics'},
    {label:'Reward Shop',hint:'Use earned XP',kind:'page',value:'rewards'},
    {label:'Settings',hint:'Appearance, backups, accountability',kind:'page',value:'settings'},
    {label:'Add a habit',hint:'Create a repeating routine',kind:'action',value:'habit'},
    {label:'Create a board mission',hint:'Add a task with stat rewards',kind:'action',value:'mission'},
    {label:'Log a study session',hint:'Open study log',kind:'action',value:'studylog'},
    {label:'Export full backup',hint:'Download all system data',kind:'action',value:'export'}
  ];
  function buildQuickPalette(){
    if(el('ap-quick-overlay'))return;
    const box=document.createElement('div');box.id='ap-quick-overlay';box.className='ap-quick-overlay';box.hidden=true;
    box.innerHTML=`<div class="ap-quick-modal" role="dialog" aria-modal="true" aria-label="Quick navigation"><div class="ap-quick-search"><span>⌕</span><input id="ap-quick-input" placeholder="Search pages, actions, habits, missions, notes…" autocomplete="off"/><kbd>ESC</kbd></div><div id="ap-quick-results" class="ap-quick-results"></div><div class="ap-quick-hint"><span><kbd>↵</kbd> Open</span><span><kbd>Ctrl</kbd> + <kbd>K</kbd> to search anywhere</span></div></div>`;
    document.body.appendChild(box);
    box.addEventListener('click',e=>{if(e.target===box)closeQuickPalette()});
    el('ap-quick-input').addEventListener('input',renderQuickResults);
    el('ap-quick-input').addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const b=el('ap-quick-results')?.querySelector('button');b?.click()}if(e.key==='ArrowDown'){e.preventDefault();el('ap-quick-results')?.querySelector('button')?.focus()}});
    el('ap-quick-results').addEventListener('click',e=>{const b=e.target.closest('[data-qkind]');if(!b)return;runQuickItem(b.dataset.qkind,b.dataset.qvalue);});
    renderQuickResults();
    const top=document.querySelector('.topbar .tr');
    if(top&&!el('ap-save-status')){const st=document.createElement('span');st.id='ap-save-status';st.className='ap-save-status';st.dataset.state='saved';st.textContent='✓ SAVED LOCALLY';st.title='Saved in this browser';top.insertBefore(st,top.firstChild);}
    if(top&&!el('ap-quick-open')){const b=document.createElement('button');b.id='ap-quick-open';b.className='tbb ap-quick-open';b.type='button';b.textContent='⌕ Quick jump';b.title='Search pages and actions (Ctrl+K)';b.onclick=openQuickPalette;top.insertBefore(b,top.firstChild);}
    if(typeof window.__apSaveStatus==='function')window.__apSaveStatus(apSaveState);
  }
  function searchSavedRecords(query){
    if(!A?.data||query.length<2)return[];
    const d=A.data,out=[];
    const add=(type,id,label,hint,haystack)=>{if(String(haystack||'').toLowerCase().includes(query))out.push({type,id:String(id??''),label:String(label||'Untitled'),hint,starts:String(label||'').toLowerCase().startsWith(query)});};
    (Array.isArray(d.habits)?d.habits:[]).forEach(h=>add('habit',h.id,h.name,'Habit · '+(h.cat||'general'),[h.name,h.desc,h.cat,h.icon].join(' ')));
    (Array.isArray(d.quests)?d.quests:[]).forEach(q=>add('quest',q.id,q.title,'System mission · '+(q.type||'special'),[q.title,q.desc,q.type,q.icon].join(' ')));
    (Array.isArray(d.questBoard?.tasks)?d.questBoard.tasks:[]).forEach(t=>add('board',t.id,t.name,'Quest Board · '+(t.status||'active')+' · '+(t.diff||'normal'),[t.name,t.diff,t.due,t.status,...(t.rewards||[]),...(t.pens||[])].join(' ')));
    (Array.isArray(d.study)?d.study:[]).forEach(x=>add('study',x.id,x.topic||'Study session',(x.subject||'Other')+' · '+(x.date||''),[x.topic,x.subject,x.date].join(' ')));
    const weight={habit:0,quest:1,board:2,study:4};
    out.sort((a,b)=>(Number(b.starts)-Number(a.starts))||(weight[a.type]-weight[b.type])||a.label.localeCompare(b.label));
    return out.slice(0,8);
  }
  function renderQuickResults(){
    const host=el('ap-quick-results');if(!host)return;
    const q=(el('ap-quick-input')?.value||'').trim().toLowerCase();
    const items=quickItems.filter(i=>(i.label+' '+i.hint).toLowerCase().includes(q));
    const records=searchSavedRecords(q);
    const commands=items.map(i=>`<button class="ap-quick-item" data-qkind="${i.kind}" data-qvalue="${i.value}"><span class="ap-quick-icon">${i.kind==='page'?'↗':'+'}</span><span><b>${esc(i.label)}</b><small>${esc(i.hint)}</small></span><kbd>${i.kind==='page'?'PAGE':'ACTION'}</kbd></button>`).join('');
    const found=records.map(r=>`<button class="ap-quick-item" data-qkind="record" data-qvalue="${encodeURIComponent(JSON.stringify({type:r.type,id:r.id}))}"><span class="ap-quick-icon">${({habit:'✓',quest:'◇',board:'⚔',note:'▤',study:'⌁'})[r.type]||'•'}</span><span><b>${esc(r.label)}</b><small>${esc(r.hint)}</small></span><kbd>${({habit:'HABIT',quest:'MISSION',board:'BOARD',note:'NOTE',study:'STUDY'})[r.type]||'RECORD'}</kbd></button>`).join('');
    host.innerHTML=(commands?`<div class="ap-quick-group-label">PAGES &amp; ACTIONS</div>${commands}`:'')+(found?`<div class="ap-quick-group-label">MATCHING SAVED RECORDS</div>${found}`:'')||'<div class="ap-quick-empty">No matching page, action, or saved record.</div>';
  }
  function openQuickPalette(){buildQuickPalette();const o=el('ap-quick-overlay');o.hidden=false;el('ap-quick-input').value='';renderQuickResults();setTimeout(()=>el('ap-quick-input').focus(),10);}
  function closeQuickPalette(){const o=el('ap-quick-overlay');if(o)o.hidden=true;}
  function focusSearchRecord(payload){
    let r;try{r=typeof payload==='string'?JSON.parse(decodeURIComponent(payload)):payload}catch(_){return}
    if(!r||!r.type)return;
    const mark=node=>{if(!node){toast('Record not visible','The record may have been removed or archived.','gold');return;}node.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});node.classList.add('ap-search-hit');setTimeout(()=>node.classList.remove('ap-search-hit'),1800);};
    if(r.type==='habit'){nav('habits');setTimeout(()=>mark([...document.querySelectorAll('#hlist [data-id]')].find(n=>n.dataset.id===r.id)),50);return;}
    if(r.type==='quest'){nav('quests');const f=document.querySelector('#qfbar .chip');if(f)filterQ('all',f);if(el('ap-quest-search'))el('ap-quest-search').value='';if(el('ap-quest-status'))el('ap-quest-status').value='all';renderQuests('all');setTimeout(()=>mark([...document.querySelectorAll('#qlist [data-system-quest-id]')].find(n=>n.dataset.systemQuestId===r.id)),50);return;}
    
    if(r.type==='study'){nav('study');const v=document.querySelector('#page-study .vt[data-view="all"]')||document.querySelectorAll('#page-study .vt')[2];if(v)switchSV('monthly',v);setTimeout(()=>mark([...document.querySelectorAll('#sl-body [data-study-id]')].find(n=>n.dataset.studyId===r.id)),50);return;}
    if(r.type==='board'){nav('board');setTimeout(()=>{try{window.QB?.render?.();const root=el('qb-host')?.shadowRoot;mark([...root.querySelectorAll('[data-task-id]')].find(n=>n.dataset.taskId===r.id));}catch(_){toast('Quest Board unavailable','Open the Quest Board and search for this task.','gold')}},60);}
  }
  function runQuickItem(kind,value){closeQuickPalette();if(kind==='record'){focusSearchRecord(value);return;}if(kind==='page'){nav(value);return;}if(value==='habit')openAddHabit();else if(value==='mission'){nav('board');setTimeout(()=>window.QB?.newTask?.(),40)}else if(value==='studylog')nav('study');else if(value==='export')exportData();}

  /* Improved daily accountability: adjustable penalty and recovery days prevent accidental, endless back-penalizing. */
  window.reviewDailyWork = function reviewDailyWorkEnhanced(){
    if(!A?.data?.player)return;
    const s=A.data.settings||(A.data.settings={});
    if(s.dailyPenaltyEnabled===undefined)s.dailyPenaltyEnabled=false;
    if(s.dailyPenaltyXp===undefined)s.dailyPenaltyXp=50;
    const t=todayKey();
    if(!A.data.dailyReviewDate){A.data.dailyReviewDate=t;save();return;}
    let cursor=new Date(A.data.dailyReviewDate+'T12:00:00'),end=new Date(t+'T12:00:00'),n=0;
    if(!Number.isFinite(cursor.getTime())){A.data.dailyReviewDate=t;save();return;}
    const rest=new Set(Array.isArray(A.data.restDays)?A.data.restDays:[]);
    while(cursor<end&&n<366){
      const day=todayKeyFromDate(cursor),habits=typeof activeH==='function'?activeH():[],log=A.data.log?.[day]||{};
      if(s.dailyPenaltyEnabled===true&&!rest.has(day)&&habits.length){
        const done=habits.filter(h=>!!log[h.id]).length;
        if(done<habits.length){const configuredLoss=Number(s.dailyPenaltyXp),loss=Math.max(0,Math.min(250,Math.round(Number.isFinite(configuredLoss)?configuredLoss:50)));if(loss>0)penalXP(loss,`Missed daily work · ${day} (${done}/${habits.length} habits)`);}
      }
      A.data.dailyReviewDate=day;save();cursor.setDate(cursor.getDate()+1);n++;
    }
    A.data.dailyReviewDate=t;save();
  };
  function todayKeyFromDate(d){const x=new Date(d.getTime()-d.getTimezoneOffset()*60000);return x.toISOString().slice(0,10)}

  function addAccountabilitySettings(){
    if(!A?.data||!el('page-settings'))return;
    if(A.data.settings.dailyPenaltyEnabled===undefined)A.data.settings.dailyPenaltyEnabled=false;
    if(A.data.settings.dailyPenaltyXp===undefined)A.data.settings.dailyPenaltyXp=50;
    if(A.data.settings.dailyNudgesEnabled===undefined)A.data.settings.dailyNudgesEnabled=true;
    const grid=document.querySelector('#page-settings .sgrid');if(!grid||el('ap-accountability-settings'))return;
    const card=document.createElement('div');card.className='ssec';card.id='ap-accountability-settings';
    card.innerHTML=`<div class="stitle">Daily Accountability</div><p class="ap-setting-copy">Optional consequences are off by default. Turn them on only if they help you; recovery days are always excluded.</p><label class="ap-switch-row"><span><b>Missed-day XP penalty</b><small>Choose whether unfinished habits affect XP on the next launch.</small></span><input id="ap-penalty-enabled" type="checkbox"/></label><div class="fg ap-penalty-amount"><label class="fl" for="ap-penalty-xp">Penalty per missed day</label><div class="ap-number-wrap"><input id="ap-penalty-xp" class="fi" type="number" min="0" max="250" step="10"/><span>XP</span></div><small class="fhint">You can set this to 0. Recovery days skip the penalty.</small></div><label class="ap-switch-row"><span><b>Gentle Dashboard prompts</b><small>Show an optional next step. Dismiss it for today or switch it off here.</small></span><input id="ap-nudges-enabled" type="checkbox"/></label>`;
    grid.appendChild(card);
    const chk=el('ap-penalty-enabled'),num=el('ap-penalty-xp'),amount=card.querySelector('.ap-penalty-amount'),nudges=el('ap-nudges-enabled');chk.checked=A.data.settings.dailyPenaltyEnabled===true;num.value=Number.isFinite(Number(A.data.settings.dailyPenaltyXp))?Number(A.data.settings.dailyPenaltyXp):50;if(amount)amount.hidden=!chk.checked;
    chk.addEventListener('change',()=>{A.data.settings.dailyPenaltyEnabled=chk.checked;if(amount)amount.hidden=!chk.checked;save();toast('Accountability updated',chk.checked?'Missed-day penalties are on.':'Missed-day penalties are off.','blue')});
    num.addEventListener('change',()=>{A.data.settings.dailyPenaltyXp=Math.max(0,Math.min(250,Math.round(Number(num.value)||0)));num.value=A.data.settings.dailyPenaltyXp;save()});
    if(nudges){nudges.checked=A.data.settings.dailyNudgesEnabled!==false;nudges.addEventListener('change',()=>{A.data.settings.dailyNudgesEnabled=nudges.checked;save();if(!nudges.checked)el('nx-nudge')?.remove();toast('Prompts updated',nudges.checked?'Gentle dashboard prompts are on.':'Dashboard prompts are off.','blue')});}
  }

  let enhancementsInitialized=false;
  function initEnhancements(){
    if(enhancementsInitialized||!A?.data)return;
    enhancementsInitialized=true;
    if(!A.data.settings)A.data.settings={};
    if(!Array.isArray(A.data.restDays))A.data.restDays=[];
    if(A.data.focusTimer){delete A.data.focusTimer;save();}
    buildQuickPalette();addAccountabilitySettings();renderCommandCenter();renderUnifiedMissions();renderCommandSnapshot();
    document.addEventListener('keydown',e=>{
      const typing=/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')||document.activeElement?.isContentEditable;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openQuickPalette();}
      else if(e.key==='/'&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey){e.preventDefault();openQuickPalette();}
      else if(e.key==='Escape')closeQuickPalette();
    });

  }

  /* Replaces the rank map styling without changing the app's core colors. */
  const css=`
  .ap-save-status{display:inline-flex;align-items:center;white-space:nowrap;margin-right:7px;padding:6px 8px;border:1px solid var(--b1);border-radius:7px;color:var(--green);font:600 calc(9px * var(--font-scale, 1)) var(--fm);letter-spacing:.4px;line-height:1}.ap-save-status[data-state="error"]{color:#ff7885;border-color:rgba(255,120,133,.45);background:rgba(255,65,85,.08)}
  .snapshot-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.snapshot-stat{padding:12px;border:1px solid var(--b1);background:var(--bg2);border-radius:10px;min-width:0}.snapshot-stat span,.snapshot-deadline>span{display:block;color:var(--t2);font:600 calc(9px * var(--font-scale, 1)) var(--fm);letter-spacing:1px}.snapshot-stat b{display:block;margin-top:5px;color:var(--t1);font:600 calc(24px * var(--font-scale, 1)) var(--fm);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.snapshot-stat b.negative{color:#ff7885!important}.snapshot-stat b.positive{color:var(--green)!important}.snapshot-deadline{margin-top:10px;padding:12px;border:1px solid var(--b1);border-radius:10px}.snapshot-deadline b{display:block;margin-top:5px;color:var(--t1);font-size:calc(12px * var(--font-scale, 1));line-height:1.45;overflow-wrap:anywhere}.snapshot-deadline small{display:block;margin-top:4px;color:var(--t2);font-size:calc(10px * var(--font-scale, 1));line-height:1.4}
  .command-deck{margin-top:18px;display:grid;gap:14px}.command-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;flex-wrap:wrap;padding:18px 20px;border:1px solid var(--b1);border-radius:var(--r16);background:linear-gradient(125deg,rgba(79,142,247,.10),rgba(124,92,219,.08),rgba(10,14,24,.15))}.command-kicker,.ap-eyebrow{font:600 calc(10px * var(--font-scale, 1)) var(--fm);letter-spacing:2px;color:var(--blue);text-transform:uppercase}.command-head h2{font:600 calc(21px * var(--font-scale, 1)) var(--fm);letter-spacing:1.3px;margin:5px 0;color:var(--t1)}.command-head p{margin:3px 0 0;color:var(--t2);font-size:calc(12px * var(--font-scale, 1))}.command-actions{display:flex;gap:7px;flex-wrap:wrap}.command-actions button,.ap-mission-foot button{border:1px solid var(--b1);background:var(--bg2);color:var(--t1);border-radius:9px;padding:8px 11px;font-size:calc(11px * var(--font-scale, 1));cursor:pointer}.command-actions button.primary{background:var(--blue);border-color:var(--blue);color:#fff}.command-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,.85fr);gap:14px}.command-panel{min-width:0;background:rgba(16,19,30,var(--card-alpha,1));border:1px solid var(--b1);border-radius:var(--r16);padding:16px}.command-panel.full{grid-column:1/-1}.command-panel-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:13px}.command-panel-head h3{font:600 calc(11px * var(--font-scale, 1)) var(--fm);letter-spacing:1.5px;margin:0;color:var(--t1)}.command-panel-head span{color:var(--t3);font:calc(10px * var(--font-scale, 1)) var(--fm)}.command-next{display:flex;gap:12px;align-items:flex-start;padding:12px;background:var(--bg2);border:1px solid var(--b1);border-radius:12px}.command-next-icon{flex-shrink:0;width:34px;height:34px;border-radius:10px;display:grid;place-items:center;background:var(--bd);color:var(--blue);font-size:calc(18px * var(--font-scale, 1))}.command-next b{display:block;font-size:calc(13px * var(--font-scale, 1));color:var(--t1)}.command-next p{font-size:calc(11px * var(--font-scale, 1));line-height:1.55;color:var(--t2);margin:4px 0 0}.command-meter{margin-top:13px}.command-meter-top{display:flex;justify-content:space-between;gap:10px;color:var(--t2);font-size:calc(11px * var(--font-scale, 1))}.command-bar{height:6px;margin-top:6px;background:var(--b1);border-radius:10px;overflow:hidden}.command-bar i{display:block;height:100%;border-radius:10px;background:linear-gradient(90deg,var(--blue),var(--purple));transition:width .3s}.command-foot{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-top:14px}.command-foot button{background:transparent;color:var(--t2);border:1px solid var(--b1);border-radius:8px;padding:7px 10px;font-size:calc(10px * var(--font-scale, 1));cursor:pointer}.command-foot button.on{color:var(--green);border-color:var(--green)}.ap-mission-row{display:flex;align-items:center;gap:10px;padding:11px 0;border-bottom:1px solid var(--b1);min-width:0}.ap-mission-row:last-of-type{border-bottom:0}.ap-difficulty{width:3px;align-self:stretch;min-height:38px;border-radius:3px;background:var(--blue)}.ap-difficulty.easy{background:var(--green)}.ap-difficulty.hard{background:var(--red)}.ap-mission-copy{flex:1;min-width:0}.ap-mission-title{font-weight:600;font-size:calc(12px * var(--font-scale, 1));color:var(--t1);overflow-wrap:anywhere}.ap-mission-meta,.ap-mission-due{font-size:calc(10px * var(--font-scale, 1));color:var(--t3);display:block;margin-top:4px}.ap-mission-due.late{color:var(--red)}.ap-complete-btn{flex-shrink:0;background:var(--bd);border:1px solid var(--ba);color:var(--t1);border-radius:8px;padding:8px 10px;font-size:calc(10px * var(--font-scale, 1));cursor:pointer}.ap-empty{display:flex;gap:12px;align-items:center;padding:15px;background:var(--bg2);border-radius:10px}.ap-empty>span{font-size:calc(23px * var(--font-scale, 1));color:var(--blue)}.ap-empty div{flex:1}.ap-empty b{font-size:calc(12px * var(--font-scale, 1))}.ap-empty p{font-size:calc(11px * var(--font-scale, 1));color:var(--t2);margin:4px 0 0}.ap-empty button{background:var(--blue);color:white;border:0;border-radius:8px;padding:8px 10px;font-size:calc(10px * var(--font-scale, 1));cursor:pointer}.ap-mission-foot{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding-top:10px}.ap-mission-foot span{margin-right:auto;color:var(--t3);font-size:calc(10px * var(--font-scale, 1))}
  .ap-head{display:flex;justify-content:space-between;align-items:center;gap:12px;margin:0 0 14px;flex-wrap:wrap}.ap-head h1{font:600 calc(clamp(20px,3vw,28px) * var(--font-scale, 1)) var(--fm);letter-spacing:1.4px;margin:6px 0;color:var(--t1)}.ap-head p{font-size:calc(12px * var(--font-scale, 1));color:var(--t2);margin:0;line-height:1.55}.ap-rank-pill{border:1px solid var(--ba);background:var(--bd);color:var(--t1);font:600 calc(11px * var(--font-scale, 1)) var(--fm);padding:10px 13px;border-radius:10px;letter-spacing:1px}.ap-hero{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(250px,.9fr);gap:14px;padding:18px;border:1px solid var(--ba);border-radius:16px;background:linear-gradient(130deg,rgba(79,142,247,.13),rgba(124,92,219,.08) 55%,rgba(14,18,30,.85))}.ap-level-line{display:flex;align-items:center;gap:14px;margin:6px 0 15px}.ap-level-line>strong{font:600 calc(58px * var(--font-scale, 1))/.95 var(--fm);color:var(--t1);letter-spacing:-2px}.ap-level-line b{display:block;font:600 calc(12px * var(--font-scale, 1)) var(--fm);letter-spacing:1px}.ap-level-line small{display:block;margin-top:5px;color:var(--t2);font:calc(10px * var(--font-scale, 1)) var(--fm)}.ap-progress{height:9px;background:var(--b1);border-radius:9px;overflow:hidden}.ap-progress i{display:block;height:100%;background:linear-gradient(90deg,var(--blue),var(--purple));border-radius:9px;transition:width .35s}.ap-progress-label{display:flex;justify-content:space-between;gap:8px;margin-top:8px;color:var(--t2);font:calc(10px * var(--font-scale, 1)) var(--fm)}.ap-progress-label b{color:var(--t1)}.ap-metrics{display:grid;grid-template-columns:1fr;gap:8px}.ap-metrics>div{padding:10px 12px;border:1px solid var(--b1);background:rgba(7,10,18,.22);border-radius:10px}.ap-metrics small,.ap-metrics span{display:block;color:var(--t3);font:calc(9px * var(--font-scale, 1)) var(--fm);letter-spacing:.8px}.ap-metrics b{display:block;font:600 calc(19px * var(--font-scale, 1)) var(--fm);margin:3px 0;color:var(--t1);font-variant-numeric:tabular-nums}.ap-metrics span{font:calc(10px * var(--font-scale, 1)) var(--fs);letter-spacing:0}.ap-negative{color:#ff7885!important}.ap-positive{color:#63dfb0!important}.ap-tip{display:flex;align-items:flex-start;gap:11px;margin:12px 0;padding:13px;border:1px solid var(--b1);border-radius:12px;background:var(--bg2)}.ap-tip-icon{flex-shrink:0;font-size:calc(20px * var(--font-scale, 1));color:var(--blue)}.ap-tip>div{flex:1;min-width:0}.ap-tip b{font:600 calc(10px * var(--font-scale, 1)) var(--fm);letter-spacing:1.3px}.ap-tip p{font-size:calc(11px * var(--font-scale, 1));line-height:1.6;color:var(--t2);margin:5px 0}.ap-tip small{font-size:calc(9px * var(--font-scale, 1));color:var(--t3)}.ap-text-btn{background:transparent;color:var(--t2);border:1px solid var(--b1);border-radius:8px;padding:7px 9px;font-size:calc(10px * var(--font-scale, 1));cursor:pointer;white-space:nowrap}.ap-section-heading{display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap;margin:20px 0 11px}.ap-section-heading h2{font:600 calc(16px * var(--font-scale, 1)) var(--fm);letter-spacing:1px;margin:4px 0;color:var(--t1)}.ap-section-heading p{font-size:calc(11px * var(--font-scale, 1));color:var(--t2);margin:0}.ap-legend{display:flex;gap:10px;flex-wrap:wrap;color:var(--t3);font:calc(9px * var(--font-scale, 1)) var(--fm)}.ap-legend span{display:flex;align-items:center;gap:5px}.ap-legend i{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--t3)}.ap-legend i.reached{background:var(--green)}.ap-legend i.current{background:var(--blue);box-shadow:0 0 9px var(--blue)}.ap-tier-stack{display:grid;gap:8px}.ap-tier{background:rgba(16,19,30,var(--card-alpha,1));border:1px solid var(--b1);border-radius:12px;overflow:hidden}.ap-tier.is-active{border-color:var(--ba);box-shadow:inset 0 0 0 1px var(--bd)}.ap-tier summary{display:flex;align-items:center;gap:11px;padding:11px 13px;cursor:pointer;list-style:none;min-width:0}.ap-tier summary::-webkit-details-marker{display:none}.ap-emblem{width:39px;height:39px;display:grid;place-items:center;flex-shrink:0;background:var(--bg2);border:1px solid var(--b1);border-radius:10px;font:600 calc(13px * var(--font-scale, 1)) var(--fm)}.ap-tier.is-active .ap-emblem{background:var(--bd);border-color:var(--ba);color:var(--t1)}.ap-tier-info{flex:1;min-width:0}.ap-tier-info b{display:block;font:600 calc(11px * var(--font-scale, 1)) var(--fm);letter-spacing:1px}.ap-tier-info small{display:block;color:var(--t3);font:calc(9px * var(--font-scale, 1)) var(--fm);margin-top:4px}.ap-tier-status{color:var(--t3);font:calc(9px * var(--font-scale, 1)) var(--fm);text-align:right}.ap-tier.is-active .ap-tier-status{color:var(--blue)}.ap-tier.is-cleared .ap-tier-status{color:var(--green)}.ap-tier-chevron{color:var(--t3);transition:transform .2s}.ap-tier[open] .ap-tier-chevron{transform:rotate(180deg)}.ap-tier-bar{height:2px;background:var(--b1)}.ap-tier-bar i{display:block;height:100%;background:var(--green)}.ap-level-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(91px,1fr));gap:6px;padding:11px}.ap-level{position:relative;min-width:0;border:1px solid var(--b1);border-radius:9px;padding:9px 7px;background:var(--bg2);display:flex;flex-direction:column;gap:4px;min-height:55px}.ap-level b{font:600 calc(13px * var(--font-scale, 1)) var(--fm)}.ap-level small{font:calc(8px * var(--font-scale, 1)) var(--fm);color:var(--t3);overflow-wrap:anywhere}.ap-level i{font-style:normal;position:absolute;right:5px;top:5px;font:calc(7px * var(--font-scale, 1)) var(--fm);color:var(--blue)}.ap-level.reached{border-color:rgba(34,197,94,.22)}.ap-level.reached b{color:var(--green)}.ap-level.current{border-color:var(--blue);background:var(--bd);box-shadow:0 0 0 1px var(--ba)}.ap-level.current b{color:var(--t1);font-size:calc(15px * var(--font-scale, 1))}.ap-level.locked{opacity:.56}.ap-you{position:absolute;right:6px;bottom:5px;color:var(--blue);font:calc(8px * var(--font-scale, 1)) var(--fm)}.ap-ledger{margin-top:16px;padding:14px 16px;border:1px solid var(--b1);background:rgba(16,19,30,var(--card-alpha,1));border-radius:14px}.ap-ledger .ap-section-heading{margin:0 0 10px}.ap-ledger-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--b1)}.ap-ledger-row:last-child{border-bottom:0}.ap-ledger-row>div{min-width:0}.ap-ledger-row b{display:block;font-size:calc(11px * var(--font-scale, 1));overflow-wrap:anywhere}.ap-ledger-row small{display:block;font-size:calc(9px * var(--font-scale, 1));color:var(--t3);margin-top:4px}.ap-ledger-row strong{font:600 calc(11px * var(--font-scale, 1)) var(--fm);white-space:nowrap}.ap-ledger-empty{padding:20px;color:var(--t2);font-size:calc(12px * var(--font-scale, 1));text-align:center}.ap-setting-copy{color:var(--t2);font-size:calc(11px * var(--font-scale, 1));line-height:1.55}.ap-switch-row{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 0;border-bottom:1px solid var(--b1);cursor:pointer}.ap-switch-row b,.ap-switch-row small{display:block}.ap-switch-row b{font-size:calc(12px * var(--font-scale, 1))}.ap-switch-row small{font-size:calc(10px * var(--font-scale, 1));color:var(--t2);margin-top:4px}.ap-switch-row input{width:18px;height:18px;accent-color:var(--blue);flex-shrink:0}.ap-number-wrap{display:flex;align-items:center;gap:8px}.ap-number-wrap .fi{max-width:110px}.ap-number-wrap span{font-size:calc(11px * var(--font-scale, 1));color:var(--t2)}.ap-quick-open{white-space:nowrap}.ap-quick-overlay{position:fixed;z-index:99999;inset:0;background:rgba(2,4,10,.78);backdrop-filter:blur(10px);display:flex;align-items:flex-start;justify-content:center;padding:12vh 16px 20px}.ap-quick-overlay[hidden]{display:none}.ap-quick-modal{width:min(620px,100%);max-height:76vh;display:flex;flex-direction:column;border:1px solid var(--b1);border-radius:16px;overflow:hidden;background:var(--bg1);box-shadow:0 30px 90px rgba(0,0,0,.5)}.ap-quick-search{display:flex;align-items:center;gap:11px;padding:14px 16px;border-bottom:1px solid var(--b1)}.ap-quick-search>span{font-size:calc(23px * var(--font-scale, 1));color:var(--blue)}.ap-quick-search input{width:100%;min-width:0;outline:0;border:0;background:transparent;color:var(--t1);font:calc(14px * var(--font-scale, 1)) var(--fs)}.ap-quick-search kbd,.ap-quick-hint kbd,.ap-quick-item kbd{font:calc(9px * var(--font-scale, 1)) var(--fm);padding:4px 6px;border-radius:5px;border:1px solid var(--b1);color:var(--t3);white-space:nowrap}.ap-quick-results{overflow:auto;padding:7px;display:grid;gap:3px}.ap-quick-group-label{padding:9px 10px 4px;color:var(--t3);font:calc(9px * var(--font-scale, 1)) var(--fm);letter-spacing:1.1px;text-transform:uppercase}.ap-search-hit{outline:2px solid var(--blue)!important;outline-offset:3px;box-shadow:0 0 0 5px var(--bd)!important;transition:box-shadow .2s,outline-color .2s}.ap-quick-item{display:flex;align-items:center;gap:11px;text-align:left;padding:10px;border:1px solid transparent;border-radius:9px;background:transparent;color:var(--t1);cursor:pointer}.ap-quick-item:hover,.ap-quick-item:focus-visible{background:var(--bg2);border-color:var(--ba);outline:none}.ap-quick-icon{width:32px;height:32px;border-radius:8px;display:grid;place-items:center;background:var(--bg2);font-size:calc(15px * var(--font-scale, 1));color:var(--blue)}.ap-quick-item span:nth-child(2){flex:1;min-width:0}.ap-quick-item b,.ap-quick-item small{display:block}.ap-quick-item b{font-size:calc(12px * var(--font-scale, 1))}.ap-quick-item small{font-size:calc(10px * var(--font-scale, 1));color:var(--t2);margin-top:3px}.ap-quick-empty{padding:24px;text-align:center;color:var(--t2);font-size:calc(12px * var(--font-scale, 1))}.ap-quick-hint{display:flex;justify-content:space-between;gap:12px;padding:10px 14px;border-top:1px solid var(--b1);color:var(--t3);font-size:calc(9px * var(--font-scale, 1))}
  @media(max-width:1000px){.command-grid{grid-template-columns:minmax(0,1fr)}.ap-hero{grid-template-columns:minmax(0,1fr)}.ap-metrics{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @media(max-width:620px){.command-head{padding:15px}.command-actions{width:100%}.command-actions button{flex:1}.command-grid{gap:10px}.command-panel{padding:13px}.ap-tip{flex-wrap:wrap}.ap-tip .ap-text-btn{margin-left:auto}.ap-hero{padding:14px}.ap-metrics{grid-template-columns:1fr}.ap-tier summary{gap:8px;padding:10px}.ap-emblem{width:34px;height:34px}.ap-tier-status{display:none}.ap-level-grid{grid-template-columns:repeat(3,minmax(0,1fr));padding:8px;gap:5px}.ap-level{padding:8px 5px}.ap-level small{font-size:calc(7px * var(--font-scale, 1))}.ap-quick-overlay{padding:7vh 8px}.ap-quick-hint{flex-wrap:wrap}.ap-quick-open{font-size:0!important;padding:8px!important}.ap-quick-open::before{content:'⌕';font-size:calc(18px * var(--font-scale, 1))}.ap-save-status{font-size:0;padding:7px 5px;margin-right:3px}.ap-save-status::before{content:attr(data-mark);font-size:calc(10px * var(--font-scale, 1))}.ap-save-status[data-state="saved"]::before{content:"✓"}.ap-save-status[data-state="error"]::before{content:"!"}.ap-mission-row{align-items:flex-start}.ap-complete-btn{padding:8px}.ap-empty{flex-wrap:wrap}.ap-empty button{width:100%}}
  @media(prefers-reduced-motion:reduce){.command-bar i,.ap-progress i,.ap-tier-chevron{transition:none!important}.ap-quick-overlay{backdrop-filter:none!important}}
  `;
  const style=document.createElement('style');style.id='ap-enhancement-styles';style.textContent=css;document.head.appendChild(style);

  document.addEventListener('DOMContentLoaded',initEnhancements,{once:true});
  if(document.readyState==='interactive'||document.readyState==='complete')setTimeout(initEnhancements,0);
  window.renderUnifiedMissions=renderUnifiedMissions;
  window.renderCommandCenter=renderCommandCenter;
})();

