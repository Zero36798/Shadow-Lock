/* Applies the saved performance mode before first paint (no flash of heavy effects). */
(function(){try{var m=localStorage.getItem('shadow_perf');if(m==='lite')document.documentElement.classList.add('perf-lite')}catch(e){}})();
