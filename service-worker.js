// Keeps a copy of Quillwright on the phone, so it opens without signal. Writing is never stored here.
const cacheName = 'quillwright-app';
const files = ['./', 'quillwright-touch.png', 'manifest.webmanifest'];

async function download(file) {
  // Asks whether the file changed. An unchanged one is not downloaded again.
  const response = await fetch(file, { cache: 'no-cache' });
  if (!response.ok) throw new Error('Unavailable: ' + response.status);
  await (await caches.open(cacheName)).put(file, response.clone());
  return response;
}
async function newest(file, latest) {
  const saved = await caches.match(file, { cacheName });
  if (!saved) return latest;
  // A weak connection gets three seconds. A later answer is still kept for the next time.
  const wait = new Promise(resolve => setTimeout(resolve, 3000, saved));
  return Promise.race([latest, wait]).catch(() => saved);
}
self.addEventListener('install', event => {
  self.skipWaiting();
  event.waitUntil(Promise.all(files.map(download)));
});
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => {
  // Matched without the query, so a Microsoft sign-in code is never sent to the site.
  const address = event.request.url.split(/[?#]/)[0];
  const file = files.find(name => new URL(name, self.registration.scope).href === address);
  if (event.request.method !== 'GET' || !file) return;
  const latest = download(file);
  event.waitUntil(latest.catch(() => {}));
  event.respondWith(newest(file, latest));
});
