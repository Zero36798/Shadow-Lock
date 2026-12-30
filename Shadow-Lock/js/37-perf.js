/* Normal / Lite performance mode — one switch for every heavy visual effect. */
(function(){'use strict';
const KEY='shadow_perf',$=id=>document.getElementById(id),root=document.documentElement;
const isLite=()=>root.classList.contains('perf-lite');
let animBase=null;
/* Never replace Chart.defaults.animation with a bare {duration}: Chart.js needs its easing/properties keys, and without them
   the animator throws ("this._fn is not a function") and charts stay blank after a refresh in Normal mode.
   Keep the original object, edit it in place, and restore it when leaving Lite. */
function chartDefaults(){try{if(window.Chart&&Chart.defaults){
  const D=Chart.defaults;
  if(!animBase&&D.animation&&typeof D.animation==='object')animBase=D.animation;
  if(isLite())D.animation=false;
  else if(animBase){animBase.duration=650;D.animation=animBase}
  D.devicePixelRatio=isLite()?1:Math.min(2,window.devicePixelRatio||1)}}catch(e){}}
function paint(){
  const lite=isLite(),b=$('pf-tb');
  if(b){b.classList.toggle('lite',lite);b.innerHTML=`<i>${lite?'🍃':'⚡'}</i><span>${lite?'Lite':'Normal'}</span>`;b.title=lite?'Lite mode on — effects off for speed. Click for Normal.':'Normal mode. Click for Lite (faster).'}
  document.querySelectorAll('.pf-seg button').forEach(x=>x.classList.toggle('on',(x.dataset.m==='lite')===lite))}
function set(mode,quiet){
  root.classList.toggle('perf-lite',mode==='lite');
  try{localStorage.setItem(KEY,mode)}catch(e){}
  chartDefaults();paint();
  try{if(typeof A!=='undefined'&&A.charts)Object.keys(A.charts).forEach(k=>{try{A.charts[k]&&A.charts[k].destroy()}catch(e){}})}catch(e){}
  try{const p=document.querySelector('.page.on');if(p&&typeof window.renderAnalytics==='function'&&p.id==='page-analytics')window.renderAnalytics()}catch(e){}
  if(!quiet&&typeof toast==='function'){try{toast(mode==='lite'?'Lite mode on — heavy effects off':'Normal mode on')}catch(e){}}}
function topbar(){const tr=document.querySelector('.topbar .tr');if(!tr||$('pf-tb'))return;
  const b=document.createElement('button');b.type='button';b.id='pf-tb';b.className='pf-tb';b.addEventListener('click',()=>set(isLite()?'normal':'lite'));
  const pill=$('sm-tb');tr.insertBefore(b,pill?pill.nextSibling:tr.firstChild);paint()}
function card(){const pg=$('page-settings');if(!pg||$('pf-card'))return;
  const c=document.createElement('div');c.id='pf-card';c.className='ssec pf-card';
  c.innerHTML=`<div class="stitle">Performance</div><div class="pf-seg"><button type="button" data-m="normal">⚡ Normal</button><button type="button" data-m="lite">🍃 Lite</button></div>
  <p class="pf-d">Lite mode keeps everything working and reduces heavy effects. Card blur still follows the Appearance setting.</p>
  <ul class="pf-l"><li>Glass outside appearance-controlled cards</li><li>All animations &amp; transitions</li><li>Glows, shadows &amp; aurora background</li><li>Chart animations &amp; sharper-than-needed charts</li><li>Decorative mini-charts</li><li>Off-screen cards are skipped until needed</li></ul>`;
  c.querySelector('.pf-seg').addEventListener('click',e=>{const x=e.target.closest('button');if(x)set(x.dataset.m)});
  const g=pg.querySelector('.sgrid');if(g&&g.parentNode===pg)pg.insertBefore(c,g);else pg.appendChild(c);paint()}
window.ShadowPerf={isLite,set,toggle:()=>set(isLite()?'normal':'lite')};
function boot(){if(!document.body||!$('page-settings')||!document.querySelector('.topbar .tr'))return setTimeout(boot,400);
  chartDefaults();topbar();card();paint();
  try{let t=0;new MutationObserver(()=>{if($('pf-card')||t)return;t=setTimeout(()=>{t=0;card()},80)}).observe($('page-settings'),{childList:true,subtree:true})}catch(e){}
  const _n=window.nav;if(typeof _n==='function'&&!window.__pfNav){window.__pfNav=1;window.nav=function(p){const r=_n.apply(this,arguments);if(p==='settings')card();return r}}}
window.addEventListener('load',()=>setTimeout(boot,1300));
})();
