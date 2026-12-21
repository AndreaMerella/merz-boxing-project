// The game as an app: "Install" sits in the menus while you play. Hidden once installed.
'use strict';
(() => {
  let deferred = null;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  function render() {
    document.querySelectorAll('.install-btn').forEach(b => { b.hidden = standalone() || (!deferred && !ios); });
  }
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferred = e; render(); });
  addEventListener('appinstalled', () => { deferred = null; render(); });
  document.addEventListener('click', async e => {
    const b = e.target.closest('.install-btn'); if (!b) return;
    const tip = b.parentElement.querySelector('.install-tip');
    if (deferred) { deferred.prompt(); const r = await deferred.userChoice; deferred = null; render(); if (tip) tip.textContent = r.outcome === 'accepted' ? 'Installed. Find MERZ on your home screen.' : ''; }
    else if (tip) tip.textContent = 'On iPhone or iPad: tap Share, then "Add to Home Screen".';
  });
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('../sw.js').catch(() => {});
})();
