
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const get=(id)=>$(id)?.value??'';
  const validNum=(v,min,max)=>String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=min&&Number(v)<=max&&Number.isInteger(Number(v));
  function ensureEditField(){
    const box=$('m-quest')?.querySelector('.mb');if(!box||$('qf-id'))return;
    const hidden=document.createElement('input');hidden.type='hidden';hidden.id='qf-id';hidden.value='';box.prepend(hidden);
  }
  function setModalMode(editing){
    const title=$('m-quest')?.querySelector('.mt2');if(title)title.textContent=editing?'Edit System Mission':'Add Quest';
    const submit=$('m-quest')?.querySelector('.mf .btn-p');if(submit)submit.textContent=editing?'Save changes':'Add mission';
  }
  window.openAddQuest=function(id=null){
    ensureEditField();const q=id==null?null:(A?.data?.quests||[]).find(x=>String(x.id)===String(id)&&x.custom);
    if(id!=null&&!q){toast('Mission unavailable','Only custom system missions can be edited.','red');return;}
    $('qf-id').value=q?String(q.id):'';
    $('qf-title').value=q?.title||'';$('qf-desc').value=q?.desc||'';$('qf-icon').value=q?.icon||'';
    $('qf-xp').value=String(q?.reward??100);$('qf-type').value=q?.type||'daily';$('qf-tgt').value=String(q?.target??1);
    setModalMode(!!q);openM('m-quest');setTimeout(()=>$('qf-title')?.focus(),40);
  };
  window.editSystemQuest=function(id){window.openAddQuest(id);};
  window.saveQuest=function(){
    if(!A?.data)return;
    const id=String(get('qf-id')).trim(),title=String(get('qf-title')).trim(),desc=String(get('qf-desc')).trim(),icon=String(get('qf-icon')).trim()||'◆',reward=Number(get('qf-xp')),target=Number(get('qf-tgt')),type=get('qf-type');
    if(!title||title.length>80){toast('Check mission title','Enter a title between 1 and 80 characters.','red');$('qf-title')?.focus();return;}
    if(desc.length>300){toast('Description too long','Keep mission descriptions under 300 characters.','red');$('qf-desc')?.focus();return;}
    if(!validNum(reward,1,5000)){toast('Invalid XP reward','Choose a whole number from 1 to 5,000 XP.','red');$('qf-xp')?.focus();return;}
    if(!validNum(target,1,100000)){toast('Invalid target','Choose a whole-number target between 1 and 100,000.','red');$('qf-tgt')?.focus();return;}
    if(!['daily','weekly','special'].includes(type)){toast('Invalid mission type','Choose Daily, Weekly, or Special.','red');$('qf-type')?.focus();return;}
    if(id){
      const q=(A.data.quests||[]).find(x=>String(x.id)===id&&x.custom);
      if(!q){toast('Mission unavailable','This custom mission no longer exists.','red');closeM('m-quest');return;}
      updateQP();
      const before={...q},prevQP=A.data.qp?.[id]?JSON.parse(JSON.stringify(A.data.qp[id])):null;
      const resetProgress=q.type!==type||Number(q.target)!==target;
      const currentP=A.data.qp?.[id]||{count:0};
      const alreadyCompleted=Math.max(0,Number(currentP.count)||0)>=Math.max(1,Number(q.target)||1);
      if(alreadyCompleted&&resetProgress){$('qf-type').value=q.type;$('qf-tgt').value=String(q.target);toast('Completed mission locked','Its XP has already been awarded. You can edit its details, but changing the type or target requires creating a new mission. The original type and target were restored.','red');return;}
      Object.assign(q,{title,desc,icon,reward,target,type,active:true});
      if(resetProgress){A.data.qp=A.data.qp||{};A.data.qp[id]={count:0,done:null,cycle:type==='special'?'ever':null};}
      if(!save()){
        Object.assign(q,before);if(prevQP)A.data.qp[id]=prevQP;else delete A.data.qp?.[id];
        renderQuests();toast('Could not save mission','Your previous mission details were restored. Check browser storage.','red');return;
      }
      closeM('m-quest');renderQuests();renderDashQ();if($('page-quests')?.classList.contains('on')){};
      toast('Mission updated',resetProgress?'Details saved. Progress was reset because its type or target changed.':'Mission details saved; existing progress and XP history were preserved.','green');
      return;
    }
    const q={id:'qc_'+uid(),type,title,desc,reward,target,icon,active:true,custom:true};
    A.data.quests=A.data.quests||[];A.data.quests.push(q);
    if(!save()){A.data.quests=A.data.quests.filter(x=>x.id!==q.id);toast('Could not add mission','Browser storage could not save this mission.','red');return;}
    closeM('m-quest');renderQuests();renderDashQ();toast('Mission added',title,'green');
  };
  window.deleteSystemQuest=function(id){
    if(!A?.data)return;const idx=(A.data.quests||[]).findIndex(q=>String(q.id)===String(id)&&q.custom);if(idx<0){toast('Mission unavailable','Only custom system missions can be deleted.','red');return;}
    const q=A.data.quests[idx];if(!window.confirm(`Delete “${String(q.title||'Untitled mission')}”? Its mission record and current progress will be removed. XP history already earned will remain.`))return;
    const oldProgress=A.data.qp?.[q.id]?JSON.parse(JSON.stringify(A.data.qp[q.id])):undefined;
    A.data.quests.splice(idx,1);if(A.data.qp)delete A.data.qp[q.id];
    if(!save()){
      A.data.quests.splice(idx,0,q);if(oldProgress!==undefined){A.data.qp=A.data.qp||{};A.data.qp[q.id]=oldProgress;}
      renderQuests();toast('Could not delete mission','Your mission was restored because the change could not be saved.','red');return;
    }
    renderQuests();renderDashQ();toast('Mission deleted','Past XP transactions were kept.','blue');
  };
  if(!window.__apMissionManageBound){
    window.__apMissionManageBound=true;
    document.addEventListener('click',e=>{
      const edit=e.target.closest('[data-edit-system-quest]');if(edit){window.editSystemQuest(edit.dataset.editSystemQuest);return;}
      const del=e.target.closest('[data-delete-system-quest]');if(del)window.deleteSystemQuest(del.dataset.deleteSystemQuest);
    });
  }
  function style(){
    if($('shadow-professional-v7-mission-style'))return;
    const css=document.createElement('style');css.id='shadow-professional-v7-mission-style';css.textContent=`
      .ap-mission-card-actions{display:flex;justify-content:flex-end;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
      .ap-mission-card-actions .btn{min-height:27px;padding:5px 8px;font-size:calc(9px * var(--font-scale, 1));line-height:1.1}
      .qft{align-items:center;gap:8px;flex-wrap:wrap}.qft>.qrw{white-space:nowrap}.ap-mission-card-actions .qst{margin-right:2px}
      #m-quest #qf-title:focus-visible,#m-quest #qf-desc:focus-visible,#m-quest #qf-icon:focus-visible,#m-quest #qf-xp:focus-visible,#m-quest #qf-type:focus-visible,#m-quest #qf-tgt:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
      @media(max-width:620px){.ap-mission-card-actions{width:100%;justify-content:flex-start}.ap-mission-card-actions .btn{flex:0 1 auto}.qft{align-items:flex-start}.qft>.qrw{padding-top:6px}}
      @media(prefers-reduced-motion:reduce){.ap-mission-card-actions .btn{transition:none!important}}
    `;document.head.appendChild(css);
  }
  document.addEventListener('DOMContentLoaded',()=>{ensureEditField();setModalMode(false);style();},{once:true});
  if(document.readyState==='interactive'||document.readyState==='complete')setTimeout(()=>{ensureEditField();setModalMode(false);style();},0);
})();
