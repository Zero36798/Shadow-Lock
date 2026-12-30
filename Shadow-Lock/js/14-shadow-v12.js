
/* ===== v12: hunter titles per level + title ladder ===== */
(function(){
'use strict';
const T=[[1,'Unawakened','E'],[4,'Initiate','E'],[8,'Awakened','D'],[11,'Adept','D'],[15,'Hunter','C'],[20,'Slayer','C'],[25,'Ascendant','B'],[32,'Dreadborne','B'],[40,'Abyss Rōnin','A'],[50,'Kage Shōgun','A'],[60,'Lord of the Abyss','S'],[72,'Aeterna Nox','S'],[85,'Imperator Noctis','SS'],[100,'Rex Deorum','SS'],[120,'Deus Deorum','SSS'],[130,'Erebus Incarnate','SSS'],[140,'Deus Ultimus','SSS'],[150,'The First Principle','SSS'],[160,'The One Beyond Existence','SSS'],[170,'The Absolute','SSS']];
const idx=lv=>{let k=0;for(let i=0;i<T.length;i++)if(lv>=T[i][0])k=i;return k};
window.hunterTitle=lv=>T[idx(lv)][1];
const {addD}=window.__mg||{};
/* sidebar + dashboard show the title */
let shownIdx=null;
const paint=()=>{try{const p=A.data.player,t=T[idx(p.lv)][1],sb=el('sb-rk'),r=el('prof-role');shownIdx=idx(p.lv);
 if(sb)sb.textContent=p.rank+' · '+t;if(r)r.textContent=t.toUpperCase();}catch(e){}};
const _up=window.updateProfile;window.updateProfile=function(){const r=_up.apply(this,arguments);paint();return r};
/* announce a new title when a level-up crosses into it */
const _lu=window.showLU;
if(typeof _lu==='function')window.showLU=function(lv){const r=_lu.apply(this,arguments);try{const k=idx(lv);if(shownIdx!==null&&k>shownIdx)setTimeout(()=>toast('New title unlocked',T[k][1]+' · '+T[k][2]+'-rank','gold'),1100)}catch(e){}return r};
/* Levels page: title in the hero + full title ladder */
const _rl=window.renderLevels;
window.renderLevels=function(){
 const r=_rl.apply(this,arguments);
 try{
  const host=document.getElementById('level-content');if(!host)return r;
  const p=A.data.player,cur=idx(p.lv);
  const w=document.createTreeWalker(host,NodeFilter.SHOW_TEXT);let n;
  while(n=w.nextNode())if(/^\s*[A-Z]{1,3}-RANK HUNTER\s*$/.test(n.nodeValue))n.nodeValue=T[cur][1].toUpperCase();
  host.querySelector('.mg-titles')?.remove();
  const cards=T.map((t,i)=>{const nx=T[i+1],hi=nx?nx[0]-1:'∞',st=i<cur?'done':i===cur?'on':'lock';
   return `<div class="mg-t ${st}" data-rk="${t[2]}"><small>${t[2]}-RANK</small><b>${t[1]}</b><span>Lv ${t[0]}–${hi}</span><i>${st==='done'?'✓ Earned':st==='on'?'▶ Current':'🔒 Locked'}</i></div>`}).join('');
  const anchor=host.querySelector('.mg-eta')||host.querySelector('.ap-hero');
  if(anchor)anchor.insertAdjacentHTML('afterend',`<section class="mg-titles"><div class="mg-th"><b>TITLE LADDER</b><span>${cur+1} of ${T.length} earned · next: ${T[cur+1]?T[cur+1][1]+' at Lv '+T[cur+1][0]:'you stand at the end'}</span></div><div class="mg-tgrid">${cards}</div></section>`);
 }catch(e){console.error('titles',e)}
 return r;
};
/* achievements / special quest renamed to match the new titles */
const ren=()=>{try{const d=A.data;(d.ach||[]).forEach(a=>{if(a.id==='a7')a.name='Phantom Vanguard';if(a.id==='a8')a.name='Wraith Emperor'});(d.quests||[]).forEach(q=>{if(q.id==='q7'&&!q.custom)q.title='Eclipse Warden'})}catch(e){}};
const _b=window.bootUI;window.bootUI=function(){ren();const r=_b.apply(this,arguments);paint();return r};
})();
