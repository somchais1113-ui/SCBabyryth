const CACHE='baby-care-v10rc15-profile-1';
const ASSETS=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./assets/icons/bag.webp','./assets/icons/book.webp','./assets/icons/calendar.webp','./assets/icons/dashboard.webp','./assets/icons/diaper.webp','./assets/icons/health.webp','./assets/icons/milk.webp','./assets/icons/sleep.webp','./assets/icons/users.webp','./assets/visuals/asian-family.webp','./assets/visuals/banner-calendar.webp','./assets/visuals/banner-health.webp','./assets/visuals/banner-book.webp','./knowledge-engine.html','./src/knowledge-engine.js','./assets/articles/safe-sleep.svg','./assets/articles/feeding.svg','./assets/articles/complementary.svg','./assets/articles/milestones.svg','./assets/articles/responsive.svg','./assets/articles/fever.svg','./assets/articles/pink-book.svg','./assets/articles/formula.svg','./assets/articles/choking.svg','./assets/articles/crying.svg','./assets/articles/play.svg','./assets/articles/screening.svg','./assets/articles/hunger.svg','./assets/articles/bottle.svg','./assets/articles/iron.svg','./assets/articles/avoid-food.svg','./assets/articles/solid-ready.svg','./assets/articles/tummy.svg','./assets/articles/read-play.svg','./assets/articles/two-year.svg','./assets/articles/home-safety.svg','./assets/articles/urgent.svg','./assets/articles/postnatal.svg','./assets/articles/parent-mood.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE&&k.startsWith('baby-care-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.origin!==location.origin)return;
  const scope=self.registration.scope;
  const shell=e.request.mode==='navigate'&&['./','./index.html'].some(a=>new URL(a,scope).pathname===u.pathname);
  const allowed=ASSETS.some(a=>new URL(a,scope).href===u.href);
  if(!allowed&&!shell)return;
  e.respondWith((async()=>{
    try{const r=await fetch(e.request);if(r.ok)return r;throw Error('network response');}
    catch{const c=await caches.open(CACHE);return (await c.match(e.request))||(shell?await c.match('./index.html'):undefined)||Response.error();}
  })());
});
