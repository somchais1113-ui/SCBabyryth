'use strict';
/* Knowledge Engine v1: private local retrieval, not a clinical answering model. */
const KE=(()=>{
 const MAX_BYTES=4*1024*1024, KEY='baby-care-kb-v1-private';
 const safeString=(x,max)=>typeof x==='string'&&x.length>0&&x.length<=max;
 function validate(raw){
  if(!raw||raw.schema!=='baby-care-kb-v1'||!Array.isArray(raw.modules)||!Array.isArray(raw.pages)||!Array.isArray(raw.faqs)||raw.modules.length<1||raw.modules.length>20||raw.pages.length<1||raw.pages.length>1000||raw.faqs.length>2000)throw Error('รูปแบบคลังความรู้ไม่ถูกต้อง');
  const ids=new Set(),pids=new Set(),fids=new Set(),mods=new Map();
  const modules=raw.modules.map(m=>{
   if(!m||!/^M(?:0[1-9]|1[0-9]|20)$/.test(m.id)||ids.has(m.id)||!safeString(m.title,300)||!safeString(m.filename,500)||!safeString(m.age_scope,300)||!Number.isInteger(m.page_count)||m.page_count<1||m.page_count>1000)throw Error('ข้อมูล Module ไม่ถูกต้อง');
   ids.add(m.id);const out={id:m.id,title:m.title,filename:m.filename,age_scope:m.age_scope,page_count:m.page_count};mods.set(m.id,out);return out
  });
  const pages=raw.pages.map(p=>{
   if(!p||!ids.has(p.module)||!Number.isInteger(p.page)||p.page<1||p.page>mods.get(p.module).page_count||p.id!==p.module+'-P'+String(p.page).padStart(3,'0')||pids.has(p.id)||!safeString(p.text,70000))throw Error('ข้อมูลหน้าหรือเลขหน้าไม่ถูกต้อง');
   pids.add(p.id);return {id:p.id,module:p.module,page:p.page,text:p.text}
  });
  for(const m of modules)if(pages.filter(p=>p.module===m.id).length!==m.page_count)throw Error('จำนวนหน้าของ Module ไม่ครบ');
  const faqs=raw.faqs.map(f=>{
   if(!f||!ids.has(f.module)||!safeString(f.id,40)||!f.id.startsWith(f.module+'-Q')||fids.has(f.id)||!safeString(f.question,3000)||!safeString(f.source_answer,30000)||!Number.isInteger(f.page_start)||!Number.isInteger(f.page_end)||f.page_start<1||f.page_end<f.page_start||f.page_end>mods.get(f.module).page_count||!Array.isArray(f.source_ids)||f.source_ids.length!==f.page_end-f.page_start+1||!f.source_ids.every((s,i)=>s===f.module+'-P'+String(f.page_start+i).padStart(3,'0')&&pids.has(s)))throw Error('FAQ หรือแหล่งอ้างอิงไม่ถูกต้อง');
   fids.add(f.id);return {id:f.id,module:f.module,question:f.question,source_answer:f.source_answer,page_start:f.page_start,page_end:f.page_end,source_ids:f.source_ids.slice()}
  });
  return {schema:'baby-care-kb-v1',review_status:'pending_clinical_review',modules,pages,faqs}
 }
 const norm=x=>String(x).normalize('NFC').toLocaleLowerCase('th').replace(/[\u200b\u00ad]/g,'').replace(/\s+/g,' ').trim();
 const stop=new Set(['ลูก','เด็ก','ครับ','ค่ะ','คะ','ไหม','หรือ','อะไร','อย่างไร','ทำไม','ยังไง','ควร','ต้อง','ได้','เป็น','มี','ของ','และ','ใน','ที่','ให้','จะ','ไม่','เรา','เมื่อ','อยาก','รู้','the','and','a','is','how','what','my']);
 function terms(q){
  let a=[];
  if(typeof Intl!=='undefined'&&Intl.Segmenter){a=Array.from(new Intl.Segmenter('th',{granularity:'word'}).segment(q)).filter(x=>x.isWordLike).map(x=>x.segment)}
  else a=q.split(/[^\p{L}\p{M}\p{N}]+/u);
  return [...new Set(a.map(norm).filter(x=>x.length>=2&&!stop.has(x)))].slice(0,25)
 }
 function makeIndex(data){
  const mods=new Map(data.modules.map(m=>[m.id,m]));
  return [...data.faqs.map(f=>({kind:'faq',id:f.id,module:f.module,title:f.question,body:f.source_answer,source:'หน้า '+f.page_start+(f.page_start!==f.page_end?'–'+f.page_end:''),refs:f.source_ids})),...data.pages.map(p=>({kind:'page',id:p.id,module:p.module,title:'เอกสารหน้า '+p.page,body:p.text,source:'หน้า '+p.page,refs:[p.id]}))].map(r=>({...r,moduleTitle:mods.get(r.module).title,filename:mods.get(r.module).filename,nTitle:norm(r.kind==='faq'?r.title:''),nBody:norm(r.body),nMod:norm(mods.get(r.module).title)}))
 }
 function search(index,query,module='all',mode='all',limit=12){
  const q=norm(query).slice(0,300),ts=terms(q);
  if(q.length<2||!ts.length)return [];
  const found=[];
  for(const r of index){
   if(module!=='all'&&r.module!==module||mode!=='all'&&r.kind!==mode)continue;
   let matched=0,score=0;
   for(const x of ts){const title=r.nTitle.includes(x),body=r.nBody.includes(x),domain=r.nMod.includes(x);if(title||body||domain){matched++;score+=title?5:body?2:1}}
   if(!matched||matched/ts.length<.4)continue;
   score+=r.nTitle.includes(q)?18:r.nBody.includes(q)?10:0;
   score+=matched/ts.length*5+(r.kind==='faq'?0.5:0);
   found.push({r,score})
  }
  return found.sort((a,b)=>b.score-a.score||a.r.id.localeCompare(b.r.id)).slice(0,limit).map(x=>x.r)
 }
 return {MAX_BYTES,KEY,validate,makeIndex,search}
})();
if(typeof module!=='undefined'&&module.exports)module.exports=KE;
if(typeof document!=='undefined'){(async()=>{const account=await bcGateway.open();if(!account)return;const scopedKey='bc20:'+account.familyId+':'+account.id+':'+KE.KEY;
 const $=id=>document.getElementById(id),file=$('kb-import'),query=$('kb-query'),mod=$('kb-module'),mode=$('kb-mode'),result=$('kb-results'),status=$('kb-status');
 let data=null,index=[];
 function el(tag,text,cls){const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n}
 function update(text){status.textContent=text}
 function install(d){data=d;index=KE.makeIndex(d);mod.replaceChildren(new Option('ทุก Module','all'));for(const m of d.modules)mod.add(new Option(m.id+' — '+m.title,m.id));$('kb-module-count').textContent=d.modules.length;$('kb-page-count').textContent=d.pages.length;$('kb-faq-count').textContent=d.faqs.length;$('kb-search-btn').disabled=false;$('kb-clear').disabled=false;result.replaceChildren(el('p','คลังพร้อมค้นหา พิมพ์คำถามหรือคำสำคัญด้านบน','empty'))}
 function reset(){data=null;index=[];mod.replaceChildren(new Option('ทุก Module','all'));['kb-module-count','kb-page-count','kb-faq-count'].forEach(id=>$(id).textContent='0');$('kb-search-btn').disabled=true;$('kb-clear').disabled=true;query.value='';result.replaceChildren(el('p','นำเข้า knowledge-base.json เพื่อเริ่มค้นคืนเอกสาร','empty'))}
 function renderResults(){if(!data)return;const q=query.value.trim();if(q.length<2){result.replaceChildren(el('p','กรุณาพิมพ์คำถามหรือคำสำคัญอย่างน้อย 2 ตัวอักษร','empty'));return}
  const rows=KE.search(index,q,mod.value,mode.value);result.replaceChildren(el('p',rows.length?'ผลค้นคืน '+rows.length+' รายการ · แหล่งข้อมูลยังไม่ผ่านการทบทวนทางคลินิก':'ไม่พบข้อความที่เกี่ยวข้องเพียงพอ กรุณาลองคำสำคัญอื่น หรือสอบถามบุคลากรทางการแพทย์','result-note'));
  for(const r of rows){const card=el('article',undefined,'result-card');card.append(el('div',r.module+' · '+r.source+' · '+(r.kind==='faq'?'FAQ ต้นฉบับ':'ข้อความจาก PDF'),'source'),el('h2',r.title),el('p',r.moduleTitle,'muted'));
   const detail=el('details');detail.append(el('summary','อ่านข้อความต้นฉบับ (ยังไม่ผ่านการตรวจทาน)'),el('pre',r.body,'evidence'),el('p','ไฟล์: '+r.filename+' | '+r.source+' | '+r.refs.join(', '),'source-file'));card.append(detail);result.append(card)
  }
 }
 $('kb-form').addEventListener('submit',e=>{e.preventDefault();renderResults()});mod.addEventListener('change',()=>{if(query.value)renderResults()});mode.addEventListener('change',()=>{if(query.value)renderResults()});
 file.addEventListener('change',async()=>{try{const f=file.files[0];if(!f)return;if(f.size>KE.MAX_BYTES)throw Error('ไฟล์เกิน 4 MB');const d=KE.validate(JSON.parse(await f.text()));install(d);try{localStorage.setItem(scopedKey,JSON.stringify(d));update('นำเข้าแล้ว · บันทึกคลังไว้เฉพาะเบราว์เซอร์นี้')}catch{update('นำเข้าแล้ว · ใช้งานได้ในหน้านี้ แต่ยังบันทึกในเบราว์เซอร์ไม่ได้')}}catch(e){update('นำเข้าไม่สำเร็จ: '+e.message+' · คลังเดิมไม่ถูกแทนที่')}finally{file.value=''}});
 $('kb-clear').addEventListener('click',()=>{if(!window.confirm('ล้างเฉพาะคลังความรู้ที่นำเข้าในเบราว์เซอร์นี้? ข้อมูลบันทึกการดูแลลูกจะไม่ถูกลบ'))return;try{localStorage.removeItem(scopedKey);reset();update('ล้างคลังความรู้บนเบราว์เซอร์นี้แล้ว')}catch{update('ล้างข้อมูลที่เก็บไว้ไม่ได้ กรุณาตรวจการตั้งค่าเบราว์เซอร์')}});
 reset();try{const saved=localStorage.getItem(scopedKey);if(saved){install(KE.validate(JSON.parse(saved)));update('เปิดคลังที่บันทึกไว้บนเบราว์เซอร์นี้')}}catch{update('ไม่สามารถเปิดคลังที่บันทึกไว้ กรุณานำเข้าใหม่')}
bcGateway.ready();})().catch(()=>{document.getElementById('rc20-gate-message').textContent='เปิดคลังไม่สำเร็จ กรุณาโหลดใหม่'});
}
