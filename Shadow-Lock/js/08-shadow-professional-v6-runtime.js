
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const jsArg=v=>esc(JSON.stringify(String(v??'')).replace(/</g,'\\u003c').replace(/>/g,'\\u003e').replace(/&/g,'\\u0026'));
  const clampNum=(v,min,max)=>Number.isFinite(Number(v))&&String(v).trim()!==''&&Number(v)>=min&&Number(v)<=max;
  const value=id=>$(id)?.value??'';
  const allowedSubjects={has:n=>!!(window.SubjectHub&&SubjectHub.has(n))};

  /* A second, stronger pass that preserves safe anchor URLs before general attributes are removed. */
  window.apSanitizeNoteHTML=function(raw){
    const input=String(raw??'').slice(0,250000);
    const doc=new DOMParser().parseFromString(input,'text/html');
    const allowed=new Set(['B','STRONG','I','EM','U','S','STRIKE','DEL','P','DIV','BR','UL','OL','LI','BLOCKQUOTE','H1','H2','H3','H4','PRE','CODE','A','SPAN','MARK','HR','SUB','SUP']);
    const drop=new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','FORM','INPUT','BUTTON','TEXTAREA','SELECT','OPTION','META','LINK','SVG','MATH']);
    [...doc.body.querySelectorAll('*')].forEach(node=>{
      const tag=node.tagName;
      if(drop.has(tag)){node.remove();return;}
      if(!allowed.has(tag)){node.replaceWith(...node.childNodes);return;}
      const href=tag==='A'?node.getAttribute('href'):null;
      const title=node.getAttribute('title');
      const oldStyle=node.getAttribute('style');
      [...node.attributes].forEach(a=>node.removeAttribute(a.name));
      if(title&&title.length<200)node.setAttribute('title',title);
      if(tag==='A'&&href){
        const compact=href.replace(/[\u0000-\u0020]+/g,'').toLowerCase();
        if(/^(https?:|mailto:|tel:|#|\/|\.\/|\.\.\/)/.test(compact)){
          node.setAttribute('href',href.slice(0,1000));
          if(/^https?:/i.test(compact)){node.setAttribute('target','_blank');node.setAttribute('rel','noopener noreferrer');}
        }
      }
      if(oldStyle){
        const permitted=[];
        oldStyle.split(';').forEach(rule=>{
          const i=rule.indexOf(':');if(i<0)return;
          const prop=rule.slice(0,i).trim().toLowerCase(),val=rule.slice(i+1).trim();
          if(['font-weight','font-style','text-decoration','text-align','color','background-color'].includes(prop)&&val.length<80&&!/url\s*\(|expression|javascript:/i.test(val))permitted.push(`${prop}:${val}`);
        });
        if(permitted.length)node.setAttribute('style',permitted.join(';'));
      }
    });
    return doc.body.innerHTML;
  };

  /* Escape user-entered habit/quest/reward/note text in every primary and dashboard view. */
  window.renderH=function(filter='all'){
    const c=$('hlist');if(!c||!A?.data)return;
    const log=A.data.log?.[dk()]||{};let hs=activeH();
    if(filter==='completed')hs=hs.filter(h=>log[h.id]);
    else if(filter==='pending')hs=hs.filter(h=>!log[h.id]);
    else if(['health','fitness','study','mind','discipline','other'].includes(filter))hs=hs.filter(h=>h.cat===filter);
    else if(filter==='archived')hs=A.data.habits.filter(h=>h.arch);
    if(!hs.length){const none=filter==='all'||!filter;c.innerHTML=`<div class="empty"><span class="ei">◈</span><div class="et">${none?'No habits yet':'Nothing in this view'}</div><div class="ed">${none?'Add the first habit you want to repeat every day.':'No habits match this filter.'}</div>${none?'<button class="btn btn-p btn-sm" data-on-click="openAddHabit()">+ Add habit</button>':''}</div>`;return;}
    const CL={health:'Health',fitness:'Fitness',study:'Study',mind:'Mind',discipline:'Discipline',other:'Other'};
    c.innerHTML=hs.map(h=>{
      const id=String(h.id??''),done=!!log[id],streak=typeof hStreak==='function'?hStreak(id):0,xp=Math.max(0,Math.round(Number(h.xp)||0)),cat=CL[h.cat]?h.cat:'other';
      return `<div class="hr${done?' done':''}" role="button" tabindex="0" aria-pressed="${done}" data-cat="${cat}" data-id="${esc(id)}" data-on-click="toggleHabit(${jsArg(id)})" data-on-keydown="if(event.target===event.currentTarget&&(event.key==='Enter'||event.key===' ')){event.preventDefault();toggleHabit(${jsArg(id)})}">
        <span class="dh" data-on-click="event.stopPropagation()" aria-label="Drag to reorder">⋮⋮</span><div class="hck" aria-hidden="true">${done?'✓':''}</div>
        <span class="hic" aria-hidden="true">${esc(h.icon||'◉')}</span><div class="hinfo"><div class="hn">${esc(h.name||'Untitled habit')}</div><div class="hdesc"><span class="hcat">${CL[cat]}</span>${h.desc?esc(h.desc):''}</div></div>
        ${streak>1?`<span class="hstr" title="${streak}-day streak"><i aria-hidden="true">🔥</i>${streak}</span>`:''}<span class="hxp" title="XP for this habit">+${xp}</span>
        <div class="racts" data-on-click="event.stopPropagation()"><button class="icb" data-on-click="editH(${jsArg(id)})" title="Edit habit" aria-label="Edit habit">✏</button><button class="icb a" data-on-click="archH(${jsArg(id)})" title="${h.arch?'Restore habit':'Archive habit'}" aria-label="${h.arch?'Restore habit':'Archive habit'}">📦</button><button class="icb r" data-on-click="delH(${jsArg(id)})" title="Delete habit" aria-label="Delete habit">✕</button></div>
      </div>`;
    }).join('');
    setupDnD();
  };

  window.renderDashH=function(){
    const c=$('dash-habits');if(!c||!A?.data)return;
    const log=A.data.log?.[dk()]||{},hs=activeH().slice(0,7);
    if(!hs.length){c.innerHTML='<div class="empty" style="padding:12px 0"><span class="ei" style="font-size:calc(22px * var(--font-scale, 1))">◈</span><div class="et">No habits yet</div></div>';return;}
    c.innerHTML=hs.map(h=>{const id=String(h.id??''),done=!!log[id];return `<div class="hr${done?' done':''}" role="button" tabindex="0" data-id="${esc(id)}" data-on-click="toggleHabit(${jsArg(id)})" data-on-keydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();toggleHabit(${jsArg(id)})}"><div class="hck">${done?'✓':''}</div><span class="hic">${esc(h.icon||'◉')}</span><div class="hinfo"><div class="hn">${esc(h.name||'Untitled habit')}</div></div><span class="hxp">+${Math.max(0,Math.round(Number(h.xp)||0))}</span></div>`}).join('');
  };

  window.renderDashQ=function(){
    const c=$('dash-quests');if(!c||!A?.data)return;updateQP();
    const daily=(A.data.quests||[]).filter(q=>q.type==='daily'&&q.active!==false).slice(0,4);
    const main=daily.map(q=>{
      const p=A.data.qp?.[q.id]||{count:0},target=Math.max(1,Number(q.target)||1),count=Math.max(0,Number(p.count)||0),pct=Math.max(0,Math.min(100,Math.round(count/target*100))),done=count>=target;
      return `<div style="padding:7px 0;border-bottom:1px solid var(--b2)"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:8px"><span style="font-size:calc(12px * var(--font-scale, 1));color:${done?'var(--t3)':'var(--t1)'}">${esc(q.icon||'◆')} ${esc(q.title||'Untitled mission')}</span><span class="fm2" style="font-size:calc(9px * var(--font-scale, 1));color:${done?'var(--green)':'var(--gold)'}">${done?'Done':count+'/'+target}</span></div><div style="height:2px;background:var(--b1);border-radius:1px;overflow:hidden"><div style="height:100%;width:${pct}%;background:${done?'var(--green)':'var(--blue)'};border-radius:1px;transition:width .4s"></div></div></div>`;
    }).join('');
    const board=A.data.questBoard?.tasks||[],active=board.filter(t=>t.status==='active').length,done=board.filter(t=>t.status==='done').length,failed=board.filter(t=>t.status==='failed').length;
    const original=`<button class="dash-board-link" data-on-click="nav('board')"><span class="dbl-icon">✦</span><span class="dbl-copy"><b>ORIGINAL QUEST BOARD</b><small>${active} active · ${done} cleared · ${failed} failed</small></span><span class="dbl-open">OPEN ↗</span></button>`;
    c.innerHTML=(main||'<div class="empty" style="padding:10px 0"><span class="ei" style="font-size:calc(20px * var(--font-scale, 1))">◆</span><div class="et">No daily system missions</div></div>')+original;
  };

  window.renderNL=function(q='',cf=null){
    const c=$('nlist');if(!c||!A?.data)return;const f=cf||A._nfilt||'all';let ns=[...(A.data.notes||[])];
    if(f!=='all')ns=ns.filter(n=>(n.tags||[]).includes(f)||n.cat===f);
    if(q){const needle=String(q).toLowerCase();ns=ns.filter(n=>String(n.title||'').toLowerCase().includes(needle)||String(n.content||'').toLowerCase().includes(needle));}
    ns.sort((a,b)=>{if(a.pin&&!b.pin)return-1;if(!a.pin&&b.pin)return 1;return new Date(b.upd||0)-new Date(a.upd||0)});
    if(!ns.length){c.innerHTML='<div class="empty" style="padding:14px"><span class="ei" style="font-size:calc(22px * var(--font-scale, 1))">▤</span><div class="et">No notes</div></div>';return;}
    c.innerHTML=ns.map(n=>{
      const id=String(n.id??''),title=esc(n.title||'Untitled'),preview=stripH(window.apSanitizeNoteHTML(n.content||'')).slice(0,80);
      const tags=(Array.isArray(n.tags)?n.tags:[]).map(t=>{const tag=String(t),cls=tag.replace(/[^a-z0-9_-]/gi,'').slice(0,32);return `<span class="ntag t${esc(cls)}">${esc(tag)}</span>`}).join('');
      return `<div class="ni2${id===String(A.activeNote??'')?' on':''}" data-note-id="${esc(id)}" role="button" tabindex="0" data-on-click="openNote(${jsArg(id)})" data-on-keydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openNote(${jsArg(id)})}"><div class="nit">${n.pin?'📌 ':''}${title}</div>${preview?`<div class="nip">${esc(preview)}</div>`:''}<div class="nim">${tags}<span style="font-size:calc(8px * var(--font-scale, 1));color:var(--t4);margin-left:auto">${esc(fd(n.upd?.split('T')[0]))}</span></div></div>`;
    }).join('');
  };

  window.openNote=function(id){
    const n=A.data.notes.find(n=>String(n.id)===String(id));if(!n)return;
    A.activeNote=n.id;$('ed-title').value=String(n.title||'');$('ed-body').innerHTML=window.apSanitizeNoteHTML(n.content||'');
    $('ed-meta').textContent=(n.cat||'general')+' · '+fd(n.upd?.split('T')[0]);
    $('ed-tags').innerHTML=(Array.isArray(n.tags)?n.tags:[]).map(t=>{const v=String(t),cls=v.replace(/[^a-z0-9_-]/gi,'').slice(0,32);return `<span class="ntag t${esc(cls)}" data-tag="${esc(v)}" data-on-click="removeTag(${jsArg(v)})" style="cursor:pointer">${esc(v)} ×</span>`}).join('');
    $('pin-btn').textContent=n.pin?'Unpin':'Pin';renderNL($('ns-inp')?.value||'');
  };
  window.saveNote=function(){
    if(!A.activeNote)return;const n=A.data.notes.find(n=>String(n.id)===String(A.activeNote));if(!n)return;
    const title=String($('ed-title')?.value||'').trim();if(title.length>160){toast('Title too long','Keep note titles under 160 characters.','red');$('ed-title')?.focus();return;}
    n.title=title;n.content=window.apSanitizeNoteHTML($('ed-body')?.innerHTML||'');n.upd=new Date().toISOString();
    if(!save()){toast('Save failed','The note remains open. Export a backup or free browser storage before leaving.','red');return;}
    renderNL($('ns-inp')?.value||'');
  };

  window.renderAch=function(){
    const c=$('ach-list');if(!c||!A?.data)return;
    const sorted=[...(A.data.ach||[])].sort((a,b)=>(b.u?1:0)-(a.u?1:0)),unlocked=sorted.filter(a=>a.u).length,av=(typeof achVars==='function'?achVars():{});tx('ach-lbl',unlocked+' / '+sorted.length+' unlocked');
    c.innerHTML=sorted.map(a=>`<div class="acard${a.u?' u':' lk'}">${a.u?'<div class="abadge">✓</div>':''}<span class="aicon">${esc(a.icon||'◇')}</span><div class="aname">${esc(a.name||'Untitled achievement')}</div><div class="adesc">${esc(a.desc||'')}</div>${a.u?`<div class="axp">+${Math.max(0,Number(a.xp)||0)} XP · ${esc(fd(a.ud))}</div>`:((typeof achProg==='function'&&achProg(a,av))||'<div class="alk">LOCKED</div>')}</div>`).join('');
  };

  window.renderRewards=function(){
    const c=$('rlist');if(!c||!A?.data)return;const avail=Math.max(0,Number(A.data.player.xp)||0);tx('shop-xp',avail.toLocaleString()+' XP available');
    c.innerHTML=(A.data.rewards||[]).map(r=>{const cost=Math.max(1,Math.round(Number(r.cost)||1)),can=avail>=cost,id=String(r.id??'');return `<div class="rcard${can?'':' dis'}" role="${can?'button':'group'}" tabindex="${can?'0':'-1'}" data-on-click="${can?`buyReward(${jsArg(id)})`:''}" data-on-keydown="${can?`if(event.key==='Enter'||event.key===' '){event.preventDefault();buyReward(${jsArg(id)})}`:''}" title="${can?'Click to purchase':'Insufficient XP'}"><span class="ric">${esc(r.icon||'🎁')}</span><div class="rname">${esc(r.name||'Untitled reward')}</div><div class="rdesc">${esc(r.desc||'')}</div><div class="rcost">${cost.toLocaleString()} XP</div>${Number(r.bought)>0?`<div class="rbought">Purchased ${Math.round(Number(r.bought))}×</div>`:''}</div>`}).join('');
    const hc=$('rhist');if(!hc)return;const hist=[...(A.data.purchased||[])].reverse().slice(0,10);
    if(!hist.length){hc.innerHTML='<div style="text-align:center;color:var(--t3);padding:10px;font-size:calc(11px * var(--font-scale, 1))">No purchases yet</div>';return;}
    hc.innerHTML=hist.map(h=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--b2)"><span>${esc(h.icon||'🎁')} ${esc(h.name||'Reward')}</span><span class="fm2" style="font-size:calc(9px * var(--font-scale, 1));color:var(--gold)">−${Math.max(0,Number(h.cost)||0)} XP · ${esc(fd(h.date))}</span></div>`).join('');
  };

  /* Validate numeric fields at the action boundary, not just with HTML input hints. */
  const orig={saveHabit:window.saveHabit,saveQuest:window.saveQuest,saveReward:window.saveReward,saveSettings:window.saveSettings,addStudy:window.addStudy,quickLog:window.quickLog};
  window.saveHabit=function(){
    const name=String(value('hf-name')).trim(),xp=Number(value('hf-xp'));
    if(!name||name.length>80){toast('Check habit name','Enter a name between 1 and 80 characters.','red');$('hf-name')?.focus();return;}
    if(!clampNum(xp,1,5000)||!Number.isInteger(xp)){toast('Invalid XP reward','Choose a whole number from 1 to 5,000 XP.','red');$('hf-xp')?.focus();return;}
    return orig.saveHabit?.apply(this,arguments);
  };
  window.saveQuest=function(){
    const title=String(value('qf-title')).trim(),desc=String(value('qf-desc')).trim(),reward=Number(value('qf-xp')),target=Number(value('qf-tgt')),type=value('qf-type');
    if(!title||title.length>80){toast('Check mission title','Enter a title between 1 and 80 characters.','red');$('qf-title')?.focus();return;}
    if(desc.length>300){toast('Description too long','Keep mission descriptions under 300 characters.','red');$('qf-desc')?.focus();return;}
    if(!clampNum(reward,1,5000)||!Number.isInteger(reward)){toast('Invalid XP reward','Choose a whole number from 1 to 5,000 XP.','red');$('qf-xp')?.focus();return;}
    if(!clampNum(target,1,100000)||!Number.isInteger(target)){toast('Invalid target','Choose a whole-number target of at least 1.','red');$('qf-tgt')?.focus();return;}
    if(!['daily','weekly','special'].includes(type)){toast('Invalid mission type','Choose Daily, Weekly, or Special.','red');$('qf-type')?.focus();return;}
    return orig.saveQuest?.apply(this,arguments);
  };
  window.saveReward=function(){
    const name=String(value('rf-name')).trim(),desc=String(value('rf-desc')).trim(),cost=Number(value('rf-cost'));
    if(!name||name.length>80){toast('Check reward name','Enter a name between 1 and 80 characters.','red');$('rf-name')?.focus();return;}
    if(desc.length>300){toast('Description too long','Keep reward descriptions under 300 characters.','red');$('rf-desc')?.focus();return;}
    if(!clampNum(cost,1,1000000)||!Number.isInteger(cost)){toast('Invalid XP cost','Choose a whole number between 1 and 1,000,000 XP.','red');$('rf-cost')?.focus();return;}
    return orig.saveReward?.apply(this,arguments);
  };
  window.saveSettings=function(){
    const target=Number(value('st-target'));
    if(!clampNum(target,1,24)||Math.round(target*2)!==target*2){toast('Invalid study target','Choose 1–24 hours in 0.5-hour steps.','red');$('st-target')?.focus();return;}
    return orig.saveSettings?.apply(this,arguments);
  };
  for(const name of ['addStudy','quickLog']){
    const fn=orig[name];if(typeof fn!=='function')continue;
    window[name]=function(){
      const topicId=name==='addStudy'?'sl-top':'qs-top',subjectId=name==='addStudy'?'sl-sub':'qs-sub';
      const topic=String(value(topicId)).trim(),subject=value(subjectId);
      if(!topic||topic.length>160){toast('Check study topic','Enter a topic between 1 and 160 characters.','red');$(topicId)?.focus();return;}
      if(!allowedSubjects.has(subject)){toast('Invalid subject','Pick one of your subjects (manage them on the Focus page).','red');$(subjectId)?.focus();return;}
      return fn.apply(this,arguments);
    };
  }

  /* Resize/compress all uploaded images before writing to localStorage. */
  async function compactImage(file,maxW,maxH){
    if(!file||!String(file.type||'').startsWith('image/'))throw new Error('Choose a valid image file.');
    if(file.size>15*1024*1024)throw new Error('Choose an image smaller than 15 MB.');
    let bitmap;
    if(typeof createImageBitmap==='function')bitmap=await createImageBitmap(file);
    else bitmap=await new Promise((resolve,reject)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{URL.revokeObjectURL(u);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(u);reject(new Error('Image could not be decoded.'))};img.src=u});
    const origW=bitmap.width,origH=bitmap.height;if(!origW||!origH)throw new Error('Image dimensions are invalid.');
    let scale=Math.min(1,maxW/origW,maxH/origH),blob=null,canvas=document.createElement('canvas'),ctx;
    for(let attempt=0;attempt<5;attempt++){
      canvas.width=Math.max(1,Math.round(origW*scale));canvas.height=Math.max(1,Math.round(origH*scale));ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image compression is unavailable in this browser.');
      ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/webp',Math.max(.52,.84-attempt*.08)));
      if(blob&&blob.size<=600*1024)break;
      scale*=.78;
    }
    bitmap.close?.();
    if(!blob||blob.size>750*1024)throw new Error('This image remains too large after compression. Try a smaller image.');
    return await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(new Error('Could not prepare image data.'));r.readAsDataURL(blob)});
  }
  async function setMedia(input,kind){
    const file=input?.files?.[0];if(!file)return;
    const map={avatar:{owner:A.data.player,key:'avatar',w:512,h:512,label:'Avatar'},banner:{owner:A.data.player,key:'banner',w:1600,h:650,label:'Profile banner'},background:{owner:A.data.settings,key:'bg',w:1920,h:1200,label:'Dashboard background'}};
    const cfg=map[kind];if(!cfg)return;const previous=cfg.owner[cfg.key];
    try{
      const data=await compactImage(file,cfg.w,cfg.h);cfg.owner[cfg.key]=data;
      if(kind==='background')applyTheme();else updateProfile();
      if(!save())throw new Error('Browser storage is full or unavailable. The previous image was restored.');
      const kb=Math.round(data.length*3/4/1024);toast(cfg.label+' saved',`Optimized locally to about ${kb} KB.`,'green');
    }catch(err){cfg.owner[cfg.key]=previous;if(kind==='background')applyTheme();else updateProfile();toast('Image not saved',String(err?.message||'Could not process this image.'),'red');}
    finally{if(input)input.value='';}
  }
  window.uploadAvatar=function(input){return setMedia(input,'avatar')};
  window.uploadBanner=function(input){return setMedia(input,'banner')};
  window.uploadBg=function(input){return setMedia(input,'background')};
  window.clearAvatar=function(){if(!A?.data)return;const previous=A.data.player.avatar;A.data.player.avatar=null;updateProfile();if(save())toast('Avatar removed','Default profile mark restored.','blue');else{A.data.player.avatar=previous;updateProfile();toast('Could not remove avatar','Browser storage could not save this change.','red')}};
  window.clearBanner=function(){if(!A?.data)return;const previous=A.data.player.banner;A.data.player.banner=null;updateProfile();if(save())toast('Banner removed','Default banner restored.','blue');else{A.data.player.banner=previous;updateProfile();toast('Could not remove banner','Browser storage could not save this change.','red')}};
  const oldClearBg=window.clearBg;
  window.clearBg=function(){if(!A?.data)return;const previous=A.data.settings.bg;A.data.settings.bg=null;applyTheme();if(save())toast('Background removed','','blue');else{A.data.settings.bg=previous;applyTheme();toast('Could not remove background','Browser storage could not save this change.','red')}};
  const baseUpdateProfile=window.updateProfile;
  window.updateProfile=function(){if(typeof baseUpdateProfile==='function')baseUpdateProfile();const bn=$('pbanner');if(bn&&!A?.data?.player?.banner)bn.innerHTML='<div style="width:100%;height:100%;background:linear-gradient(135deg,rgba(79,142,247,.16),rgba(124,92,219,.1))"></div>';};

  /* WCAG contrast indicator for custom text colors, using the app's standard dark card surface. */
  function luminance(hex){const h=String(hex||'#000000').replace('#','');if(!/^[0-9a-f]{6}$/i.test(h))return 0;const rgb=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4));return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];}
  function contrast(a,b='#10131e'){const l1=luminance(a),l2=luminance(b);return(Math.max(l1,l2)+.05)/(Math.min(l1,l2)+.05);}
  function renderContrast(){
    const host=$('ap-contrast-report'),s=A?.data?.settings;if(!host||!s)return;
    const p=contrast(s.fc||'#F8FBFF'),sec=contrast(s.fc2||'#B8C5DC'),ok=p>=4.5&&sec>=4.5;
    host.dataset.state=ok?'ok':'warn';host.innerHTML=`<div class="ap-contrast-line"><span><b>Primary text</b><small>Against the standard dark surface</small></span><strong>${p.toFixed(2)}:1 · ${p>=7?'AAA':p>=4.5?'AA':'LOW'}</strong></div><div class="ap-contrast-line"><span><b>Secondary text</b><small>Against the standard dark surface</small></span><strong>${sec.toFixed(2)}:1 · ${sec>=7?'AAA':sec>=4.5?'AA':'LOW'}</strong></div>${ok?'<p class="ap-contrast-note">Both text colors meet the 4.5:1 normal-text target on the standard dark surface.</p>':'<p class="ap-contrast-note">One or more colors may be difficult to read. Use the high-contrast defaults or choose a lighter color.</p>'}`;
  }
  function addMediaClearButtons(){
    for(const [inputId,label,fn] of [['av-up2','Remove avatar','clearAvatar'],['bn-up2','Remove banner','clearBanner']]){
      const input=$(inputId),fg=input?.closest('.fg');if(!input||!fg||fg.querySelector(`[data-media-clear="${inputId}"]`))continue;
      const original=fg.querySelector('button');if(!original)continue;
      const row=document.createElement('div');row.className='ap-media-actions';original.parentNode.insertBefore(row,original);row.appendChild(original);
      const b=document.createElement('button');b.type='button';b.className='btn btn-d btn-f';b.textContent=label;b.dataset.mediaClear=inputId;b.addEventListener('click',window[fn]);row.appendChild(b);
    }
  }
  function updateContrastHooks(){
    ['fc1','fc2'].forEach(id=>$(id)?.addEventListener('input',renderContrast));
    const textSettings=document.querySelector('#page-settings .text-settings');if(textSettings&&!$('ap-contrast-report')){
      const report=document.createElement('div');report.id='ap-contrast-report';report.className='ap-contrast-report';report.setAttribute('aria-live','polite');
      const sample=textSettings.querySelector('.card');if(sample)sample.insertAdjacentElement('afterend',report);else textSettings.appendChild(report);
    }
    renderContrast();
  }

  function installMissionSearch(){
    if(!$('qlist')||$('ap-mission-search-listeners'))return;
    const mark=document.createElement('span');mark.id='ap-mission-search-listeners';mark.hidden=true;document.body.appendChild(mark);
    $('ap-quest-search')?.addEventListener('input',()=>window.renderQuests?.(currentQuestFilter()));
    $('ap-quest-status')?.addEventListener('change',()=>window.renderQuests?.(currentQuestFilter()));
  }
  function currentQuestFilter(){return document.querySelector('#qfbar .chip.on')?.getAttribute('onclick')?.match(/filterQ\('([^']+)'/)?.[1]||'all';}
  const baseRenderQuests=window.renderQuests;
  window.renderQuests=function(filter='all'){
    const c=$('qlist');if(!c||!A?.data)return typeof baseRenderQuests==='function'?baseRenderQuests(filter):undefined;
    updateQP();
    const query=String(value('ap-quest-search')).trim().toLowerCase(),status=value('ap-quest-status')||'all';
    const all=Array.isArray(A.data.quests)?A.data.quests:[];
    const qs=all.filter(q=>{
      if(filter!=='all'&&q.type!==filter)return false;
      const p=A.data.qp?.[q.id]||{count:0},target=Math.max(1,Number(q.target)||1),isDone=Math.max(0,Number(p.count)||0)>=target;
      if(status==='open'&&isDone)return false;if(status==='complete'&&!isDone)return false;
      return !query||`${q.title||''} ${q.desc||''} ${q.type||''} ${q.icon||''}`.toLowerCase().includes(query);
    });
    const count=$('ap-quest-result-count');if(count)count.textContent=`${qs.length} mission${qs.length===1?'':'s'}`;
    const safeType=t=>['daily','weekly','special'].includes(t)?t:'special';
    c.innerHTML=qs.map(q=>{
      const id=String(q.id??''),type=safeType(q.type),target=Math.max(1,Number(q.target)||1),count=Math.max(0,Number(A.data.qp?.[id]?.count)||0),pct=Math.max(0,Math.min(100,Math.round(count/target*100))),done=count>=target,reward=Math.max(0,Math.round(Number(q.reward)||0));
      const tc=type==='daily'?'qd':type==='weekly'?'qw':'qs2';
      return `<div class="qcard${done?' done':''}" data-system-quest-id="${esc(id)}"><div class="qtype ${tc}">${esc(type)}</div><div class="qt">${esc(q.icon||'◆')} ${esc(q.title||'Untitled mission')}</div><div class="qdesc">${esc(q.desc||'')}</div>${window.Cats?window.Cats.tag(q):''}<div class="qbar"><div class="qbf" style="width:${pct}%"></div></div><div class="qft"><span class="qrw">+${reward} XP</span><div class="ap-mission-card-actions">${q.custom?`${(!done&&!q.cat&&!q.cats)?`<button type="button" class="btn btn-s btn-sm" data-complete-quest="${esc(id)}">Mark complete</button>`:`<span class="qst${done?' done':''}">${done?'Complete':count+'/'+target}</span>`}<button type="button" class="btn btn-s btn-sm" data-edit-system-quest="${esc(id)}" aria-label="Edit ${esc(q.title||'mission')}">Edit</button><button type="button" class="btn btn-d btn-sm" data-delete-system-quest="${esc(id)}" aria-label="Delete ${esc(q.title||'mission')}">Delete</button>`:`<span class="qst${done?' done':''}">${done?'Complete':count+'/'+target}</span>`}</div></div></div>`;
    }).join('')||`<div class="empty"><span class="ei">◆</span><div class="et">${query||status!=='all'?'No missions match these filters':'No quests'}</div><div class="ed">${query||status!=='all'?'Clear the search or change the status filter.':'Add a custom mission to track a goal.'}</div>${query||status!=='all'?'<button class="btn btn-s btn-sm" data-on-click="clearMissionFilters()">Clear filters</button>':''}</div>`;
  };
  window.clearMissionFilters=function(){if($('ap-quest-search'))$('ap-quest-search').value='';if($('ap-quest-status'))$('ap-quest-status').value='all';window.renderQuests?.(currentQuestFilter());};

  function installStyle(){
    if($('shadow-professional-v6-styles'))return;
    const s=document.createElement('style');s.id='shadow-professional-v6-styles';s.textContent=`
      .ap-quest-toolbar{display:grid;grid-template-columns:minmax(0,1fr) 170px auto;gap:9px;align-items:center;margin:12px 0 14px}
      .ap-quest-search-wrap{display:flex;align-items:center;gap:9px;min-width:0;padding:0 11px;border:1px solid var(--b1);border-radius:9px;background:var(--bg2);color:var(--t2)}
      .ap-quest-search-wrap>span{font-size:calc(20px * var(--font-scale, 1));color:var(--blue)}.ap-quest-search-wrap input{width:100%;min-width:0;padding:10px 0;border:0;outline:0;background:transparent;color:var(--t1);font:calc(12px * var(--font-scale, 1)) var(--fs)}
      .ap-quest-status-wrap select{width:100%;padding:10px;border:1px solid var(--b1);border-radius:9px;background:var(--bg2);color:var(--t1);font:calc(11px * var(--font-scale, 1)) var(--fs)}
      .ap-quest-result-count{font:calc(10px * var(--font-scale, 1)) var(--fm);color:var(--t3);white-space:nowrap}
      .ap-contrast-report{padding:10px 12px;border:1px solid var(--b1);border-radius:9px;background:var(--bg2);margin:10px 0 13px}
      .ap-contrast-report[data-state="warn"]{border-color:rgba(245,158,11,.45)}
      .ap-contrast-line{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:5px 0}.ap-contrast-line span b,.ap-contrast-line span small{display:block}.ap-contrast-line b{font-size:calc(11px * var(--font-scale, 1));color:var(--t1)}.ap-contrast-line small{font-size:calc(9px * var(--font-scale, 1));color:var(--t2);margin-top:2px}.ap-contrast-line strong{font:600 calc(10px * var(--font-scale, 1)) var(--fm);color:var(--green);white-space:nowrap}.ap-contrast-report[data-state="warn"] .ap-contrast-line strong{color:var(--gold)}.ap-contrast-note{margin:7px 0 0;color:var(--t2);font-size:calc(10px * var(--font-scale, 1));line-height:1.5}
      .ap-media-actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.ap-media-actions>*{min-width:0}
      #page-settings input:focus-visible,#page-settings select:focus-visible,#page-settings button:focus-visible,.ap-quest-search-wrap:focus-within,.ap-quest-status-wrap select:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
      .ap-quest-toolbar input::-webkit-search-cancel-button{cursor:pointer}
      @media(max-width:650px){.ap-quest-toolbar{grid-template-columns:minmax(0,1fr) 130px}.ap-quest-result-count{grid-column:1/-1}.ap-quest-search-wrap input{font-size:calc(11px * var(--font-scale, 1))}.ap-media-actions{grid-template-columns:minmax(0,1fr)}}
      @media(prefers-reduced-motion:reduce){.ap-quest-search-wrap,.ap-quest-status-wrap select{transition:none!important}}
    `;document.head.appendChild(s);
  }
  function install(){
    if(!$('page-settings')||!A?.data)return;
    installStyle();addMediaClearButtons();updateContrastHooks();installMissionSearch();
    /* Retain plain-text input in headings and enforce sane date-independent lengths. */
    ['hf-name','qf-title','rf-name','ed-title'].forEach(id=>$(id)?.setAttribute('maxlength',id==='ed-title'?'160':'80'));
    ['hf-desc','qf-desc','rf-desc'].forEach(id=>$(id)?.setAttribute('maxlength','300'));
    window.renderQuests?.(currentQuestFilter());
  }
  document.addEventListener('DOMContentLoaded',install,{once:true});
  if(document.readyState==='interactive'||document.readyState==='complete')setTimeout(install,0);
})();
