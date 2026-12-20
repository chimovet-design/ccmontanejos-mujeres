// Club Ciclista Montanejos Mujeres: instalación y avisos. No guarda páginas en caché.
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',()=>{});
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(_){d={titulo:'Club Ciclista Montanejos Mujeres',texto:e.data&&e.data.text()}}
  e.waitUntil(self.registration.showNotification(d.titulo||'Club Ciclista Montanejos Mujeres',{body:d.texto||'',icon:'icon-192.png',badge:'icon-192.png',tag:d.tag||undefined,data:{url:d.url||'./'},actions:/^Nueva salida/.test(d.titulo||'')&&/#salida-/.test(d.url||'')?[{action:'voy',title:'🙋 Me apunto'},{action:'coche',title:'🚗 Voy en coche'}]:[]}));
});
self.addEventListener('notificationclick',e=>{
  e.notification.close();let url=new URL(e.notification.data&&e.notification.data.url||'./',self.registration.scope);if(e.action&&/^#salida-/.test(url.hash)){url.searchParams.set('acc',e.action);url.searchParams.set('sid',url.hash.slice(8))}url=url.href;
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(ws=>{for(const w of ws){if('focus' in w){w.navigate(url);return w.focus()}}return clients.openWindow(url)}));
});
