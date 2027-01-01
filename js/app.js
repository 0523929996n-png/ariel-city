// התקנה ועבודה בלי רשת
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready)
  .then(r => setTimeout(() => r.active.postMessage({ cache: performance.getEntriesByType('resource').map(e => e.name) }), 1500)).catch(console.warn);
// מבקשים מהדפדפן לא למחוק את ההתקדמות כשחסר מקום
navigator.storage?.persist?.().catch(() => {});
