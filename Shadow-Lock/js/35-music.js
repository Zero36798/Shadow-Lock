/* Shadow Music — one player for the whole app. Bundled tracks + your own songs (kept on this device in IndexedDB),
   favourites, repeat / shuffle, a mini player that follows you on every page . */
(function(){
'use strict';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const p2=n=>n<10?'0'+n:''+n;
const mt=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+p2(s%60)};
const toast=(a,b,c)=>{try{window.toast&&window.toast(a,b,c||'blue')}catch(e){}};
const BUNDLED=[]
  .map(t=>({id:t[0],title:t[1],artist:t[2],src:t[3],mine:false}));
const MK='ft_music_v2';
const S=Object.assign({cur:'',rep:'all',vol:.6,fav:[],tab:'all'},(()=>{try{return JSON.parse(localStorage.getItem(MK))||{}}catch(e){return{}}})());
const save=()=>{try{localStorage.setItem(MK,JSON.stringify({cur:S.cur,rep:S.rep,vol:S.vol,fav:S.fav,tab:S.tab}))}catch(e){}};
let mine=[],au=null,open=false,ready=false;

/* ---------- storage for your own songs ---------- */
const DB=()=>new Promise((res,rej)=>{const r=indexedDB.open('shadow_music',1);r.onupgradeneeded=()=>r.result.createObjectStore('tracks',{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
const tx=async(mode,fn)=>{const d=await DB();return new Promise((res,rej)=>{const t=d.transaction('tracks',mode),st=t.objectStore('tracks'),q=fn(st);t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error)})};
async function loadMine(){
  try{const L=(await tx('readonly',s=>s.getAll()))||[];L.sort((a,b)=>a.added-b.added);
    mine.forEach(t=>URL.revokeObjectURL(t.src));mine=L.map(r=>({id:r.id,title:r.title,artist:r.artist||'My music',src:URL.createObjectURL(r.blob),mine:true}))}catch(e){mine=[]}
}
const all=()=>BUNDLED.concat(mine);
const list=()=>{const a=all();return S.tab==='fav'?a.filter(t=>S.fav.includes(t.id)):S.tab==='mine'?a.filter(t=>t.mine):a};
const EMPTY={id:'',title:'No songs yet',artist:'Tap + Add songs',src:'',mine:false};
const cur=()=>all().find(t=>t.id===S.cur)||all()[0]||EMPTY;
const playing=()=>!!(au&&!au.paused);
const clean=n=>n.replace(/\.[a-z0-9]{2,4}$/i,'').replace(/[_]+/g,' ').replace(/\s*[-–]?\s*spotdown\.org\s*/i,'').replace(/\s+/g,' ').trim()||'Untitled';
async function addFiles(files){
  const ok=[...files].filter(f=>/^audio\//.test(f.type)||/\.(mp3|m4a|wav|ogg|flac|aac|opus|webm)$/i.test(f.name));
  if(!ok.length){toast('No audio found','Pick mp3, m4a, wav, ogg or flac files.','red');return}
  let n=0;for(const f of ok){try{const id='u-'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    let title=clean(f.name),artist='My music';const m=title.split(/\s+-\s+/);if(m.length===2){artist=m[0];title=m[1]}
    await tx('readwrite',s=>s.put({id,title,artist,blob:f,added:Date.now()+n}));n++}catch(e){toast('Could not save',f.name+' — storage may be full.','red')}}
  await loadMine();if(n)toast(n+' song'+(n>1?'s':'')+' added','Saved on this device. Press play any time.','green');paint(true)
}
async function removeTrack(id){
  const t=mine.find(x=>x.id===id);if(!t||!confirm('Remove “'+t.title+'” from your music?'))return;
  if(S.cur===id){au&&au.pause();au&&au.removeAttribute('src');S.cur=((BUNDLED[0]||{}).id||(mine[0]&&mine[0].id)||'')}
  try{await tx('readwrite',s=>s.delete(id))}catch(e){}S.fav=S.fav.filter(x=>x!==id);save();await loadMine();paint(true)
}

/* ---------- audio ---------- */
function audio(){
  if(au)return au;au=new Audio();au.preload='auto';au.volume=S.vol;
  au.addEventListener('ended',()=>{if(S.rep==='one'){au.currentTime=0;au.play()}else next()});
  au.addEventListener('timeupdate',()=>paint(false));au.addEventListener('play',()=>{paint(true);media()});au.addEventListener('pause',()=>paint(true));
  au.addEventListener('error',()=>{if(au.src)toast('Track failed','Could not play '+cur().title+'.','red')});return au}
function play(id){
  const a=audio(),t=id?all().find(x=>x.id===id):cur();if(!t||!t.src)return;
  if(!a.src||S.cur!==t.id||a.dataset.id!==t.id){S.cur=t.id;a.src=t.src;a.dataset.id=t.id;save()}
  a.play().catch(()=>{});paint(true)
}
function toggle1(){const a=audio();if(!a.src||a.dataset.id!==cur().id)return play();a.paused?play(S.cur):a.pause()}
function step(d){const a=list().length?list():all(),i=a.findIndex(t=>t.id===S.cur);if(S.rep==='shuffle'&&a.length>1){let n;do{n=Math.floor(Math.random()*a.length)}while(a[n].id===S.cur);return a[n].id}return a[((i<0?0:i+d)+a.length)%a.length].id}
function next(){play(step(1))}
function prev(){if(au&&au.currentTime>3){au.currentTime=0;return}play(step(-1))}
function media(){try{const t=cur();if('mediaSession' in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist,album:'Shadow Lock'});navigator.mediaSession.setActionHandler('play',()=>play(S.cur));navigator.mediaSession.setActionHandler('pause',()=>au.pause());navigator.mediaSession.setActionHandler('nexttrack',next);navigator.mediaSession.setActionHandler('previoustrack',prev)}}catch(e){}}
function fav(id){const i=S.fav.indexOf(id);i<0?S.fav.push(id):S.fav.splice(i,1);save();paint(true)}

/* ---------- UI ---------- */
function build(){
  if($('sm-panel'))return;
  const p=document.createElement('div');p.id='sm-panel';p.className='sm-panel';p.hidden=true;
  p.innerHTML=`<div class="sm-h"><span class="sm-k">MUSIC</span><label class="sm-addb" title="Add songs from your device">+ Add songs<input type="file" id="sm-file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.flac,.aac" multiple hidden/></label></div>
   <div class="sm-now"><div class="sm-art" id="sm-art">♫</div><div class="sm-meta"><b id="sm-t">—</b><span id="sm-a"></span></div><button class="sm-i" data-sm="favcur" id="sm-f" title="Favourite">♡</button></div>
   <div class="sm-seek"><span id="sm-c">0:00</span><input type="range" id="sm-s" min="0" max="1000" value="0"/><span id="sm-d">0:00</span></div>
   <div class="sm-ctl"><button class="sm-i" data-sm="rep" id="sm-r" title="Repeat mode">🔁</button><button class="sm-i" data-sm="prev" title="Previous">⏮</button><button class="sm-play" data-sm="play" id="sm-p">▶</button><button class="sm-i" data-sm="next" title="Next">⏭</button><span class="sm-vol"><input type="range" id="sm-v" min="0" max="100" title="Volume"/></span></div>
   <div class="sm-tabs" id="sm-tabs"></div><div class="sm-list" id="sm-l"></div><div class="sm-drop" id="sm-drop">Drop songs here</div>`;
  document.body.appendChild(p);
  const h=e=>{const b=e.target.closest('[data-sm]');if(!b)return;const a=b.dataset.sm;
    if(a==='play')toggle1();else if(a==='next')next();else if(a==='prev')prev();
    else if(a==='rep'){S.rep=S.rep==='all'?'one':S.rep==='one'?'shuffle':'all';save();paint(true);toast('Music',{all:'Repeat all songs',one:'Repeat this song',shuffle:'Shuffle · repeats forever'}[S.rep],'blue')}
    else if(a==='favcur')fav(S.cur);else if(a==='fav'){e.stopPropagation();fav(b.dataset.id)}
    else if(a==='del'){e.stopPropagation();removeTrack(b.dataset.id)}
    else if(a==='tab'){S.tab=b.dataset.t;save();paint(true)}
    else if(a==='t'){const id=b.dataset.id;if(id===S.cur&&playing())au.pause();else play(id)}};
  p.addEventListener('click',h);
  const sk=$('sm-s');sk.addEventListener('input',()=>{if(au&&au.duration)au.currentTime=sk.value/1000*au.duration});
  const v=$('sm-v');v.value=Math.round(S.vol*100);v.addEventListener('input',()=>{S.vol=v.value/100;if(au)au.volume=S.vol;save()});
  $('sm-file').addEventListener('change',e=>{addFiles(e.target.files);e.target.value=''});
  const dz=$('sm-drop');['dragenter','dragover'].forEach(n=>p.addEventListener(n,e=>{e.preventDefault();p.classList.add('over')}));['dragleave','drop'].forEach(n=>p.addEventListener(n,e=>{e.preventDefault();p.classList.remove('over')}));
  p.addEventListener('drop',e=>{if(e.dataTransfer&&e.dataTransfer.files.length)addFiles(e.dataTransfer.files)});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open)show(false)});
  document.addEventListener('mousedown',e=>{if(open&&!e.target.closest('#sm-panel,#sm-tb,#ft-snd'))show(false)});
  /* rounded music pill in the top bar — prev / play / next + now playing, reachable from every page */
  const tr=document.querySelector('.topbar .tr');
  if(tr&&!$('sm-tb')){const b=document.createElement('div');b.className='sm-pill sm-tb';b.id='sm-tb';
    b.innerHTML=`<button type="button" class="sm-pb sm-pic" data-smp="open" title="Open music"><span class="ic">♫</span><i class="eq"><u></u><u></u><u></u></i></button><span class="sm-pt" data-smp="open" id="sm-pt" title="Open music">Music</span><span class="sm-pdiv"></span><button type="button" class="sm-pb" data-smp="prev" title="Previous">⏮</button><button type="button" class="sm-pb sm-pp" data-smp="play" id="sm-pp" title="Play / pause">▶</button><button type="button" class="sm-pb" data-smp="next" title="Next">⏭</button>`;
    b.addEventListener('click',e=>{const x=e.target.closest('[data-smp]');if(!x)return;const a=x.dataset.smp;
      if(a==='play')toggle1();else if(a==='next')next();else if(a==='prev')prev();else show(!open)});
    tr.insertBefore(b,tr.firstChild)}
}
function show(on){open=on;const p=$('sm-panel');if(!p)return;p.hidden=!on;paint(true)}
function paint(force){
  const p=$('sm-panel');if(!p)return;const t=cur(),pl=playing();
  const tb=$('sm-tb');if(tb){tb.classList.toggle('pl',pl);tb.classList.toggle('on',open);const pp=$('sm-pp'),pt=$('sm-pt');if(pp&&pp.textContent!==(pl?'❚❚':'▶'))pp.textContent=pl?'❚❚':'▶';if(pt&&pt.textContent!==t.title)pt.textContent=t.title}
  const bt=document.getElementById('ft-snd');if(bt)bt.classList.toggle('on',pl);
  if(!open)return;
  const set=(id,v)=>{const e=$(id);if(e&&e.textContent!==v)e.textContent=v};
  set('sm-t',t.title);set('sm-a',t.artist+(t.mine?' · yours':''));set('sm-p',pl?'❚❚':'▶');set('sm-r',{all:'🔁',one:'🔂',shuffle:'🔀'}[S.rep]);set('sm-f',S.fav.includes(t.id)?'♥':'♡');
  const f=$('sm-f');if(f)f.classList.toggle('on',S.fav.includes(t.id));const ar=$('sm-art');if(ar)ar.classList.toggle('pl',pl);
  const dur=au&&au.duration||0,c=au?au.currentTime:0;set('sm-c',mt(c));set('sm-d',mt(dur));const sk=$('sm-s');if(sk&&document.activeElement!==sk)sk.value=dur?Math.round(c/dur*1000):0;
  if(force){
    $('sm-tabs').innerHTML=[['all','All'],['fav','Favourites'],['mine','My songs']].map(x=>`<button data-sm="tab" data-t="${x[0]}" class="${S.tab===x[0]?'on':''}">${x[1]}</button>`).join('');
    const L=list();$('sm-l').innerHTML=L.length?L.map(t=>`<div class="sm-row ${t.id===S.cur?'on':''} ${t.id===S.cur&&pl?'pl':''}" data-sm="t" data-id="${esc(t.id)}"><i class="eq"><u></u><u></u><u></u></i><div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><button data-sm="fav" data-id="${esc(t.id)}" class="sm-i hb ${S.fav.includes(t.id)?'on':''}" title="Favourite">${S.fav.includes(t.id)?'♥':'♡'}</button>${t.mine?`<button data-sm="del" data-id="${esc(t.id)}" class="sm-i rm" title="Remove">✕</button>`:''}</div>`).join(''):`<div class="sm-none">${S.tab==='fav'?'Tap ♡ on a song to keep it here.':'Use “+ Add songs” to add your own.'}</div>`}
}
window.ShadowMusic={toggle:()=>show(!open),open:()=>show(true),close:()=>show(false),playing,play:()=>play(),pause:()=>au&&au.pause(),next,prev};
async function boot(){
  if(!document.body||!$('page-settings')||!$('sidebar'))return setTimeout(boot,400);
  await loadMine();if(!all().some(t=>t.id===S.cur))S.cur=((BUNDLED[0]||{}).id||(mine[0]&&mine[0].id)||'');build();ready=true;paint(true);
  setInterval(()=>{if(open&&!document.hidden)paint(false)},500);
}
window.addEventListener('load',()=>setTimeout(boot,1100));
})();
