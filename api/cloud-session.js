'use strict';
const BASE="https://bskmwuomldiwdbvxqgzh.supabase.co",KEY="sb_publishable_qhBFuxiiy9Lg-O9Tyz_UJg_9H5FIUBa",NAME='__Host-bc_remember',TEMP='__Host-bc_session',DAYS=7*86400,SESSION=12*3600;
function cookie(value,maxAge,name=NAME){return name+'='+value+'; Path=/; HttpOnly; Secure; SameSite=Strict'+(maxAge==null?'':'; Max-Age='+Math.max(0,Math.floor(maxAge)))}
function readCookie(header,now=Date.now()){try{const parts=String(header||'').split(';').map(x=>x.trim());const raw=parts.find(x=>x.startsWith(NAME+'='))||parts.find(x=>x.startsWith(TEMP+'='));if(!raw)return null;const persistent=raw.startsWith(NAME+'=');const [until,t]=raw.slice((persistent?NAME:TEMP).length+1).split('.');const end=Number(until);if(!Number.isSafeInteger(end)||end<=now||end>now+(persistent?DAYS:SESSION)*1000||!/^[A-Za-z0-9_-]{10,512}$/.test(t||''))return null;return {end,t,persistent}}catch{return null}}
async function upstream(path,body,token){const r=await fetch(BASE+path,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});if(!r.ok){const e=new Error('auth');e.status=r.status;throw e}return r.status===204?null:r.json()}
function session(data){if(!data?.access_token||!data?.user?.id||!Number.isFinite(data.expires_in)||data.expires_in<=0||!/^[A-Za-z0-9_-]{10,512}$/.test(data.refresh_token||''))throw Error('invalid response');return {access_token:data.access_token,expires_in:data.expires_in,user:{id:data.user.id}}}
async function handler(req,res){
 res.setHeader('Cache-Control','private, no-store');res.setHeader('Vary','Cookie, Origin');res.setHeader('X-Content-Type-Options','nosniff');
 if(req.method!=='POST'){res.setHeader('Allow','POST');return res.status(405).end()}
 if(!req.headers.host||req.headers.origin!=='https://'+req.headers.host||(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')||!String(req.headers['content-type']||'').startsWith('application/json'))return res.status(403).end();
 let body=req.body;try{if(typeof body==='string')body=JSON.parse(body)}catch{return res.status(400).end()}
 const action=body?.action,stored=readCookie(req.headers.cookie),clear=()=>res.setHeader('Set-Cookie',[cookie('',0),cookie('',0,TEMP)]);
 try{
  if(action==='login'){
   if(typeof body.email!=='string'||body.email.length>254||typeof body.password!=='string'||!body.password||body.password.length>1024||typeof body.remember!=='boolean')return res.status(400).end();
   if(stored){const old=await upstream('/auth/v1/token?grant_type=refresh_token',{refresh_token:stored.t}).catch(e=>{if([400,401,403].includes(e.status))return null;throw e});if(old)await upstream('/auth/v1/logout?scope=local',{},old.access_token);clear()}
   const data=await upstream('/auth/v1/token?grant_type=password',{email:body.email,password:body.password});const out=session(data);
   const end=Date.now()+(body.remember?DAYS:SESSION)*1000;res.setHeader('Set-Cookie',body.remember?[cookie('',0,TEMP),cookie(end+'.'+data.refresh_token,DAYS)]:[cookie('',0),cookie(end+'.'+data.refresh_token,null,TEMP)]);out.session_until=end;if(body.remember)out.remember_until=end;
   return res.status(200).json(out)
  }
  if(action==='restore'){
   if(!stored){clear();return res.status(204).end()}
   const data=await upstream('/auth/v1/token?grant_type=refresh_token',{refresh_token:stored.t});const out=session(data);if(stored.end<=Date.now()){clear();return res.status(204).end()}
   res.setHeader('Set-Cookie',cookie(stored.end+'.'+data.refresh_token,stored.persistent?(stored.end-Date.now())/1000:null,stored.persistent?NAME:TEMP));out.session_until=stored.end;if(stored.persistent)out.remember_until=stored.end;return res.status(200).json(out)
  }
  if(action==='logout'){
   clear();let ok=true;
   if(stored){try{const data=await upstream('/auth/v1/token?grant_type=refresh_token',{refresh_token:stored.t});await upstream('/auth/v1/logout?scope=local',{},data.access_token)}catch(e){if(![400,401,403].includes(e.status))ok=false}}
   if(typeof body.access_token==='string'&&body.access_token.length<8192){try{await upstream('/auth/v1/logout?scope=local',{},body.access_token)}catch(e){if(![400,401,403].includes(e.status))ok=false}}
   return res.status(ok?204:502).end()
  }
  return res.status(400).end()
 }catch(e){if(action==='restore'&&[400,401,403].includes(e.status)){clear();return res.status(401).end()}return res.status([400,401,403,429].includes(e.status)?e.status:502).end()}
}
module.exports=handler;
