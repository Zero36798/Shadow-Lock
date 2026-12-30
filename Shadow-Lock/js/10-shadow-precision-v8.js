
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const oldImport=window.importData;
  let previewFile=null;
  function readPayload(raw){
    let data=raw||{},rpg=null,board=null;
    if(data&&typeof data==='object'&&!Array.isArray(data)&&('ss_v3' in data||'yuvraj.rpg.v1' in data||'quest-board-v2' in data)&&!('player' in data)){
      if(data.ss_v3){try{data=typeof data.ss_v3==='string'?JSON.parse(data.ss_v3):data.ss_v3}catch(_){data={}}}
      if(raw['yuvraj.rpg.v1'])try{rpg=typeof raw['yuvraj.rpg.v1']==='string'?JSON.parse(raw['yuvraj.rpg.v1']):raw['yuvraj.rpg.v1']}catch(_){}
      if(raw['quest-board-v2'])try{board=typeof raw['quest-board-v2']==='string'?JSON.parse(raw['quest-board-v2']):raw['quest-board-v2']}catch(_){}
    }
    const d=data&&typeof data==='object'&&!Array.isArray(data)?data:{};
    if(!rpg&&d.rpg)rpg=d.rpg;if(!board&&d.questBoard)board=d.questBoard;
    if(!board&&Array.isArray(d.tasks))board=d;
    if(!rpg&&d.stats&&d.history)rpg=d;
    const arr=k=>Array.isArray(d[k])?d[k].length:0;
    const boardCount=Array.isArray(board?.tasks)?board.tasks.length:0;
    const attrCount=rpg?.stats&&typeof rpg.stats==='object'?Object.keys(rpg.stats).length:0;
    const recognized=['player','settings','habits','log','notes','study','quests','qp','ach','rewards','purchased','xph','lvh','xplog','rpg','questBoard'].some(k=>Object.prototype.hasOwnProperty.call(d,k))||!!rpg||!!board;
    return {recognized,d,counts:{habits:arr('habits'),notes:arr('notes'),study:arr('study'),missions:arr('quests'),board:boardCount,attributes:attrCount},level:Math.max(1,Number(d.player?.lv)||1),name:String(d.player?.name||'Hunter'),hasCore:!!(d.player&&typeof d.player==='object'),hasRpg:!!rpg,hasBoard:!!board};
  }
  function ensureModal(){
    if($('ap-import-preview'))return;
    const overlay=document.createElement('div');overlay.id='ap-import-preview';overlay.className='ap-import-preview';overlay.hidden=true;
    overlay.innerHTML=`<div class="ap-import-dialog" role="dialog" aria-modal="true" aria-labelledby="ap-import-title"><div class="ap-import-head"><div><div class="ap-import-eyebrow">DATA RESTORE</div><h2 id="ap-import-title">Review backup before import</h2></div><button class="ap-import-x" type="button" id="ap-import-close" aria-label="Cancel import">×</button></div><p class="ap-import-desc">This preview shows record counts only. Import replaces the current system save; a local pre-import recovery point is created first.</p><div id="ap-import-summary" class="ap-import-summary"></div><div id="ap-import-warning" class="ap-import-warning"></div><div class="ap-import-actions"><button class="btn btn-s" type="button" id="ap-import-cancel">Cancel</button><button class="btn btn-p" type="button" id="ap-import-confirm">Import this backup</button></div></div>`;
    document.body.appendChild(overlay);
    const close=()=>{overlay.hidden=true;previewFile=null};
    $('ap-import-close').addEventListener('click',close);$('ap-import-cancel').addEventListener('click',close);
    overlay.addEventListener('click',e=>{if(e.target===overlay)close()});
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!overlay.hidden)close()});
    $('ap-import-confirm').addEventListener('click',()=>{
      if(!previewFile||typeof oldImport!=='function'){toast('Import unavailable','The original import handler could not be found.','red');close();return;}
      const f=previewFile;close();oldImport(f);
    });
  }
  function showPreview(file,p){
    ensureModal();previewFile=file;
    const c=p.counts;
    $('ap-import-summary').innerHTML=`<div class="ap-import-identity"><span class="ap-import-avatar">${p.hasCore?'◆':'◇'}</span><div><b>${esc(p.name)}</b><small>Level ${p.level}${p.hasRpg?' · RPG attributes included':''}${p.hasBoard?' · Quest Board included':''}</small></div></div><div class="ap-import-count-grid">${[['Habits',c.habits],['Notes',c.notes],['Study sessions',c.study],['System missions',c.missions],['Board tasks',c.board],['RPG attributes',c.attributes]].map(([k,v])=>`<div><span>${k}</span><b>${Number(v).toLocaleString()}</b></div>`).join('')}</div><div class="ap-import-filesize">File: ${esc(file.name)} · ${file.size>=1024*1024?(file.size/1024/1024).toFixed(2)+' MB':(file.size/1024).toFixed(1)+' KB'}</div>`;
    $('ap-import-warning').textContent='Your current data will be replaced. Keep the tab open until the import finishes. If the selected file contains legacy RPG/Quest Board data, it will be migrated where supported.';
    $('ap-import-confirm').disabled=!p.recognized;$('ap-import-confirm').textContent=p.recognized?'Import this backup':'Unsupported backup';
    $('ap-import-title').textContent=p.recognized?'Review backup before import':'Backup format not recognized';
    overlayShow();
    function overlayShow(){const o=$('ap-import-preview');o.hidden=false;$('ap-import-cancel').focus();}
  }
  window.importData=function(file){
    if(!file)return;
    if(file.size>25*1024*1024){toast('Backup too large','Choose a JSON backup smaller than 25 MB.','red');return;}
    if(typeof oldImport!=='function'){toast('Import unavailable','The original import handler could not be found.','red');return;}
    const reader=new FileReader();reader.onerror=()=>toast('Cannot read backup','The selected file could not be read.','red');
    reader.onload=()=>{try{const raw=JSON.parse(String(reader.result||''));const p=readPayload(raw);if(!p.recognized){showPreview(file,p);toast('Unrecognized backup','No compatible Shadow, RPG, or Quest Board data was found.','red');return;}showPreview(file,p)}catch(e){console.error('Backup preview failed:',e);toast('Invalid backup','The file is not valid JSON. Your current data was not changed.','red')}};
    reader.readAsText(file);
  };
  function installXpPreview(){
    const input=$('st-mult');if(!input||$('ap-xp-preview'))return;
    const fg=input.closest('.fg');if(!fg)return;
    const preview=document.createElement('div');preview.id='ap-xp-preview';preview.className='ap-xp-preview';preview.setAttribute('aria-live','polite');
    fg.appendChild(preview);
    const update=()=>{
      const m=Number(input.value),safe=Number.isFinite(m)&&m>=.5&&m<=5?m:1;
      const day=typeof dk==='function'?dk():new Date().toISOString().slice(0,10),record=(A?.data?.xph||[]).find(x=>x.date===day),daily=Number(record?.xp)||0,tier=daily>=600?.25:daily>=300?.5:1;
      const amount=Math.max(1,Math.round(100*.5*tier*safe));
      preview.innerHTML=`<b>Reward preview</b><span>A 100-point reward grants <strong>${amount} XP</strong> at ${safe.toFixed(1)}× under today’s XP tier.</span><small>The multiplier affects positive XP gains, not penalties. Daily diminishing returns still apply.</small>`;
    };
    input.addEventListener('input',update);update();
  }
  function install(){
    ensureModal();installXpPreview();
    const quick=$('ap-quick-open');if(quick){quick.textContent='⌕ Search';quick.title='Search pages, actions and saved records (Ctrl+K)';quick.setAttribute('aria-label','Search all pages and saved records')}
  }
  const css=document.createElement('style');css.id='ap-precision-v8-style';css.textContent=`
    .ap-import-preview{position:fixed;z-index:100001;inset:0;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(2,4,10,.82);backdrop-filter:blur(10px)}.ap-import-preview[hidden]{display:none}.ap-import-dialog{width:min(560px,100%);max-height:86vh;overflow:auto;padding:20px;border:1px solid var(--b1);border-radius:16px;background:var(--bg1);box-shadow:0 28px 90px #0009}.ap-import-head{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}.ap-import-eyebrow{font:calc(9px * var(--font-scale, 1)) var(--fm);letter-spacing:1.5px;color:var(--blue)}.ap-import-head h2{font:600 calc(18px * var(--font-scale, 1)) var(--fm);margin:5px 0;color:var(--t1)}.ap-import-x{width:31px;height:31px;border:1px solid var(--b1);border-radius:8px;background:var(--bg2);color:var(--t1);font-size:calc(20px * var(--font-scale, 1));cursor:pointer}.ap-import-desc{font-size:calc(11px * var(--font-scale, 1));line-height:1.6;color:var(--t2);margin:8px 0 14px}.ap-import-summary{padding:12px;border:1px solid var(--b1);border-radius:11px;background:var(--bg2)}.ap-import-identity{display:flex;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--b1)}.ap-import-avatar{display:grid;place-items:center;width:38px;height:38px;border-radius:10px;background:var(--bd);color:var(--blue);font-size:calc(17px * var(--font-scale, 1))}.ap-import-identity b,.ap-import-identity small{display:block}.ap-import-identity b{font-size:calc(12px * var(--font-scale, 1));color:var(--t1)}.ap-import-identity small{font-size:calc(10px * var(--font-scale, 1));color:var(--t2);margin-top:4px}.ap-import-count-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:11px}.ap-import-count-grid>div{padding:9px;border:1px solid var(--b1);border-radius:8px;min-width:0}.ap-import-count-grid span,.ap-import-count-grid b{display:block}.ap-import-count-grid span{font-size:calc(9px * var(--font-scale, 1));color:var(--t2)}.ap-import-count-grid b{font:600 calc(17px * var(--font-scale, 1)) var(--fm);margin-top:4px;color:var(--t1)}.ap-import-filesize{font:calc(9px * var(--font-scale, 1)) var(--fm);color:var(--t3);margin-top:10px;overflow-wrap:anywhere}.ap-import-warning{padding:10px 12px;margin:12px 0;border:1px solid rgba(245,158,11,.3);border-radius:9px;background:rgba(245,158,11,.05);font-size:calc(10px * var(--font-scale, 1));line-height:1.55;color:var(--t2)}.ap-import-actions{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap}.ap-import-actions button:disabled{opacity:.4;cursor:not-allowed}.ap-xp-preview{display:grid;gap:4px;margin-top:8px;padding:9px 10px;border:1px solid var(--b1);border-radius:8px;background:var(--bg2)}.ap-xp-preview b{font:600 calc(9px * var(--font-scale, 1)) var(--fm);letter-spacing:.7px;color:var(--t2);text-transform:uppercase}.ap-xp-preview span{font-size:calc(11px * var(--font-scale, 1));line-height:1.5;color:var(--t2)}.ap-xp-preview strong{font:600 calc(12px * var(--font-scale, 1)) var(--fm);color:var(--blue)}.ap-xp-preview small{font-size:calc(9px * var(--font-scale, 1));line-height:1.5;color:var(--t3)}.ap-search-hit{scroll-margin:25vh 0}@media(max-width:620px){.ap-import-dialog{padding:14px}.ap-import-count-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(prefers-reduced-motion:reduce){.ap-import-preview{backdrop-filter:none}}
  `;document.head.appendChild(css);
  document.addEventListener('DOMContentLoaded',install,{once:true});
  if(document.readyState==='interactive'||document.readyState==='complete')setTimeout(install,0);
})();
