
/* ===== Integration layer ===== */
function hardXP(n){const s=Math.sign(n);n=Math.abs(Number(n)||0);let f=1;if(s>0){const t=dk(),e=A.data.xph.find(h=>h.date===t),d=e?e.xp:0;f=d>=600?.25:d>=300?.5:1}const mult=s>0?Math.max(.5,Math.min(5,Number(A.data?.settings?.mult)||1)):1;return s===0?0:s*Math.max(1,Math.round(n*.5*f*mult))}
function logXP(amount,reason){
  if(!A.data.xplog)A.data.xplog=[];
  A.data.xplog.unshift({date:dk(),time:Date.now(),amount:Math.round(amount),reason:reason|| (amount<0?'XP penalty':'XP earned')});
  if(A.data.xplog.length>500)A.data.xplog.length=500;
}
function penalXP(n,reason='Quest failed'){
  const p=A.data.player,requested=Math.max(0,Math.round(Number(n)||0));
  let remaining=Math.min(requested,Math.max(0,levelStartXP(p.lv)+p.xp)),levelsLost=0;
  const lost=remaining,t=dk();
  while(remaining>0){
    if(p.xp>=remaining){p.xp-=remaining;remaining=0;break;}
    remaining-=p.xp;p.xp=0;
    if(p.lv<=1){remaining=0;break;}
    p.lv--;levelsLost++;
    const prevNeed=xpNeed(p.lv),take=Math.min(remaining,prevNeed);
    p.xp=prevNeed-take;remaining-=take;
    A.data.lvh.push({date:t,lv:p.lv,reason:'XP penalty'});
  }
  p.rank=rankFor(p.lv);
  const daily=A.data.xph.find(h=>h.date===t);if(daily)daily.xp-=lost;else A.data.xph.push({date:t,xp:-lost});
  logXP(-lost,reason);save();updateProfile();updateDaily();
  toast(levelsLost?'Level decreased':lost?'XP penalty':'XP floor reached',`-${lost} XP${levelsLost?' · down '+levelsLost+' level'+(levelsLost===1?'':'s'):''}${lost<requested?' · level floor applied':''}`, 'red');
  if(el('page-levels')?.classList.contains('on'))renderLevels();
  return lost;
}
function getShadow(){return A.data}
function applyFont(){
  const s=A.data.settings,r=document.documentElement.style;
  const primary=s.fc||'#F8FBFF',secondary=s.fc2||'#B8C5DC';
  r.setProperty('--t1',primary);r.setProperty('--t2',secondary);r.setProperty('--t3',hexA(primary,.64));
  document.querySelectorAll('#rpg-host,#qb-host').forEach(h=>{h.style.setProperty('--t1',primary);h.style.setProperty('--t2',secondary);h.style.setProperty('--t3',hexA(primary,.64));});
}
window.__QBCSS=":host{display:block}\n[data-d=easy]{--acc:#22c55e;--bw:1px}[data-d=normal]{--acc:#dba94a;--bw:1px}[data-d=hard]{--acc:#ef4444;--bw:1px}\n#qb-shell,#qb-shell[data-d]{background:transparent!important;border:0!important;padding:0!important;min-height:0!important;overflow:visible!important;font:500 calc(14px * var(--font-scale, 1))/1.5 var(--fs,Inter,system-ui,sans-serif)!important}\n#amb,.dr,.bar,.t::before,.t::after,.sp{display:none!important}\n.wrap{max-width:880px!important}\nh1{font:600 calc(22px * var(--font-scale, 1)) var(--fm);letter-spacing:2px;color:var(--t1);text-shadow:none;margin:0 0 14px}\nnav{gap:8px!important}\nnav button{background:transparent;color:var(--t2);border:1px solid var(--b1);border-radius:99px;padding:9px 14px;font:600 calc(11px * var(--font-scale, 1)) var(--fm);letter-spacing:1.3px}\nnav button:hover{color:var(--t1);border-color:var(--ba)}\nnav button[aria-selected=true]{background:var(--bg);border-color:var(--ba);color:var(--t1)}\n.sum{gap:10px!important;grid-template-columns:repeat(4,minmax(0,1fr))!important}\n@media(max-width:560px){.sum{grid-template-columns:repeat(2,minmax(0,1fr))!important}}\n.sum div,.tot{border:1px solid var(--b1)!important;background:rgba(16,19,30,var(--card-alpha,1))!important;border-radius:14px;color:var(--t3);letter-spacing:1.5px;font:600 calc(10.5px * var(--font-scale, 1)) var(--fm)}\n.sum b{color:var(--t1);font:600 calc(26px * var(--font-scale, 1)) var(--fm);margin-bottom:2px}\n.t,.t[data-d]{border:1px solid var(--b1)!important;border-left:3px solid var(--acc)!important;border-radius:16px;background:rgba(16,19,30,var(--card-alpha,1))!important;box-shadow:none!important;padding:16px 18px!important;animation:mgq .28s ease backwards!important;animation-delay:calc(var(--i,0)*30ms)!important}\n@keyframes mgq{from{transform:translateY(6px)}}\n.t[data-d=hard]{background:linear-gradient(90deg,rgba(239,68,68,.1),transparent 60%),rgba(16,19,30,var(--card-alpha,1))!important}\n.t[data-d=normal]{background:linear-gradient(90deg,rgba(219,169,74,.08),transparent 60%),rgba(16,19,30,var(--card-alpha,1))!important}\n.t[data-d=easy]{background:linear-gradient(90deg,rgba(34,197,94,.08),transparent 60%),rgba(16,19,30,var(--card-alpha,1))!important}\n.name,.t[data-d=hard] .name,.t[data-d=normal] .name{font:600 calc(17px * var(--font-scale, 1)) var(--fs,Inter,system-ui);text-transform:none;letter-spacing:0;text-shadow:none;color:var(--t1);animation:none!important}\n.tag{font:600 calc(10px * var(--font-scale, 1)) var(--fm);letter-spacing:1.6px}\n.boss{background:rgba(239,68,68,.16);color:#ff8f8f;border-radius:6px;padding:2px 8px;animation:none!important}\n.late{background:rgba(239,68,68,.18);color:#ff8f8f;border-radius:6px}\n.sub,.lbl{font:600 calc(10px * var(--font-scale, 1)) var(--fm);letter-spacing:1.8px;color:var(--t3)}\n.ch span{border:1px solid color-mix(in srgb,var(--acc) 55%,transparent)!important;border-radius:8px!important;background:color-mix(in srgb,var(--acc) 10%,transparent)!important;color:var(--acc)!important;font:600 calc(11px * var(--font-scale, 1)) var(--fm);padding:3px 9px}\n.ch span.p{border-color:var(--b1)!important;color:var(--t3)!important;background:none!important}\n.btn{background:var(--acc);color:#0b0d14;border:1px solid var(--acc);border-radius:10px;font:700 calc(12px * var(--font-scale, 1)) var(--fm);letter-spacing:1px;padding:11px}\n[data-d=hard] .btn{color:#fff}\n.btn:hover{background:var(--acc);color:#0b0d14;filter:brightness(1.1)}[data-d=hard] .btn:hover{color:#fff}\n.btn.ghost{background:transparent;color:var(--t2);border-color:var(--b1)}.btn.ghost:hover{color:var(--t1);border-color:var(--ba);background:transparent}\ninput{background:var(--bg1,#0b0d14)!important;color:var(--t1);border:1px solid var(--b1)!important;border-radius:10px;padding:10px 12px;font:500 calc(14px * var(--font-scale, 1)) var(--fs,Inter,system-ui)!important}\ninput:focus{border-color:var(--blue)!important;box-shadow:0 0 0 3px var(--bd)}\ninput::placeholder{color:var(--t3)}\n.diffs button{border-radius:10px;border:1px solid;font:700 calc(11.5px * var(--font-scale, 1)) var(--fm);letter-spacing:1px;color:#fff;opacity:.55}\n.d-easy{background:rgba(34,197,94,.14);border-color:#22c55e;color:#4ade80!important}.d-normal{background:rgba(219,169,74,.14);border-color:#dba94a;color:#e8c36f!important}.d-hard{background:rgba(239,68,68,.14);border-color:#ef4444;color:#ff8f8f!important}\n.diffs button[aria-pressed=true]{opacity:1;box-shadow:0 0 0 2px var(--bg1,#0b0d14),0 0 0 3.5px currentColor}\n.dl li{background:var(--bg2);border-radius:8px;border-left:3px solid var(--acc);text-transform:none}\n.filters button{background:transparent;color:var(--t2);border:1px solid var(--b1);border-radius:99px;font:600 calc(10.5px * var(--font-scale, 1)) var(--fm)}\n.filters button[aria-pressed=true]{background:var(--bg);border-color:var(--ba);color:var(--t1)}\n.le{border:1px solid var(--b1);border-left:3px solid var(--acc);border-radius:12px;background:rgba(16,19,30,var(--card-alpha,1))!important;animation:mgq .25s backwards}\n.le .top{font:600 calc(10px * var(--font-scale, 1)) var(--fm);color:var(--t3)}\n.st.ok{background:rgba(34,197,94,.16);color:#4ade80;border-radius:6px}.st.no{border:1px solid var(--b1);color:var(--t3);border-radius:6px}\n.le.failed .name{color:var(--t3)}\n.tot .ch span{border-color:var(--ba)!important;color:var(--t1)!important}\n.empty{border:1px dashed var(--b1);border-radius:14px;color:var(--t3);background:transparent}\n.mini button{border:1px solid var(--b1);border-radius:8px;color:var(--t2)}.mini button:hover{border-color:var(--ba);color:var(--t1)}\n.reset{background:transparent;color:var(--t2);border:1px solid var(--b1);border-radius:10px}.reset:hover{background:var(--red);border-color:var(--red);color:#fff}\n.err{border-radius:8px;background:rgba(239,68,68,.9)}\n#qb-shell .qb-system-status{border:1px solid var(--b1);background:var(--bg2);color:var(--t2);border-radius:12px}\n#qb-shell .qb-system-status span{border-right-color:var(--b1)}\n#qb-shell .qb-system-status button{background:var(--bg1,#0b0d14);border-color:var(--b1);border-radius:8px}\n\n.t[data-d=easy],.t[data-d=normal],.t[data-d=hard]{box-shadow:none!important;border-left:3px solid var(--acc)!important}\n.t[data-d=hard]{box-shadow:0 0 0 1px rgba(239,68,68,.12),0 8px 24px -12px rgba(239,68,68,.45)!important}\n#qb-shell .t[data-d]{box-shadow:none!important;border-left:3px solid var(--acc)!important;animation:mgq .28s ease backwards!important;animation-delay:calc(var(--i,0)*30ms)!important}\n#qb-shell .t[data-d=hard]{box-shadow:0 0 0 1px rgba(239,68,68,.12),0 8px 24px -12px rgba(239,68,68,.45)!important}\n #qb-shell .t,#qb-shell .le,#qb-shell .tot,#qb-shell .sum div{backdrop-filter:blur(var(--card-blur,0px));-webkit-backdrop-filter:blur(var(--card-blur,0px))}:host-context(html[data-cb='0']) :is(.t,.le,.tot,.sum div){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}"+"\n.qb-system-status,#qb-search{background:rgba(16,19,30,var(--card-alpha,1))!important}\n #qb-shell .qb-system-status,#qb-shell #qb-search{backdrop-filter:blur(var(--card-blur,0px));-webkit-backdrop-filter:blur(var(--card-blur,0px))}\n:host-context(html[data-cb='0']) :is(.qb-system-status,#qb-search){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}";
function mount(id,css,html){const r=document.getElementById(id).attachShadow({mode:'open'});r.innerHTML='<style>'+css+'</style>'+(id==='qb-host'&&window.__QBCSS?'<style id="mg-qb-theme">'+window.__QBCSS+'</style>':'')+html;return r}
function levelStartXP(level){let total=0;for(let i=1;i<level;i++)total+=xpNeed(i);return total}
function formatXP(n){if(!Number.isFinite(n))return '—';if(n>=1e15)return '~'+n.toExponential(2);if(n>=1e12)return '~'+(n/1e12).toFixed(2)+'T';if(n>=1e9)return '~'+(n/1e9).toFixed(2)+'B';if(n>=1e6)return '~'+(n/1e6).toFixed(2)+'M';return Math.round(n).toLocaleString('en-US')}
function renderLevels(){
  const host=el('level-content');if(!host||!A?.data?.player)return;
  const p=A.data.player,need=xpNeed(p.lv),pct=Math.max(0,Math.min(100,p.xp/need*100));
  const total=levelStartXP(p.lv)+p.xp,maxLevel=Math.max(120,p.lv+12);
  const penalties=Math.abs((A.data.xplog||[]).filter(x=>Number(x.amount)<0).reduce((n,x)=>n+Number(x.amount||0),0));
  const ranks=RANKS.map((r,i)=>({name:r.r,start:r.m,end:i<RANKS.length-1?RANKS[i+1].m-1:maxLevel})).filter(t=>t.start<=maxLevel).map(t=>({...t,end:Math.min(maxLevel,t.end)}));
  const tiers=ranks.map(t=>{
    const cells=[];
    for(let lv=t.start;lv<=t.end;lv++){
      const state=lv===p.lv?'current':lv<p.lv?'reached':'locked';
      const milestone=[1,8,15,25,40,60,85,120].includes(lv);
      const icon=state==='reached'?'✓':state==='current'?'◆':'·';
      const th=levelStartXP(lv);
      cells.push(`<div class="asc-level ${state}${milestone?' milestone':''}" title="Level ${lv} · ${formatXP(th)} total XP to unlock" aria-label="Level ${lv}, ${state}, ${formatXP(th)} total XP to unlock"><span class="asc-level-number">${String(lv).padStart(3,'0')}</span><span class="asc-level-xp">${formatXP(th)} XP</span><span class="asc-level-mark">${icon}</span></div>`);
    }
    const status=p.lv<t.start?'LOCKED':p.lv>t.end?'CLEARED':`ACTIVE · LV ${p.lv}`;
    return `<section class="asc-tier ${p.rank===t.name?'active-tier':''}"><div class="asc-tier-head"><div class="asc-tier-emblem">${t.name}</div><div class="asc-tier-title"><b>${t.name}-RANK</b><small>LEVEL ${t.start}–${t.end}${t.start===120?' · MONARCH TIER':''}</small></div><span class="asc-tier-status">${status}</span></div><div class="asc-level-grid">${cells.join('')}</div></section>`;
  }).join('');
  const recent=(A.data.xplog||[]).slice(0,10);
  const escText=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  host.innerHTML=`
    <header class="asc-page-head"><div><div class="asc-overline">SHADOW · ASCENSION PROTOCOL</div><h1 class="asc-title">HUNTER PROGRESSION</h1><p>Every step forward counts.</p></div><span class="asc-rank-pill">${p.rank}-RANK</span></header>
    <section class="asc-hero"><div class="asc-hero-main"><div class="asc-hero-kicker"><span class="asc-orbit">◆</span> CURRENT HUNTER LEVEL</div><div class="asc-current-line"><strong>${p.lv}</strong><span><b>${p.rank}-RANK HUNTER</b><small>${formatXP(need-p.xp)} XP TO ASCEND</small></span></div><div class="asc-xp-track"><i style="width:${pct}%"></i></div><div class="asc-xp-labels"><span>${formatXP(p.xp)} / ${formatXP(need)} XP</span><b>${Math.floor(pct)}%</b></div></div><div class="asc-hero-side"><div class="asc-metric"><span>TOTAL XP NOW</span><b>${formatXP(total)}</b><small>Current level + progress</small></div><div class="asc-metric"><span>LIFETIME XP</span><b>${formatXP(p.txp||0)}</b><small>All earned rewards</small></div><div class="asc-metric"><span>PAST XP CHANGES</span><b>${formatXP(penalties)}</b><small>Recorded adjustments</small></div></div></section>
    <section class="asc-rule"><div class="asc-rule-icon">✦</div><div><b>DAILY PROGRESS RULES</b><p>Your daily milestone uses at least <strong>80% of active habits</strong> plus your <strong>study target</strong>. Missed-day XP penalties are optional and off by default; if you turn them on, recovery days are excluded. Missions with due dates can fail when overdue, and you can edit them on the Quest Board.</p><small>LAST REVIEWED · ${escText(A.data.dailyReviewDate||dk())}</small></div></section>
    <div class="asc-section-bar"><div><span class="asc-overline">RANK LADDER</span><h2>THE ASCENSION MAP</h2></div><div class="asc-map-legend"><span><i class="legend-reached"></i> CLEARED</span><span><i class="legend-current"></i> CURRENT</span><span><i class="legend-locked"></i> LOCKED</span></div></div>
    <div class="asc-tier-stack">${tiers}</div>
    <section class="asc-ledger"><div class="asc-section-bar compact"><div><span class="asc-overline">SYSTEM RECORD</span><h2>XP TRANSACTION LOG</h2></div><span class="asc-ledger-count">${Math.min(10,recent.length)} / ${recent.length}</span></div>${recent.length?recent.map(x=>`<div class="asc-ledger-row"><div><b>${escText(x.reason||'XP change')}</b><small>${escText(x.date||'')} · ${new Date(x.time||Date.now()).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</small></div><strong class="${Number(x.amount)<0?'asc-loss':'asc-gain'}">${Number(x.amount)>0?'+':''}${formatXP(Number(x.amount)||0)} XP</strong></div>`).join(''):'<div class="asc-ledger-empty">No XP events yet. Completing habits and missions will populate this record.</div>'}</section>`;
}
const QB_CSS="\n:host{display:block;box-sizing:border-box;color-scheme:dark;color:var(--t1,#F8FBFF)}\n\n*{box-sizing:border-box}\n[data-d=easy]{--acc:#2ecc40;--bw:2px}\n[data-d=normal]{--acc:#f5c400;--bw:3px}\n[data-d=hard]{--acc:#e01e1e;--bw:4px}\n#qb-shell{position:relative;min-height:520px;box-sizing:border-box;margin:0;padding:14px;background:#000;color:var(--t1,#F8FBFF);font:700 calc(15px * var(--font-scale, 1))/1.4 \"Arial Black\",\"Helvetica Neue\",Arial,sans-serif;overflow:hidden;isolation:isolate;transition:background .6s;border:1px solid #252525}\n#qb-shell[data-d=easy]{background:radial-gradient(ellipse at 50% 100%,#06240f,#000 70%)}\n#qb-shell[data-d=normal]{background:radial-gradient(ellipse at 50% 0,#1a1808,#000 65%)}\n#qb-shell[data-d=hard]{background:radial-gradient(ellipse at 50% 100%,#2a0000,#000 70%)}\n#amb{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:0}\n#amb i{position:absolute;top:0;font-style:normal;animation:fall linear infinite;color:var(--acc);opacity:.55}\n#amb i.em{border-radius:50%;background:#e01e1e;box-shadow:0 0 8px #e01e1e;animation-name:rise}\n@keyframes fall{from{transform:translate3d(0,-10vh,0) rotate(0)}to{transform:translate3d(var(--x),110vh,0) rotate(360deg)}}\n@keyframes rise{0%{transform:translate3d(0,110vh,0);opacity:0}15%{opacity:.9}100%{transform:translate3d(var(--x),-10vh,0);opacity:0}}\n.wrap{width:100%;max-width:760px;margin:0 auto;position:relative;z-index:1}\n.v{animation:fade .35s ease-out}\n@keyframes fade{from{transform:translateY(8px)}}\nh1{margin:0 0 12px;font-size:calc(22px * var(--font-scale, 1));letter-spacing:.18em;color:var(--acc);text-shadow:0 0 14px color-mix(in srgb,var(--acc) 50%,transparent)}\nnav{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px}\nbutton{font:inherit;cursor:pointer;border-radius:0;letter-spacing:.08em;text-transform:uppercase;transition:transform .12s,background .15s,color .15s}\nbutton:active{transform:scale(.96)}\n:focus-visible{outline:2px solid #fff;outline-offset:2px}\nnav button{background:#000;color:var(--acc);border:var(--bw) solid var(--acc);padding:11px 4px;font-size:calc(14px * var(--font-scale, 1))}\nnav button[aria-selected=true]{background:var(--acc);color:#000}\n.sum{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px}\n.sum div{border:2px solid #333;background:#000a;padding:8px;text-align:center;font-size:calc(12px * var(--font-scale, 1));letter-spacing:.15em;color:#999}\n.sum b{display:block;font-size:calc(26px * var(--font-scale, 1));color:#fff;letter-spacing:0}\n/* cards */\n.t{border:var(--bw) solid var(--acc);padding:16px;margin-bottom:14px;position:relative;animation:in .55s cubic-bezier(.2,.8,.2,1) backwards;animation-delay:calc(var(--i,0)*90ms)}\n@keyframes in{from{transform:translateX(-18px)}to{transform:none}}\n.t::before,.t::after{content:\"\";position:absolute;width:18px;height:18px;border:0 solid var(--acc);pointer-events:none;animation:brk 2.4s ease-in-out infinite alternate}\n.t::before{top:-9px;left:-9px;border-width:5px 0 0 5px}\n.t::after{bottom:-9px;right:-9px;border-width:0 5px 5px 0}\n@keyframes brk{to{width:28px;height:28px}}\n.t[data-d=easy]{background:linear-gradient(0deg,#0b3a16 0,#03140a 34px,#020a05)}\n.t[data-d=normal]{background:radial-gradient(circle at 100% 0,#fff2,transparent 45%),linear-gradient(160deg,#17150a,#050504);box-shadow:5px 5px 0 #f5c40055;animation-name:in,breathe;animation-duration:.55s,6s;animation-iteration-count:1,infinite;animation-delay:calc(var(--i,0)*90ms),.6s;animation-fill-mode:backwards,none}\n@keyframes breathe{50%{box-shadow:5px 5px 0 #f5c40099,0 0 24px #f5c40033}}\n.t[data-d=hard]{padding-top:26px;background:radial-gradient(circle at 88% 22%,#8a0303 0 9px,transparent 10px),radial-gradient(circle at 93% 30%,#8a0303 0 4px,transparent 5px),radial-gradient(circle at 8% 88%,#6d0000 0 12px,transparent 13px),radial-gradient(circle at 14% 94%,#6d0000 0 5px,transparent 6px),linear-gradient(180deg,#240000,#0a0000);animation-name:in,pulse;animation-duration:.55s,2.6s;animation-iteration-count:1,infinite;animation-delay:calc(var(--i,0)*90ms),.6s;animation-fill-mode:backwards,none}\n@keyframes pulse{0%,100%{box-shadow:0 0 14px #e01e1e66,inset 0 0 18px #5a000088}50%{box-shadow:0 0 34px #e01e1eaa,inset 0 0 30px #8a000099}}\n.dr{position:absolute;top:0;width:7px;height:var(--l);background:linear-gradient(#6d0000,#d40000);border-radius:0 0 7px 7px;transform-origin:top;animation:drip 4s ease-in-out infinite;animation-delay:var(--w);pointer-events:none}\n.bar{position:absolute;top:0;left:0;right:0;height:9px;background:linear-gradient(#a00000,#6d0000);pointer-events:none}\n@keyframes drip{0%,100%{transform:scaleY(.25)}65%{transform:scaleY(1)}}\n.tag{font-size:calc(12px * var(--font-scale, 1));letter-spacing:.2em;color:var(--acc);margin-bottom:4px;display:flex;gap:8px;flex-wrap:wrap;align-items:center}\n.boss{background:var(--acc);color:#000;padding:1px 8px;animation:flick 3s steps(1) infinite}\n@keyframes flick{0%,90%,94%{opacity:1}92%,96%{opacity:.3}}\n.late{background:#fff;color:#000;padding:1px 8px}\n.sp{display:inline-block;transform-origin:50% 100%;animation:grow 1s cubic-bezier(.3,1.6,.5,1) both,sway 3s ease-in-out 1s infinite alternate}\n@keyframes grow{from{transform:scale(0)}}\n@keyframes sway{from{transform:rotate(-8deg)}to{transform:rotate(8deg)}}\n.name{font-size:calc(21px * var(--font-scale, 1));text-transform:uppercase;margin:2px 0 10px;word-break:break-word}\n.t[data-d=hard] .name{color:#ffdede;text-shadow:0 0 10px #e01e1e,2px 2px 0 #4a0000;animation:flick 5s steps(1) infinite}\n.t[data-d=normal] .name{letter-spacing:.06em}\n.sub{font-size:calc(11px * var(--font-scale, 1));letter-spacing:.2em;color:#999;margin:8px 0 4px}\n.ch{display:flex;flex-wrap:wrap;gap:6px}\n.ch span{border:2px solid var(--acc);color:var(--acc);padding:2px 8px;text-transform:uppercase;font-size:calc(14px * var(--font-scale, 1))}\n[data-d=easy] .ch span{border-radius:0 14px 0 14px;background:#2ecc4018}\n[data-d=hard] .ch span{background:#3a0000;border-width:3px;color:#ff7b7b}\n[data-d=normal] .ch span{background:#f5c40010}\n.ch span.p{border-color:#777;color:#bbb;background:none;border-radius:0}\n.acts{display:grid;grid-template-columns:2fr 1fr;gap:8px;margin-top:14px}\n.btn{background:var(--acc);color:#000;border:var(--bw) solid var(--acc);padding:12px;font-size:calc(15px * var(--font-scale, 1))}\n[data-d=hard] .btn{color:#fff}\n.btn:hover{background:#000;color:var(--acc);transform:translateY(-2px)}\n.btn.ghost{background:#000;color:#bbb;border-color:#666}\n.btn.ghost:hover{color:#fff;border-color:#fff}\n.btn.full{width:100%;margin-top:16px;padding:15px;font-size:calc(17px * var(--font-scale, 1))}\n.t.fail{animation:failA .55s forwards}\n@keyframes failA{20%{transform:translateX(-12px)}40%{transform:translateX(12px)}60%{transform:translateX(-7px)}80%{transform:translateX(4px)}to{opacity:.25;filter:grayscale(1);transform:translateY(8px)}}\n.quake{animation:quake .5s}\n@keyframes quake{20%{transform:translate(-8px,4px)}40%{transform:translate(8px,-5px)}60%{transform:translate(-5px,-3px)}80%{transform:translate(4px,4px)}}\n.bp{position:fixed;pointer-events:none;z-index:50;font-size:calc(18px * var(--font-scale, 1));line-height:1;color:var(--acc)}\n.bf{position:fixed;inset:0;background:#c40000;pointer-events:none;z-index:49;animation:bfl .5s forwards}\n@keyframes bfl{from{opacity:.45}to{opacity:0}}\n.flash{margin-bottom:14px}\n.lbl{font-size:calc(12px * var(--font-scale, 1));letter-spacing:.2em;color:var(--acc);margin:16px 0 6px}\ninput{width:100%;font:inherit;font-size:calc(16px * var(--font-scale, 1));color:#fff;background:#000c;border:var(--bw) solid var(--acc);padding:11px;border-radius:0;transition:box-shadow .2s}\ninput:focus{box-shadow:0 0 14px var(--acc);outline:none}\ninput::placeholder{color:#666}\n.diffs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}\n.diffs button{padding:13px 4px;border:3px solid;color:#000;opacity:.4;font-size:calc(14px * var(--font-scale, 1))}\n.diffs button[aria-pressed=true]{opacity:1;box-shadow:0 0 0 3px #000,0 0 0 5px #fff}\n.d-easy{background:#2ecc40;border-color:#2ecc40}.d-normal{background:#f5c400;border-color:#f5c400}.d-hard{background:#e01e1e;border-color:#e01e1e;color:#fff!important}\n.row{display:flex;gap:8px}.row input{flex:1}\n.row .btn{padding:10px 14px}\n.dl{list-style:none;margin:8px 0 0;padding:0}\n.dl li{display:flex;justify-content:space-between;align-items:center;border-left:var(--bw) solid var(--acc);background:#111;padding:5px 10px;margin-bottom:5px;text-transform:uppercase;animation:fade .25s}\n.dl li button{background:none;border:0;color:#999;font-size:calc(17px * var(--font-scale, 1));padding:0 6px}\n.err{background:#e01e1e;padding:6px 10px;margin-top:12px;font-size:calc(13px * var(--font-scale, 1))}.err:empty{display:none}\n.filters{display:flex;gap:6px;margin-bottom:12px}\n.filters button{flex:1;background:#000;color:#bbb;border:2px solid #555;padding:8px 4px;font-size:calc(12px * var(--font-scale, 1))}\n.filters button[aria-pressed=true]{background:#fff;color:#000;border-color:#fff}\n.le{border-left:var(--bw) solid var(--acc);background:#0d0d0dd0;padding:10px 12px;margin-bottom:8px;animation:in .45s backwards;animation-delay:calc(var(--i,0)*50ms)}\n.le[data-d=hard]{background:#1a0000d0}.le[data-d=easy]{background:#04170ad0}\n.le .top{display:flex;justify-content:space-between;gap:8px;font-size:calc(11px * var(--font-scale, 1));letter-spacing:.12em;color:#999}\n.st{padding:1px 8px;font-size:calc(11px * var(--font-scale, 1));letter-spacing:.15em}\n.st.ok{background:var(--acc);color:#000}.st.no{border:2px solid #888;color:#bbb}\n.le.failed .name{text-decoration:line-through;color:#888}\n.le .name{font-size:calc(17px * var(--font-scale, 1));margin:4px 0 6px}\n.tot{border:2px solid #333;background:#000a;padding:12px;margin-bottom:14px}\n.tot .ch span{font-size:calc(13px * var(--font-scale, 1));border-color:#f5c400;color:#f5c400}\n.empty{color:#999;text-align:center;padding:28px 8px;border:2px dashed #333}\n.mini{display:flex;gap:8px;margin-top:8px}.mini button{flex:1;background:none;border:2px solid #555;color:#aaa;padding:6px;font-size:calc(11px * var(--font-scale, 1))}.mini button:hover{border-color:#fff;color:#fff}\n.reset{display:block;width:100%;margin-top:18px;background:#000;color:#fff;border:3px solid #fff;padding:12px;font-size:calc(13px * var(--font-scale, 1));letter-spacing:.15em}.reset:hover{background:#fff;color:#000}\n@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}#amb{display:none}}\n\n#qb-shell nav{position:relative;z-index:1}\n#qb-shell .row input{flex:1;min-width:0;width:0}\n#qb-shell .acts .btn{min-width:0}\n#qb-shell .filters{flex-wrap:wrap}\n@media(max-width:480px){#qb-shell{padding:10px}.sum{gap:4px}.sum div{font-size:calc(10px * var(--font-scale, 1));padding:8px 3px}.sum b{font-size:calc(22px * var(--font-scale, 1))}.name{font-size:calc(18px * var(--font-scale, 1))}.wrap{max-width:100%}}\n\n#qb-shell .qb-system-status{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin:-4px 0 14px;padding:7px 8px;border:1px solid #303030;background:#050505;color:#e5e5e5;font-size:calc(10px * var(--font-scale, 1));letter-spacing:.11em}\n#qb-shell .qb-system-status span{padding:3px 5px;border-right:1px solid #353535}\n#qb-shell .qb-system-status span:first-child{color:var(--acc)}#qb-shell .qb-system-status span:last-of-type{border-right:0}\n#qb-shell .qb-system-status button{margin-left:auto;background:#101010;border:1px solid #444;color:#eee;padding:3px 7px;font-size:calc(13px * var(--font-scale, 1))}\n";
(function(R){
const KEY="quest-board-v2";
let S=load(),view="board",filter="all",flash=null,draft=blank(),ambT="",searchTerm="";
const $=id=>R.getElementById(id),app=$("app");
const RM=matchMedia("(prefers-reduced-motion:reduce)").matches;
const SEARCH_STYLE=document.createElement("style");SEARCH_STYLE.textContent=".quick-stat-picks{display:flex;flex-wrap:wrap;gap:5px;margin:5px 0 10px}.quick-stat-picks button{font:calc(10px * var(--font-scale, 1)) var(--fm);border:1px solid var(--b1);color:var(--t2);background:var(--bg2);border-radius:7px;padding:6px 8px;cursor:pointer}.quick-stat-picks button:hover{border-color:var(--blue);color:var(--t1)}.qb-searchbar{display:flex;align-items:center;gap:9px;margin:12px 0 4px;flex-wrap:wrap}.qb-searchbar input{flex:1;min-width:180px;background:var(--bg2);border:1px solid var(--b1);border-radius:9px;padding:10px 12px;color:var(--t1);outline:none}.qb-searchbar input:focus{border-color:var(--blue)}.qb-searchbar span{color:var(--t3);font:calc(10px * var(--font-scale, 1)) var(--fm);white-space:nowrap}";R.appendChild(SEARCH_STYLE);
function blank(){return{diff:"normal",rewards:[],pens:[],cat:""}}
function normalizeBoard(d){const r=d&&Array.isArray(d.tasks)?d:{tasks:[]};return{tasks:r.tasks.filter(t=>t&&typeof t==='object').map((t,i)=>({...t,id:Number.isFinite(Number(t.id))?Number(t.id):Date.now()+i,name:String(t.name||'Untitled task'),diff:['easy','normal','hard'].includes(t.diff)?t.diff:'normal',rewards:Array.isArray(t.rewards)?t.rewards.map(String):[],pens:Array.isArray(t.pens)?t.pens.map(String):[],due:/^\d{4}-\d{2}-\d{2}$/.test(t.due||'')?t.due:'',created:Number(t.created)||Date.now(),status:['active','done','failed'].includes(t.status)?t.status:'active',settled:t.settled===true||['done','failed'].includes(t.status),closed:Number(t.closed)||0}))}}
function load(){const core=window.getShadow?.();if(core&&core.questBoard&&Array.isArray(core.questBoard.tasks))return normalizeBoard(core.questBoard);try{const r=JSON.parse(localStorage.getItem(KEY));if(r&&Array.isArray(r.tasks))return normalizeBoard(r)}catch(e){}return{tasks:[]}}
function save(){const core=window.getShadow?.();if(core)core.questBoard=S;try{if(window.save)window.save()}catch(e){}}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const today=()=>dk();
const fdate=t=>new Date(t).toLocaleDateString(undefined,{day:"numeric",month:"short"})+" "+new Date(t).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"});
const chips=(l,p)=>l.length?`<div class="ch">${l.map(x=>`<span class="${p?"p":""}">${esc(x)}</span>`).join("")}</div>`:`<div class="ch"><span class="p">none</span></div>`;
const ICON={easy:'<span class="sp">🌱</span> EASY',normal:"✦ NORMAL",hard:"☠ HARD"};
const DR=[[6,26,0],[17,40,1.2],[29,18,2.1],[44,34,.6],[58,22,1.8],[71,44,.3],[83,28,2.6],[93,36,1.4]];
const decor=d=>d==="hard"?'<i class="bar"></i>'+DR.map(x=>`<i class="dr" style="left:${x[0]}%;--l:${x[1]}px;--w:${x[2]}s"></i>`).join(""):"";

function tcard(t,i){const late=t.due&&t.due<today();
 return`<article class="t" data-task-id="${t.id}" data-d="${t.diff}" style="--i:${i}">${decor(t.diff)}
 <div class="tag"><span>${ICON[t.diff]}</span>${t.diff==="hard"?'<span class="boss">BOSS</span>':""}${t.due?`<span>DUE ${t.due}</span>`:""}${late?'<span class="late">OVERDUE</span>':""}</div>
 <div class="name">${esc(t.name)}</div>${t.cat&&window.Cats?window.Cats.chip(t.cat):""}
 <div class="sub">REWARD</div>${chips(t.rewards)}
 ${t.pens.length?`<div class="sub">PENALTY</div>${chips(t.pens,1)}`:""}
 <div class="acts"><button class="btn" data-a="done" data-id="${t.id}">Complete</button><button class="btn ghost" data-a="fail" data-id="${t.id}">Fail</button></div><div class="mini"><button data-a="edit" data-id="${t.id}">Edit</button><button data-a="del" data-id="${t.id}">Delete</button></div></article>`}

function vBoard(){const allActive=S.tasks.filter(t=>t.status==="active");const a=allActive.filter(t=>{const text=[t.name,t.diff,...(t.rewards||[]),...(t.pens||[])].join(" ").toLowerCase();return !searchTerm||text.includes(searchTerm.toLowerCase())});
 const d=S.tasks.filter(t=>t.status==="done").length,f=S.tasks.filter(t=>t.status==="failed").length;
 const P=window.getShadow?.()?.player||{lv:1,xp:0,rank:'E'},nxt=window.xpNeed?window.xpNeed(P.lv):160;
 let h=`<div class="sum"><div><b>${a.length}</b>VISIBLE</div><div><b>${allActive.length}</b>ACTIVE</div><div><b>${d}</b>COMPLETED</div><div><b>${f}</b>FAILED</div></div><div class="qb-system-status"><span>HUNTER LV ${P.lv}</span><span>RANK ${P.rank}</span><span>${Math.max(0,Math.round(P.xp||0)).toLocaleString()} / ${nxt.toLocaleString()} XP</span><button data-v="board" aria-label="Refresh Quest Board" title="Refresh">↻</button></div><div class="qb-searchbar"><input id="qb-search" placeholder="Search missions, stats or difficulty…" value="${esc(searchTerm)}" autocomplete="off"><span id="qb-match-count">${a.length} of ${allActive.length} active</span></div>`;
 if(flash){const t=flash.t,ok=flash.ok;h+=`<div class="t flash" data-d="${t.diff}">${ok?decor(t.diff):""}<div class="tag">${ok?"✔ TASK COMPLETED":"✘ TASK FAILED"}</div><div class="name" style="margin-bottom:6px">${esc(t.name)}</div><div class="sub">${ok?"REWARD":"PENALTY"}</div>${chips(ok?t.rewards:t.pens,!ok)}</div>`}
 return h+(a.length?a.sort((x,y)=>(od(x)-od(y))||((x.due||"~")<(y.due||"~")?-1:(x.due||"~")>(y.due||"~")?1:0)||y.created-x.created).map(tcard).join(""):allActive.length?`<div class="empty">NO MATCHING MISSIONS<br><small>Try another search term.</small><button class="btn ghost" data-a="clear-search" style="margin-top:9px">Clear search</button></div>`:`<div class="empty">NO ACTIVE TASKS<br><small>Create one in the NEW tab.</small></div>`)+(S.tasks.length?resetBtn():"")}

function vNew(){const D=draft;
 return`<section class="t" data-d="${D.diff}">${decor(D.diff)}<div class="tag">${ICON[D.diff]}${D.diff==="hard"?' <span class="boss">BOSS</span>':""}</div>
 <div class="lbl" style="margin-top:6px">TASK</div><input id="name" placeholder="Enter task" autocomplete="off" value="${esc(D.name||"")}">
 <div class="lbl">CATEGORY <span style="opacity:.7">· score rises when cleared, drops when failed</span></div><select id="tcat" style="width:100%;padding:10px;border-radius:10px;background:rgba(255,255,255,.06);color:inherit;border:1px solid rgba(255,255,255,.14);font:inherit">${window.Cats?window.Cats.options(D.cat,true):""}</select>
 <div class="lbl">TYPE</div><div class="diffs">${["easy","normal","hard"].map(d=>`<button class="d-${d}" data-diff="${d}" aria-pressed="${D.diff===d}">${d}</button>`).join("")}</div>
 <div class="lbl">REWARD</div><div class="row"><input id="rin" placeholder="+1 Focus" autocomplete="off"><button class="btn" data-add="rewards">Add</button></div><ul class="dl" id="rewards"></ul>
 <div class="lbl">PENALTY IF FAILED</div><div class="row"><input id="pin" placeholder="-1 Discipline" autocomplete="off"><button class="btn" data-add="pens">Add</button></div><ul class="dl" id="pens"></ul>
 <div class="lbl">DUE DATE (OPTIONAL)</div><input id="due" type="date" value="${D.due||""}">
 <div class="err" id="err"></div><button class="btn full" id="create">${D.editId?"Save changes":"Create task"}</button>${D.editId?'<button class="btn ghost full" id="cancel" style="margin-top:8px">Cancel</button>':""}</section>`}
function lists(){["rewards","pens"].forEach(k=>{const u=$(k);if(u)u.innerHTML=draft[k].map((x,i)=>`<li><span>${esc(x)}</span><button data-rm="${k}:${i}" aria-label="Remove">✕</button></li>`).join("")})}

function parse(x,pen){const m=x.trim().match(/^([+-])?\s*(\d+)\s+(.+)$/);if(!m)return null;let n=+m[2];n=pen?-n:(m[1]==="-"?-n:n);return[m[3].trim().toUpperCase(),n]}
function totals(){const T={};S.tasks.forEach(t=>{const l=t.status==="done"?t.rewards:t.status==="failed"?t.pens:[];l.forEach(x=>{const p=parse(x,t.status==="failed");if(p)T[p[0]]=(T[p[0]]||0)+p[1]})});return Object.entries(T).filter(e=>e[1]!==0)}

function vLog(){const L=S.tasks.filter(t=>t.status!=="active"&&(filter==="all"||t.status===filter)).sort((a,b)=>b.closed-a.closed);
 const T=totals();
 let h=`<div class="tot" data-d="normal"><div class="sub" style="margin-top:0">NET TOTALS (COMPLETED REWARDS + FAILED PENALTIES)</div>${T.length?`<div class="ch">${T.map(e=>`<span class="${e[1]<0?"p":""}">${e[1]>0?"+":""}${e[1]} ${esc(e[0])}</span>`).join("")}</div>`:`<div class="ch"><span class="p">nothing yet</span></div>`}</div>
 <div class="filters">${[["all","All"],["done","Completed"],["failed","Failed"]].map(f=>`<button data-f="${f[0]}" aria-pressed="${filter===f[0]}">${f[1]}</button>`).join("")}</div>`;
 h+=L.length?L.map((t,i)=>{const ok=t.status==="done";return`<div class="le ${t.status}" data-d="${t.diff}" style="--i:${i}"><div class="top"><span class="st ${ok?"ok":"no"}">${ok?"✔ COMPLETED":"✘ FAILED"}</span><span>${t.diff.toUpperCase()}${t.diff==="hard"?" · BOSS":""} · ${fdate(t.closed)}</span></div><div class="name">${esc(t.name)}</div>${chips(ok?t.rewards:t.pens,!ok)}<div class="mini"><button data-a="reopen" data-id="${t.id}" title="Return this task to the active board; it will not award progression twice">↻ Reopen task</button></div></div>`}).join(""):`<div class="empty">NO ENTRIES</div>`;
 return h+(S.tasks.length?resetBtn():"")}

function ambient(th){if(th===ambT)return;ambT=th;const a=$("amb");a.dataset.d=th;a.innerHTML="";
 const n={easy:14,normal:18,hard:22}[th];
 for(let k=0;k<n;k++){const i=document.createElement("i"),r=Math.random();
  i.style.left=Math.random()*100+"%";i.style.setProperty("--x",(Math.random()*120-60)+"px");
  i.style.animationDuration=(th==="hard"?5+r*7:9+r*12)+"s";i.style.animationDelay=-Math.random()*18+"s";
  if(th==="hard"){i.className="em";const s=3+r*6;i.style.width=i.style.height=s+"px"}
  else{i.textContent=th==="easy"?"🍃":(r>.5?"✦":"✧");i.style.fontSize=(th==="easy"?14+r*10:8+r*10)+"px"}
  a.appendChild(i)}}

function render(){
 const n=S.tasks.filter(t=>t.status==="active").length;
 const th=view==="new"?draft.diff:"normal";app.dataset.d=th;const shell=$("qb-shell");if(shell)shell.dataset.d=th;ambient(th);
 const T=[["board","Board ("+n+")"],["new","New"],["log","Log"]];
 app.innerHTML=`<h1>QUEST BOARD</h1><nav>${T.map(t=>`<button data-v="${t[0]}" aria-selected="${view===t[0]}">${t[1]}</button>`).join("")}</nav><div class="v">`+({board:vBoard,new:vNew,log:vLog})[view]()+`</div>`;
 if(view==="new")lists()}

function burst(el,d){if(RM)return;const r=el.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;
 for(let k=0;k<(d==="hard"?34:24);k++){const s=document.createElement("span");s.className="bp";s.style.left=cx+"px";s.style.top=cy+"px";s.dataset.d=d;
  const ang=Math.random()*Math.PI*2,dist=60+Math.random()*150;let dx=Math.cos(ang)*dist,dy=Math.sin(ang)*dist;
  if(d==="hard"){const z=5+Math.random()*10;s.style.cssText+=`;width:${z}px;height:${z}px;background:#c40000;border-radius:50%;box-shadow:0 0 6px #e01e1e`;dy+=70}
  else s.textContent=d==="easy"?(k%3?"🍃":"🌱"):(k%2?"✦":"✧");
  R.appendChild(s);
  s.animate([{transform:"translate(0,0) scale(1) rotate(0)",opacity:1},{transform:`translate(${dx}px,${dy}px) scale(.4) rotate(${Math.random()*540}deg)`,opacity:0}],{duration:700+Math.random()*600,easing:"cubic-bezier(.1,.7,.3,1)"}).onfinish=()=>s.remove()}
 if(d==="hard"){const f=document.createElement("div");f.className="bf";R.appendChild(f);setTimeout(()=>f.remove(),520);app.classList.add("quake");setTimeout(()=>app.classList.remove("quake"),520)}}

const od=t=>t.due&&t.due<today()?0:1;
const resetBtn=()=>`<button class="reset" data-a="reset">Reset everything</button>`;
function norm(v,pen){const m=v.match(/^([+-])?\s*(\d+)\s*(.+)$/);return m?(pen?"-":(m[1]||"+"))+m[2]+" "+m[3].trim().toUpperCase():v.toUpperCase()}
function ask(b,msg,fn){if(b.dataset.arm){fn();return}const o=b.textContent;b.dataset.arm=1;b.textContent=msg;b.style.cssText="background:#e01e1e;border-color:#e01e1e;color:#fff";setTimeout(()=>{if(b.isConnected){delete b.dataset.arm;b.textContent=o;b.removeAttribute("style")}},3500)}
function addItem(k){const el=$(k==="rewards"?"rin":"pin");const v=el.value.trim();if(!v)return;const x=norm(v,k==="pens");if(!draft[k].includes(x))draft[k].push(x);el.value="";lists();el.focus()}
function close(id,ok){const t=S.tasks.find(x=>Number(x.id)===Number(id));if(!t||t.status!=='active')return;t.status=ok?'done':'failed';t.closed=Date.now();if(!t.settled){try{bridge(t,ok);t.settled=true}catch(e){console.error('Quest bridge error:',e);window.toast('Quest Board','Task status saved, but one reward could not be applied. Check the reward stat names.','red')}}else{window.toast('Task status updated','This mission was already settled, so it will not award progression a second time.','blue')}flash={t,ok};save();render();if(window.renderDashQ)window.renderDashQ();} 

app.addEventListener("click",e=>{const b=e.target.closest("button");if(!b||b.disabled)return;const d=b.dataset;
 if(d.v){if(draft.editId)draft=blank();view=d.v;flash=null;render();return}
 if(d.pick){const v=d.pick,k=v.startsWith("-")?"pens":"rewards",x=norm(v,k==="pens");if(!draft[k].includes(x))draft[k].push(x);lists();return}
 if(d.diff){const nm=$("name").value,du=$("due").value;draft.diff=d.diff;draft.cat=($("tcat")||{}).value||"";render();$("name").value=nm;$("due").value=du;return}
 if(d.add){addItem(d.add);return}
 if(d.rm){const[k,i]=d.rm.split(":");draft[k].splice(+i,1);lists();return}
 if(d.f){filter=d.f;render();return}
 if(d.a==="done"){const card=b.closest(".t");b.disabled=true;burst(b,card.dataset.d);setTimeout(()=>close(+d.id,true),RM?0:650)}
 if(d.a==="fail"){const card=b.closest(".t");b.disabled=true;card.classList.add("fail");setTimeout(()=>close(+d.id,false),RM?0:550)}
 if(d.a==="clear-search"){searchTerm="";render();return}
 if(d.a==="reset")return ask(b,"Tap again: delete all "+S.tasks.length+" tasks + log",()=>{S={tasks:[]};draft=blank();flash=null;searchTerm="";save();render()});
 if(d.a==="edit"){const t=S.tasks.find(x=>x.id===+d.id);if(t){draft={diff:t.diff,rewards:t.rewards.slice(),pens:t.pens.slice(),editId:t.id,name:t.name,due:t.due,cat:t.cat||""};view="new";flash=null;render();scrollTo(0,0)}}
 if(d.a==="del")return ask(b,"Confirm?",()=>{S.tasks=S.tasks.filter(x=>x.id!==+d.id);save();render()});
 if(d.a==="reopen"){const t=S.tasks.find(x=>x.id===+d.id);if(t){t.status="active";t.closed=0;flash=null;save();render();if(window.renderDashQ)window.renderDashQ()}return}
 if(b.id==="cancel"){draft=blank();view="board";render();return}
 if(b.id==="create"){
  addItem("rewards");addItem("pens");
  const name=$("name").value.trim();
  if(!name){$("err").textContent="Enter a task.";return}
  if(!draft.rewards.length&&!($("tcat")||{}).value){$("err").textContent="Pick a category or add a reward.";return}
  const t0=draft.editId&&S.tasks.find(x=>x.id===draft.editId);
  if(t0)Object.assign(t0,{name,diff:draft.diff,rewards:draft.rewards,pens:draft.pens,due:$("due").value||"",cat:($("tcat")||{}).value||""});
  else S.tasks.push({id:Date.now(),name,diff:draft.diff,rewards:draft.rewards,pens:draft.pens,due:$("due").value||"",cat:($("tcat")||{}).value||"",created:Date.now(),status:"active",closed:0});
  save();draft=blank();view="board";flash=null;render()}
});
app.addEventListener("keydown",e=>{if(e.key!=="Enter")return;
 if(e.target.id==="rin"){e.preventDefault();addItem("rewards")}
 if(e.target.id==="pin"){e.preventDefault();addItem("pens")}
 if(e.target.id==="name"){e.preventDefault();$("rin").focus()}});
app.addEventListener("input",e=>{if(e.target.id!=="qb-search")return;searchTerm=e.target.value;const pos=e.target.selectionStart;render();const input=$("qb-search");if(input){input.focus();try{input.setSelectionRange(pos,pos)}catch(_){}}});
render();

function bridge(t,ok){
 try{if(window.Cats)window.Cats.task(t,ok)}catch(e){console.error(e)}
 const D=today();
 const easyN=S.tasks.filter(x=>x.status==='done'&&x.diff==='easy'&&x.id!==t.id&&x.closed&&dk(new Date(x.closed))===D).length;
 const late=!!(t.due&&t.due<D),xb={easy:15,normal:40,hard:100}[t.diff]||40,xp={easy:10,normal:30,hard:80}[t.diff]||30;
 const farm=ok&&t.diff==='easy'&&easyN>=3;
 if(ok){
  if(farm)window.toast('Quest Board','Daily easy-quest stat limit reached. This quest awards XP only.','blue');
  else if(window.RPG?.quest)window.RPG.quest(t.rewards||[],t.name,{easy:.5,normal:1,hard:1.5}[t.diff]*(late?.5:1));

  const p=window.getShadow?.()?.player;if(p){p.tasks=(p.tasks||0)+1;}
  earnXP(farm?5:late?Math.round(xb/2):xb,'Quest completed: '+t.name);
  if(window.checkAch)window.checkAch();if(window.updateProfile)window.updateProfile();
 }else{
  if(window.RPG?.quest&&Array.isArray(t.pens)&&t.pens.length)window.RPG.quest(t.pens,t.name+' (failed)',1);
  penalXP(xp,'Quest failed: '+t.name);
 }
}
window.QB={render,
 tasks(){return S.tasks.map(t=>({...t,rewards:[...(t.rewards||[])],pens:[...(t.pens||[])]}))},
 failOverdue(){const D=today();let n=0;S.tasks.filter(t=>t.status==='active'&&t.due&&t.due<D).forEach(t=>{close(t.id,false);n++});return n},
 quickComplete(id){const t=S.tasks.find(x=>String(x.id)===String(id)&&x.status==='active');if(t)close(t.id,true)},
 newTask(){draft=blank();view='new';flash=null;render();const n=$('name');if(n)n.focus()},
 integrate(useCore){const core=window.getShadow?.();if(!core)return;const legacy=normalizeBoard(S),central=normalizeBoard(core.questBoard||{tasks:[]});if(useCore){const byId=new Map(central.tasks.map(t=>[String(t.id),t]));for(const t of legacy.tasks){const k=String(t.id);if(!byId.has(k))byId.set(k,t)}S={tasks:[...byId.values()].sort((a,b)=>(a.created||0)-(b.created||0))};}else S=legacy.tasks.length?legacy:central;core.questBoard=S;try{localStorage.removeItem(KEY)}catch(e){}save();render()},
 reload(){const core=window.getShadow?.();S=core&&core.questBoard&&Array.isArray(core.questBoard.tasks)?normalizeBoard(core.questBoard):{tasks:[]};if(core)core.questBoard=S;save();render()},
 reset(persist=true){S={tasks:[]};draft=blank();flash=null;searchTerm="";const core=window.getShadow?.();if(core)core.questBoard=S;if(persist)save();render()}};
})(mount('qb-host',QB_CSS,'<div id="qb-shell" data-d="normal"><div id="amb" data-d="normal" aria-hidden="true"></div><div class="wrap" id="app" data-d="normal"></div></div>'));
function initIntegrationSettings(){
  if(!A?.data)return;
  if(!Array.isArray(A.data.ach))A.data.ach=dAch();
  dAch().forEach(n=>{const a=A.data.ach.find(x=>x.id===n.id);if(a&&!a.u){a.c=n.c;a.desc=n.desc}});
  if(!A.data.settings.fc||A.data.settings.fc.toLowerCase()==='#e2e6f0')A.data.settings.fc='#F8FBFF';
  if(!A.data.settings.fc2||A.data.settings.fc2.toLowerCase()==='#8892a8')A.data.settings.fc2='#B8C5DC';
  const g=document.querySelector('#page-settings .sgrid');
  if(g&&!g.querySelector('#fc1')){
    const d=document.createElement('div');d.className='ssec text-settings';
    const cp=(id,v,label)=>`<input type="color" id="${id}" value="${v}" aria-label="${label}" style="width:48px;height:34px;padding:0;border:1px solid var(--b1);background:var(--bg2);border-radius:8px;cursor:pointer">`;
    d.innerHTML=`<div class="stitle">Text Contrast</div><div class="fhint" style="margin-bottom:12px">Set readable primary and secondary text colors. Changes apply across Shadow and the Quest Board.</div><div class="fg"><label class="fl" for="fc1">Primary text · high contrast</label><div class="crow"><div class="csw">${cp('fc1',A.data.settings.fc,'Primary application text color')}</div><span class="chex" id="fc1-hex">${A.data.settings.fc.toLowerCase()}</span></div></div><div class="fg"><label class="fl" for="fc2">Secondary text</label><div class="crow"><div class="csw">${cp('fc2',A.data.settings.fc2,'Secondary application text color')}</div><span class="chex" id="fc2-hex">${A.data.settings.fc2.toLowerCase()}</span></div></div><div class="fg"><div class="card" style="padding:13px;background:var(--bg2);border:1px solid var(--b1)"><div style="color:var(--t1);font-size:calc(15px * var(--font-scale, 1));font-weight:800">SYSTEM ONLINE · PRIMARY TEXT</div><div style="color:var(--t2);font-size:calc(12px * var(--font-scale, 1));margin-top:5px">Secondary information remains clearly legible.</div></div></div><div class="fg"><button class="btn btn-s btn-f" id="fc-r">Restore high-contrast defaults</button></div><div class="div"></div><div class="stitle">Unified System Save</div><div class="fhint" style="margin-bottom:10px">One export contains the main system, Quest Board tasks, RPG stats, XP, levels and history.</div><div class="fg"><button class="btn btn-s btn-f" id="bk-x">Export full system save</button><button class="btn btn-s btn-f" id="bk-i">Import full system save</button><button class="btn btn-s btn-f" id="bk-restore">Restore previous save before import</button><input type="file" id="bk-f" accept=".json" style="display:none"></div><small class="fhint">A restore point is created automatically immediately before importing a save.</small>`;
    g.appendChild(d);
    const settings=()=>A.data.settings;
    document.getElementById('fc1').addEventListener('input',e=>{settings().fc=e.target.value.toUpperCase();tx('fc1-hex',settings().fc.toLowerCase());applyFont();save()});
    document.getElementById('fc2').addEventListener('input',e=>{settings().fc2=e.target.value.toUpperCase();tx('fc2-hex',settings().fc2.toLowerCase());applyFont();save()});
    document.getElementById('fc-r').addEventListener('click',()=>{settings().fc='#F8FBFF';settings().fc2='#B8C5DC';document.getElementById('fc1').value=settings().fc;document.getElementById('fc2').value=settings().fc2;tx('fc1-hex','#f8fbff');tx('fc2-hex','#b8c5dc');applyFont();save();toast('Text restored','High-contrast defaults applied.','green')});
    document.getElementById('bk-x').addEventListener('click',()=>exportData());
    document.getElementById('bk-i').addEventListener('click',()=>document.getElementById('bk-f').click());
    document.getElementById('bk-restore').addEventListener('click',()=>{
      let raw=null;try{raw=localStorage.getItem('ss_v3.pre-import-backup')}catch(e){}
      if(!raw){toast('No restore point','Import a save first; the system will preserve the current data before replacing it.','gold');return;}
      if(!c2('Restore the save that existed immediately before the last import? Your current state will be replaced.'))return;
      try{
        const backup=JSON.parse(raw);
        if(!backup||typeof backup!=='object'||Array.isArray(backup)||!backup.player)throw new Error('Invalid restore point');
        const base=fresh();
        A.data={...base,...backup,player:{...base.player,...(backup.player||{})},settings:{...base.settings,...(backup.settings||{})}};
        if(!Array.isArray(A.data.habits))A.data.habits=dHabits();
        if(!Array.isArray(A.data.study))A.data.study=[];
        if(!Array.isArray(A.data.notes))A.data.notes=[];
        if(!Array.isArray(A.data.xplog))A.data.xplog=[];
        if(!A.data.questBoard||!Array.isArray(A.data.questBoard.tasks))A.data.questBoard={tasks:[]};
        A._loadedIntegrated={rpg:!!A.data.rpg,questBoard:Array.isArray(A.data.questBoard.tasks)};
        if(window.RPG?.reload)window.RPG.reload();if(window.QB?.reload)window.QB.reload();
        save();bootUI();applyFont();renderLevels();if(window.QB?.render)window.QB.render();if(window.RPG?.render)window.RPG.render();nav('dashboard');
        toast('Restore complete','The pre-import system save has been restored.','green');
      }catch(err){console.error('Restore failed:',err);toast('Restore failed','The saved restore point could not be read. Import a valid backup instead.','red')}
    });
    document.getElementById('bk-f').addEventListener('change',e=>{const f=e.target.files?.[0];if(f)importData(f);e.target.value=''});
  }
  if(window.RPG?.integrate)window.RPG.integrate(!!A._loadedIntegrated?.rpg);
  if(window.QB?.integrate)window.QB.integrate(!!A._loadedIntegrated?.questBoard);
  applyFont();loadSettings();renderAch();renderLevels();renderDashQ();save();
}

document.addEventListener('DOMContentLoaded',initIntegrationSettings);
