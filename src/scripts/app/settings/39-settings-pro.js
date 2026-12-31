/* Settings upgrade — sticky toolbar: jump chips, Save + unsaved indicator, Reset appearance.
   Cards are never moved or recreated (src/scripts/app/settings/19-settings-layout.js owns the layout); this only adds a bar,
   toggles a hide class while searching, and scrolls to cards. */
(function(){'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const page=()=>document.getElementById('page-settings');
const reduce=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const norm=s=>String(s||'').replace(/\s+/g,' ').trim();
const titleOf=c=>{const t=$('.stitle',c)||$('h2,h3',c);return norm(t?t.textContent:c.getAttribute('aria-label'))};
const weight=t=>{t=t.toLowerCase();
  return /profile/.test(t)?0:/theme|vibe/.test(t)?1:/appear/.test(t)?2:/study/.test(t)?3:/text|contrast/.test(t)?4:
    /credit/.test(t)?12:/sound|music/.test(t)?5:/perf|speed/.test(t)?6:/accountab/.test(t)?7:/care/.test(t)?8:/save|backup|sync/.test(t)?9:/data|reset/.test(t)?10:7.5};
const META=[
  [/profile/i,'profile','Your name, avatar, banner and dashboard background.'],
  [/theme|vibe/i,'theme','Pick a vibe, accent colours and sound effects.'],
  [/appear/i,'appearance','Text size, plus sidebar and card transparency and blur.'],
  [/perform/i,'performance',''],
  [/study/i,'study','Your daily target and how strict the XP rules are.'],
  [/accountab/i,'accountability',''],
  [/contrast|text/i,'contrast',''],
  [/unified|backup|sync/i,'save',''],
  [/care|integrity/i,'care',''],
  [/data/i,'data','Export, import or reset everything stored on this device.']
];
const metaOf=t=>{for(const m of META)if(m[0].test(t))return{k:m[1],sub:m[2]};return{k:'other',sub:''}};
const cards=()=>$$('.sgrid .ssec',page()).filter(c=>!c.parentElement.closest('.ssec'));
let chipCards=[],sig='',dirty=false,stT=0;

function mount(){ /* the sticky toolbar (jump chips + Save) was removed — only wait until the grid exists */
  const pg=page();return !!(pg&&$('.sth',pg)&&$('.sgrid',pg))}

function chips(){
  const cs=cards().map((c,i)=>({c,t:titleOf(c),i})).filter(x=>x.t);
  const seen=new Set(),L=[];cs.forEach(x=>{const k=x.t.toLowerCase();if(!seen.has(k)){seen.add(k);L.push(x)}});
  L.sort((a,b)=>weight(a.t)-weight(b.t)||a.i-b.i);
  const s=L.map(x=>x.t).join('|');if(s===sig)return;sig=s;chipCards=L.map(x=>x.c);
  const box=$('#sp-chips');if(!box)return;
  box.innerHTML=L.map((x,i)=>`<button type="button" data-j="${i}" data-sp="${metaOf(x.t).k}">${x.t.replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]))}</button>`).join('')}

function jump(c){if(!c)return;
  c.scrollIntoView({behavior:reduce()?'auto':'smooth',block:'start'});
  c.classList.remove('sp-flash');void c.offsetWidth;c.classList.add('sp-flash');setTimeout(()=>c.classList.remove('sp-flash'),1400)}

function setState(kind){
  const s=$('#sp-state'),b=$('#sp-save');if(!s)return;clearTimeout(stT);
  dirty=kind==='dirty';s.className='sp-state'+(kind?' '+kind:'');
  s.textContent=kind==='dirty'?'Unsaved changes':kind==='saved'?'✓ Saved':'';
  b.classList.toggle('pulse',dirty);
  if(kind==='saved')stT=setTimeout(()=>setState(''),2600)}
function doSave(){
  const real=$('[data-on-click="saveSettings()"]',page());if(real)real.click();
  setTimeout(()=>{const t=document.getElementById('st-target'),ok=!t||parseFloat(t.value)>=1;setState(ok?'saved':'dirty')},60)}

function onBar(e){
  const j=e.target.closest('[data-j]');if(j){jump(chipCards[+j.dataset.j]);return}
  if(e.target.closest('#sp-save'))doSave()}

const DEF={'st-fontscale':110,'st-sbalpha':55,'st-sbblur':20,'st-cardalpha':86,'st-cardblur':18};
function addReset(){
  const f=document.getElementById('st-fontscale'),card=f&&f.closest('.ssec');
  if(!card||$('.sp-resetrow',card))return;
  const d=document.createElement('div');d.className='sp-resetrow';
  d.innerHTML='<button type="button" class="btn btn-s btn-sm" id="sp-reset" title="Put font size, opacity and blur back to their defaults">↺ Reset appearance to defaults</button>';
  card.appendChild(d);
  $('#sp-reset',d).addEventListener('click',()=>{
    Object.keys(DEF).forEach(id=>{const i=document.getElementById(id);if(i){i.value=DEF[id];i.dispatchEvent(new Event('input',{bubbles:true}))}});
    try{window.toast&&window.toast('Appearance reset','Font size, opacity and blur are back to default.','blue')}catch(e){}})}

const DIRTY=new Set(['st-name','st-target','st-diff','st-mult','st-acc','st-sec']);
function wire(){
  const pg=page();
  const mark=e=>{if(e.target&&DIRTY.has(e.target.id))setState('dirty')};
  pg.addEventListener('input',mark);pg.addEventListener('change',mark);
  pg.addEventListener('click',e=>{ // the bottom Save button counts too
    const b=e.target.closest('[data-on-click="saveSettings()"]');if(b&&b.id!=='sp-save')setTimeout(()=>{const t=document.getElementById('st-target');setState(!t||parseFloat(t.value)>=1?'saved':'dirty')},60)});
  document.addEventListener('keydown',e=>{
    if(!pg.classList.contains('on'))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();doSave();return}});
  window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})}

