(function(){
  'use strict';
  let lastFlush=0;
  function flush(){
    // A may be a global lexical binding rather than a window property.
    if(typeof A==='undefined'||!A||typeof A.data==='undefined'||A.data===null)return;
    const now=Date.now();
    if(now-lastFlush<500)return;
    lastFlush=now;
    try{
      const serialized=JSON.stringify(A.data);
      if(typeof serialized!=='string')return;
      if(localStorage.getItem('ss_v3')!==serialized)localStorage.setItem('ss_v3',serialized);
      if(typeof window.__apSaveStatus==='function')window.__apSaveStatus('saved');
    }catch(error){
      console.warn('Final save flush failed:',error);
      if(typeof window.__apSaveStatus==='function')window.__apSaveStatus('error');
    }
  }
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush()});
  window.addEventListener('pagehide',flush);
})();
