// Replacement for the prototype's root worker. Authenticated responses are never cached.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
// Both the live tab and Web Push can deliver the same update. Only display it once.
const recent = new Set();
async function showUpdate({id, lang}) {
  if (typeof id !== 'string' || !id || recent.has(id)) return;
  recent.add(id);
  if (recent.size > 100) recent.delete(recent.values().next().value);
  try {
    const tag = 'hr-private-update';
    const open = await self.registration.getNotifications({tag});
    if (open.some(note => note.data?.id === id)) return;
    const hebrew = lang !== 'en';
    await self.registration.showNotification(hebrew ? 'עדכון חדש' : 'New update', {
      body: hebrew ? 'פתחו את האתר כדי לצפות בעדכון.' : 'Open the site to view it.',
      lang: hebrew ? 'he' : 'en', dir: hebrew ? 'rtl' : 'ltr',
      tag, renotify: true, data: {id}
    });
  } catch (error) {
    recent.delete(id);
    throw error;
  }
}
self.addEventListener('push', event => {
  if (event.data) event.waitUntil(showUpdate(event.data.json()));
});
self.addEventListener('message', event => {
  if (event.data?.type === 'private-update') event.waitUntil(showUpdate(event.data));
});
self.addEventListener('notificationclick', event => {
  if (event.notification.tag !== 'hr-private-update') return;
  event.notification.close();
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({type:'window', includeUncontrolled:true});
    const game = tabs.find(tab => new URL(tab.url).pathname === '/');
    if (!game) return self.clients.openWindow('/');
    await game.focus();
    game.postMessage({type:'private-refresh'});
  })());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('her-rules')&&!name.startsWith('her-rules-legacy'))await caches.delete(name);await self.clients.claim();})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  if(url.pathname.startsWith('/api')||event.request.method!=='GET'||event.request.mode!=='navigate')return;
  event.respondWith(fetch(event.request,{cache:'no-store'}).catch(()=>new Response('<!doctype html><html lang="he" dir="rtl"><meta charset="UTF-8"><meta name="viewport" content="width=device-width"><title>HER RULES — אין חיבור</title><body style="background:#180d13;color:#efdfc4;font:20px system-ui;padding:2rem"><main><h1 lang="en">HER RULES</h1><p>אין חיבור. התחברו מחדש כדי לבדוק מצב עדכני. ניתוק אינו מאשר משימה.</p><p lang="en" dir="ltr">Offline. Reconnect to check the latest state. Disconnecting never acknowledges a mission.</p><a href="" style="color:inherit">נסו שוב / <span lang="en">Retry</span></a></main></body></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})));
});