/* ---------- design layer: section icons/hues, descriptions, slider fills ---------- */
function decorate(){
  const pg=page();if(!pg)return;
  /* Performance is added outside the grid by another module; bring it into the grid so it lays out like the rest */
  const g=$('.sgrid',pg),pf=document.getElementById('pf-card');
  if(g&&pf&&pg.contains(pf)&&pf.parentNode!==g&&!pf.closest('.settings-column'))g.appendChild(pf);
  $$('.ssec',pg).forEach(c=>{
    const t=titleOf(c);if(!t)return;const m=metaOf(t);
    if(c.dataset.sp!==m.k)c.dataset.sp=m.k;
    const st=$('.stitle',c);
    if(m.sub&&st&&!$('.sp-sub',c)){const d=document.createElement('div');d.className='sp-sub';d.textContent=m.sub;st.insertAdjacentElement('afterend',d)}
  })}
function fill(i){const mn=+i.min||0,mx=+i.max||100,v=+i.value;i.style.setProperty('--p',Math.max(0,Math.min(100,(v-mn)/((mx-mn)||1)*100))+'%')}
const fillAll=()=>$$('.rngrow input[type=range]',page()).forEach(fill);
function boot(){
  if(!mount())return setTimeout(boot,400);
  decorate();addReset();wire();fillAll();
  page().addEventListener('input',e=>{if(e.target.type==='range')fill(e.target)});
  try{new MutationObserver(()=>{if(page().classList.contains('on'))setTimeout(fillAll,60)}).observe(page(),{attributes:true,attributeFilter:['class']})}catch(e){}
  /* other modules add their cards a moment after load — refresh chips when the set changes */
  const g=$('.sgrid',page());let t=0;
  const again=()=>{if(t)return;t=setTimeout(()=>{t=0;decorate();addReset();fillAll();},150)};
  try{new MutationObserver(again).observe(g,{childList:true,subtree:true})}catch(e){}
  [700,1500,3000].forEach(ms=>setTimeout(again,ms))}
window.addEventListener('load',()=>setTimeout(boot,900));
})();
