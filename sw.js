self.addEventListener('push', function (e) {
  var d = {}; try { d = e.data ? e.data.json() : {}; } catch (x) {}
  e.waitUntil(self.registration.showNotification(d.title || 'طلب إضافة جديد', { body: d.body || 'هنالك عميل', tag: 'smsm-pend', icon: d.icon, data: { url: d.url || './admin/' } }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var u = new URL((e.notification.data && e.notification.data.url) || './admin/', self.registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) { for (var i = 0; i < l.length; i++) if (l[i].url === u && 'focus' in l[i]) return l[i].focus(); return clients.openWindow(u); }));
});
