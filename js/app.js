// התקנה ועבודה בלי רשת
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready)
  .then(r => setTimeout(() => r.active.postMessage({ cache: performance.getEntriesByType('resource').map(e => e.name) }), 1500)).catch(console.warn);
// מבקשים מהדפדפן לא למחוק את ההתקדמות כשחסר מקום
navigator.storage?.persist?.().catch(() => {});
// גרסה חדשה: טוענים מחדש כשהמשחק ברקע, או מציעים כפתור באמצע משחק. ההתקדמות כבר שמורה
window.GAME_VERSION = '19';
if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
  let fresh = false; const go = () => location.reload();
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (fresh) return; fresh = true; if (document.hidden) return go();
    const b = document.createElement('button'); b.id = 'fresh'; b.textContent = '🔄 יש גרסה חדשה! לעדכן'; b.onclick = go; document.body.append(b);
  });
  const look = () => navigator.serviceWorker.getRegistration().then(r => r && r.update()).catch(() => { });
  document.addEventListener('visibilitychange', () => document.hidden ? fresh && go() : look()); setInterval(look, 600000);
}
