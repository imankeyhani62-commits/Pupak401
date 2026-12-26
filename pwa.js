if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js');
}

const appSplash = document.getElementById('appSplash');
const hideSplash = () => {
  if (!appSplash || appSplash.classList.contains('is-hidden')) return;
  appSplash.classList.add('is-hidden');
  setTimeout(() => appSplash.remove(), 450);
};
if (document.readyState === 'complete') {
  setTimeout(hideSplash, 900);
} else {
  window.addEventListener('load', () => setTimeout(hideSplash, 700), { once: true });
  setTimeout(hideSplash, 2500);
}
