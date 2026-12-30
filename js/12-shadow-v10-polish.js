
/* ===== v10 polish layer ===== */
(function(){
'use strict';
const QBCSS=window.__QBCSS||'';
/* 1. Cards only get a backdrop-filter layer when the user actually set blur > 0 */
const flag=()=>{try{document.documentElement.dataset.cb=(Number(A.data.settings.cardBlur)||0)>0?'1':'0'}catch(e){document.documentElement.dataset.cb='0'}};
['applyAppearance','liveAppearance','bootUI'].forEach(n=>{const o=window[n];if(typeof o==='function')window[n]=function(){const r=o.apply(this,arguments);flag();return r}});
flag();
/* 2. Heavy chart work happens after the page has painted, and is quicker */
try{CD.animation.duration=200}catch(e){}
const RealChart=window.Chart;
if(typeof RealChart==='function'){
 /* charts are built one per animation frame (never six in one frame-freezing task).
    The old per-chart setTimeout delay grew forever (slot never reset) - this queue cannot. */
 const Q=[];let busy=false;
 const pump=()=>{const j=Q.shift();if(!j){busy=false;return}
  if(!j.dead){try{j.real=new RealChart(j.ctx,j.cfg)}catch(e){console.error('chart',e)}}
  requestAnimationFrame(pump)};
 const Deferred=function(ctx,cfg){const self={real:null,dead:false,ctx,cfg,destroy(){this.dead=true;if(this.real){try{this.real.destroy()}catch(e){}this.real=null}},update(){if(this.real)this.real.update()},resize(){if(this.real)this.real.resize()}};
  Q.push(self);if(!busy){busy=true;requestAnimationFrame(pump)}return self};
 window.__chartsPending=()=>Q.length+(busy?1:0);
 Object.setPrototypeOf(Deferred,RealChart);window.Chart=Deferred;
}
const ra=window.renderAnalytics;
if(typeof ra==='function')window.renderAnalytics=function(...a){requestAnimationFrame(()=>requestAnimationFrame(()=>{try{ra.apply(null,a)}catch(e){console.error('analytics',e)}}))};
/* 3. Quest Board adopts the app's design language */
function themeQB(){const h=document.getElementById('qb-host'),r=h&&h.shadowRoot;if(!r||r.getElementById('mg-qb-theme'))return;const s=document.createElement('style');s.id='mg-qb-theme';s.textContent=QBCSS;r.appendChild(s)}
themeQB();document.addEventListener('DOMContentLoaded',themeQB);setTimeout(themeQB,250);
/* 4. Alt+1…9 / Alt+0 jump between sections */
const ORDER=['dashboard','habits','quests','focus','levels','board','achievements','study','settings'];
document.addEventListener('keydown',e=>{
 if(!e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const t=document.activeElement;if(t&&(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable))return;
 const i=e.key==='0'?9:Number(e.key)-1;if(i>=0&&i<ORDER.length){e.preventDefault();nav(ORDER[i])}
});
/* 5. Cumulative XP table is cached instead of recomputed per level cell */
const cumXP=[0];window.levelStartXP=function(l){l=Math.max(1,Math.floor(Number(l)||1));while(cumXP.length<=l)cumXP.push(cumXP[cumXP.length-1]+xpNeed(cumXP.length));return cumXP[l-1]};
})();
