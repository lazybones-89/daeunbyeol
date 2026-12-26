// Bump the version for new content. Limit cache access to this Pages subdirectory.
const prefix = 'daeunbyeol:' + self.registration.scope + ':';
const version = prefix + 'v0.17-r1';
const files = [
  'js/circle.js', 'js/circle-svg.js', 'js/cylinder.js', 'js/cylinder-svg.js',
  'data/math/lessons/m6-2-05-a.json', 'data/math/challenges-62-05-a.json',
  'data/math/lessons/m6-2-05-b.json', 'data/math/challenges-62-05-b.json',
  'data/math/lessons/m6-2-05-c.json', 'data/math/challenges-62-05-c.json',
  'data/math/lessons/m6-2-06-a.json', 'data/math/challenges-62-06-a.json',
  'data/math/lessons/m6-2-06-b.json', 'data/math/challenges-62-06-b.json',
  'data/math/lessons/m6-2-06-c.json', 'data/math/challenges-62-06-c.json',
  'js/fracdiv.js', 'js/fracdiv-svg.js',
  'js/decdiv2.js', 'js/decdiv2-svg.js',
  'js/space.js', 'js/space-svg.js', 'js/prop.js', 'js/prop-svg.js',
  'data/math/lessons/m6-2-01-a.json', 'data/math/challenges-62-01-a.json',
  'data/math/lessons/m6-2-01-b.json', 'data/math/challenges-62-01-b.json',
  'data/math/lessons/m6-2-01-c.json', 'data/math/challenges-62-01-c.json',
  'data/math/lessons/m6-2-03-a.json', 'data/math/challenges-62-03-a.json',
  'data/math/lessons/m6-2-03-b.json', 'data/math/challenges-62-03-b.json',
  'data/math/lessons/m6-2-03-c.json', 'data/math/challenges-62-03-c.json',
  'data/math/lessons/m6-2-02-a.json', 'data/math/challenges-62-02-a.json',
  'data/math/lessons/m6-2-02-b.json', 'data/math/challenges-62-02-b.json',
  'data/math/lessons/m6-2-02-c.json', 'data/math/challenges-62-02-c.json',
  'data/math/lessons/m6-2-04-a.json', 'data/math/challenges-62-04-a.json',
  'data/math/lessons/m6-2-04-b.json', 'data/math/challenges-62-04-b.json',
  'data/math/lessons/m6-2-04-c.json', 'data/math/challenges-62-04-c.json',
  'js/volume.js', 'js/volume-svg.js',
  'data/math/lessons/m6-1-06-a.json', 'data/math/challenges-06-a.json',
  'data/math/lessons/m6-1-06-b.json', 'data/math/challenges-06-b.json',
  'data/math/lessons/m6-1-06-c.json', 'data/math/challenges-06-c.json',
  'js/graph.js', 'js/graph-svg.js',
  'data/math/lessons/m6-1-05-a.json', 'data/math/challenges-05-a.json',
  'data/math/lessons/m6-1-05-b.json', 'data/math/challenges-05-b.json',
  'data/math/lessons/m6-1-05-c.json', 'data/math/challenges-05-c.json',
  'js/ratio.js', 'js/ratio-svg.js',
  'data/math/lessons/m6-1-04-a.json', 'data/math/challenges-04-a.json',
  'data/math/lessons/m6-1-04-b.json', 'data/math/challenges-04-b.json',
  'data/math/lessons/m6-1-04-c.json', 'data/math/challenges-04-c.json',
  'js/decimal.js', 'js/decimal-svg.js',
  'data/math/lessons/m6-1-03-a.json', 'data/math/challenges-03-a.json',
  'data/math/lessons/m6-1-03-b.json', 'data/math/challenges-03-b.json',
  'data/math/lessons/m6-1-03-c.json', 'data/math/challenges-03-c.json',
  'js/pyramid.js', 'js/pyramid-svg.js', 'data/math/lessons/m6-1-02-c.json', 'data/math/challenges-02-c.json',
  'js/net.js', 'js/net-svg.js', 'data/math/lessons/m6-1-02-b.json', 'data/math/challenges-02-b.json',
  'js/prism.js', 'js/prism-svg.js', 'data/math/lessons/m6-1-02-a.json', 'data/math/challenges-02-a.json',
  'css/tutor.css', 'js/tutor.js', 'js/tutor-intent.js', 'js/tutor-safety.js',
  'data/math/tutor/steps.json', 'data/math/tutor/cards.json',
  'index.html', 'config.js', 'css/style.css', 'css/lesson.css', 'css/dad.css',
  'js/wishes.js', 'js/rewards.js', 'js/dad-rewards.js', 'data/wishes.json', 'data/math/challenges.json',
  'js/app.js', 'js/data.js', 'js/dad.js', 'js/explanations.js', 'js/fraction.js', 'js/generators.js', 'js/illustrations.js',
  'js/josa.js', 'js/keypad.js', 'js/lesson.js', 'js/pages.js', 'js/recovery.js', 'js/review.js', 'js/store.js', 'js/study.js', 'js/sync.js', 'js/ui.js',
  'data/subjects.json', 'data/math/units.json', 'data/math/lessons/m6-1-01-b.json',
  'data/math/lessons/m6-1-01-a.json', 'data/math/challenges-a.json',
  'data/math/lessons/m6-1-01-c.json', 'data/math/challenges-c.json',
  'assets/m6-1-01-c-c1.svg','assets/m6-1-01-c-c2.svg','assets/m6-1-01-c-c3.svg','assets/m6-1-01-c-c4.svg',
  'assets/m6-1-01-a-c1.svg','assets/m6-1-01-a-c2.svg','assets/m6-1-01-a-c3.svg','assets/m6-1-01-a-c4.svg',
  'assets/star_default.svg','assets/star_hint.svg','assets/star_cheer.svg','assets/star_celebrate.svg',
  'assets/full.svg','assets/empty.svg','assets/shine.svg','assets/book.svg','assets/sky.svg'
];
const known = new Set(files.map(path => new URL(path, self.registration.scope).href));
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(version);
  await cache.addAll([...known].map(url => new Request(url, {cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith(prefix) && k!==version) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  url.search = '';
  url.hash = '';
  if (url.href === self.registration.scope) url.pathname += 'index.html';
  if (!known.has(url.href)) return; // Never intercept Supabase, Auth or unrelated requests.
  event.respondWith((async () => {
    const cache = await caches.open(version);
    if (url.pathname.endsWith('/config.js')) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      try {
        const fresh = await fetch(url, {cache:'no-cache',signal:controller.signal});
        if (fresh.ok) {
          await cache.put(url.href, fresh.clone());
          return fresh;
        }
      } catch { /* Offline startup uses the last public configuration. */ }
      finally { clearTimeout(timer); }
    }
    return (await cache.match(url.href)) || fetch(event.request);
  })());
});
