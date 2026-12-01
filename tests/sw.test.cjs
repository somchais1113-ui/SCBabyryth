// Run: node --test tests/sw.test.cjs (Node 20+; optional SW_FILE override).
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=fs.readFileSync(process.env.SW_FILE||path.join(__dirname,'..','sw.js'),'utf8');
function harness({online=false,scope='https://example.test/',empty=false}={}){
  const events={},keys=['baby-care-v10rc8-photo-1','baby-care-v10rc9-shell-1','unrelated-cache'],deleted=[];
  const entries=new Map(),origin=new URL(scope).origin;
  const absolute=x=>new URL(typeof x==='string'?x:x.url,scope).href;
  const cache={addAll:async files=>{for(const f of files)entries.set(absolute(f),{ok:true,kind:'cache',url:absolute(f)})},match:async req=>entries.get(absolute(req))};
  let active=false,skipped=false,cacheName;
  const self={registration:{scope},addEventListener:(name,fn)=>events[name]=fn,skipWaiting:async()=>{skipped=true},clients:{claim:async()=>{active=true}}};
  vm.runInNewContext(source,{URL,self,location:{origin},Response:{error:()=>({ok:false,kind:'error'})},fetch:async req=>{if(!online)throw Error('offline');return {ok:true,kind:'network',url:req.url}},caches:{open:async n=>{cacheName=n;return cache},keys:async()=>[...keys,cacheName].filter(Boolean),delete:async k=>{deleted.push(k);return true}}});
  async function dispatch(name){let task;events[name]({waitUntil:p=>task=p});await task}
  return {init:async()=>{if(!empty)await dispatch('install');await dispatch('activate')},request:async(url,mode='navigate',method='GET')=>{let response;events.fetch({request:{url:absolute(url),method,mode},respondWith:p=>response=p});return response?await response:null},entries,deleted,get active(){return active},get skipped(){return skipped},get cacheName(){return cacheName}};
}
const cases=[
 ['offline root','./','navigate','GET','cache'],
 ['offline index','./index.html','navigate','GET','cache'],
 ['offline root with query','./?v=8','navigate','GET','cache'],
 ['offline index with query','./index.html?source=home','navigate','GET','cache'],
 ['calendar image','./assets/visuals/banner-calendar.webp','no-cors','GET','cache'],
 ['health image','./assets/visuals/banner-health.webp','no-cors','GET','cache'],
 ['book image','./assets/visuals/banner-book.webp','no-cors','GET','cache'],
 ['knowledge engine page','./knowledge-engine.html','navigate','GET','cache'],
 ['knowledge engine script','./src/knowledge-engine.js','no-cors','GET','cache'],
 ['article safe-sleep-icon.webp','./assets/articles/rc16/safe-sleep-icon.webp','no-cors','GET','cache'],
 ['article safe-sleep-cover.webp','./assets/articles/rc16/safe-sleep-cover.webp','no-cors','GET','cache'],
 ['article feeding-icon.webp','./assets/articles/rc16/feeding-icon.webp','no-cors','GET','cache'],
 ['article feeding-cover.webp','./assets/articles/rc16/feeding-cover.webp','no-cors','GET','cache'],
 ['article complementary-icon.webp','./assets/articles/rc16/complementary-icon.webp','no-cors','GET','cache'],
 ['article complementary-cover.webp','./assets/articles/rc16/complementary-cover.webp','no-cors','GET','cache'],
 ['article milestones-icon.webp','./assets/articles/rc16/milestones-icon.webp','no-cors','GET','cache'],
 ['article milestones-cover.webp','./assets/articles/rc16/milestones-cover.webp','no-cors','GET','cache'],
 ['article responsive-icon.webp','./assets/articles/rc16/responsive-icon.webp','no-cors','GET','cache'],
 ['article responsive-cover.webp','./assets/articles/rc16/responsive-cover.webp','no-cors','GET','cache'],
 ['article fever-icon.webp','./assets/articles/rc16/fever-icon.webp','no-cors','GET','cache'],
 ['article fever-cover.webp','./assets/articles/rc16/fever-cover.webp','no-cors','GET','cache'],
 ['article pink-book-icon.webp','./assets/articles/rc16/pink-book-icon.webp','no-cors','GET','cache'],
 ['article pink-book-cover.webp','./assets/articles/rc16/pink-book-cover.webp','no-cors','GET','cache'],
 ['article formula-icon.webp','./assets/articles/rc16/formula-icon.webp','no-cors','GET','cache'],
 ['article formula-cover.webp','./assets/articles/rc16/formula-cover.webp','no-cors','GET','cache'],
 ['article choking-icon.webp','./assets/articles/rc16/choking-icon.webp','no-cors','GET','cache'],
 ['article choking-cover.webp','./assets/articles/rc16/choking-cover.webp','no-cors','GET','cache'],
 ['article crying-icon.webp','./assets/articles/rc16/crying-icon.webp','no-cors','GET','cache'],
 ['article crying-cover.webp','./assets/articles/rc16/crying-cover.webp','no-cors','GET','cache'],
 ['article play-icon.webp','./assets/articles/rc16/play-icon.webp','no-cors','GET','cache'],
 ['article play-cover.webp','./assets/articles/rc16/play-cover.webp','no-cors','GET','cache'],
 ['article screening-icon.webp','./assets/articles/rc16/screening-icon.webp','no-cors','GET','cache'],
 ['article screening-cover.webp','./assets/articles/rc16/screening-cover.webp','no-cors','GET','cache'],
 ['article hunger-icon.webp','./assets/articles/rc16/hunger-icon.webp','no-cors','GET','cache'],
 ['article hunger-cover.webp','./assets/articles/rc16/hunger-cover.webp','no-cors','GET','cache'],
 ['article bottle-icon.webp','./assets/articles/rc16/bottle-icon.webp','no-cors','GET','cache'],
 ['article bottle-cover.webp','./assets/articles/rc16/bottle-cover.webp','no-cors','GET','cache'],
 ['article iron-icon.webp','./assets/articles/rc16/iron-icon.webp','no-cors','GET','cache'],
 ['article iron-cover.webp','./assets/articles/rc16/iron-cover.webp','no-cors','GET','cache'],
 ['article avoid-food-icon.webp','./assets/articles/rc16/avoid-food-icon.webp','no-cors','GET','cache'],
 ['article avoid-food-cover.webp','./assets/articles/rc16/avoid-food-cover.webp','no-cors','GET','cache'],
 ['article solid-ready-icon.webp','./assets/articles/rc16/solid-ready-icon.webp','no-cors','GET','cache'],
 ['article solid-ready-cover.webp','./assets/articles/rc16/solid-ready-cover.webp','no-cors','GET','cache'],
 ['article tummy-icon.webp','./assets/articles/rc16/tummy-icon.webp','no-cors','GET','cache'],
 ['article tummy-cover.webp','./assets/articles/rc16/tummy-cover.webp','no-cors','GET','cache'],
 ['article read-play-icon.webp','./assets/articles/rc16/read-play-icon.webp','no-cors','GET','cache'],
 ['article read-play-cover.webp','./assets/articles/rc16/read-play-cover.webp','no-cors','GET','cache'],
 ['article two-year-icon.webp','./assets/articles/rc16/two-year-icon.webp','no-cors','GET','cache'],
 ['article two-year-cover.webp','./assets/articles/rc16/two-year-cover.webp','no-cors','GET','cache'],
 ['article home-safety-icon.webp','./assets/articles/rc16/home-safety-icon.webp','no-cors','GET','cache'],
 ['article home-safety-cover.webp','./assets/articles/rc16/home-safety-cover.webp','no-cors','GET','cache'],
 ['article urgent-icon.webp','./assets/articles/rc16/urgent-icon.webp','no-cors','GET','cache'],
 ['article urgent-cover.webp','./assets/articles/rc16/urgent-cover.webp','no-cors','GET','cache'],
 ['article postnatal-icon.webp','./assets/articles/rc16/postnatal-icon.webp','no-cors','GET','cache'],
 ['article postnatal-cover.webp','./assets/articles/rc16/postnatal-cover.webp','no-cors','GET','cache'],
 ['article parent-mood-icon.webp','./assets/articles/rc16/parent-mood-icon.webp','no-cors','GET','cache'],
 ['article parent-mood-cover.webp','./assets/articles/rc16/parent-mood-cover.webp','no-cors','GET','cache'],
 ['unknown navigation not intercepted','./missing','navigate','GET',null],
 ['unknown resource not intercepted','./missing.js','no-cors','GET',null],
 ['cross-origin not intercepted','https://other.test/','navigate','GET',null],
 ['POST not intercepted','./','navigate','POST',null],
 ['query on arbitrary resource not intercepted','./assets/visuals/banner-book.webp?v=8','no-cors','GET',null]
];
for(const [name,url,mode,method,kind] of cases)test(name,async()=>{const h=harness();await h.init();assert.equal((await h.request(url,mode,method))?.kind??null,kind)});
test('online navigation remains network-first',async()=>{const h=harness({online:true});await h.init();assert.equal((await h.request('./?v=8')).kind,'network')});
test('subdirectory scope supports query navigation',async()=>{const h=harness({scope:'https://example.test/baby/'});await h.init();assert.equal((await h.request('./index.html?q=1')).kind,'cache')});
test('missing cached shell returns network error, never undefined',async()=>{const h=harness({empty:true});await h.init();assert.equal((await h.request('./?v=8')).kind,'error');assert.equal((await h.request('./')).kind,'error')});
test('installation and activation retain all assets and unrelated cache',async()=>{const h=harness();await h.init();assert.equal(h.entries.size,68);assert.equal(h.skipped,true);assert.equal(h.active,true);assert.deepEqual(h.deleted,['baby-care-v10rc8-photo-1','baby-care-v10rc9-shell-1']);assert.match(h.cacheName,/rc17/)});
