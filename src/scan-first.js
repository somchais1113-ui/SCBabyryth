/* RC.40.1 — Scan-first intake presentation. Existing confirmation and validation remain authoritative. */
(function(root){'use strict';
 function attach(form){
  const fields=form.querySelector('.rc32-fields'),msg=form.querySelector('[data-rc32-msg]'),submit=form.querySelector('[type=submit]');if(!fields||!msg||!submit)throw Error('scan-first anchors');
  const raw=form.querySelector('#rc32-raw'),rawLabel=form.querySelector('label[for=rc32-raw]'),parse=form.querySelector('[data-rc32="parse"]');
  const fallback=document.createElement('details');fallback.className='rc401-fallback';const summary=document.createElement('summary');summary.textContent='กรอกเอง / วางข้อความ OCR (ทางเลือกสำรอง)';fallback.append(summary);rawLabel.before(fallback);fallback.append(rawLabel,raw,parse);
  const manual=document.createElement('button');manual.type='button';manual.className='outline full';manual.textContent='กรอกข้อมูลด้วยตนเอง';fallback.append(manual);
  const review=document.createElement('section');review.className='rc401-review';review.hidden=true;const heading=document.createElement('h3');heading.textContent='ตรวจทานผลตรวจ';const intro=document.createElement('p');intro.className='muted';intro.textContent='ตรวจวันที่และค่าที่อ่านพบเทียบต้นฉบับก่อนบันทึก';const more=document.createElement('button');more.type='button';more.className='outline full';more.textContent='แสดงช่องข้อมูลทั้งหมด';more.setAttribute('aria-expanded','false');
  msg.before(review);review.append(heading,intro,msg,fields,more); // move existing notes, submit into review
  let next=review.nextElementSibling;while(next){const following=next.nextElementSibling;review.append(next);next=following;}
  const blocks=[...fields.querySelectorAll('.rc32-field')];let all=false;
  function refresh(){for(const b of blocks){const field=b.querySelector('input:not([type=checkbox]),select');if(!field)continue;const k=field.name;const hasPair=['ga_weeks','ga_days'].includes(k)&&['ga_weeks','ga_days'].some(x=>form.elements[x]?.value!=='');b.hidden=!all&&k!=='exam_date'&&!field.value&&!hasPair;}more.hidden=all;more.setAttribute('aria-expanded',String(all));}
  function show(manualMode=false){review.hidden=false;all=manualMode||all;refresh();}
  manual.addEventListener('click',()=>show(true));more.addEventListener('click',()=>show(true));
  // Keep per-field confirmation; no automatic or blanket approval.
  return {show,refresh};
 }
 root.rc401ScanFirst=Object.freeze({attach});
})(globalThis);
