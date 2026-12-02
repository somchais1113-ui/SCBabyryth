'use strict';
const BASE="https://bskmwuomldiwdbvxqgzh.supabase.co",KEY="sb_publishable_qhBFuxiiy9Lg-O9Tyz_UJg_9H5FIUBa";
function requestOptions(token,body){return {method:body===undefined?'GET':'POST',cache:'no-store',credentials:'omit',redirect:'error',headers:{apikey:KEY,...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},...(body===undefined?{}:{body:JSON.stringify(body)})}}
async function request(path,token,body){const r=await fetch(BASE+path,requestOptions(token,body));if(!r.ok){const e=new Error('request');e.status=r.status;throw e}return r.status===204?null:r.json()}
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id),form=$('login'),email=$('email'),pass=$('password'),submit=$('submit'),panel=$('account'),status=$('status'),list=$('families');
let token='',expiry=0,timer=0,epoch=0,busy=false;
function message(s){status.textContent=s}
function clear(){epoch++;token='';expiry=0;clearTimeout(timer);busy=false;form.reset();form.hidden=false;panel.hidden=true;list.replaceChildren();$('identity').textContent='';submit.disabled=false}
function expire(){clear();message('เซสชันหมดอายุ กรุณาเข้าสู่ระบบใหม่')}
function text(tag,content){const n=document.createElement(tag);n.textContent=content;return n}
async function logout(){const old=token;clear();message('ออกจากหน้าบัญชีแล้ว');const current=epoch;if(old)try{await request('/auth/v1/logout?scope=local',old,{})}catch(e){if(current===epoch)message('ล้างเซสชันในหน้านี้แล้ว แต่ยังยืนยันการออกจากระบบฝั่งเซิร์ฟเวอร์ไม่ได้')}}
form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;busy=true;submit.disabled=true;const current=++epoch;const credentials={email:email.value.trim(),password:pass.value};pass.value='';message('กำลังตรวจสอบบัญชี…');
try{const data=await request('/auth/v1/token?grant_type=password',null,credentials);if(current!==epoch)return;if(!data?.access_token||!data?.user?.id||!Number.isFinite(data.expires_in)||data.expires_in<=0)throw Error('invalid session');
token=data.access_token;expiry=Date.now()+data.expires_in*1000;timer=setTimeout(expire,Math.min(data.expires_in*1000,2147483647));
const [user,families,members]=await Promise.all([request('/auth/v1/user',token),request('/rest/v1/bc_families?select=id,label',token),request('/rest/v1/bc_family_members?select=family_id,role,display_name&user_id=eq.'+encodeURIComponent(data.user.id),token)]);
if(current!==epoch)return;if(!user||user.id!==data.user.id||!Array.isArray(families)||!Array.isArray(members))throw Error('invalid account');if(Date.now()>=expiry){expire();return}
$('identity').textContent=user.email||'บัญชีที่ยืนยันแล้ว';list.replaceChildren();for(const f of families){const m=members.find(x=>x.family_id===f.id);if(!m)continue;const c=document.createElement('article');c.append(text('strong',f.label),text('p',(m.role==='owner'?'เจ้าของครอบครัว':'ผู้ดูแล')+' · '+m.display_name));list.append(c)}
if(!list.children.length)list.append(text('p','เข้าสู่ระบบแล้ว แต่ยังไม่ได้รับสิทธิ์สมาชิกครอบครัว กรุณาติดต่อผู้ดูแลระบบ'));
form.hidden=true;panel.hidden=false;message('ตรวจสอบบัญชีและสิทธิ์จาก Supabase แล้ว');
}catch(e){if(current!==epoch)return;clear();message(e.status===429?'มีการลองเข้าสู่ระบบบ่อยเกินไป กรุณาลองใหม่ภายหลัง':e.status===400||e.status===401||e.status===403?'เข้าสู่ระบบหรือยืนยันสิทธิ์ไม่สำเร็จ ตรวจสอบบัญชีและรหัสผ่าน':'เชื่อมต่อไม่สำเร็จ กรุณาตรวจสอบอินเทอร์เน็ตและลองใหม่')}
finally{credentials.password='';if(current===epoch){busy=false;submit.disabled=false}}
});
$('logout').addEventListener('click',logout);window.addEventListener('pagehide',clear);window.addEventListener('pageshow',e=>{if(e.persisted)clear()});document.addEventListener('visibilitychange',()=>{if(token&&Date.now()>=expiry)expire()});
}
