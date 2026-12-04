/* RC.37 — lifecycle presentation and validation, no storage or network. */
(function(root){'use strict';
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
const validVersion=v=>Number.isSafeInteger(v)&&v>0&&v<Number.MAX_SAFE_INTEGER;
const days=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>validDate(v)?v.slice(8,10)+'/'+v.slice(5,7)+'/'+v.slice(0,4):'ไม่ระบุ';
function model(profile,today,{fresh=false,role='',local=false}={}){
 if(!validDate(today))throw Error('invalid_today');
 const p=profile&&typeof profile==='object'?profile:null;
 const phase=local?'local':!p?'unknown':p.lifecycle==='pregnancy'?'pregnancy':p.lifecycle==='baby'?'baby':'unknown';
 const birth=validDate(p?.birth_date)&&p.birth_date>='2000-01-01'&&p.birth_date<=today?p.birth_date:null;
 const age=phase==='baby'&&birth?days(birth,today):null;
 return {phase,birth,age,due:validDate(p?.due_date)?p.due_date:null,version:validVersion(p?.version)?p.version:null,canTransition:phase==='pregnancy'&&fresh===true&&role==='owner'&&validVersion(p?.version),fresh:fresh===true,role,local};
}
function validate(m,birth,confirmed,today){
 if(!m?.canTransition)return {ok:false,reason:'not_ready'};
 if(!validDate(today)||!validDate(birth)||birth<'2000-01-01'||birth>today)return {ok:false,reason:'invalid_birth'};
 if(m.birth&&m.birth!==birth)return {ok:false,reason:'existing_birth'};
 if(confirmed!==true)return {ok:false,reason:'confirmation_required'};
 return {ok:true,payload:{expected:m.version,birth_arg:birth}};
}
const icon=(k)=>{const p={baby:'<circle cx="12" cy="12" r="8"/><path d="M10 9h.01M14 9h.01M9 14q3 3 6 0M12 4q4 0 2 3"/>',calendar:'<rect x="4" y="5" width="16" height="16" rx="3"/><path d="M8 3v4m8-4v4M4 10h16"/>',milk:'<path d="M9 3h6v3l3 5v9H6v-9l3-5zm-3 11h12"/>',sleep:'<path d="M20 15a8 8 0 0 1-11-11 9 9 0 1 0 11 11Z"/>',diaper:'<path d="M4 5h16v6q0 8-8 10-8-2-8-10zM4 9h16M4 13q5 0 7 7m9-7q-5 0-7 7"/>',heart:'<path d="M12 21 4 13Q-1 6 6 4q4-1 6 3 2-4 6-3 7 2 2 9zM4 12h5l2 3 3-6 2 3h4"/>',archive:'<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 14h6"/>',check:'<path d="m5 12 4 4 10-10"/>'};return '<span class="rc37-icon rc37-'+k+'" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(p[k]||p.baby)+'</svg></span>'};
function card(m,{demo=false}={}){
 if(m.phase!=='pregnancy'&&m.phase!=='baby')return '';
 const tag=demo?'ข้อมูลสมมติ':m.fresh?'Family Cloud':'Cloud · ยังไม่ได้ยืนยันล่าสุด';
 const head='<div class="rc37-head">'+icon('baby')+'<div><small>9RYTHEE · FAMILY JOURNEY</small><h2>'+ (m.phase==='baby'?'ยินดีต้อนรับเจ้าตัวเล็ก':'เตรียมเข้าสู่ Baby Care')+'</h2><p>'+ (m.phase==='baby'?'ช่วงชีวิตหลังคลอด':'บันทึกวันคลอดเมื่อเกิดขึ้นจริงเท่านั้น')+'</p></div><span class="rc37-tag">'+tag+'</span></div>';
 const progress='<div class="rc37-steps"><span'+(m.phase==='pregnancy'?' aria-current="step"':'')+'>'+icon('calendar')+'<span>Pregnancy</span></span><span class="rc37-connector" aria-hidden="true"></span><span'+(m.phase==='baby'?' aria-current="step"':'')+'>'+icon('baby')+'<span>Baby Care</span></span></div>';
 if(m.phase==='pregnancy')return '<section class="rc37-panel">'+head+progress+'<div class="rc37-note">กำหนดคลอดเดิม '+date(m.due)+' · ไม่เปลี่ยนโหมดอัตโนมัติเมื่อถึงกำหนดคลอด<br>ประวัติคุณแม่ ผลตรวจ และนัดหมายจะไม่ถูกลบหรือแปลงเป็นค่าหลังคลอด</div>'+(m.canTransition?'<button type="button" class="rc37-primary" data-rc37="birth">บันทึกวันคลอดจริง</button>':'<p class="rc37-note">'+(m.role==='owner'?'รีเฟรช Cloud ก่อนเปลี่ยนช่วงชีวิต':'ผู้ดูแลสามารถดูข้อมูลได้ · เจ้าของครอบครัวเป็นผู้ยืนยันการเปลี่ยนช่วงชีวิต')+'</p>')+'</section>';
 const links=[['milk','บันทึกนม','milk'],['sleep','บันทึกการนอน','sleep'],['diaper','บันทึกผ้าอ้อม','diaper'],['heart','สุขภาพและพัฒนาการ','childhealth']];
 return '<section class="rc37-panel">'+head+progress+'<div class="rc37-summary"><div><small>วันคลอดจริง</small><strong>'+date(m.birth)+'</strong></div><div><small>อายุหลังคลอด (วันเต็มตามปฏิทิน)</small><strong>'+(m.age===null?'—':m.age===0?'วันเกิด · Day 0':m.age+' วัน')+'</strong></div></div><div class="rc37-note">เก็บประวัติการตั้งครรภ์ไว้ · ค่าประมาณน้ำหนักก่อนคลอดไม่ใช่น้ำหนักแรกเกิด</div><h3>บันทึกดูแลลูก <span class="rc37-tag">Local · เครื่องนี้</span></h3><div class="rc37-actions">'+links.map(([i,t,p])=>'<button type="button" data-rc37="'+p+'">'+icon(i)+'<span>'+t+'</span></button>').join('')+'</div><h3>ประวัติการตั้งครรภ์ · Cloud</h3><div class="rc37-actions"><button type="button" data-rc37="ultrasound">'+icon('archive')+'<span>ผลตรวจอัลตราซาวด์</span></button><button type="button" data-rc37="journal">'+icon('archive')+'<span>บันทึกคุณแม่</span></button><button type="button" data-rc37="appointments">'+icon('calendar')+'<span>นัดหมายเดิม</span></button></div><p class="rc37-note">วันคลอดบน Cloud ไม่เปลี่ยนโปรไฟล์ Local ให้อัตโนมัติ หากต้องการแก้วันเกิดในเครื่องให้ตรวจสอบที่โปรไฟล์ลูก · ไม่รองรับการย้อนโหมดหรือการตั้งครรภ์ครั้งใหม่ในรุ่นนี้</p></section>';
}
function form(m,today){return '<form class="rc37-form" autocomplete="off"><p class="rc37-note">ดำเนินการเฉพาะหลังคลอดจริง การยืนยันจะเปลี่ยนช่วงชีวิตสำหรับทั้งครอบครัว โดยเก็บประวัติเดิมไว้</p><label for="rc37-dob">วันที่คลอดจริง</label><input type="date" id="rc37-dob" name="birth" required min="2000-01-01" max="'+esc(today)+'" value="'+esc(m.birth||'')+'"><p class="rc37-note">ไม่เติมวันกำหนดคลอดเป็นวันเกิดเอง · ไม่มีการย้ายบันทึก Local ขึ้น Cloud</p><label class="rc37-confirm"><input type="checkbox" name="confirm" required>ยืนยันว่าลูกคลอดแล้วและวันที่ถูกต้อง</label><button type="submit" class="rc37-primary">ยืนยันและเข้าสู่ Baby Care</button><p data-rc37-message role="status" aria-live="polite"></p></form>'}
const api=Object.freeze({validDate,model,validate,card,form});if(typeof module==='object'&&module.exports)module.exports=api;else root.rc37Newborn=api;
})(typeof globalThis!=='undefined'?globalThis:this);
