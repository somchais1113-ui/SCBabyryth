'use strict';
const E=require('../src/ultrasound-engine.js');
const MAX=1200000, B64MAX=4*Math.ceil(MAX/3), UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Only a freshly re-encoded JPEG; reject EXIF, XMP, comments and excessive dimensions.
function jpegOK(b){
 if(b.length<20||b.length>MAX||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217)return false;
 let p=2,frame=false,components=0,jfif=false;
 while(p<b.length-2){
  if(b[p++]!==255)return false;while(p<b.length&&b[p]===255)p++;const m=b[p++];
  if(p+2>b.length)return false;const n=b.readUInt16BE(p);if(n<2||p+n>b.length-2)return false;
  if(m===218){
   // Canvas emits a single baseline scan. Reject extra scans, metadata and trailing payloads.
   if(!frame||n!==6+2*components||b[p+2]!==components||b[p+n-3]!==0||b[p+n-2]!==63||b[p+n-1]!==0)return false;
   p+=n;const start=p;
   while(p<b.length){if(b[p++]!==255)continue;while(p<b.length&&b[p]===255)p++;const marker=b[p++];if(marker===0||marker>=208&&marker<=215)continue;if(marker===217)return p===b.length&&p-start>2;return false}return false;
  }
  if(m===224){if(jfif||n!==16||b.subarray(p+2,p+7).toString('ascii')!=='JFIF\0'||b[p+14]!==0||b[p+15]!==0)return false;jfif=true;}
  else if(m===192){if(frame||n<8||b[p+2]!==8)return false;const h=b.readUInt16BE(p+3),w=b.readUInt16BE(p+5);components=b[p+7];if(![1,3].includes(components)||n!==8+3*components||w<32||h<32||w>2000||h>2000||w*h>4000000)return false;frame=true;}
  else if(![196,219,221].includes(m))return false;
  p+=n;
 }return false;
}
function decode(v){if(typeof v!=='string'||!v.length||v.length>B64MAX||v.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(v))return null;const b=Buffer.from(v,'base64');return b.toString('base64')===v&&jpegOK(b)?b:null}
function createHandler({env=process.env,fetcher=global.fetch,parse=E.parse}={}){
 return async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Vary','Origin, Authorization');
  const fail=(status,code)=>res.status(status).json({error:code});
  if(req.method!=='POST'){res.setHeader('Allow','POST');return fail(405,'method')}
  const h=req.headers||{};
  if(!h.host||h.origin!=='https://'+h.host||(h['sec-fetch-site']&&h['sec-fetch-site']!=='same-origin')||!/^application\/json(?:\s*;|$)/i.test(h['content-type']||''))return fail(403,'origin');
  const auth=h.authorization;if(typeof auth!=='string'||auth.length>8192||!/^Bearer [A-Za-z0-9._-]+$/.test(auth))return fail(401,'auth');
  const base=env.RC32_SUPABASE_URL,key=env.RC32_SUPABASE_PUBLISHABLE_KEY,vision=env.RC32_VISION_API_KEY;
  if(env.RC32_OCR_ENABLED!=='1'||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(base||'')||!key||!vision)return fail(503,'disabled');
  let b=req.body;try{if(typeof b==='string'){if(b.length>B64MAX+128)return fail(413,'size');b=JSON.parse(b)}}catch{return fail(400,'body')}
  if(!b||typeof b!=='object'||Array.isArray(b)||Object.keys(b).sort().join(',')!=='consent,image'||b.consent!==true)return fail(400,'consent');
  if(typeof b.image==='string'&&b.image.length>B64MAX)return fail(413,'size');const image=decode(b.image);if(!image)return fail(400,'image');
  const sup=(path,body)=>fetcher(base+path,{method:body===undefined?'GET':'POST',headers:{apikey:key,Authorization:auth,...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(8000)});
  try{
   const u=await sup('/auth/v1/user');if(!u.ok)return fail(u.status===401||u.status===403?401:503,'auth');const user=await u.json();if(!UUID.test(user?.id||'')||!user.email_confirmed_at)return fail(403,'membership');
   const r=await sup('/rest/v1/bc_family_members?select=family_id,user_id,role&user_id=eq.'+encodeURIComponent(user.id));if(!r.ok)return fail(503,'membership');const members=await r.json();if(!Array.isArray(members)||members.length!==1||members[0].user_id!==user.id||!UUID.test(members[0].family_id)||!['owner','caregiver'].includes(members[0].role))return fail(403,'membership');
   const q=await sup('/rest/v1/rpc/bc322_ocr_reserve',{fid:members[0].family_id});if(!q.ok)return fail(503,'quota_unavailable');if(await q.json()!==true)return fail(429,'quota');
   const g=await fetcher('https://vision.googleapis.com/v1/images:annotate',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':vision},body:JSON.stringify({requests:[{image:{content:b.image},features:[{type:'DOCUMENT_TEXT_DETECTION'}],imageContext:{languageHints:['th','en']}}]}),redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)});
   if(!g.ok)return fail(g.status===429?429:502,'vision');const result=await g.json(),a=result?.responses?.[0];if(!a||a.error)return fail(502,'vision');const raw=a.fullTextAnnotation?.text??'';if(typeof raw!=='string'||raw.length>24000)return fail(422,'text_limit');const p=parse(raw);
   // Return only allowlisted candidate fields and conflict keys, never source text or upstream errors.
   const values=Object.fromEntries(Object.entries(p.values).filter(([k])=>E.keys.includes(k)));const conflicts=p.conflicts.filter(k=>['ga','edd','exam_date','sex'].includes(k)||Object.hasOwn(E.specs,k));
   return res.status(200).json({values,conflicts});
  }catch{return fail(503,'unavailable')}
 };
}
module.exports=createHandler();module.exports.createHandler=createHandler;module.exports.jpegOK=jpegOK;
