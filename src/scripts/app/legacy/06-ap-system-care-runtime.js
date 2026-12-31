
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const day=()=>typeof dk==='function'?dk():new Date().toISOString().slice(0,10);
  const formatBytes=n=>n<1024?`${n} B`:n<1048576?`${(n/1024).toFixed(1)} KB`:`${(n/1048576).toFixed(2)} MB`;
  const arrKeys=['habits','notes','study','quests','ach','rewards','purchased','xph','lvh','xplog'];
  const objKeys=['log','qp','settings','player'];
  let lastCheck=null;

  function recordIdIssues(items,label){
    if(!Array.isArray(items))return[];
    const seen=new Set(),dups=[];
    for(const item of items){if(!item||item.id===undefined||item.id===null||String(item.id)===''){dups.push(`${label}: record without an ID`);continue;}const id=String(item.id);if(seen.has(id))dups.push(`${label}: duplicate ID ${id}`);else seen.add(id);}
    return dups;
  }
  function inspectData(){
    const issues=[],warnings=[],d=A?.data;
    if(!d||typeof d!=='object'||Array.isArray(d))return{issues:['The main save is not a valid object.'],warnings:['Use a known-good JSON backup if the main data object cannot be read.'],repairable:false};
    for(const k of arrKeys)if(!Array.isArray(d[k]))issues.push(`Missing or malformed ${k} collection.`);
    for(const k of objKeys)if(!d[k]||typeof d[k]!=='object'||Array.isArray(d[k]))issues.push(`Missing or malformed ${k} object.`);
    if(!d.questBoard||typeof d.questBoard!=='object'||!Array.isArray(d.questBoard.tasks))issues.push('Quest Board task collection is missing or malformed.');
    if(!d.player||typeof d.player!=='object'||Array.isArray(d.player))issues.push('Player profile is missing or malformed.');
    if(d.player){
      const lv=Number(d.player.lv),xp=Number(d.player.xp);
      if(!Number.isFinite(lv)||lv<1||Math.floor(lv)!==lv)warnings.push('Hunter level should be a positive whole number.');
      if(!Number.isFinite(xp)||xp<0)warnings.push('Current-level XP is not a valid non-negative number.');
      if(Number.isFinite(lv)&&lv>=1&&Number.isFinite(xp)&&typeof xpNeed==='function'&&xp>=xpNeed(lv))warnings.push('Current-level XP meets or exceeds the next-level threshold; review imported progression.');
    }
    for(const [key,label] of [['habits','Habits'],['notes','Notes'],['study','Study log'],['quests','System quests'],['rewards','Rewards']])if(Array.isArray(d[key]))warnings.push(...recordIdIssues(d[key],label));
    if(Array.isArray(d.study))d.study.forEach((s,i)=>{if(!s||typeof s!=='object'||!Number.isFinite(Number(s.hours))||Number(s.hours)<=0||Number(s.hours)>24)warnings.push(`Study entry ${i+1} has an invalid duration.`);if(s&&s.date&&!/^\d{4}-\d{2}-\d{2}$/.test(String(s.date)))warnings.push(`Study entry ${i+1} has an invalid date.`);});
    if(d.questBoard&&Array.isArray(d.questBoard.tasks)){
      const tasks=d.questBoard.tasks;warnings.push(...recordIdIssues(tasks,'Quest Board'));
      tasks.forEach((task,i)=>{if(!task||!['active','done','failed'].includes(task.status))warnings.push(`Quest Board task ${i+1} has an unknown status.`);if(task?.due&&!/^\d{4}-\d{2}-\d{2}$/.test(String(task.due)))warnings.push(`Quest Board task ${i+1} has an invalid due date.`);});
    }
    if(d.rpg!=null&&(!d.rpg||typeof d.rpg!=='object'||!d.rpg.stats||typeof d.rpg.stats!=='object'))warnings.push('RPG attribute data may need to be reloaded from its recovery source.');
    if(d.settings){for(const k of ['acc','sec','fc','fc2'])if(d.settings[k]!==undefined&&!/^#[0-9a-f]{6}$/i.test(String(d.settings[k])))warnings.push(`Theme setting ${k} is not a six-digit hex color.`);}
    const repairable=issues.some(x=>/Missing or malformed (habits|notes|study|quests|ach|rewards|purchased|xph|lvh|xplog) collection|Missing or malformed (log|qp|settings|player) object|Quest Board task collection is missing or malformed/.test(x));
    return{issues:[...new Set(issues)],warnings:[...new Set(warnings)],repairable};
  }
  function dataBytes(){try{return new Blob([JSON.stringify(A.data)]).size}catch(e){try{return JSON.stringify(A.data).length*2}catch(_){return 0}}}
  function counts(){const d=A?.data||{};return{
    habits:Array.isArray(d.habits)?d.habits.length:0,
    notes:Array.isArray(d.notes)?d.notes.length:0,
    study:Array.isArray(d.study)?d.study.length:0,
    quests:Array.isArray(d.quests)?d.quests.length:0,
    board:d.questBoard&&Array.isArray(d.questBoard.tasks)?d.questBoard.tasks.length:0,
    stats:d.rpg?.stats&&typeof d.rpg.stats==='object'?Object.keys(d.rpg.stats).length:0
  }}
  function storedSaveState(){try{const raw=localStorage.getItem('ss_v3');if(raw===null)return{label:'Not found',kind:'warn'};return raw===JSON.stringify(A.data)?{label:'In sync',kind:'ok'}:{label:'Unsynced',kind:'warn'}}catch(e){return{label:'Storage blocked',kind:'bad'}}}
  function backupMeta(){try{const raw=localStorage.getItem('ss_v3.manual-recovery');if(!raw)return null;const b=JSON.parse(raw);return b&&b.data&&b.createdAt?b:null}catch(e){return null}}
  function refreshCare(){
    const host=$('ap-care-kpis');if(!host||!A?.data)return;
    const c=counts(),st=storedSaveState(),backup=backupMeta();
    const modules=[window.QB?'Board':'Board unavailable'];
    host.innerHTML=`<div class="ap-care-kpi"><small>Local save</small><b class="${st.kind==='ok'?'ap-positive':st.kind==='bad'?'ap-negative':'ap-negative'}">${esc(st.label)}</b></div><div class="ap-care-kpi"><small>Data footprint</small><b>${esc(formatBytes(dataBytes()))}</b></div><div class="ap-care-kpi"><small>Tracked records</small><b>${c.habits+c.notes+c.study+c.quests+c.board}</b></div><div class="ap-care-kpi"><small>Recovery point</small><b style="font-size:calc(13px * var(--font-scale, 1))">${backup?esc(new Date(backup.createdAt).toLocaleString()):'Not created'}</b></div>`;
    const mod=$('ap-care-modules');if(mod)mod.textContent=`Modules: ${modules.join(' · ')}`;
    const restore=$('ap-care-restore');if(restore)restore.disabled=!backup;
    const repair=$('ap-care-repair');if(repair){const r=lastCheck||inspectData();repair.disabled=!r.repairable;}
    const report=$('ap-care-report');if(report&&!lastCheck)report.innerHTML=`<strong>Ready for inspection.</strong> Run an integrity check before making structural repairs. No data is changed by the check.`;
  }
  function currentSaveToLocal(){if(typeof save==='function')return save()!==false;try{localStorage.setItem('ss_v3',JSON.stringify(A.data));return true}catch(e){return false}}
  function renderInspection(r){
    lastCheck=r;const report=$('ap-care-report');if(!report)return;
    const issues=r.issues||[],warnings=r.warnings||[];
    let html=`<strong class="${issues.length?'bad':warnings.length?'warn':'ok'}">${issues.length?`${issues.length} structural issue(s) found`:warnings.length?`Structure is usable; ${warnings.length} warning(s) need review`:'Integrity check passed — no structural issues found'}.</strong>`;
    if(issues.length)html+='<div style="margin-top:6px"><b>Structural issues</b><ul>'+issues.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul></div>';
    if(warnings.length)html+='<div style="margin-top:6px"><b>Warnings (not changed automatically)</b><ul>'+warnings.map(x=>`<li>${esc(x)}</li>`).join('')+'</ul></div>';
    html+=`<div class="ap-care-meta">Checked ${esc(new Date().toLocaleString())}. Integrity checks are read-only; use safe repair only for missing or malformed container fields.</div>`;
    report.innerHTML=html;const repair=$('ap-care-repair');if(repair)repair.disabled=!r.repairable;
  }
  function checkIntegrity(){
    const r=inspectData();renderInspection(r);refreshCare();
    toast(r.issues.length?'Issues detected':r.warnings.length?'Check complete':'Integrity check passed',r.issues.length?'Safe repair may restore missing data containers.':r.warnings.length?'Review warnings before changing imported data.':'Your save structure looks consistent.',r.issues.length?'red':r.warnings.length?'gold':'green');
    return r;
  }
  function createRecovery(){
    if(!A?.data)return false;
    try{
      const record={format:'shadow-recovery-v1',createdAt:Date.now(),data:JSON.parse(JSON.stringify(A.data))};
      localStorage.setItem('ss_v3.manual-recovery',JSON.stringify(record));
      refreshCare();toast('Recovery point created','A local copy of the complete shared save is stored in this browser.','green');return true;
    }catch(e){console.error('Recovery point failed',e);toast('Recovery point failed','Browser storage may be unavailable or full. Export a JSON backup instead.','red');return false;}
  }
  function normalizedRestoredData(value){
    if(!value||typeof value!=='object'||Array.isArray(value)||!value.player||typeof value.player!=='object')throw new Error('Invalid recovery save');
    const base=typeof fresh==='function'?fresh():{};
    const d={...base,...value,player:{...base.player,...value.player},settings:{...base.settings,...(value.settings||{})}};
    for(const k of arrKeys)if(!Array.isArray(d[k]))d[k]=Array.isArray(base[k])?base[k]:[];
    for(const k of ['log','qp'])if(!d[k]||typeof d[k]!=='object'||Array.isArray(d[k]))d[k]={};
    if(!d.questBoard||typeof d.questBoard!=='object'||!Array.isArray(d.questBoard.tasks))d.questBoard={tasks:[]};
    if(d.player.lv==null||!Number.isFinite(Number(d.player.lv))||Number(d.player.lv)<1)d.player.lv=1;
    d.player.lv=Math.floor(Number(d.player.lv));
    if(!Number.isFinite(Number(d.player.xp))||Number(d.player.xp)<0)d.player.xp=0;
    if(!Number.isFinite(Number(d.player.txp))||Number(d.player.txp)<0)d.player.txp=0;
    if(typeof rankFor==='function')d.player.rank=rankFor(d.player.lv);
    if(!Array.isArray(d.xplog))d.xplog=[];
    return d;
  }
  function refreshAllAfterRestore(){
    try{window.__apClearUndo?.();}catch(_){}
    try{window.RPG?.reload?.()}catch(e){console.warn('RPG restore reload failed',e)}
    try{window.QB?.reload?.()}catch(e){console.warn('Quest Board restore reload failed',e)}
    currentSaveToLocal();
    if(typeof bootUI==='function')bootUI();
    if(typeof applyFont==='function')applyFont();
    if(typeof renderLevels==='function')renderLevels();
    if(typeof renderDashQ==='function')renderDashQ();
    if(typeof renderDashH==='function')renderDashH();
    if(window.RPG?.render)window.RPG.render();if(window.QB?.render)window.QB.render();
    if(typeof nav==='function')nav('dashboard');
    refreshCare();
  }
  function restoreRecovery(){
    let record;try{record=backupMeta()}catch(_){}
    if(!record){toast('No recovery point','Create a recovery point before attempting a restore.','gold');return;}
    if(!confirm('Restore the saved recovery point? A backup of the current system will be created first.'))return;
    const original=A.data;
    try{
      const current={format:'shadow-recovery-v1',createdAt:Date.now(),data:JSON.parse(JSON.stringify(A.data))};
      localStorage.setItem('ss_v3.before-manual-restore',JSON.stringify(current));
      const restored=normalizedRestoredData(record.data);A.data=restored;refreshAllAfterRestore();
      const report=$('ap-care-report');if(report)report.innerHTML='<strong class="ok">Recovery restored.</strong><div class="ap-care-meta">A copy of the state that existed before this restore is saved separately as a recovery safeguard.</div>';
      toast('Recovery restored','The previous local recovery point has been loaded.','green');
    }catch(e){A.data=original;console.error('Recovery restore failed',e);toast('Restore failed','The recovery file did not pass validation. Your active data was retained.','red');}
  }
  function safeRepair(){
    const r=lastCheck||inspectData();if(!r.repairable){toast('No safe repairs needed','No missing structural containers were detected.','blue');return;}
    if(!confirm('Create a recovery point and repair only missing or malformed containers? Existing records will not be deleted.'))return;
    if(!createRecovery())return;
    try{
      const base=fresh();
      if(!A.data||typeof A.data!=='object'||Array.isArray(A.data))throw new Error('Main data object is invalid; use a known-good export to recover it.');
      A.data.player={...base.player,...(A.data.player&&typeof A.data.player==='object'&&!Array.isArray(A.data.player)?A.data.player:{})};
      A.data.settings={...base.settings,...(A.data.settings&&typeof A.data.settings==='object'&&!Array.isArray(A.data.settings)?A.data.settings:{})};
      for(const k of arrKeys)if(!Array.isArray(A.data[k]))A.data[k]=Array.isArray(base[k])?base[k]:[];
      for(const k of ['log','qp'])if(!A.data[k]||typeof A.data[k]!=='object'||Array.isArray(A.data[k]))A.data[k]={};
      if(!A.data.questBoard||typeof A.data.questBoard!=='object'||!Array.isArray(A.data.questBoard.tasks))A.data.questBoard={tasks:[]};
      A.data.player.lv=Math.max(1,Math.floor(Number(A.data.player.lv)||1));
      A.data.player.xp=Math.max(0,Number(A.data.player.xp)||0);A.data.player.txp=Math.max(0,Number(A.data.player.txp)||0);
      if(typeof rankFor==='function')A.data.player.rank=rankFor(A.data.player.lv);
      if(!Array.isArray(A.data.xplog))A.data.xplog=[];
      refreshAllAfterRestore();lastCheck=inspectData();renderInspection(lastCheck);refreshCare();
      toast('Safe repair complete','Missing containers were restored; existing records were preserved.','green');
    }catch(e){console.error('Safe repair failed',e);toast('Repair failed',String(e.message||'Could not repair the save safely.'),'red');}
  }
  function downloadDiagnostics(){
    const r=inspectData(),c=counts(),state=storedSaveState();
    const lines=[
      'SHADOW: ASCENSION PROTOCOL — LOCAL DIAGNOSTICS',
      `Generated: ${new Date().toISOString()}`,
      'Note: this report contains counts and validation messages only; it does not include notes, mission names, or study topics.',
      '',`Save status: ${state.label}`,`App data size: ${formatBytes(dataBytes())}`,
      `Hunter level: ${Number(A?.data?.player?.lv)||1}`,
      `Habits: ${c.habits}`,`Notes: ${c.notes}`,`Study records: ${c.study}`,`System quests: ${c.quests}`,`Quest Board tasks: ${c.board}`,
      `Structural issues: ${r.issues.length}`,...r.issues.map(x=>`- ${x}`),`Warnings: ${r.warnings.length}`,...r.warnings.map(x=>`- ${x}`)
    ];
    try{const blob=new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=`shadow-diagnostics-${day()}.txt`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);toast('Diagnostics exported','Only counts and integrity findings were included.','green');}catch(e){toast('Export failed','Could not create the diagnostics file in this browser.','red');}
  }
  function install(){
    if(!A?.data)return;
    const grid=document.querySelector('#page-settings .sgrid');if(!grid)return;
    if(!$('ap-care-section')){
      const section=document.createElement('section');section.id='ap-care-section';section.className='ssec ap-care-section';
      section.innerHTML=`<div class="stitle">System Care &amp; Data Integrity</div><p class="ap-care-intro">A small maintenance console for the shared Shadow, Quest Board and RPG save. Checks are read-only. Safe repair only restores missing containers, and always makes a local recovery point first.</p><div id="ap-care-kpis" class="ap-care-kpis"></div><div class="ap-care-actions"><button type="button" class="btn btn-s" id="ap-care-check">Run integrity check</button><button type="button" class="btn btn-s" id="ap-care-recovery">Create recovery point</button><button type="button" class="btn btn-s" id="ap-care-restore">Restore recovery point</button><button type="button" class="btn btn-s" id="ap-care-repair" disabled>Repair safe structural issues</button><button type="button" class="btn btn-s" id="ap-care-diagnostics">Download diagnostics</button></div><div class="ap-care-report" id="ap-care-report" role="status" aria-live="polite"></div><div class="ap-care-meta" id="ap-care-modules"></div>`;
      grid.appendChild(section);
      $('ap-care-check').addEventListener('click',checkIntegrity);
      $('ap-care-recovery').addEventListener('click',createRecovery);
      $('ap-care-restore').addEventListener('click',restoreRecovery);
      $('ap-care-repair').addEventListener('click',safeRepair);
      $('ap-care-diagnostics').addEventListener('click',downloadDiagnostics);
    }
    refreshCare();
  }
  document.addEventListener('DOMContentLoaded',install,{once:true});
  if(document.readyState==='interactive'||document.readyState==='complete')setTimeout(install,0);
  window.__apRunIntegrityCheck=checkIntegrity;
})();
