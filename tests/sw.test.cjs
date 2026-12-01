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
 ['article safe-sleep.svg','./assets/articles/safe-sleep.svg','no-cors','GET','cache'],
 ['article feeding.svg','./assets/articles/feeding.svg','no-cors','GET','cache'],
 ['article complementary.svg','./assets/articles/complementary.svg','no-cors','GET','cache'],
 ['article milestones.svg','./assets/articles/milestones.svg','no-cors','GET','cache'],
 ['article responsive.svg','./assets/articles/responsive.svg','no-cors','GET','cache'],
 ['article fever.svg','./assets/articles/fever.svg','no-cors','GET','cache'],
 ['article pink-book.svg','./assets/articles/pink-book.svg','no-cors','GET','cache'],
 ['article formula.svg','./assets/articles/formula.svg','no-cors','GET','cache'],
 ['article choking.svg','./assets/articles/choking.svg','no-cors','GET','cache'],
 ['article crying.svg','./assets/articles/crying.svg','no-cors','GET','cache'],
 ['article play.svg','./assets/articles/play.svg','no-cors','GET','cache'],
 ['article screening.svg','./assets/articles/screening.svg','no-cors','GET','cache'],
 ['article hunger.svg','./assets/articles/hunger.svg','no-cors','GET','cache'],
 ['article bottle.svg','./assets/articles/bottle.svg','no-cors','GET','cache'],
 ['article iron.svg','./assets/articles/iron.svg','no-cors','GET','cache'],
 ['article avoid-food.svg','./assets/articles/avoid-food.svg','no-cors','GET','cache'],
 ['article solid-ready.svg','./assets/articles/solid-ready.svg','no-cors','GET','cache'],
 ['article tummy.svg','./assets/articles/tummy.svg','no-cors','GET','cache'],
 ['article read-play.svg','./assets/articles/read-play.svg','no-cors','GET','cache'],
 ['article two-year.svg','./assets/articles/two-year.svg','no-cors','GET','cache'],
 ['article home-safety.svg','./assets/articles/home-safety.svg','no-cors','GET','cache'],
 ['article urgent.svg','./assets/articles/urgent.svg','no-cors','GET','cache'],
 ['article postnatal.svg','./assets/articles/postnatal.svg','no-cors','GET','cache'],
 ['article parent-mood.svg','./assets/articles/parent-mood.svg','no-cors','GET','cache'],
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
test('installation and activation retain all assets and unrelated cache',async()=>{const h=harness();await h.init();assert.equal(h.entries.size,44);assert.equal(h.skipped,true);assert.equal(h.active,true);assert.deepEqual(h.deleted,['baby-care-v10rc8-photo-1','baby-care-v10rc9-shell-1']);assert.match(h.cacheName,/rc15/)});
