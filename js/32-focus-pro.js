/* Focus Timer Pro — stat tiles, weekly goal and a full-screen Focus Mode.
   Reads the existing Focus Lock elements; never replaces the timer logic. */
(function(){
  'use strict';
  const $=id=>document.getElementById(id);
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad=n=>n<10?'0'+n:''+n;
  const key=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
  const txt=id=>($(id)?.textContent||'').trim();
  const fh=h=>{h=+h||0;if(h<=0)return '0h 0m';const m=Math.round(h*60);return Math.floor(m/60)+'h '+(m%60)+'m'};
  const D=()=>{try{return A&&A.data?A.data:null}catch(e){return null}};

  /* ---------- stat tiles ---------- */
  function tiles(){
    const lay=document.querySelector('#page-focus .fz-layout');if(!lay)return;
    let t=$('fzp-tiles');
    if(!t){t=document.createElement('section');t.id='fzp-tiles';t.className='fzp-tiles';
      const hero=$('fz-hero');hero?hero.after(t):lay.prepend(t)}
    const d=D();let weekH=0,sessions=0,goalH=4;
    if(d){const now=new Date(),mon=new Date(now.getFullYear(),now.getMonth(),now.getDate()-((now.getDay()+6)%7));
      const w0=key(mon),t0=key(now);goalH=Math.max(.25,Number(d.settings?.target)||2);
      (d.study||[]).forEach(e=>{if(e&&e.date>=w0&&e.date<=t0){weekH+=+e.hours||0;sessions++}})}
    const weekGoal=goalH*7,pct=Math.min(100,Math.round(weekH/Math.max(.1,weekGoal)*100));
    const streak=(txt('fz-streak').match(/(\d+)/)||[0,0])[1];
    const today=txt('fz-rpct')||'0%',tdy=txt('fz-t-day')||'0m';
    const sig=[weekH.toFixed(2),sessions,streak,today,tdy,goalH].join('|');if(t.dataset.sig===sig)return;t.dataset.sig=sig;
    t.innerHTML=`
      <div class="fzp-tile big"><div class="fzp-tl"><span class="ic">◷</span><small>WEEKLY TOTAL</small></div><b>${fh(weekH)}</b>
        <div class="fzp-goal"><div class="bar"><i style="width:${pct}%"></i></div><span>${pct}% of ${fh(weekGoal)} weekly goal</span></div></div>
      <div class="fzp-tile"><div class="fzp-tl"><span class="ic c-blue">▤</span><small>SESSIONS</small></div><b>${sessions}</b><span>this week</span></div>
      <div class="fzp-tile"><div class="fzp-tl"><span class="ic c-gold">🔥</span><small>STREAK</small></div><b>${streak}<em> day${+streak===1?'':'s'}</em></b><span>${+streak?'keep it alive today':'start one today'}</span></div>
      <div class="fzp-tile"><div class="fzp-tl"><span class="ic c-green">◎</span><small>TODAY</small></div><b>${esc(tdy)}</b><span>${esc(today)} of daily target</span></div>`;
  }

  /* ---------- Focus Mode overlay ---------- */
  function overlay(){
    if($('fzp-fs'))return $('fzp-fs');
    const o=document.createElement('div');o.id='fzp-fs';o.className='fzp-fs';o.hidden=true;o.setAttribute('role','dialog');o.setAttribute('aria-label','Focus mode');
    o.innerHTML=`<button class="x" id="fzp-x" aria-label="Exit focus mode">✕</button>
      <div class="fzp-fs-in"><div class="st" id="fzp-fs-state">READY</div>
        <div class="ringbox"><svg viewBox="0 0 240 240" aria-hidden="true"><circle class="t" cx="120" cy="120" r="104"/><circle class="f" id="fzp-fs-ring" cx="120" cy="120" r="104" stroke-dasharray="653.45" stroke-dashoffset="653.45"/></svg>
        <div class="c"><div class="clk" id="fzp-fs-clock">00:00:00</div><div class="sub" id="fzp-fs-sub"></div></div></div>
        <div class="ctl"><button id="fzp-fs-stop" title="Stop &amp; save">■</button><button class="go" id="fzp-fs-go" title="Start / pause">▶</button><button id="fzp-fs-drop" title="Discard">↺</button></div>
        <div class="hint">Esc to exit · Alt+Shift+S starts or pauses from any tab</div></div>`;
    document.body.appendChild(o);
    $('fzp-x').onclick=close;
    $('fzp-fs-go').onclick=()=>window.FZ&&FZ.toggle();
    $('fzp-fs-stop').onclick=()=>window.FZ&&FZ.stop();
    $('fzp-fs-drop').onclick=()=>window.FZ&&FZ.discard();
    document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!o.hidden)close()});
    return o;
  }
  let sync=null;
  function paintFs(){
    const o=$('fzp-fs');if(!o||o.hidden)return;
    const set=(id,v)=>{const e=$(id);if(e&&e.textContent!==v)e.textContent=v};
    const st=txt('fz-state')||'READY';set('fzp-fs-state',st);o.dataset.run=st==='FOCUSING'||st==='TARGET HIT'?'1':'0';
    set('fzp-fs-clock',txt('fz-clock')||'00:00:00');
    const sub=document.querySelector('#fz-subs .fz-sub.on'),top=($('fz-top')?.value||'').trim();
    set('fzp-fs-sub',(sub?sub.textContent.trim():'No subject')+(top?' · '+top:'')+' · '+txt('fz-tmeta'));
    const r=$('fz-ringfg'),f=$('fzp-fs-ring');if(r&&f)f.style.strokeDashoffset=r.style.strokeDashoffset||'653.45';
    set('fzp-fs-go',o.dataset.run==='1'?'❚❚':'▶');
  }
  function open(){const o=overlay();o.hidden=false;document.documentElement.classList.add('fzp-lock');paintFs();clearInterval(sync);sync=setInterval(paintFs,250);
    try{o.requestFullscreen&&o.requestFullscreen().catch(()=>{})}catch(e){}}
  function close(){const o=$('fzp-fs');if(!o)return;o.hidden=true;document.documentElement.classList.remove('fzp-lock');clearInterval(sync);
    try{document.fullscreenElement&&document.exitFullscreen()}catch(e){}}
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&$('fzp-fs')&&!$('fzp-fs').hidden)close()});

  function addButton(){
    const hero=$('fz-hero');if(!hero||$('fzp-focusbtn'))return;
    const b=document.createElement('button');b.id='fzp-focusbtn';b.type='button';b.className='fzp-focusbtn';b.title='Full-screen focus mode';b.setAttribute('aria-label','Open focus mode');b.innerHTML='⤢ <span>Focus mode</span>';
    b.addEventListener('click',open);hero.appendChild(b);
  }
  function boot(){addButton();tiles();setInterval(()=>{if(document.hidden||(window.ShadowScroll&&window.ShadowScroll.busy())||!$('page-focus')||!$('page-focus').classList.contains('on'))return;try{tiles()}catch(e){}},1500);
    document.addEventListener('click',e=>{if(e.target.closest('#page-focus'))setTimeout(()=>{try{tiles()}catch(x){}},200)},true)}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
