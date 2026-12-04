'use strict';
// Opt-in integration test. Disposable staging families ONLY; never run against production.
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PROD='bskmwuomldiwdbvxqgzh.supabase.co';
function config(env){
 const url=new URL(env.RC323_STAGING_URL||'https://invalid.invalid');
 if(env.RC323_DISPOSABLE_STAGING!=='YES'||url.protocol!=='https:'||!/^([a-z0-9]+)\.supabase\.co$/.test(url.hostname)||url.hostname===PROD||url.origin!==env.RC323_STAGING_URL||!env.RC323_STAGING_PROJECT||url.hostname!==env.RC323_STAGING_PROJECT+'.supabase.co')throw Error('Staging guard: explicit disposable staging project required; production forbidden');
 const key=env.RC323_PUBLISHABLE_KEY;if(!key?.startsWith('sb_publishable_'))throw Error('Publishable key required');
 const tokens=['OWNER','CAREGIVER','OUTSIDER'].map(k=>env['RC323_'+k+'_TOKEN']);if(tokens.some(t=>!t||!/^[-\w]+\.[-\w]+\.[-\w]+$/.test(t))||new Set(tokens).size!==3)throw Error('Three distinct staging user access tokens required');
 return {base:url.origin,key,tokens};
}
async function run(c,{fetcher=fetch,log=console.log,quota=false}={}){
 const [owner,caregiver,outsider]=c.tokens;let passed=0;const done=t=>{passed++;log('PASS '+t)};
 async function call(path,token,method='GET',body){const r=await fetcher(c.base+path,{method,headers:{apikey:c.key,...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000)});let data=null;try{data=await r.json()}catch{}return {status:r.status,ok:r.ok,data}}
 async function identity(t){const u=await call('/auth/v1/user',t);assert.ok(u.ok&&UUID.test(u.data?.id)&&u.data?.email_confirmed_at,'verified identity');const m=await call('/rest/v1/bc_family_members?select=family_id,user_id,role&user_id=eq.'+u.data.id,t);assert.ok(m.ok&&Array.isArray(m.data)&&m.data.length===1&&m.data[0].user_id===u.data.id&&UUID.test(m.data[0].family_id),'one membership');return {id:u.data.id,fid:m.data[0].family_id,role:m.data[0].role}}
 const [a,b,z]=await Promise.all(c.tokens.map(identity));assert.equal(a.role,'owner');assert.equal(b.role,'caregiver');assert.equal(a.fid,b.fid);assert.notEqual(a.fid,z.fid);assert.equal(new Set([a.id,b.id,z.id]).size,3);done('fixture identity and family boundaries');
 const rid=crypto.randomUUID(),rid2=crypto.randomUUID(),path='/rest/v1/bc32_ultrasound',read=(t,id=rid)=>call(path+'?select=id,created_by,family_id,efw_g,source&id=eq.'+id,t),rpc=(t,p)=>call('/rest/v1/rpc/bc32_create',t,'POST',p),remove=(t,fid,id)=>call('/rest/v1/rpc/bc32_remove',t,'POST',{fid,rid:id});
 const payload={fid:a.fid,rid,exam_date:'2026-01-01',ga_days:140,edd:null,sex:null,efw_g:420,fhr_bpm:null,bpd_mm:null,hc_mm:null,ac_mm:null,fl_mm:null,source:'vision_ocr_review',reviewed:true};
 const reject=r=>assert.ok([400,401,403,404,409,422].includes(r.status),'expected rejection');
 try{
  const anon=await read(null);assert.ok([401,403,404].includes(anon.status)||(anon.ok&&Array.isArray(anon.data)&&anon.data.length===0),'anon read denied');done('anonymous read denied');
  reject(await rpc(null,payload));done('anonymous RPC denied');
  reject(await rpc(outsider,payload));done('cross-family create denied');
  reject(await rpc(owner,{...payload,reviewed:false}));done('review attestation required');
  reject(await rpc(owner,{...payload,efw_g:420.1234}));done('excess precision rejected');
  reject(await call(path,owner,'POST',{id:rid2,family_id:a.fid,exam_date:'2026-01-01',efw_g:420,source:'manual_review'}));done('direct valid insert denied');
  const created=await rpc(owner,payload);assert.ok(created.ok&&created.data===rid,'owner create');done('owner creates confirmed numeric record');
  const retry=await rpc(owner,payload);assert.ok(retry.ok&&retry.data===rid,'idempotent retry');const ar=await read(owner);assert.ok(ar.ok&&ar.data.length===1&&ar.data[0].created_by===a.id&&Number(ar.data[0].efw_g)===420&&ar.data[0].source==='vision_ocr_review');done('retry creates exactly one record');
  reject(await rpc(owner,{...payload,efw_g:421}));done('changed payload with same mutation ID rejected');
  const br=await read(caregiver);assert.ok(br.ok&&br.data.length===1&&br.data[0].id===rid);done('caregiver reads same-family record');
  const anonAfter=await read(null);assert.ok([401,403,404].includes(anonAfter.status)||(anonAfter.ok&&Array.isArray(anonAfter.data)&&anonAfter.data.length===0));done('anonymous cannot read existing record');
  const zr=await read(outsider);assert.ok(zr.ok&&Array.isArray(zr.data)&&zr.data.length===0);done('outsider cannot read record');
  const update=await call(path+'?id=eq.'+rid,owner,'PATCH',{efw_g:999});reject(update);done('direct update denied');
  const forged=await call(path,owner,'POST',{id:rid2,family_id:a.fid,created_by:b.id,exam_date:'2026-01-01',efw_g:420,source:'manual_review'});reject(forged);done('created_by spoof denied');
  reject(await rpc(owner,{...payload,rid:rid2,efw_g:-1}));done('negative measurement rejected');
  reject(await rpc(owner,{...payload,rid:rid2,efw_g:null}));done('empty measurement record rejected');
  reject(await rpc(owner,{...payload,rid:rid2,exam_date:'2099-01-01'}));done('future exam rejected');
  reject(await rpc(owner,{...payload,rid:rid2,source:'untrusted'}));done('unknown source rejected');
  reject(await call(path+'?id=eq.'+rid,owner,'DELETE'));done('direct delete denied');
  const delOther=await remove(caregiver,a.fid,rid);assert.ok(delOther.ok&&delOther.data===false);done('caregiver cannot delete owner record');
  reject(await remove(outsider,a.fid,rid));done('cross-family delete denied');
  const del=await remove(owner,a.fid,rid);assert.ok(del.ok&&del.data===true);const after=await read(owner);assert.ok(after.ok&&after.data.length===0);done('creator can delete record');
  if(quota){
   const reserve=(t,fid)=>call('/rest/v1/rpc/bc322_ocr_reserve',t,'POST',{fid});reject(await reserve(outsider,a.fid));done('outsider cannot reserve family quota');reject(await reserve(null,a.fid));done('anonymous cannot reserve quota');
   // Require fresh disposable family, run away from minute boundary. Consumes 4 slots.
   const now=Date.now();if(now%60000>35000)throw Error('Quota QA: rerun near start of UTC minute');
   const r=await Promise.all(Array.from({length:8},(_,i)=>reserve(i%2?owner:caregiver,a.fid)));assert.ok(Math.floor(now/60000)===Math.floor(Date.now()/60000),'quota test crossed minute boundary; inconclusive');assert.ok(r.every(x=>x.ok&&typeof x.data==='boolean'));assert.equal(r.filter(x=>x.data===true).length,4,'fresh family must accept exactly four concurrent reservations');done('atomic concurrent family quota, shared by caregivers');
  }
 }finally{for(const id of [rid,rid2]){try{await remove(owner,a.fid,id)}catch{}}}
 return passed;
}
module.exports={config,run};
if(require.main===module){if(!process.argv.includes('--execute')){console.log('DRY RUN ONLY: supply staging configuration and --execute; optional --quota consumes slots in disposable family. No network calls.');}else Promise.resolve().then(()=>run(config(process.env),{quota:process.argv.includes('--quota')})).then(n=>console.log(n+' staging integration checks passed')).catch(()=>{console.error('Staging QA failed or inconclusive. No credentials or response bodies logged. Review fixture configuration, permissions and server logs in staging.');process.exitCode=1})}
