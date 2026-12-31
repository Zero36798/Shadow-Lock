/* Smoothness helpers: pause decorative animations in hidden tabs only. */
(function () {
  'use strict';
  const root = document.documentElement;
  const vis = () => root.classList.toggle('is-hidden', document.hidden);
  document.addEventListener('visibilitychange', vis);
  vis();
})();
