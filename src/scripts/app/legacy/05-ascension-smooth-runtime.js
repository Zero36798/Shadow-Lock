
(function(){
  'use strict';
  const REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const originalNav = window.nav;
  if (typeof originalNav === 'function' && !originalNav.__ascensionSmoothWrapped) {
    const wrappedNav = function(pageName) {
      const current = document.querySelector('.page.on')?.id?.replace(/^page-/, '') || '';
      const changed = !!pageName && current !== pageName;
      const content = document.querySelector('#main .content');
      const args = arguments;
      const apply = (scrollBehavior = 'auto') => {
        const result = originalNav.apply(this, args);
        if (changed && content) content.scrollTo({top:0,behavior:scrollBehavior});
        if (changed && pageName) document.documentElement.dataset.activePage = pageName;
        return result;
      };
      if (false) {
        try { return document.startViewTransition(() => { apply('auto'); }); }
        catch (error) { /* Fall back to the CSS page transition on unsupported contexts. */ }
      }
      return apply('auto');
    };
    wrappedNav.__ascensionSmoothWrapped = true;
    wrappedNav.__original = originalNav;
    window.nav = wrappedNav;
  }

  function polishShadowRoot(hostId, kind) {
    const host = document.getElementById(hostId);
    const root = host && host.shadowRoot;
    if (!root || root.querySelector('#ascension-shadow-motion')) return;
    const style = document.createElement('style');
    style.id = 'ascension-shadow-motion';
    if (kind === 'board') {
      style.textContent = `
        :host{display:block;min-width:0}
        button{transition:transform 170ms cubic-bezier(.22,1,.36,1),filter 170ms ease,background-color 180ms ease,border-color 180ms ease,box-shadow 180ms ease}
        button:hover{filter:brightness(1.055)}button:active{transform:scale(.985)}
        .t{transition:transform 200ms cubic-bezier(.22,1,.36,1),border-color 180ms ease,filter 180ms ease,box-shadow 180ms ease}
        @media(hover:hover) and (pointer:fine){.t:hover{transform:translateY(-2px);filter:brightness(1.035)}}
        /* Keep the original difficulty colors and cut-corners, but stop costly infinite card pulses. */
        .t[data-d=normal]{animation:in .45s cubic-bezier(.2,.8,.2,1) backwards!important;animation-delay:calc(var(--i,0)*35ms)!important;box-shadow:5px 5px 0 #f5c40055!important}
        .t[data-d=hard]{animation:in .45s cubic-bezier(.2,.8,.2,1) backwards!important;animation-delay:calc(var(--i,0)*35ms)!important;box-shadow:0 0 18px #e01e1e4d,inset 0 0 20px #5a000066!important}
        .t::before,.t::after{animation:none!important}
        .dr{animation:none!important;opacity:.68}
        :focus-visible{outline:2px solid #fff;outline-offset:3px}
        @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
      `;
    } else {
      style.textContent = `
        :host{display:block;min-width:0}
        button,.btn,.nv,nav button,.filters button,.ic{transition:transform 170ms cubic-bezier(.22,1,.36,1),filter 170ms ease,background-color 180ms ease,border-color 180ms ease,box-shadow 180ms ease}
        button:hover:not(:disabled){filter:brightness(1.06)}button:active:not(:disabled){transform:scale(.985)}
        .card,.tile,.t,.le,.tot,.sum>div,.st{transition:transform 190ms cubic-bezier(.22,1,.36,1),border-color 180ms ease,box-shadow 180ms ease}
        @media(hover:hover) and (pointer:fine){.tile:hover,.st:hover{transform:translateY(-1px);border-color:var(--ba)}}
        :focus-visible{outline:2px solid color-mix(in srgb,var(--blue) 90%,white);outline-offset:3px}
        @media(prefers-reduced-motion:reduce){*,*::before,*::after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
      `;
    }
    root.appendChild(style);
  }

  function initMotion(){
    polishShadowRoot('qb-host','board');
    polishShadowRoot('rpg-host','rpg');
    const content = document.querySelector('#main .content');
    const active = document.querySelector('.page.on')?.id?.replace(/^page-/, '');
    if (active) document.documentElement.dataset.activePage = active;
    if (content) content.addEventListener('click', function(e){
      const navButton = e.target.closest('.ni[data-page]');
      if (navButton && navButton.dataset.page) document.documentElement.dataset.activePage = navButton.dataset.page;
    }, {passive:true});
  }
  document.addEventListener('DOMContentLoaded',initMotion,{once:true});
  if(document.readyState==='interactive'||document.readyState==='complete')requestAnimationFrame(initMotion);
})();
