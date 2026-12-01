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
test('installation and activation retain all assets and unrelated cache',async()=>{const h=harness();await h.init();assert.equal(h.entries.size,20);assert.equal(h.skipped,true);assert.equal(h.active,true);assert.deepEqual(h.deleted,['baby-care-v10rc8-photo-1','baby-care-v10rc9-shell-1']);assert.match(h.cacheName,/rc13/)});
