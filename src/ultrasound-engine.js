/* RC.32 — numeric ultrasound intake. No image, raw text or diagnosis is retained. */
(function(root){
'use strict';
const specs=Object.freeze({efw_g:{label:'EFW · น้ำหนักโดยประมาณ',unit:'g',max:10000},fhr_bpm:{label:'FHR · อัตราการเต้นหัวใจ',unit:'bpm',max:500},bpd_mm:{label:'BPD · ความกว้างศีรษะ',unit:'mm',max:1000},hc_mm:{label:'HC · รอบศีรษะ',unit:'mm',max:2000},ac_mm:{label:'AC · รอบท้อง',unit:'mm',max:2000},fl_mm:{label:'FL · ความยาวกระดูกต้นขา',unit:'mm',max:1000}});
const keys=['exam_date','ga_weeks','ga_days','edd','sex',...Object.keys(specs)];
const iso=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const eddDate=v=>iso(v)&&v>='2000-01-01'&&v<='2100-01-01';
const round=n=>Math.round(n*1000)/1000;
const validNum=(v,max)=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=max&&round(v)===v;
function parse(text){
 if(typeof text!=='string'||text.length>24000)throw Error('input_limit');
 const lines=text.normalize('NFKC').replace(/[๐-๙]/g,d=>String('๐๑๒๓๔๕๖๗๘๙'.indexOf(d))).split(/\r?\n/);
 const hits={};const push=(k,v)=>{(hits[k]??=[]).push(v)};
 const patterns={efw_g:['EFW','g|kg'],fhr_bpm:['FHR','bpm'],bpd_mm:['BPD','mm|cm'],hc_mm:['HC','mm|cm'],ac_mm:['AC','mm|cm'],fl_mm:['FL','mm|cm']};
 for(const line of lines){
  for(const [k,[label,units]] of Object.entries(patterns)){
   const re=new RegExp('(?:^|[^A-Za-z0-9_])'+label+'\\s*[:=]?\\s*(\\d+(?:[.,]\\d+)?)\\s*('+units+')(?![A-Za-z])','gi');
   for(const m of line.matchAll(re)){if(m[1].includes(','))continue;const u=m[2].toLowerCase(),v=round(Number(m[1])*(u==='kg'?1000:u==='cm'?10:1));if(validNum(v,specs[k].max))push(k,v)}
  }
  for(const m of line.matchAll(/(?:^|[^A-Za-z0-9_])GA\s*[:=]?\s*(\d{1,2})\s*(?:w(?:k|eeks?)?)\s*(\d)\s*d(?:ays?)?(?![A-Za-z0-9])/gi)){const w=Number(m[1]),d=Number(m[2]);if(w<=45&&d<=6&&w*7+d<=315)push('ga',w*7+d)}
  // Only explicitly labelled ISO dates and explicit fetal sex; never infer from image anatomy.
  for(const m of line.matchAll(/(?:^|[^A-Za-z0-9_])(?:Exam\s*Date|Scan\s*Date|Study\s*Date|วันที่ตรวจ)\s*[:=]?\s*(\d{4}-\d{2}-\d{2})(?!\d)/gi))if(iso(m[1])&&m[1]>='2000-01-01'&&m[1]<='2100-01-01')push('exam_date',m[1]);
  for(const m of line.matchAll(/(?:^|[^A-Za-z0-9_])(?:Fetal\s*Sex|Fetus\s*Sex|เพศทารก)\s*[:=]?\s*(male|female|ชาย|หญิง)(?![A-Za-z0-9\u0e00-\u0e7f])/gi))push('sex',/^(male|ชาย)$/i.test(m[1])?'male':'female');
  for(const m of line.matchAll(/(?:^|[^A-Za-z0-9_])EDD\s*[:=]?\s*(\d{4}-\d{2}-\d{2})(?!\d)/gi))if(eddDate(m[1]))push('edd',m[1]);
 }
 const values={},conflicts=[];
 for(const [k,a] of Object.entries(hits)){const u=[...new Set(a)];if(u.length!==1){conflicts.push(k);continue}if(k==='ga'){values.ga_weeks=Math.floor(u[0]/7);values.ga_days=u[0]%7}else values[k]=u[0]}
 return {values,conflicts};
}
function validate(input,confirmed,today){
 const errors=[],out={};if(!iso(today))throw Error('invalid_today');
 if(!iso(input.exam_date)||input.exam_date<'2000-01-01'||input.exam_date>today)errors.push('exam_date');else out.exam_date=input.exam_date;
 for(const k of ['edd','sex'])if(input[k]!=null&&input[k]!==''){if(k==='edd'?!eddDate(input[k]):!['male','female','unspecified'].includes(input[k]))errors.push(k);else out[k]=input[k]}
 const has=v=>v!==''&&v!==null&&v!==undefined;
 const w=input.ga_weeks,d=input.ga_days;if(has(w)||has(d)){if(!has(w)||!has(d)||!/^\d{1,2}$/.test(String(w))||!/^\d$/.test(String(d))||Number(w)>45||Number(d)>6||Number(w)*7+Number(d)>315)errors.push('ga');else{out.ga_weeks=Number(w);out.ga_days=Number(d)}}
 for(const [k,s] of Object.entries(specs))if(has(input[k])){const raw=String(input[k]);const n=Number(raw);if(!/^\d+(?:\.\d{1,3})?$/.test(raw)||!validNum(n,s.max))errors.push(k);else out[k]=n}
 if(!Object.keys(specs).some(k=>Object.hasOwn(out,k)))errors.push('measurement_required');
 for(const k of Object.keys(out))if(confirmed[k]!==true)errors.push('confirm:'+k);
 if(errors.length)return {ok:false,errors:[...new Set(errors)]};
 return {ok:true,value:{exam_date:out.exam_date,ga_days:out.ga_weeks===undefined?null:out.ga_weeks*7+out.ga_days,edd:out.edd??null,sex:out.sex??null,...Object.fromEntries(Object.keys(specs).map(k=>[k,out[k]??null]))}};
}
const api=Object.freeze({specs,keys,parse,validate});if(typeof module==='object'&&module.exports)module.exports=api;else root.rc32Engine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
